// Listing detail: immersive gallery (keyboard + swipe) and the agency's other listings.
import { PROPERTIES } from "./data.js";
import { cardHTML } from "./cards.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function initDetail({ lenis }) {
  const grid = $("[data-folio-grid]");
  if (grid) grid.innerHTML = PROPERTIES.filter((p) => p.slug !== grid.dataset.exclude).map(cardHTML).join("");

  const dataEl = $("#gallery-data");
  const lb = $("[data-lightbox]");
  if (!dataEl || !lb) return;
  const images = JSON.parse(dataEl.textContent);
  if (!images.length) return;
  const img = $("[data-lb-img]", lb), cap = $("[data-lb-cap]", lb);
  let i = 0, opener = null;

  const show = (n) => {
    i = (n + images.length) % images.length;
    img.src = images[i].src;
    img.alt = images[i].alt;
    cap.textContent = `${images[i].alt} — ${i + 1} / ${images.length}`;
    window.gsap?.fromTo(img, { clipPath: "inset(0% 100% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "power4.inOut" });
  };
  const open = (n, from) => {
    opener = from;
    lb.hidden = false;
    lenis?.stop();
    document.body.style.overflow = "hidden";
    show(n);
    $("[data-lb-close]", lb).focus();
  };
  const close = () => {
    lb.hidden = true;
    lenis?.start();
    document.body.style.overflow = "";
    opener?.focus();
  };
  $$("[data-gal-open]").forEach((b) => b.addEventListener("click", () => open(+b.dataset.galOpen, b)));
  $("[data-lb-close]", lb).addEventListener("click", close);
  $("[data-lb-prev]", lb).addEventListener("click", () => show(i - 1));
  $("[data-lb-next]", lb).addEventListener("click", () => show(i + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(i - 1);
    if (e.key === "ArrowRight") show(i + 1);
    if (e.key === "Tab") {
      const f = $$("button", lb);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });
  let sx = 0;
  lb.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
  });
}
