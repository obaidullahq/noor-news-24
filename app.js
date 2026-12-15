
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getFirestore,
  collection,
  onSnapshot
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

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Category names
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

const aliases = {
  "জাতীয়": "national",
  "জাতীয়": "national",
  "আন্তর্জাতিক": "international",
  "চাঁপাইনবাবগঞ্জ": "chapai",
  "চাঁপাই": "chapai",
  "রাজনীতি": "politics",
  "খেলাধুলা": "sports",
  "বিনোদন": "entertainment",
  "শিক্ষা": "education",
  "অন্যান্য": "others"
};

let allNews = [];
let breakingIndex = 0;

// HTML নিরাপদ করার ফাংশন
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// নিরাপদ URL যাচাই
function safeURL(value) {
  if (!value) return "";

  const url = String(value).trim();

  if (/^https?:\/\//i.test(url)) return url;

  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(url)) {
    return url;
  }

  return "";
}

// Category শনাক্ত
function categoryOf(value) {
  const category = String(value || "").trim();

  if (aliases[category]) return aliases[category];

  const lower = category.toLowerCase();

  if (labels[lower]) return lower;

  return "others";
}

// তারিখ দেখানো
function formatDate(value) {
  if (!value) return "";

  try {
    let date;

    if (value.toDate) {
      date = value.toDate();
    } else {
      date = new Date(value);
    }

    if (isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("bn-BD", {
      timeZone: "Asia/Dhaka",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(date);

  } catch (error) {
    return "";
  }
}

// ছবি পাওয়া
function getImage(item) {
  const image = safeURL(
    item.imageUrl ||
    item.image ||
    item.photo ||
    ""
  );

  if (image) {
    return `
      <div class="thumb">
        <img src="${escapeHTML(image)}"
             alt="${escapeHTML(item.title || "সংবাদ ছবি")}"
             loading="lazy">
      </div>
    `;
  }

  return `
    <div class="thumb">
      <div class="no-image">চাঁপাই নূর নিউজ</div>
    </div>
  `;
}

// News card তৈরি
function card(item) {
  const title = escapeHTML(item.title || "শিরোনাম নেই");
  const summary = escapeHTML(
    item.summary ||
    item.description ||
    item.content ||
    ""
  );

  const category = categoryOf(item.category);
  const categoryName = labels[category] || "অন্যান্য";

  const author = escapeHTML(item.author || "চাঁপাই নূর নিউজ");
  const date = formatDate(item.date || item.createdAt);

  const newsId = encodeURIComponent(item.id);

  return `
    <article class="news-card">
      ${getImage(item)}

      <div class="cardbody">
        <span class="category">${categoryName}</span>

        <h3>${title}</h3>

        <p class="news-summary">${summary}</p>

        <a class="read-more"
           href="news.html?news=${newsId}">
           বিস্তারিত পড়ুন
        </a>

        <span class="meta">
          প্রতিবেদক: ${author}
          ${date ? " | " + date : ""}
        </span>
      </div>
    </article>
  `;
}

// News দেখানো
function renderNews() {
  const latestGrid = document.getElementById("news-grid");

  if (latestGrid) {
    latestGrid.innerHTML = allNews.length
      ? allNews.slice(0, 6).map(card).join("")
      : "<p>এখনো কোনো সংবাদ প্রকাশিত হয়নি।</p>";
  }

  Object.keys(labels).forEach(category => {
    const grid = document.getElementById(category + "-grid");

    if (!grid) return;

    const filtered = allNews
      .filter(item => categoryOf(item.category) === category)
      .slice(0, 3);

    grid.innerHTML = filtered.length
      ? filtered.map(card).join("")
      : "<p>এই বিভাগে এখনো কোনো সংবাদ নেই।</p>";
  });
}

// ব্রেকিং নিউজ
function renderBreaking() {
  const breaking = document.querySelector(".breaking span");

  if (!breaking) return;

  if (!allNews.length) {
    breaking.textContent =
      "দেশ ও বিশ্বের সর্বশেষ সংবাদ জানতে আমাদের সঙ্গে থাকুন।";
    return;
  }

  const item = allNews[breakingIndex % allNews.length];

  breaking.textContent = item.title || "সর্বশেষ সংবাদ";

  breakingIndex++;
}

// নিউজ Firebase থেকে আনা
function startNews() {
  const newsCollection = collection(db, "news");

  onSnapshot(newsCollection, snapshot => {
    allNews = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    allNews.sort((a, b) => {
      const getTime = item => {
        const value = item.date || item.createdAt;

        if (!value) return 0;

        if (value.toDate) return value.toDate().getTime();

        const time = new Date(value).getTime();

        return isNaN(time) ? 0 : time;
      };

      return getTime(b) - getTime(a);
    });

    renderNews();
    breakingIndex = 0;
    renderBreaking();

  }, error => {
    console.error("News loading error:", error);

    const grid = document.getElementById("news-grid");

    if (grid) {
      grid.innerHTML = "<p>সংবাদ লোড করা যাচ্ছে না। পরে আবার চেষ্টা করুন।</p>";
    }
  });
}

// বাংলাদেশের আজকের তারিখ
function getToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const get = type =>
    parts.find(part => part.type === type).value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

// বিজ্ঞাপনের তারিখ যাচাই
function isAdVisible(ad) {
  if (ad.active === false) return false;

  const today = getToday();

  if (ad.startDate && ad.startDate > today) return false;

  if (ad.endDate && ad.endDate < today) return false;

  return true;
}

// বিজ্ঞাপন দেখানো
function renderAds(snapshot) {
  const grid = document.getElementById("ad-grid");

  if (!grid) return;

  const ads = snapshot.docs
    .map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    .filter(isAdVisible);

  if (!ads.length) {
    grid.innerHTML = "<p>বর্তমানে কোনো বিজ্ঞাপন নেই।</p>";
    return;
  }

  grid.innerHTML = ads.map(ad => {
    const name = escapeHTML(ad.businessName || "বিজ্ঞাপন");
    const phone = escapeHTML(ad.phone || "");
    const image = safeURL(ad.imageUrl || "");
    const link = safeURL(ad.link || "");

    let contact = "";

    if (link) {
      contact = `
        <a href="${escapeHTML(link)}"
           target="_blank"
           rel="noopener noreferrer">
           বিস্তারিত / যোগাযোগ
        </a>
      `;
    } else if (phone && /^[0-9+\-\s()]+$/.test(phone)) {
      contact = `
        <a href="tel:${phone}">
          ফোন করুন
        </a>
      `;
    }

    return `
      <article class="ad-card">

        ${image ? `
          <img src="${escapeHTML(image)}"
               alt="${name}"
               loading="lazy">
        ` : ""}

        <div class="ad-info">
          <span class="ad-label">বিজ্ঞাপন</span>

          <h3>${name}</h3>

          ${phone ? `<p>ফোন: ${phone}</p>` : ""}

          ${contact}
        </div>

      </article>
    `;
  }).join("");
}

// Firebase থেকে বিজ্ঞাপন আনা
function startAds() {
  const grid = document.getElementById("ad-grid");

  if (!grid) return;

  onSnapshot(
    collection(db, "ads"),

    snapshot => {
      renderAds(snapshot);
    },

    error => {
      console.error("Ads loading error:", error);

      grid.innerHTML =
        "<p>বিজ্ঞাপন লোড করা যাচ্ছে না।</p>";
    }
  );
}

// তারিখ ও বছর
function updateDate() {
  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Dhaka",
      year: "numeric"
    }).format(new Date());
  }
}

// সব ফিচার চালু
startNews();
startAds();
updateDate();

// প্রতি ৭ সেকেন্ডে ব্রেকিং নিউজ পরিবর্তন
setInterval(renderBreaking, 7000);
