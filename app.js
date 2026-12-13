
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getFirestore,
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAxmo8flcBDdHBM3igdqH0RxjTx4Npdqs",
  authDomain: "chapai-noor-news-24.firebaseapp.com",
  projectId: "chapai-noor-news-24",
  storageBucket: "chapai-noor-news-24.firebasestorage.app",
  messagingSenderId: "228001702623",
  appId: "1:228001702623:web:0ae9082d1033edad35bf6a",
  measurementId: "G-HSGSDB1J69"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Categories
const labels = {
  national: "চাঁপাইনবাবগঞ্জ ও জাতীয়",
  international: "আন্তর্জাতিক",
  sports: "খেলাধুলা",
  technology: "প্রযুক্তি",
  entertainment: "বিনোদন"
};

// Category aliases
const aliases = {
  "জাতীয়": "national",
  "জাতীয়": "national",
  "বাংলাদেশ": "national",
  "চাঁপাইনবাবগঞ্জ": "national",
  "চাঁপাইনবাবগঞ্জ ও জাতীয়": "national",
  "চাঁপাইনবাবগঞ্জ ও জাতীয়": "national",
  "national": "national",

  "আন্তর্জাতিক": "international",
  "বিশ্ব": "international",
  "international": "international",

  "খেলাধুলা": "sports",
  "খেলা": "sports",
  "sports": "sports",

  "প্রযুক্তি": "technology",
  "technology": "technology",

  "বিনোদন": "entertainment",
  "entertainment": "entertainment"
};

function categoryOf(value) {
  const raw = String(value || "").trim();
  return aliases[raw] || raw.toLowerCase();
}

// HTML Safety
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

// Date Format
function formatDate(value) {
  if (!value) return "";

  const date = typeof value.toDate === "function"
    ? value.toDate()
    : new Date(value);

  if (isNaN(date.getTime())) return "";

  return date.toLocaleDateString("bn-BD");
}

// Image URL
function getImage(news) {
  const url = String(
    news.imageUrl ||
    news.image ||
    ""
  ).trim();

  return /^https?:\/\//i.test(url) ? url : "";
}

// News Card
function card(news) {

  const category = categoryOf(news.category);

  const title = escapeHTML(
    news.title || "শিরোনাম নেই"
  );

  const content = escapeHTML(
    news.description ||
    news.content ||
    "এই সংবাদের বিস্তারিত জানতে বিস্তারিত পড়ুন বাটনে চাপ দিন।"
  );

  const author = escapeHTML(
    news.author ||
    news.writer ||
    "CHAPAI NOOR NEWS 24"
  );

  const date = formatDate(
    news.date || news.createdAt
  );

  const imageURL = getImage(news);

  const image = imageURL
    ? `<img
         src="${escapeHTML(imageURL)}"
         alt="${title}"
         loading="lazy"
         onerror="this.parentElement.innerHTML='CHAPAI NOOR NEWS 24'"
       >`
    : `<div class="no-image">
         CHAPAI NOOR NEWS 24
       </div>`;

  // Individual News Page
  const newsLink =
    "./news.html?news=" +
    encodeURIComponent(news.id);

  return `
    <article class="news-card">

      <div class="thumb">
        ${image}
      </div>

      <div class="cardbody">

        <span class="category">
          ${escapeHTML(labels[category] || "সংবাদ")}
        </span>

        <h3>${title}</h3>

        <p class="news-summary">${content}</p>

        <a class="read-more"
           href="${newsLink}">
           বিস্তারিত পড়ুন →
        </a>

        <div class="meta">
          ${date ? date + " · " : ""}${author}
        </div>

      </div>
    </article>
  `;
}

// Render News
function render(id, items) {

  const element = document.getElementById(id);

  if (!element) return;

  if (!items.length) {
    element.innerHTML =
      "<p>এখনো কোনো সংবাদ প্রকাশিত হয়নি।</p>";
    return;
  }

  element.innerHTML = items.map(card).join("");
}

// Breaking News
let breakingNews = [];
let breakingIndex = 0;
let breakingTimer = null;
let breakingTimeout = null;

const breakingText =
  document.querySelector(".breaking span");

function showBreakingNews() {

  if (!breakingText) return;

  if (!breakingNews.length) {
    breakingText.textContent =
      "দেশ ও বিশ্বের সর্বশেষ সংবাদ জানতে আমাদের সঙ্গে থাকুন।";
    return;
  }

  breakingText.style.opacity = "0";

  if (breakingTimeout) {
    clearTimeout(breakingTimeout);
  }

  breakingTimeout = setTimeout(() => {

    const news = breakingNews[breakingIndex];

    breakingText.textContent =
      news.title || "সর্বশেষ সংবাদ";

    breakingText.style.opacity = "1";

    breakingIndex =
      (breakingIndex + 1) % breakingNews.length;

  }, 250);
}

function startBreakingNews(newsList) {

  breakingNews = newsList.filter(news =>
    String(news.title || "").trim()
  );

  breakingIndex = 0;

  if (breakingTimer) {
    clearInterval(breakingTimer);
  }

  showBreakingNews();

  breakingTimer = setInterval(
    showBreakingNews,
    7000
  );
}

// Sort Latest News
function getTime(news) {

  const value = news.date || news.createdAt;

  if (!value) return 0;

  const date = typeof value.toDate === "function"
    ? value.toDate()
    : new Date(value);

  const time = date.getTime();

  return isNaN(time) ? 0 : time;
}

// Load Firebase News
function startNews() {

  const mainGrid =
    document.getElementById("news-grid");

  if (mainGrid) {
    mainGrid.innerHTML =
      "<p>সংবাদ লোড হচ্ছে...</p>";
  }

  onSnapshot(
    collection(db, "news"),

    snapshot => {

      const all = snapshot.docs.map(item => ({
        ...item.data(),
        id: item.id
      }));

      // Latest First
      all.sort((a, b) =>
        getTime(b) - getTime(a)
      );

      // Breaking News
      startBreakingNews(all);

      // Latest News
      render(
        "news-grid",
        all.slice(0, 6)
      );

      // Category News
      Object.keys(labels).forEach(category => {

        const filtered = all.filter(news =>
          categoryOf(news.category) === category
        );

        render(
          category + "-grid",
          filtered.slice(0, 3)
        );

      });

    },

    error => {

      console.error(
        "Firebase News Error:",
        error
      );

      if (mainGrid) {
        mainGrid.innerHTML =
          "<p>সংবাদ লোড হয়নি। Internet ও Firebase Rules পরীক্ষা করুন।</p>";
      }

      if (breakingText) {
        breakingText.textContent =
          "সংবাদ লোড করা যাচ্ছে না।";
      }

    }
  );
}

// Today's Date
const today =
  document.getElementById("today");

if (today) {
  today.textContent =
    new Intl.DateTimeFormat(
      "bn-BD",
      { dateStyle: "full" }
    ).format(new Date());
}

// Current Year
const year =
  document.getElementById("year");

if (year) {
  year.textContent =
    new Date().getFullYear();
}

// Start Website
startNews();
