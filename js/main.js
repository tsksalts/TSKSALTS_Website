/* Builds the page from products.js – normally you don't need to edit this file. */
const c = SITE.contact;
const wa = (msg) => `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(msg)}`;
const $ = (id) => document.getElementById(id);

$("heroTitle").textContent = SITE.hero.title;
$("heroText").textContent = SITE.hero.text;
["navWa","heroWa","waFloat"].forEach(id => $(id).href = wa("Hello TSK SALTS, I'd like to know your prices."));
$("year").textContent = "© " + new Date().getFullYear();

const placeholder = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><rect width="200" height="150" fill="#eaf3ff"/><g fill="none" stroke="#0a63d6" stroke-width="3"><path d="M100 40l30 17v34l-30 17-30-17V57z"/><path d="M70 57l30 17 30-17M100 74v34"/></g></svg>');

/* ===== ORDER BUILDER ===== */
const ORD = Object.assign({ minTons: 10, maxTons: 35, step: 0.5 }, SITE.order || {});
const cart = {};
const fmt = n => String(Math.round(n * 100) / 100);
const approx = (p, t) => p.kg ? `≈ ${Math.round(t * 1000 / p.kg).toLocaleString("en-IN")} ${p.category === "moodai" ? "bags" : "packets"}` : "";
$("rng").textContent = `${ORD.minTons}–${ORD.maxTons} tons`;
$("lmin").textContent = ORD.minTons + "t"; $("lmax").textContent = ORD.maxTons + "t";

function qtyUI(i, p) {
  const it = cart[i] || { t: 0, g: p.grades[0] || "" };
  return `<div class="qty" data-i="${i}">
    ${p.grades.length ? `<select class="grade" aria-label="Grade">${p.grades.map(g => `<option${g === it.g ? " selected" : ""}>${g}</option>`).join("")}</select>` : ""}
    <div class="stepper"><button type="button" data-a="-" aria-label="Less">−</button><input type="number" min="0" step="${ORD.step}" value="${it.t || ""}" placeholder="0" aria-label="Tons"><span>tons</span><button type="button" data-a="+" aria-label="More">+</button></div>
    <small class="eq">${it.t ? approx(p, it.t) : ""}</small></div>`;
}
function setQty(i, t, q, typing) {
  const p = PRODUCTS[i];
  cart[i] = cart[i] || { t: 0, g: q.querySelector(".grade") ? q.querySelector(".grade").value : "" };
  cart[i].t = t;
  if (!typing) q.querySelector("input").value = t || "";
  q.querySelector(".eq").textContent = t ? approx(p, t) : "";
  update();
}
$("grid").addEventListener("click", e => {
  const b = e.target.closest("button[data-a]"); if (!b) return;
  const q = b.closest(".qty"), i = +q.dataset.i, cur = (cart[i] && cart[i].t) || 0;
  setQty(i, b.dataset.a === "+" ? cur + ORD.step : Math.max(0, cur - ORD.step), q);
});
$("grid").addEventListener("input", e => {
  if (e.target.type === "number") { const q = e.target.closest(".qty"); setQty(+q.dataset.i, Math.max(0, parseFloat(e.target.value) || 0), q, true); }
});
$("grid").addEventListener("change", e => {
  if (e.target.classList.contains("grade")) { const i = +e.target.closest(".qty").dataset.i; (cart[i] = cart[i] || { t: 0 }).g = e.target.value; update(); }
});
$("lines").addEventListener("click", e => {
  const b = e.target.closest("[data-rm]"); if (!b) return;
  cart[b.dataset.rm].t = 0;
  document.querySelectorAll(`.qty[data-i="${b.dataset.rm}"]`).forEach(q => { q.querySelector("input").value = ""; q.querySelector(".eq").textContent = ""; });
  update();
});
$("clear").onclick = () => { Object.keys(cart).forEach(k => delete cart[k]); document.querySelectorAll(".qty").forEach(q => { q.querySelector("input").value = ""; q.querySelector(".eq").textContent = ""; }); update(); };

function items() { return Object.entries(cart).filter(([, v]) => v.t > 0); }
function buildMsg(withDetails) {
  const it = items(), total = it.reduce((a, [, v]) => a + v.t, 0);
  const lines = it.map(([i, v]) => { const p = PRODUCTS[i];
    return `• ${p.name} ${p.size} (${p.pack})${v.g ? " – " + v.g : ""}: ${fmt(v.t)} ton${v.t === 1 ? "" : "s"}${p.kg ? " (" + approx(p, v.t) + ")" : ""}`; });
  let m = "Hello TSK SALTS, I would like a quote for:\n\n" + (lines.join("\n") || "(products not selected yet)") + `\n\nTotal: ${fmt(total)} tons`;
  if (withDetails) {
    const f = [["Name", "fName"], ["Phone", "fPhone"], ["Shop/Company", "fShop"], ["Location", "fLoc"], ["Message", "fNote"]]
      .map(([l, id]) => $(id).value.trim() && `${l}: ${$(id).value.trim()}`).filter(Boolean);
    if (f.length) m += "\n\nMy details:\n" + f.join("\n");
  }
  return m;
}
function update() {
  const it = items(), total = it.reduce((a, [, v]) => a + v.t, 0);
  $("lines").innerHTML = it.map(([i, v]) => `<li><span><b>${PRODUCTS[i].name} ${PRODUCTS[i].size}</b><small>${v.g ? v.g + " · " : ""}${fmt(v.t)} t</small></span><button type="button" data-rm="${i}" aria-label="Remove">×</button></li>`).join("");
  $("empty").hidden = it.length > 0;
  $("totalT").textContent = fmt(total);
  $("lfill").style.width = Math.min(100, total / ORD.maxTons * 100) + "%";
  $("lmsg").textContent = !total ? "" : total < ORD.minTons ? `Usual orders are ${ORD.minTons}–${ORD.maxTons} tons. You can add ${fmt(ORD.minTons - total)} more, or send as is.`
    : total <= ORD.maxTons ? "This is within our usual order range." : `Above ${ORD.maxTons} tons – we will plan it in parts.`;
  $("sendOrder").href = wa(buildMsg(false)); $("sendAll").href = wa(buildMsg(true));
  $("sendOrder").classList.toggle("off", !it.length);
  $("barM").textContent = `🛒 ${fmt(total)} tons – review & send`; $("barM").classList.toggle("show", total > 0);
}
["fName", "fPhone", "fShop", "fLoc", "fNote"].forEach(id => $(id).addEventListener("input", update));
$("geo").onclick = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(
  p => { $("fLoc").value = ($("fLoc").value ? $("fLoc").value + " – " : "") + `https://maps.google.com/?q=${p.coords.latitude},${p.coords.longitude}`; update(); },
  () => alert("Could not get your location. Please type it instead.")) : alert("Location is not supported. Please type it.");

function render(cat) {
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", t.dataset.id === cat));
  $("grid").innerHTML = "";
  PRODUCTS.forEach((p, idx) => { if (p.category !== cat) return;
    const el = document.createElement("article");
    el.className = "card";
    el.innerHTML = `
      <div class="img"><img src="${p.image}" alt="${p.name} ${p.size}" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}'"></div>
      <div class="body">
        <span class="size">${p.size}</span>
        <h3>${p.name}</h3>
        <p class="pack">${p.pack}</p>
        <div class="chips">${p.grades.map(g => `<span>${g}</span>`).join("")}</div>
        ${qtyUI(idx,p)}
      </div>`;
    $("grid").appendChild(el);
  });
}

CATEGORIES.forEach((cat, i) => {
  const b = document.createElement("button");
  b.className = "tab"; b.dataset.id = cat.id; b.role = "tab";
  b.textContent = `${cat.name} (${PRODUCTS.filter(p => p.category === cat.id).length})`;
  b.onclick = () => render(cat.id);
  $("tabs").appendChild(b);
});
render(CATEGORIES[0].id);
update();

$("gradeRow").innerHTML = SITE.grades.map(g => `<div class="grade"><h3>${g.name}</h3><p>${g.text}</p></div>`).join("");

$("contactLinks").innerHTML = [
  ["WhatsApp", wa("Hello TSK SALTS")], ["Call " + c.phone, "tel:" + c.phone.replace(/\s/g,"")],
  [c.email, "mailto:" + c.email], ["Instagram", c.instagram], ["YouTube", c.youtube],
  ["Facebook", c.facebook], ["X (Twitter)", c.x]
].map(([t, h]) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`).join("");

/* ===== SALT ANIMATIONS ===== */
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 1. Falling salt grains + sprinkle on mouse/tap */
(() => {
  const cv = $("salt"), ctx = cv.getContext("2d"), hero = $("top");
  let W, H, grains = [];
  const size = () => { W = cv.width = hero.offsetWidth; H = cv.height = hero.offsetHeight; };
  size(); addEventListener("resize", size);
  const add = (x, y, burst) => grains.push({
    x, y, s: 2 + Math.random() * 4, r: Math.random() * 6,
    vx: burst ? (Math.random() - .5) * 6 : (Math.random() - .5) * .4,
    vy: burst ? -Math.random() * 5 : .5 + Math.random() * 1.2,
    vr: (Math.random() - .5) * .1, life: 1
  });
  const N = innerWidth < 700 ? 28 : 60;
  for (let i = 0; i < N; i++) add(Math.random() * W, Math.random() * H);
  const pos = e => { const b = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [t.clientX - b.left, t.clientY - b.top]; };
  hero.addEventListener("mousemove", e => { const [x, y] = pos(e); for (let i = 0; i < 2; i++) add(x, y, true); });
  hero.addEventListener("pointerdown", e => { const [x, y] = pos(e); for (let i = 0; i < 40; i++) add(x, y, true); });
  function tick() {
    ctx.clearRect(0, 0, W, H);
    if (grains.length < N) add(Math.random() * W, -10);
    grains = grains.filter(g => g.life > 0 && g.y < H + 20);
    for (const g of grains) {
      g.vy += .08; g.vx *= .98; g.x += g.vx; g.y += Math.min(g.vy, 3); g.r += g.vr;
      if (grains.length > 250) g.life -= .02;
      ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.r); ctx.globalAlpha = g.life;
      ctx.fillStyle = "rgba(0,119,255,.25)"; ctx.strokeStyle = "rgba(0,119,255,.6)";
      ctx.fillRect(-g.s / 2, -g.s / 2, g.s, g.s); ctx.strokeRect(-g.s / 2, -g.s / 2, g.s, g.s);
      ctx.restore();
    }
    requestAnimationFrame(tick);
  }
  if (!still) tick();
})();

/* 2. 3D salt crystal – spins on its own, drag to turn it */
(() => {
  const cube = $("cube"), scene = cube.parentElement;
  let rx = -20, ry = 30, drag = null;
  scene.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY]; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener("pointermove", e => { if (!drag) return; ry += (e.clientX - drag[0]) * .5; rx -= (e.clientY - drag[1]) * .5; drag = [e.clientX, e.clientY]; });
  scene.addEventListener("pointerup", () => drag = null);
  (function spin() { if (!drag && !still) { ry += .3; rx += .1; }
    cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; requestAnimationFrame(spin); })();
})();

/* 3. Cards pour in when a tab is clicked, and tilt with a shine under the mouse */
const _render = render;
render = cat => { _render(cat);
  document.querySelectorAll(".card").forEach((c, i) => {
    if (!still) { c.style.animationDelay = i * 70 + "ms"; c.classList.add("pour"); }
  });
};
document.querySelectorAll(".tab").forEach(t => t.onclick = () => render(t.dataset.id));
render(CATEGORIES[0].id);

/* 4. "Sea to packet" line fills as you scroll */
addEventListener("scroll", () => {
  const b = $("steps").getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .8 - b.top) / (b.height + innerHeight * .3)));
  $("fill").style.width = p * 100 + "%";
  document.querySelectorAll(".step").forEach((s, i) => s.classList.toggle("on", p >= i / 4 + .05));
}, { passive: true });
dispatchEvent(new Event("scroll"));

/* ===== TOP BAR, STATS, MOBILE MENU ===== */
$("topInfo").innerHTML = `<a href="tel:${c.phone.replace(/\s/g, "")}">📞 ${c.phone}</a><a href="mailto:${c.email}">✉️ ${c.email}</a>`;
$("topNote").textContent = `Bulk orders: ${ORD.minTons}–${ORD.maxTons} tons`;
$("stats").innerHTML = [
  [`${ORD.minTons}–${ORD.maxTons}t`, "Usual order size"],
  [SITE.grades.length, "Quality grades"],
  [PRODUCTS.length, "Products to choose from"],
  ["1 tap", "Order on WhatsApp"]
].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join("");
const menu = $("menu"), navEl = document.querySelector(".nav nav");
menu.onclick = () => menu.setAttribute("aria-expanded", navEl.classList.toggle("open"));
navEl.addEventListener("click", e => { if (e.target.tagName === "A") { navEl.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); } });
