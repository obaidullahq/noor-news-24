
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getFirestore,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAxmo8flcBDdHBM3igdCqH0RxjTx4Npdqs",
  authDomain: "chapai-noor-news-24.firebaseapp.com",
  projectId: "chapai-noor-news-24",
  storageBucket: "chapai-noor-news-24.firebasestorage.app",
  messagingSenderId: "228001702623",
  appId: "1:228001702623:web:0ae9082d1033edad35bf6a",
  measurementId: "G-HSGSDB1J69"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// News Categories
const labels = {
  national: "জাতীয়",
  international: "আন্তর্জাতিক",
  sports: "খেলাধুলা",
  technology: "প্রযুক্তি",
  entertainment: "বিনোদন"
};

// Bengali Category Support
const aliases = {
  "জাতীয়": "national",
  "বাংলাদেশ": "national",
  "চাঁপাইনবাবগঞ্জ": "national",
  "আন্তর্জাতিক": "international",
  "বিশ্ব": "international",
  "খেলাধুলা": "sports",
  "খেলা": "sports",
  "প্রযুক্তি": "technology",
  "বিনোদন": "entertainment"
};

function categoryOf(value) {
  const raw = String(value || "").trim();

  if (labels[raw]) return raw;

  return aliases[raw] || raw.toLowerCase();
}

// Secure HTML Output
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

// Date Formatting
function formatDate(value) {
  if (!value) return "";

  let date = value;

  if (value && typeof value.toDate === "function") {
    date = value.toDate();
  } else {
    date = new Date(value);
  }

  if (isNaN(date.getTime())) return "";

  return date.toLocaleDateString("bn-BD");
}

// News Card
function card(news) {
  const category = categoryOf(news.category);
  const title = escapeHTML(news.title);
  const content = escapeHTML(news.content);
  const author = escapeHTML(news.author || "CHAPAI NOOR NEWS 24");
  const date = formatDate(news.date);

  const imageURL = String(news.imageUrl || "").trim();

  const image = /^https?:\/\//i.test(imageURL)
    ? `<img src="${escapeHTML(imageURL)}"
        alt="${title}"
        loading="lazy"
        style="width:100%;height:100%;object-fit:cover"
        onerror="this.style.display='none'">`
    : `<div class="no-image">CHAPAI NOOR NEWS 24</div>`;

  return `
    <article class="news-card">

      <div class="thumb">
        ${image}
      </div>

      <div class="cardbody">

        <span class="category">
          ${labels[category] || "সংবাদ"}
        </span>

        <h3>${title}</h3>
        <a href="?news=${encodeURIComponent(news.id)}" class="read-more">
  বিস্তারিত পড়ুন
</a>

        <p>
          ${content}
        </p>

        <div class="meta">
          ${date} · ${author}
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

// Load Firebase News
const params = new URLSearchParams(window.location.search);
const newsId = params.get("news");

async function showSingleNews() {
  if (!newsId) return;

  const container = document.getElementById("news-grid");
  if (!container) return;

  try {
    const { getDoc, doc } = await import(
      "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"
    );

    const snapshot = await getDoc(doc(db, "news", newsId));

    if (!snapshot.exists()) {
      container.innerHTML = "<p>সংবাদটি পাওয়া যায়নি।</p>";
      return;
    }

    const news = snapshot.data();

    container.innerHTML = `
      <article class="news-card">
        <h2>${escapeHTML(news.title)}</h2>
        <p>${escapeHTML(news.content)}</p>
        <p>${escapeHTML(news.author || "CHAPAI NOOR NEWS 24")}</p>
      </article>
    `;
  } catch (error) {
    container.innerHTML = "<p>সংবাদ দেখানো যাচ্ছে না।</p>";
  }
}

if (newsId) {
  showSingleNews();
}
async function loadNews() {
  const mainGrid = document.getElementById("news-grid");

  if (mainGrid) {
    mainGrid.innerHTML = "<p>সংবাদ লোড হচ্ছে...</p>";
  }

  try {
    const snapshot = await getDocs(
      collection(db, "news")
    );

    const all = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Latest News First
    all.sort((a, b) => {
      const dateA = a.date?.toDate
        ? a.date.toDate().getTime()
        : new Date(a.date || 0).getTime();

      const dateB = b.date?.toDate
        ? b.date.toDate().getTime()
        : new Date(b.date || 0).getTime();

      return dateB - dateA;
    });

    // Latest News
    render("news-grid", all.slice(0, 6));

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

  } catch (error) {
    console.error("Firebase News Error:", error);

    if (mainGrid) {
      mainGrid.innerHTML =
        "<p>সংবাদ লোড হয়নি। Firebase Rules এবং Internet সংযোগ পরীক্ষা করুন।</p>";
    }
  }
}

// Today's Date
const today = document.getElementById("today");

if (today) {
  today.textContent = new Intl.DateTimeFormat(
    "bn-BD",
    { dateStyle: "full" }
  ).format(new Date());
}

// Current Year
const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

// Start Website
loadNews();
