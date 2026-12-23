// Homepage choreography: hero 3D + intro, the pinned push into the window, folio stack, the 60-steps simulator.
import { PROPERTIES } from "./data.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;

export async function initHome({ reduced }) {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const hero = $("[data-hero]");
  const stage = $("[data-stage]");
  const playIntro = html.getAttribute("data-intro") === "play";

  /* ----- hero search: live count + clean URL ----- */
  const form = $("[data-hero-search]");
  const countEl = $("[data-hero-count]");
  const updateCount = () => {
    const type = new FormData(form).get("type");
    countEl.textContent = PROPERTIES.filter((p) => !type || p.propertyType === type).length;
  };
  form.addEventListener("change", updateCount);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const type = new FormData(form).get("type");
    const url = "/biens/" + (type ? `?type=${encodeURIComponent(type)}` : "");
    const a = document.createElement("a");
    a.href = url;
    document.body.appendChild(a);
    a.click(); // goes through the page-transition handler
    a.remove();
  });

  /* ----- 3D hero ----- */
  let api = null;
  try {
    const m = await import("./hero3d.js");
    api = m.mount($("[data-hero3d]"), { reduced, intro: playIntro });
    requestAnimationFrame(() => hero.setAttribute("data-ready", ""));
    const io = new IntersectionObserver(([en]) => api.setActive(en.isIntersecting));
    io.observe(stage);
  } catch (err) {
    console.warn("Hero 3D indisponible", err);
  }

  /* ----- intro: type arrives once the mark has built itself ----- */
  if (gsap && playIntro && !reduced) {
    const fonts = Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1200))]);
    await fonts;
    const lines = $$(".hero__title .line > span");
    gsap.set(lines, { y: 0, yPercent: 105 });
    const tl = gsap.timeline({
      delay: 1.5,
      onComplete: () => {
        try { sessionStorage.setItem("lc-intro", "1"); } catch {}
        html.removeAttribute("data-intro");
        gsap.set(lines, { clearProps: "transform" });
        gsap.set("[data-hero-in]", { clearProps: "opacity,clipPath" });
      },
    });
    tl.to(lines, { yPercent: 0, duration: 1.1, ease: "power4.inOut", stagger: 0.12 })
      .fromTo(".hero__corner--br", { opacity: 0 }, { opacity: 1, duration: 0.01 }, 0)
      .fromTo(".hero__sub", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0.6)
      .fromTo(".hero__corner--tr", { opacity: 0, clipPath: "inset(0% 0% 100% 100%)" }, { opacity: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power4.inOut" }, 0.3)
      .fromTo("[data-hero-search]", { opacity: 0, clipPath: "inset(0% 100% 100% 0%)" }, { opacity: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power4.inOut" }, 0.5);
  } else {
    html.removeAttribute("data-intro");
  }

  /* ----- first-scroll set-piece: push into the window, the panes become the entrances ----- */
  if (gsap && ScrollTrigger && !reduced) {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px) and (min-height: 560px)", () => {
      stage.setAttribute("data-pinned", "");
      const fen = $("[data-fenetre]");
      const panes = $$("[data-pane]", fen);
      const copy = $("[data-hero-copy]", hero);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stage, start: "top top", end: "+=160%", pin: true, scrub: 0.6, anticipatePin: 1,
          onUpdate: (self) => api?.setProgress(self.progress),
        },
      });
      tl.fromTo(copy, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.3, ease: "power2.in", immediateRender: false }, 0)
        .fromTo(fen, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.14, ease: "none" }, 0.72)
        .fromTo(panes, { scale: 1.08, clipPath: "inset(12% 12% 12% 12%)" }, { scale: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 0.2, ease: "power3.out", stagger: 0.02 }, 0.74)
        .to({}, { duration: 0.08 });
      return () => {
        stage.removeAttribute("data-pinned");
        api?.setProgress(0);
        gsap.set([fen, ...panes, copy], { clearProps: "all" });
      };
    });
  }

  /* ----- folio stack: the folio underneath settles back as the next slides over ----- */
  if (gsap && ScrollTrigger && !reduced) {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 861px)", () => {
      const folios = $$("[data-folio]");
      folios.slice(0, -1).forEach((f, i) => {
        gsap.to(f, {
          scale: 0.93, filter: "brightness(.55)", ease: "none",
          scrollTrigger: { trigger: folios[i + 1], start: "top bottom", end: "top top+=120", scrub: true },
        });
      });
    });
  }

  /* ----- the 60 steps simulator ----- */
  const sim = $("[data-sim]");
  if (sim) {
    const fmt = (n) => Math.round(n).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ");
    const inputs = { price: $("[data-sim-price]", sim), down: $("[data-sim-down]", sim), months: $("[data-sim-months]", sim) };
    const out = (k, v) => $$(`[data-out="${k}"]`, sim).forEach((o) => (o.textContent = v));
    const paint = (input) => {
      const p = ((input.value - input.min) / (input.max - input.min)) * 100;
      input.style.setProperty("--p", p + "%");
    };
    const update = () => {
      const price = +inputs.price.value, down = +inputs.down.value / 100, months = +inputs.months.value;
      const downAmount = price * down;
      const monthly = (price - downAmount) / months;
      out("price", `${fmt(price)} DT`);
      out("down", `${Math.round(down * 100)} %`);
      out("months", `${months} mois`);
      out("downAmount", `${fmt(downAmount)} DT`);
      out("monthly", `${fmt(monthly)} DT`);
      Object.values(inputs).forEach((i) => { paint(i); i.setAttribute("aria-valuetext", $(`[for="${i.id}"]`, sim)?.nextElementSibling?.textContent || i.value); });
      document.dispatchEvent(new CustomEvent("lc:sim", { detail: { price, down, months, monthly } }));
    };
    Object.values(inputs).forEach((i) => i.addEventListener("input", update));
    update();
    // the scene may mount after the first update
    document.addEventListener("lc:marches-ready", update);
  }
}
