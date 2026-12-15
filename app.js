
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  limit,
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
  getAuth,
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// HTMLの要素
const nicknameInput = document.getElementById("nickname");
const inviteCodeDisplay = document.getElementById("inviteCodeDisplay");
const genreSelect = document.getElementById("genre");
const subgenreSelect = document.getElementById("subgenre");
const subgenreArea = document.getElementById("subgenreArea");
const newSubgenreInput = document.getElementById("newSubgenre");
const titleInput = document.getElementById("title");
const contentInput = document.getElementById("content");
const entryList = document.getElementById("entryList");
const groupStatus = document.getElementById("groupStatus");
const detailPanel = document.getElementById("detailPanel");
const detailContent = document.getElementById("detailContent");
const backButton = document.getElementById("backButton");

// 招待コードは最初は非表示
inviteCodeDisplay.hidden = true;

// 固定グループコード
const GROUP_ID = "KANSAIJUNIA";
const GROUP_NAME = "GAG NOTE";

// Firebase設定
const firebaseConfig = {
  apiKey: "AIzaSyAzIKBOjTc6tGEDn3zcouzLjkhpmSL0T0w8",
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

// アプリの状態
let subgenres = JSON.parse(localStorage.getItem("gagSubgenres")) || [];
let currentFilter = "すべて";
let currentGroupId = "";
let sharedEntries = [];
let unsubscribeEntries = null;
let unsubscribeHistory = null;
let unsubscribeDetailEntry = null;
let selectedEntryId = null;

// データ保存
function saveData() {
  localStorage.setItem("gagSubgenres", JSON.stringify(subgenres));
}

// サブジャンル
function updateSubgenres() {
  subgenreSelect.innerHTML =
    '<option value="">選択してください</option>';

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

// 日時表示
function formatDate(value) {
  if (!value) return "日時不明";

  const date = value.toDate
    ? value.toDate()
    : new Date(value);

  if (Number.isNaN(date.getTime())) return "日時不明";

  return date.toLocaleString("ja-JP");
}

// ネタ追加
async function addEntry() {
  const nickname = nicknameInput.value.trim();
  const genre = genreSelect.value;
  const subgenre =
    genre === "一発芸" ? subgenreSelect.value : "";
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

  if (!currentGroupId) {
    alert("先に共通グループに参加してね！");
    return;
  }

  try {
    const user = await authReady;

    await addDoc(
      collection(db, "groups", currentGroupId, "entries"),
      {
        nickname,
        genre,
        subgenre,
        title,
        content,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        usageCount: 0
      }
    );

    localStorage.setItem("gagNickname", nickname);

    titleInput.value = "";
    contentInput.value = "";

    alert("ネタを保存したよ！");
  } catch (error) {
    console.error("ネタ保存エラー:", error);
    alert("保存できなかったよ。");
  }
}

// ネタ一覧
function renderEntries() {
  entryList.innerHTML = "";

  const filteredEntries = sharedEntries.filter((entry) => {
    return currentFilter === "すべて" ||
      entry.genre === currentFilter;
  });

  if (filteredEntries.length === 0) {
    const message = document.createElement("p");
    message.className = "empty-message";
    message.textContent = "まだネタがありません。";
    entryList.appendChild(message);
    return;
  }

  const table = document.createElement("table");
  table.className = "entry-table";

  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");

  ["ジャンル", "タイトル", "投稿者", "使用回数"].forEach((text) => {
    const th = document.createElement("th");
    th.textContent = text;
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

  filteredEntries.forEach((entry) => {
    const row = document.createElement("tr");
    row.addEventListener("click", () => openDetail(entry.id));

    const values = [
      entry.genre +
        (entry.subgenre ? " / " + entry.subgenre : ""),
      entry.title,
      entry.nickname,
      String(entry.usageCount ?? 0) + "回"
    ];

    values.forEach((value) => {
      const td = document.createElement("td");
      td.textContent = value;
      row.appendChild(td);
    });

    tbody.appendChild(row);
  });

  table.appendChild(tbody);
  entryList.appendChild(table);
}

// ネタを探す
function findEntry(id) {
  return sharedEntries.find((entry) => entry.id === id);
}

// 詳細画面
function openDetail(id) {
  const entry = findEntry(id);
  if (!entry) return;

  selectedEntryId = id;

  entryList.parentElement.hidden = true;
  detailPanel.hidden = false;

  if (unsubscribeHistory) unsubscribeHistory();
  if (unsubscribeDetailEntry) unsubscribeDetailEntry();

  detailContent.innerHTML = "";

  const title = document.createElement("h2");
  title.textContent = entry.title;

  const genre = document.createElement("p");
  genre.textContent = entry.genre +
    (entry.subgenre ? " / " + entry.subgenre : "");

  const content = document.createElement("p");
  content.textContent = entry.content;

  const author = document.createElement("p");
  author.textContent = "投稿者：" + entry.nickname;

  const countTitle = document.createElement("h3");
  countTitle.textContent = "使用回数";

  const count = document.createElement("p");
  count.className = "usage-count";
  count.textContent = (entry.usageCount ?? 0) + "回";

  const controls = document.createElement("div");
  controls.className = "usage-controls";

  const plusButton = document.createElement("button");
  plusButton.className = "usage-button";
  plusButton.textContent = "＋";

  const minusButton = document.createElement("button");
  minusButton.className = "usage-button";
  minusButton.textContent = "−";

  const user = auth.currentUser;
  const isOwner = user && entry.createdBy === user.uid;

  if (isOwner) {
    plusButton.addEventListener("click", () => increaseUsage(id));
    minusButton.addEventListener("click", () => decreaseUsage(id));

    controls.append(plusButton, minusButton);
  } else {
    const notice = document.createElement("p");
    notice.textContent = "使用回数を変更できるのは投稿者本人だけです。";
    controls.appendChild(notice);
  }

  const historyTitle = document.createElement("h3");
  historyTitle.textContent = "使用履歴";

  const historyList = document.createElement("div");
  historyList.className = "usage-history";

  detailContent.append(
    title,
    genre,
    content,
    author,
    countTitle,
    count,
    controls,
    historyTitle,
    historyList
  );

  if (isOwner) {
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "このネタを削除する";
    deleteButton.addEventListener("click", () => deleteEntry(id));
    detailContent.appendChild(deleteButton);
  }

  // 使用回数をリアルタイム更新
  unsubscribeDetailEntry = onSnapshot(
    doc(db, "groups", currentGroupId, "entries", id),
    (snapshot) => {
      if (!snapshot.exists()) return;

      count.textContent =
        (snapshot.data().usageCount ?? 0) + "回";
    }
  );

  // 使用履歴をリアルタイム表示
  const historyQuery = query(
    collection(
      db,
      "groups",
      currentGroupId,
      "entries",
      id,
      "usageLogs"
    ),
    orderBy("createdAt", "desc")
  );

  unsubscribeHistory = onSnapshot(
    historyQuery,
    (snapshot) => {
      historyList.innerHTML = "";

      if (snapshot.empty) {
        historyList.textContent = "まだ使用履歴がありません。";
        return;
      }

      snapshot.docs.forEach((item) => {
        const data = item.data();

        const record = document.createElement("div");
        record.className = "usage-history";

        const date = document.createElement("p");
        date.textContent = formatDate(data.createdAt);

        const scene = document.createElement("p");
        scene.textContent = "場面：" + data.scene;

        const recorder = document.createElement("p");
        recorder.textContent = "記録者：" + data.nickname;

        record.append(date, scene, recorder);
        historyList.appendChild(record);
      });
    },
    (error) => {
      console.error("履歴読み込みエラー:", error);
      historyList.textContent = "履歴を読み込めませんでした。";
    }
  );
}

// 使用回数を増やす
async function increaseUsage(id) {
  const scene = prompt("どんな場面で使った？");

  if (scene === null) return;

  if (!scene.trim()) {
    alert("使用した場面を入力してね！");
    return;
  }

  try {
    const user = await authReady;

    const entryRef = doc(
      db, "groups", currentGroupId, "entries", id
    );

    const logRef = doc(
      collection(
        db,
        "groups",
        currentGroupId,
        "entries",
        id,
        "usageLogs"
      )
    );

    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(entryRef);

      if (!snapshot.exists()) {
        throw new Error("ネタが見つかりません。");
      }

      const data = snapshot.data();

      if (data.createdBy !== user.uid) {
        throw new Error("投稿者本人だけが変更できます。");
      }

      const count = data.usageCount ?? 0;

      transaction.update(entryRef, {
        usageCount: count + 1
      });

      transaction.set(logRef, {
        createdBy: user.uid,
        nickname: nicknameInput.value.trim() ||
          localStorage.getItem("gagNickname") || "名無し",
        change: 1,
        scene: scene.trim(),
        createdAt: serverTimestamp()
      });
    });

    alert("使用履歴を追加したよ！");
  } catch (error) {
    console.error("使用回数追加エラー:", error);
    alert("追加できなかったよ：" + error.message);
  }
}

// 直近の使用履歴を削除して回数を減らす
async function decreaseUsage(id) {
  if (!confirm("直近の使用履歴を削除して、回数を1減らす？")) {
    return;
  }

  try {
    const user = await authReady;

    const entryRef = doc(
      db, "groups", currentGroupId, "entries", id
    );

    const logsRef = collection(
      db,
      "groups",
      currentGroupId,
      "entries",
      id,
      "usageLogs"
    );

    const latestQuery = query(
      logsRef,
      orderBy("createdAt", "desc"),
      limit(1)
    );

    const latestSnapshot = await getDocs(latestQuery);

    if (latestSnapshot.empty) {
      alert("削除できる使用履歴がありません。");
      return;
    }

    const latestLogRef = latestSnapshot.docs[0].ref;

    await runTransaction(db, async (transaction) => {
      const entrySnapshot = await transaction.get(entryRef);
      const logSnapshot = await transaction.get(latestLogRef);

      if (!entrySnapshot.exists() || !logSnapshot.exists()) {
        throw new Error("対象の履歴が見つかりません。");
      }

      const data = entrySnapshot.data();

      if (data.createdBy !== user.uid) {
        throw new Error("投稿者本人だけが変更できます。");
      }

      const count = data.usageCount ?? 0;

      if (count <= 0) {
        throw new Error("使用回数は0回です。");
      }

      transaction.update(entryRef, {
        usageCount: count - 1
      });

      transaction.delete(latestLogRef);
    });

    alert("直近の使用履歴を削除したよ！");
  } catch (error) {
    console.error("使用回数削除エラー:", error);
    alert("削除できなかったよ：" + error.message);
  }
}

// ネタ削除
async function deleteEntry(id) {
  if (!confirm("このネタと使用履歴をすべて削除する？")) {
    return;
  }

  try {
    const user = await authReady;
    const entry = findEntry(id);

    if (!entry || entry.createdBy !== user.uid) {
      alert("投稿者本人だけが削除できます。");
      return;
    }

    const logsRef = collection(
      db,
      "groups",
      currentGroupId,
      "entries",
      id,
      "usageLogs"
    );

    const logsSnapshot = await getDocs(logsRef);

    for (const log of logsSnapshot.docs) {
      await deleteDoc(log.ref);
    }

    await deleteDoc(
      doc(db, "groups", currentGroupId, "entries", id)
    );

    if (unsubscribeHistory) {
      unsubscribeHistory();
      unsubscribeHistory = null;
    }

    if (unsubscribeDetailEntry) {
      unsubscribeDetailEntry();
      unsubscribeDetailEntry = null;
    }

    selectedEntryId = null;
    detailPanel.hidden = true;
    entryList.parentElement.hidden = false;

    alert("ネタを削除したよ！");
  } catch (error) {
    console.error("ネタ削除エラー:", error);
    alert("削除できなかったよ。");
  }
}

// 詳細画面から戻る
backButton.addEventListener("click", () => {
  if (unsubscribeHistory) {
    unsubscribeHistory();
    unsubscribeHistory = null;
  }

  if (unsubscribeDetailEntry) {
    unsubscribeDetailEntry();
    unsubscribeDetailEntry = null;
  }

  selectedEntryId = null;
  detailPanel.hidden = true;
  entryList.parentElement.hidden = false;
});

// グループ参加
async function joinGroup() {
  const nickname = nicknameInput.value.trim();

  if (!nickname) {
    alert("ニックネームを入力してね！");
    return;
  }

  // 参加確認が終わるまでは非表示
  inviteCodeDisplay.hidden = true;

  try {
    const user = await authReady;
    const groupRef = doc(db, "groups", GROUP_ID);
    const groupSnapshot = await getDoc(groupRef);

    // 初めての参加者なら共通グループを作成
    if (!groupSnapshot.exists()) {
      try {
        await setDoc(groupRef, {
          name: GROUP_NAME,
          createdBy: user.uid,
          createdAt: serverTimestamp()
        });
      } catch (createError) {
        const retrySnapshot = await getDoc(groupRef);

        if (!retrySnapshot.exists()) {
          throw createError;
        }
      }
    }

    // メンバー登録
    await setDoc(
      doc(db, "groups", GROUP_ID, "members", user.uid),
      {
        nickname,
        joinedAt: serverTimestamp()
      }
    );

    localStorage.setItem("gagNickname", nickname);

    setActiveGroup(GROUP_ID);
    alert("共通グループに参加できたよ！");
  } catch (error) {
    console.error("グループ参加エラー:", error);
    inviteCodeDisplay.hidden = true;
    alert("参加できなかったよ：" + error.message);
  }
}

// グループを有効にする
function setActiveGroup(groupId) {
  if (unsubscribeEntries) unsubscribeEntries();

  currentGroupId = groupId;

  localStorage.setItem("gagGroupId", groupId);
  localStorage.setItem("gagGroupName", GROUP_NAME);

  groupStatus.textContent = "参加中：GAG NOTE";

  // メンバー確認後に招待コードを表示
  inviteCodeDisplay.hidden = false;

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

      if (selectedEntryId) {
        const currentEntry = findEntry(selectedEntryId);

        if (!currentEntry) {
          if (unsubscribeHistory) unsubscribeHistory();
          if (unsubscribeDetailEntry) unsubscribeDetailEntry();

          detailPanel.hidden = true;
          entryList.parentElement.hidden = false;
          selectedEntryId = null;
        }
      }
    },
    (error) => {
      console.error("ネタ読み込みエラー:", error);
      groupStatus.textContent = "ネタを読み込めませんでした。";
    }
  );
}

// イベント設定
document.getElementById("addSubgenre")
  .addEventListener("click", addSubgenre);

document.getElementById("saveButton")
  .addEventListener("click", addEntry);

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

// 初期表示
nicknameInput.value = localStorage.getItem("gagNickname") || "";

updateSubgenres();
updateGenreArea();
renderEntries();

// 前に使っていたランダムグループには自動接続しない
authReady.then(async (user) => {
  const savedGroupId = localStorage.getItem("gagGroupId");

  if (savedGroupId !== GROUP_ID) {
    inviteCodeDisplay.hidden = true;
    groupStatus.textContent = "共通グループに参加してね。";
    return;
  }

  try {
    const groupSnapshot = await getDoc(
      doc(db, "groups", GROUP_ID)
    );

    const memberSnapshot = await getDoc(
      doc(db, "groups", GROUP_ID, "members", user.uid)
    );

    if (groupSnapshot.exists() && memberSnapshot.exists()) {
      setActiveGroup(GROUP_ID);
    } else {
      localStorage.removeItem("gagGroupId");
      localStorage.removeItem("gagGroupName");
      inviteCodeDisplay.hidden = true;
      groupStatus.textContent = "共通グループに参加してね。";
    }
  } catch (error) {
    inviteCodeDisplay.hidden = true;
    console.error("グループ復元エラー:", error);
  }
});

// Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => console.log("オフライン対応が有効になりました！"))
      .catch((error) => console.error("登録エラー:", error));
  });
}
