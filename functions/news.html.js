
const FIREBASE_PROJECT = "chapai-noor-news-24";
const FIREBASE_API_KEY = "AIzaSyAxmo8flcBDdHBM3igdqH0RxjTx4Npdqs";

function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function field(fields, name) {
  const item = fields?.[name];
  if (!item) return "";
  return item.stringValue || item.integerValue ||
    item.doubleValue || item.booleanValue || "";
}

export async function onRequest(context) {
  const request = context.request;
  const url = new URL(request.url);

  const ua = request.headers.get("user-agent") || "";
  const isBot = /facebookexternalhit|Facebot|Twitterbot|WhatsApp|LinkedInBot|TelegramBot|Pinterest/i.test(ua);

  // সাধারণ দর্শকের জন্য পুরোনো news.html চালু থাকবে
  if (!isBot) {
    return context.env.ASSETS.fetch(request);
  }

  const newsId = url.searchParams.get("news");

  let title = "চাঁপাই নূর নিউজ";
  let description = "সত্যের পথে, অন্যায়ের বিরুদ্ধে";
  let image = "https://chapai-noor-news.pages.dev/favicon.png";

  try {
    if (newsId) {
      const endpoint =
        `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT}/databases/(default)/documents/news/${encodeURIComponent(newsId)}?key=${FIREBASE_API_KEY}`;

      const response = await fetch(endpoint);

      if (response.ok) {
        const document = await response.json();
        const fields = document.fields || {};

        title = field(fields, "title") || title;

        description =
          field(fields, "description") ||
          field(fields, "content") ||
          description;

        image =
          field(fields, "imageUrl") ||
          field(fields, "image") ||
          image;
      }
    }
  } catch (error) {
    console.error("Facebook preview error:", error);
  }

  if (!/^https?:\/\//i.test(image)) {
    image = "https://chapai-noor-news.pages.dev/favicon.png";
  }

  const pageTitle = escapeHTML(title);
  const pageDescription = escapeHTML(
    String(description).replace(/\s+/g, " ").slice(0, 300)
  );
  const pageImage = escapeHTML(image);
  const pageUrl = escapeHTML(url.href);

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${pageTitle} | চাঁপাই নূর নিউজ</title>
<meta name="description" content="${pageDescription}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="চাঁপাই নূর নিউজ">
<meta property="og:title" content="${pageTitle}">
<meta property="og:description" content="${pageDescription}">
<meta property="og:image" content="${pageImage}">
<meta property="og:image:secure_url" content="${pageImage}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:url" content="${pageUrl}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${pageTitle}">
<meta name="twitter:description" content="${pageDescription}">
<meta name="twitter:image" content="${pageImage}">
<meta http-equiv="refresh" content="0;url=${pageUrl}">
</head>
<body>
<p>চাঁপাই নূর নিউজ</p>
<a href="${pageUrl}">সংবাদটি পড়ুন</a>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}
