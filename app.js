import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const nicknameInput = document.getElementById("nickname");
const genreSelect = document.getElementById("genre");
const subgenreSelect = document.getElementById("subgenre");
const subgenreArea = document.getElementById("subgenreArea");
const newSubgenreInput = document.getElementById("newSubgenre");
const titleInput = document.getElementById("title");
const contentInput = document.getElementById("content");
const entryList = document.getElementById("entryList");

let entries = JSON.parse(localStorage.getItem("gagEntries")) || [];
let subgenres = JSON.parse(localStorage.getItem("gagSubgenres")) || [];

let currentFilter = "すべて";

function saveData() {
  localStorage.setItem("gagEntries", JSON.stringify(entries));
  localStorage.setItem("gagSubgenres", JSON.stringify(subgenres));
}

function updateSubgenres() {
  subgenreSelect.innerHTML = '<option value="">選択してください</option>';

  subgenres.forEach(genre => {
    const option = document.createElement("option");
    option.value = genre;
    option.textContent = genre;
    subgenreSelect.appendChild(option);
  });
}

function updateGenreArea() {
  const isOneShot = genreSelect.value === "一発芸";
  subgenreArea.style.display = isOneShot ? "block" : "none";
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

function addEntry() {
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

  const entry = {
    id: Date.now().toString() + Math.random().toString(36).slice(2),
    nickname,
    genre,
    subgenre,
    title,
    content,
    createdAt: new Date().toISOString()
  };

  entries.unshift(entry);
  saveData();

  titleInput.value = "";
  contentInput.value = "";

  renderEntries();
  alert("ネタを保存したよ！");
}

function deleteEntry(id) {
  if (!confirm("このネタを削除する？")) return;

  entries = entries.filter(entry => entry.id !== id);
  saveData();
  renderEntries();
}

function renderEntries() {
  entryList.innerHTML = "";

  const filteredEntries = entries.filter(entry => {
    return currentFilter === "すべて" || entry.genre === currentFilter;
  });

  if (filteredEntries.length === 0) {
    const message = document.createElement("p");
    message.className = "empty-message";
    message.textContent = "まだネタがありません。";
    entryList.appendChild(message);
    return;
  }

  filteredEntries.forEach(entry => {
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

    const removeButton = document.createElement("button");
    removeButton.className = "delete-button";
    removeButton.textContent = "削除";
    removeButton.addEventListener("click", () => {
      deleteEntry(entry.id);
    });

    card.append(category, title, content, author, removeButton);
    entryList.appendChild(card);
  });
}

document.getElementById("addSubgenre")
  .addEventListener("click", addSubgenre);

document.getElementById("saveButton")
  .addEventListener("click", addEntry);

genreSelect.addEventListener("change", updateGenreArea);

document.querySelectorAll(".filter-button").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;

    document.querySelectorAll(".filter-button").forEach(item => {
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

updateSubgenres();
updateGenreArea();
renderEntries();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => {
        console.log("オフライン対応が有効になりました！");
      })
      .catch(error => {
        console.error("登録エラー:", error);
      });
  });
}

// Firebaseの設定
const firebaseConfig = {
  apiKey: "AIzaSyAzIKBOjTc6tGEDn3zcouzLjkhpmSLT0w8",
  authDomain: "gag-note.firebaseapp.com",
  projectId: "gag-note",
  storageBucket: "gag-note.firebasestorage.app",
  messagingSenderId: "234073722648",
  appId: "1:234073722648:web:2a7a083dea0da8cbe6186d"
};
// Firebaseを初期化
const app = initializeApp(firebaseConfig);

// Firestore（データベース）
const db = getFirestore(app);

// 認証
const auth = getAuth(app);

// 匿名ログイン
signInAnonymously(auth)
  .then(() => {
    console.log("Firebaseログイン成功！");
  })
  .catch((error) => {
    console.error("ログインエラー:", error);
  });
