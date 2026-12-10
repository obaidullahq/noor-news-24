(function(){
 const labels={national:"জাতীয়",international:"আন্তর্জাতিক",sports:"খেলাধুলা",technology:"প্রযুক্তি",entertainment:"বিনোদন"};
 const icons={national:"বাংলাদেশ",international:"বিশ্ব",sports:"খেলা",technology:"টেক",entertainment:"বিনোদন"};
 const all=window.NEWS||[];
 function card(n){return `<article class="news-card"><div class="thumb">${n.image?`<img src="${n.image}" alt="" style="width:100%;height:100%;object-fit:cover">`:icons[n.category]||"NEWS"}</div><div class="cardbody"><span class="category">${labels[n.category]||"সংবাদ"}</span><h3><a href="${n.url||'#'}" style="color:inherit;text-decoration:none">${n.title}</a></h3><p>${n.summary||""}</p><div class="meta">${n.date||""} · ${n.source||"NOOR NEWS 24"}</div></div></article>`}
 function render(id,items){const el=document.getElementById(id);if(el)el.innerHTML=items.length?items.map(card).join(""):"<p>এখনো কোনো সংবাদ যোগ করা হয়নি।</p>"}
 render("news-grid",all.slice(0,6));
 Object.keys(labels).forEach(c=>render(c+"-grid",all.filter(n=>n.category===c).slice(0,3)));
 const d=new Date();document.getElementById("year").textContent=d.getFullYear();
 document.getElementById("today").textContent=new Intl.DateTimeFormat("bn-BD",{dateStyle:"full"}).format(d);
})();