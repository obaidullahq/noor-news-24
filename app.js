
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

// ৮টি বিভাগ
const labels = {
  national: "জাতীয়",
  international: "আন্তর্জাতিক",
  chapai: "চাঁপাইনবাবগঞ্জ",
  politics: "রাজনীতি",
  sports: "খেলাধুলা",
  entertainment: "বিনোদন",
  education: "শিক্ষা",
  others: "অন্যান্য"
};

// বিভাগ অনুযায়ী নাম মিলানো
const aliases = {
  "জাতীয়": "national",
  "জাতীয়": "national",
  "বাংলাদেশ": "national",
  "national": "national",

  "আন্তর্জাতিক": "international",
  "বিশ্ব": "international",
  "international": "international",

  "চাঁপাইনবাবগঞ্জ": "chapai",
  "chapai": "chapai",

  "রাজনীতি": "politics",
  "politics": "politics",

  "খেলাধুলা": "sports",
  "খেলা": "sports",
  "sports": "sports",

  "বিনোদন": "entertainment",
  "entertainment": "entertainment",

  "শিক্ষা": "education",
  "education": "education",

  "অন্যান্য": "others",
  "অন্যান্য সংবাদ": "others",
  "others": "others"
};

function categoryOf(value) {
  const raw = String(value || "").trim();
  return aliases[raw] || raw.toLowerCase();
}

// HTML নিরাপত্তা
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

// তারিখ
function formatDate(value) {
  if (!value) return "";

  const date = typeof value.toDate === "function"
    ? value.toDate()
    : new Date(value);

  if (isNaN(date.getTime())) return "";

  return date.toLocaleDateString("bn-BD");
}

// ছবির লিংক
function getImage(news) {
  const url = String(
    news.imageUrl || news.image || ""
  ).trim();

  if (/^https?:\/\//i.test(url)) return url;

  // Admin Panel থেকে সংরক্ষিত Base64 ছবিও দেখাবে
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(url)) {
    return url;
  }

  return "";
}

// সংবাদ কার্ড
function card(news) {
  const category = categoryOf(news.category);

  const title = escapeHTML(
    news.title || "শিরোনাম নেই"
  );

  const content = escapeHTML(
    news.description ||
    news.content ||
    "এই সংবাদের বিস্তারিত জানতে পড়ুন।"
  );

  const author = escapeHTML(
    news.author || news.writer || "CHAPAI NOOR NEWS 24"
  );

  const date = formatDate(news.date || news.createdAt);
  const imageURL = getImage(news);

  const image = imageURL
    ? `<img src="${escapeHTML(imageURL)}"
         alt="${title}"
         loading="lazy"
         onerror="this.style.display='none'">`
    : `<div class="no-image">CHAPAI NOOR NEWS 24</div>`;

  const newsLink =
    "./news.html?news=" + encodeURIComponent(news.id);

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

        <a class="read-more" href="${newsLink}">
          বিস্তারিত পড়ুন →
        </a>

        <div class="meta">
          ${date ? date + " · " : ""}${author}
        </div>
      </div>
    </article>
  `;
}

// সংবাদ প্রদর্শন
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

// ব্রেকিং নিউজ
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

  if (breakingTimeout) clearTimeout(breakingTimeout);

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

  if (breakingTimer) clearInterval(breakingTimer);

  showBreakingNews();

  breakingTimer = setInterval(
    showBreakingNews,
    7000
  );
}

// সংবাদ প্রকাশের সময়
function getTime(news) {
  const value = news.date || news.createdAt;
  if (!value) return 0;

  const date = typeof value.toDate === "function"
    ? value.toDate()
    : new Date(value);

  const time = date.getTime();

  return isNaN(time) ? 0 : time;
}

// Firebase থেকে সংবাদ লোড
function startNews() {
  const mainGrid = document.getElementById("news-grid");

  if (mainGrid) {
    mainGrid.innerHTML = "<p>সংবাদ লোড হচ্ছে...</p>";
  }

  onSnapshot(
    collection(db, "news"),

    snapshot => {
      const all = snapshot.docs.map(item => ({
        ...item.data(),
        id: item.id
      }));

      // সর্বশেষ সংবাদ আগে
      all.sort((a, b) => getTime(b) - getTime(a));

      // ব্রেকিং নিউজ
      startBreakingNews(all);

      // সর্বশেষ ৬টি সংবাদ
      render("news-grid", all.slice(0, 6));

      // ৮টি আলাদা বিভাগের সংবাদ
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
      console.error("Firebase News Error:", error);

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

// তারিখ
const today = document.getElementById("today");

if (today) {
  today.textContent = new Intl.DateTimeFormat(
    "bn-BD",
    { dateStyle: "full" }
  ).format(new Date());
}

// বছর
const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

// ওয়েবসাইট চালু
startNews();
