// Le Coin Immobilier — core behaviour. GSAP, ScrollTrigger and Lenis are loaded as deferred globals before this module.
const html = document.documentElement;
const page = html.dataset.page;
const reduced = html.dataset.motion === "reduced";
const fine = window.matchMedia("(pointer: fine)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const gsap = window.gsap;
const drawer = document.querySelector("[data-drawer]");
const menuBtn = document.querySelector("[data-menu]");
const ScrollTrigger = window.ScrollTrigger;
if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduced && fine && window.Lenis && gsap) {
  lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
export const scrollToY = (y) => {
  if (lenis) lenis.scrollTo(y, { duration: 1.6 });
  else window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
};

// In-page anchors go through Lenis so the inertia is never fought.
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"], a[href^="/#"]');
  if (!a || e.defaultPrevented) return;
  const hash = a.getAttribute("href").replace(/^\//, "");
  if (a.getAttribute("href").startsWith("/#") && page !== "home") return; // other page: normal navigation
  const target = hash.length > 1 && document.getElementById(hash.slice(1));
  if (!target) return;
  e.preventDefault();
  closeDrawer();
  const y = target.getBoundingClientRect().top + window.scrollY;
  scrollToY(y);
  history.replaceState(null, "", "#" + target.id);
});

/* ---------- header ---------- */
const hdr = $("[data-hdr]");
let lastY = window.scrollY;
const onScroll = () => {
  const y = window.scrollY;
  const heroH = page === "home" ? window.innerHeight * 0.6 : 40;
  hdr.toggleAttribute("data-scrolled", y > heroH);
  if (!drawer?.hasAttribute("data-open")) hdr.toggleAttribute("data-hidden", y > lastY && y > 300);
  lastY = y;
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// bracket that frames the hovered nav link
const navbar = $("[data-navbar]");
if (navbar) {
  const br = $(".hdr__bracket", navbar);
  const place = (a) => {
    if (!a) { br.style.opacity = "0"; return; }
    br.style.opacity = "1";
    br.style.width = a.offsetWidth + "px";
    br.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const current = () => $("a[aria-current]", navbar);
  $$("a", navbar).forEach((a) => {
    a.addEventListener("mouseenter", () => place(a));
    a.addEventListener("focus", () => place(a));
  });
  navbar.addEventListener("mouseleave", () => place(current()));
  document.fonts?.ready.then(() => place(current()));
}

// logo → top of the homepage
$$("[data-logo]").forEach((a) =>
  a.addEventListener("click", (e) => {
    closeDrawer();
    if (page !== "home" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(0, { duration: 1.6 });
    else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  })
);

/* ---------- drawer (< 1024 px) ---------- */
function openDrawer() {
  drawer.hidden = false;
  requestAnimationFrame(() => drawer.setAttribute("data-open", ""));
  menuBtn.setAttribute("aria-expanded", "true");
  hdr.removeAttribute("data-hidden");
  lenis?.stop();
  setTimeout(() => $("nav a", drawer)?.focus(), 350);
}
function closeDrawer() {
  if (!drawer?.hasAttribute("data-open")) return;
  drawer.removeAttribute("data-open");
  menuBtn.setAttribute("aria-expanded", "false");
  lenis?.start();
  menuBtn.focus({ preventScroll: true });
}
menuBtn?.addEventListener("click", () => (drawer.hasAttribute("data-open") ? closeDrawer() : openDrawer()));
$("[data-menu-close]")?.addEventListener("click", closeDrawer);
$$("a", drawer).forEach((a) => a.addEventListener("click", closeDrawer));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
window.matchMedia("(min-width: 1024px)").addEventListener("change", (m) => m.matches && closeDrawer());
drawer?.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const f = $$("a, button", drawer);
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
  else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
});

/* ---------- page transition: gold sweep from the top-left corner ---------- */
const sweep = $("[data-sweep]");
if (html.hasAttribute("data-arrive")) {
  try { sessionStorage.removeItem("lc-sweep"); } catch {}
  requestAnimationFrame(() => requestAnimationFrame(() => sweep.setAttribute("data-leave", "")));
  setTimeout(() => html.removeAttribute("data-arrive"), 1100);
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || reduced || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  if (a.target === "_blank" || a.hasAttribute("download")) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  if (url.pathname === location.pathname && (url.hash || url.search === location.search)) return;
  if (url.pathname === location.pathname && page === "biens") return; // explorer handles its own query links
  e.preventDefault();
  try { sessionStorage.setItem("lc-sweep", "1"); } catch {}
  sweep.setAttribute("data-run", "");
  setTimeout(() => (location.href = url.href), 760);
});
window.addEventListener("pageshow", (e) => { if (e.persisted) { sweep.removeAttribute("data-run"); } });

/* ---------- motion signature: corner unfold + masked word rise ---------- */
function splitWords(el) {
  if (el.dataset.splitDone) return;
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute("aria-label", el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="split-w" aria-hidden="true"><span>${w}</span></span>`).join(" ");
  el.dataset.splitDone = "1";
}
if (gsap && !reduced) {
  $$("[data-split]").forEach((el) => {
    splitWords(el);
    gsap.from($$(".split-w > span", el), {
      yPercent: 110, duration: 1, ease: "power4.inOut", stagger: 0.06,
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
    });
  });
  ScrollTrigger.batch("[data-reveal]", {
    start: "top 90%", once: true,
    onEnter: (els) => gsap.from(els, {
      clipPath: "inset(0% 100% 100% 0%)", y: 24, duration: 1, ease: "power4.inOut", stagger: 0.1,
      clearProps: "clipPath,transform",
    }),
  });
}

/* ---------- magnetic buttons ---------- */
if (fine && !reduced && gsap) {
  $$("[data-magnetic]").forEach((b) => {
    const xTo = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" });
    const yTo = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    b.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

/* ---------- corner cursor ---------- */
if (fine && !reduced && gsap) {
  const c = $("[data-cursor-el]");
  const lab = $(".cursor__label", c);
  html.setAttribute("data-cursor-on", "");
  const xTo = gsap.quickTo(c, "x", { duration: 0.35, ease: "power3.out" });
  const yTo = gsap.quickTo(c, "y", { duration: 0.35, ease: "power3.out" });
  const update = (e) => {
    c.style.opacity = "1";
    xTo(e.clientX); yTo(e.clientY);
    const t = e.target.closest?.("[data-cursor]");
    if (t) { lab.textContent = t.dataset.cursor; c.setAttribute("data-label", ""); }
    else c.removeAttribute("data-label");
    c.toggleAttribute("data-hover", !t && !!e.target.closest?.("a, button, [role=option], label"));
  };
  window.addEventListener("pointermove", update, { passive: true });
  window.addEventListener("pointerover", update, { passive: true });
  document.addEventListener("pointerleave", () => (c.style.opacity = "0"));
  document.addEventListener("pointerenter", () => (c.style.opacity = "1"));
}

/* ---------- mail forms (demo: nothing is sent without the visitor) ---------- */
$$("[data-mailform]").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    $$("[required]", form).forEach((f) => {
      const bad = !f.value.trim();
      f.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad && ok) { f.focus(); ok = false; }
    });
    if (!ok) { $("[data-form-status]", form).textContent = "Merci de remplir les champs indiqués."; return; }
    const lines = [];
    new FormData(form).forEach((v, k) => { if (String(v).trim()) lines.push(`${k.charAt(0).toUpperCase() + k.slice(1)} : ${v}`); });
    const subject = `${form.dataset.subject} — site Le Coin Immobilier`;
    location.href = `mailto:contact@lecoinimmobilier.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    $("[data-form-status]", form).textContent = "Votre messagerie s’ouvre avec le message prêt. Envoyez-le depuis votre messagerie pour qu’il parte.";
  });
});

/* ---------- lazy maps ---------- */
const maps = $$("[data-map]");
if (maps.length) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      import("./map.js").then((m) => m.mountMap(en.target));
    });
  }, { rootMargin: "300px" });
  maps.forEach((m) => io.observe(m));
}

/* ---------- 3D scenes: load when close, pause when away ---------- */
function lazyScene(el, loader) {
  if (!el) return;
  let api = null;
  const io = new IntersectionObserver(async (entries) => {
    for (const en of entries) {
      if (en.isIntersecting && !api) {
        api = "loading";
        try { api = (await loader()).mount(el, { reduced }); } catch (err) { console.warn("3D indisponible", err); api = null; }
      }
      if (api && api !== "loading") api.setActive(en.isIntersecting);
    }
  }, { rootMargin: "200px 0px" });
  io.observe(el);
}

/* ---------- page modules ---------- */
if (page === "home") {
  import("./home.js").then((m) => m.initHome({ reduced, fine, lenis, scrollToY }));
  lazyScene($("[data-cap3d]"), () => import("./cap3d.js"));
  lazyScene($("[data-marches3d]"), () => import("./marches3d.js"));
}
if (page === "biens") import("./explorer.js").then((m) => m.initExplorer({ scrollToY }));
if (page === "detail") import("./detail.js").then((m) => m.initDetail({ lenis }));

window.addEventListener("load", () => ScrollTrigger?.refresh());
