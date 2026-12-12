
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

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

const labels = {
  national: "জাতীয়",
  international: "আন্তর্জাতিক",
  sports: "খেলাধুলা",
  technology: "প্রযুক্তি",
  entertainment: "বিনোদন"
};

const aliases = {
  "জাতীয়": "national",
  "বাংলাদেশ": "national",
  "আন্তর্জাতিক": "international",
  "বিশ্ব": "international",
  "খেলাধুলা": "sports",
  "খেলা": "sports",
  "প্রযুক্তি": "technology",
  "বিনোদন": "entertainment",
  "চাঁপাইনবাবগঞ্জ": "national"
};

function categoryOf(value) {
  const raw = String(value || "").trim();
  return labels[raw] ? raw : (aliases[raw] || raw.toLowerCase());
}

function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function card(n) {
  const category = categoryOf(n.category);
  const title = escapeHTML(n.title);
  const content = escapeHTML(n.content);
  const author = escapeHTML(n.author || "NOOR NEWS 24");

  const date = n.date
    ? new Date(n.date).toLocaleDateString("bn-BD")
    : "";

  const image = /^https?:\/\//i.test(n.imageUrl || "")
    ? `<img src="${escapeHTML(n.imageUrl)}" alt="${title}" style="width:100%;height:100%;object-fit:cover">`
    : (labels[category] || "NEWS");

  return `
    <article class="news-card">
      <div class="thumb">${image}</div>
      <div class="cardbody">
        <span class="category">${labels[category] || "সংবাদ"}</span>
        <h3>${title}</h3>
        <p>${content.slice(0, 180)}${content.length > 180 ? "..." : ""}</p>
        <div class="meta">${date} · ${author}</div>
      </div>
    </article>
  `;
}

function render(id, items) {
  const el = document.getElementById(id);
  if (!el) return;

  el.innerHTML = items.length
    ? items.map(card).join("")
    : "<p>এখনো কোনো সংবাদ প্রকাশিত হয়নি।</p>";
}

async function loadNews() {
  try {
    const snapshot = await getDocs(collection(db, "news"));

    const all = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    all.sort((a, b) =>
      new Date(b.date || 0) - new Date(a.date || 0)
    );

    render("news-grid", all.slice(0, 6));

    Object.keys(labels).forEach(category => {
      render(
        category + "-grid",
        all.filter(n => categoryOf(n.category) === category).slice(0, 3)
      );
    });

  } catch (error) {
    console.error("Firebase News Error:", error);

    const grid = document.getElementById("news-grid");
    if (grid) {
      grid.innerHTML =
        "<p>সংবাদ লোড হয়নি। Firebase Rules পরীক্ষা করুন।</p>";
    }
  }
}

const today = document.getElementById("today");
const year = document.getElementById("year");

if (today) {
  today.textContent = new Intl.DateTimeFormat("bn-BD", {
    dateStyle: "full"
  }).format(new Date());
}

if (year) {
  year.textContent = new Date().getFullYear();
}

loadNews();
