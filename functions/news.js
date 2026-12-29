
const FIREBASE_PROJECT = "chapai-noor-news-24";
const FIREBASE_API_KEY = "AIzaSyAxmo8flcBDdHBM3igdHq0RxjTx4Npdqs";

const CLOUDINARY_CLOUD_NAME = "d70b3fwo";
const CLOUDINARY_UPLOAD_PRESET = "chapai_noor_news";

function getString(fields, name) {
  const field = fields?.[name];
  if (!field) return "";

  return field.stringValue || "";
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function uploadImage(dataURI, newsId) {
  if (!dataURI.startsWith("data:image/")) return "";

  const form = new FormData();
  form.append("file", dataURI);
  form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  // একই সংবাদে একই public ID ব্যবহার হবে।
  form.append("public_id", `chapai-noor-news/${newsId}`);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: form
    }
  );

  const result = await response.json();

  if (result.secure_url) {
    return result.secure_url;
  }

  // আগে আপলোড করা থাকলে সেই ছবির URL ব্যবহার।
  if (result.existing) {
    const mime = dataURI.match(/^data:image\/([^;]+)/)?.[1] || "jpeg";
    const ext = mime === "jpeg" ? "jpg" : mime;

    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/chapai-noor-news/${newsId}.${ext}`;
  }

  throw new Error(result.error?.message || "Cloudinary upload failed");
}

export async function onRequest(context) {
  const request = context.request;
  const url = new URL(request.url);

  const userAgent = request.headers.get("user-agent") || "";

  const isBot =
    /facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|linkedinbot|slackbot|discordbot|googlebot/i
      .test(userAgent);

  // সাধারণ ভিজিটরদের আগের ওয়েবসাইট চালু থাকবে।
  if (!isBot) {
    return context.next();
  }

  const newsId = url.searchParams.get("news");

  if (!newsId) {
    return context.next();
  }

  try {
    const firestoreURL =
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT}/databases/(default)/documents/news/${encodeURIComponent(newsId)}?key=${FIREBASE_API_KEY}`;

    const dbResponse = await fetch(firestoreURL);

    if (!dbResponse.ok) {
      return context.next();
    }

    const document = await dbResponse.json();
    const fields = document.fields || {};

    const title =
      getString(fields, "title") || "চাঁপাই নূর নিউজ";

    const description =
      getString(fields, "summary") ||
      getString(fields, "content") ||
      "সত্যের পথে, অন্যায়ের বিরুদ্ধে";

    const category = getString(fields, "category");

    const author =
      getString(fields, "author") ||
      "চাঁপাই নূর নিউজ";

    let image =
      getString(fields, "imageUrl") ||
      getString(fields, "image");

    // Base64 ছবি হলে Cloudinary-তে আপলোড।
    if (image.startsWith("data:image/")) {
      image = await uploadImage(image, newsId);
    }

    const articleURL = url.href;

    const safeTitle = escapeHTML(title);
    const safeDescription = escapeHTML(description.slice(0, 300));
    const safeAuthor = escapeHTML(author);
    const safeCategory = escapeHTML(category);
    const safeImage = escapeHTML(image);

    const imageTags = image
      ? `
        <meta property="og:image" content="${safeImage}">
        <meta property="og:image:secure_url" content="${safeImage}">
        <meta property="og:image:type" content="image/jpeg">
        <meta name="twitter:image" content="${safeImage}">
      `
      : "";

    const html = `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">

<title>${safeTitle} | চাঁপাই নূর নিউজ</title>

<meta name="description" content="${safeDescription}">

<link rel="canonical" href="${escapeHTML(articleURL)}">

<meta property="og:type" content="article">
<meta property="og:site_name" content="চাঁপাই নূর নিউজ">
<meta property="og:title" content="${safeTitle}">
<meta property="og:description" content="${safeDescription}">
<meta property="og:url" content="${escapeHTML(articleURL)}">

${imageTags}

<meta property="article:section" content="${safeCategory}">
<meta property="article:author" content="${safeAuthor}">

<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">
<meta name="twitter:title" content="${safeTitle}">
<meta name="twitter:description" content="${safeDescription}">

</head>
<body>
<h1>${safeTitle}</h1>
<p>${safeDescription}</p>
${image ? `<img src="${safeImage}" alt="${safeTitle}">` : ""}
<p>${safeAuthor}</p>
<a href="${escapeHTML(articleURL)}">সম্পূর্ণ সংবাদ পড়ুন</a>
</body>
</html>`;

    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=UTF-8",
        "Cache-Control": "no-cache"
      }
    });

  } catch (error) {
    return context.next();
  }
}
