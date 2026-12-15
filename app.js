
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
  getAuth,
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const nicknameInput = document.getElementById("nickname");
const genreSelect = document.getElementById("genre");
const subgenreSelect = document.getElementById("subgenre");
const subgenreArea = document.getElementById("subgenreArea");
const newSubgenreInput = document.getElementById("newSubgenre");
const titleInput = document.getElementById("title");
const contentInput = document.getElementById("content");
const entryList = document.getElementById("entryList");

const groupNameInput = document.getElementById("groupName");
const inviteCodeInput = document.getElementById("inviteCode");
const groupStatus = document.getElementById("groupStatus");

const firebaseConfig = {
  apiKey: "AIzaSyAzIKBOjTc6tGEDn3zcouzLjkhpmSLT0w8",
  authDomain: "gag-note.firebaseapp.com",
  projectId: "gag-note",
  storageBucket: "gag-note.firebasestorage.app",
  messagingSenderId: "234073722648",
  appId: "1:234073722648:web:2a7a083dea0da8cbe6186d"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const authReady = signInAnonymously(auth)
  .then((result) => {
    console.log("Firebaseログイン成功！");
    return result.user;
  })
  .catch((error) => {
    console.error("ログインエラー:", error);
    alert("ログインできませんでした。ページを再読み込みしてね。");
    throw error;
  });

let entries = JSON.parse(localStorage.getItem("gagEntries")) || [];
let subgenres = JSON.parse(localStorage.getItem("gagSubgenres")) || [];
let currentFilter = "すべて";
let currentGroupId = localStorage.getItem("gagGroupId") || "";
let currentGroupName = localStorage.getItem("gagGroupName") || "";
let sharedEntries = [];
let unsubscribeEntries = null;

function saveData() {
  localStorage.setItem("gagEntries", JSON.stringify(entries));
  localStorage.setItem("gagSubgenres", JSON.stringify(subgenres));
}

function updateSubgenres() {
  subgenreSelect.innerHTML = '<option value="">選択してください</option>';

  subgenres.forEach((genre) => {
    const option = document.createElement("option");
    option.value = genre;
    option.textContent = genre;
    subgenreSelect.appendChild(option);
  });
}

function updateGenreArea() {
  subgenreArea.style.display =
    genreSelect.value === "一発芸" ? "block" : "none";
}

function addSubgenre() {
  const name = newSubgenreInput.value.trim();

  if (!name) {
    alert("サブジャンルを入力してね！");
    return;
  }

  if (subgenres.includes(name)) {
    alert("そのサブジャンルはもうあるよ！");
    return;
  }

  subgenres.push(name);
  saveData();
  updateSubgenres();
  subgenreSelect.value = name;
  newSubgenreInput.value = "";
}

function getVisibleEntries() {
  return currentGroupId ? sharedEntries : entries;
}

async function addEntry() {
  const nickname = nicknameInput.value.trim();
  const genre = genreSelect.value;
  const subgenre = genre === "一発芸" ? subgenreSelect.value : "";
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();

  if (!nickname || !title || !content) {
    alert("ニックネーム・タイトル・内容を入力してね！");
    return;
  }

  if (genre === "一発芸" && !subgenre) {
    alert("サブジャンルを選択してね！");
    return;
  }

  try {
    const user = await authReady;
    localStorage.setItem("gagNickname", nickname);

    const entry = { nickname, genre, subgenre, title, content };

    if (currentGroupId) {
      await addDoc(
        collection(db, "groups", currentGroupId, "entries"),
        {
          ...entry,
          createdBy: user.uid,
          createdAt: serverTimestamp()
        }
      );
      alert("グループにネタを保存したよ！");
    } else {
      entry.id = Date.now().toString() +
        Math.random().toString(36).slice(2);
      entry.createdAt = new Date().toISOString();
      entries.unshift(entry);
      saveData();
      alert("この端末にネタを保存したよ！");
    }

    titleInput.value = "";
    contentInput.value = "";
    renderEntries();
  } catch (error) {
    console.error("ネタ保存エラー:", error);
    alert("保存できなかったよ。グループへの参加状態を確認してね。");
  }
}

async function deleteEntry(id) {
  if (!confirm("このネタを削除する？")) return;

  try {
    if (currentGroupId) {
      await deleteDoc(doc(db, "groups", currentGroupId, "entries", id));
    } else {
      entries = entries.filter((entry) => entry.id !== id);
      saveData();
      renderEntries();
    }
  } catch (error) {
    console.error("削除エラー:", error);
    alert("削除できなかったよ。");
  }
}

function renderEntries() {
  entryList.innerHTML = "";

  const filteredEntries = getVisibleEntries().filter((entry) => {
    return currentFilter === "すべて" || entry.genre === currentFilter;
  });

  if (filteredEntries.length === 0) {
    const message = document.createElement("p");
    message.className = "empty-message";
    message.textContent = "まだネタがありません。";
    entryList.appendChild(message);
    return;
  }

  filteredEntries.forEach((entry) => {
    const card = document.createElement("article");
    card.className = "entry-card";

    const category = document.createElement("p");
    category.className = "entry-category";
    category.textContent = entry.genre +
      (entry.subgenre ? " / " + entry.subgenre : "");

    const title = document.createElement("h3");
    title.textContent = entry.title;

    const content = document.createElement("p");
    content.className = "entry-content";
    content.textContent = entry.content;

    const author = document.createElement("p");
    author.className = "entry-author";
    author.textContent = "登録者：" + entry.nickname;

    card.append(category, title, content, author);

    const user = auth.currentUser;

    if (!currentGroupId || (user && entry.createdBy === user.uid)) {
      const removeButton = document.createElement("button");
      removeButton.className = "delete-button";
      removeButton.textContent = "削除";
      removeButton.addEventListener("click", () => deleteEntry(entry.id));
      card.appendChild(removeButton);
    }

    entryList.appendChild(card);
  });
}

function setActiveGroup(groupId, groupName) {
  if (unsubscribeEntries) unsubscribeEntries();

  currentGroupId = groupId;
  currentGroupName = groupName;

  localStorage.setItem("gagGroupId", groupId);
  localStorage.setItem("gagGroupName", groupName);

  groupStatus.textContent =
    "参加中：" + groupName + "（招待コード：" + groupId + "）";
  inviteCodeInput.value = groupId;

  unsubscribeEntries = onSnapshot(
    collection(db, "groups", groupId, "entries"),
    (snapshot) => {
      sharedEntries = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      sharedEntries.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return bTime - aTime;
      });

      renderEntries();
    },
    (error) => {
      console.error("ネタ読み込みエラー:", error);
      groupStatus.textContent = "ネタを読み込めませんでした。";
    }
  );

  renderEntries();
}

function createInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes).map((byte) => chars[byte & 31]).join("");
}

async function createGroup() {
  const name = groupNameInput.value.trim();

  if (!name) {
    alert("グループ名を入力してね！");
    return;
  }

  try {
    const user = await authReady;
    const code = createInviteCode();

    await setDoc(doc(db, "groups", code), {
      name,
      createdBy: user.uid,
      createdAt: serverTimestamp()
    });

    const nickname = nicknameInput.value.trim() ||
      localStorage.getItem("gagNickname") || "";

    await setDoc(doc(db, "groups", code, "members", user.uid), {
      nickname,
      joinedAt: serverTimestamp()
    });

    setActiveGroup(code, name);
    alert("グループを作成したよ！招待コードを友達に教えてね。");
  } catch (error) {
    console.error("グループ作成エラー:", error);
    alert("グループを作成できなかったよ。");
  }
}

async function joinGroup() {
  const code = inviteCodeInput.value.trim().toUpperCase();

  if (!code) {
    alert("招待コードを入力してね！");
    return;
  }

  try {
    const user = await authReady;
    const groupRef = doc(db, "groups", code);
    const groupSnapshot = await getDoc(groupRef);

    if (!groupSnapshot.exists()) {
      alert("その招待コードのグループは見つからないよ。");
      return;
    }

    const groupData = groupSnapshot.data();
    const nickname = nicknameInput.value.trim() ||
      localStorage.getItem("gagNickname") || "";

    await setDoc(doc(db, "groups", code, "members", user.uid), {
      nickname,
      joinedAt: serverTimestamp()
    });

    setActiveGroup(code, groupData.name);
    alert("グループに参加できたよ！");
  } catch (error) {
    console.error("グループ参加エラー:", error);
    alert("参加できなかったよ。招待コードや接続を確認してね。");
  }
}

document.getElementById("addSubgenre")
  .addEventListener("click", addSubgenre);

document.getElementById("saveButton")
  .addEventListener("click", addEntry);

document.getElementById("createGroupButton")
  .addEventListener("click", createGroup);

document.getElementById("joinGroupButton")
  .addEventListener("click", joinGroup);

genreSelect.addEventListener("change", updateGenreArea);

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;

    document.querySelectorAll(".filter-button").forEach((item) => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    renderEntries();
  });
});

document.getElementById("oneShot").addEventListener("click", () => {
  currentFilter = "一発芸";
  renderEntries();
});

document.getElementById("shortSkits").addEventListener("click", () => {
  currentFilter = "ショートコント";
  renderEntries();
});

nicknameInput.value = localStorage.getItem("gagNickname") || "";

updateSubgenres();
updateGenreArea();
renderEntries();

authReady.then(async (user) => {
  if (!currentGroupId) return;

  try {
    const groupSnapshot = await getDoc(doc(db, "groups", currentGroupId));
    const memberSnapshot = await getDoc(
      doc(db, "groups", currentGroupId, "members", user.uid)
    );

    if (groupSnapshot.exists() && memberSnapshot.exists()) {
      setActiveGroup(currentGroupId, groupSnapshot.data().name);
    } else {
      currentGroupId = "";
      currentGroupName = "";
      localStorage.removeItem("gagGroupId");
      localStorage.removeItem("gagGroupName");
      groupStatus.textContent = "グループに参加していません。";
    }
  } catch (error) {
    console.error("グループ復元エラー:", error);
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => console.log("オフライン対応が有効になりました！"))
      .catch((error) => console.error("登録エラー:", error));
  });
}
