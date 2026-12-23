// /biens/ — one listing page, every filter, the sort and the page in the URL
import { PROPERTIES, AREAS, TYPE_LABELS, usageLabel } from "./data.js";
import { cardHTML } from "./cards.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PER_PAGE = 12;
const DEFAULTS = { transaction: "", type: "", quartier: "", surface_min: "", tri: "recent", page: 1 };
const SORTS = { recent: "Plus récents", "surface-desc": "Surface décroissante", "surface-asc": "Surface croissante" };
const SURFACES = { "": "Toutes surfaces", 100: "100 m² et plus", 200: "200 m² et plus" };

export function parseQuery(search) {
  const q = new URLSearchParams(search);
  const s = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) if (q.has(k)) s[k] = q.get(k);
  s.page = Math.max(1, parseInt(s.page, 10) || 1);
  if (!SORTS[s.tri]) s.tri = "recent";
  return s;
}
export function buildQuery(s) {
  const q = new URLSearchParams();
  for (const k of Object.keys(DEFAULTS)) if (s[k] !== "" && String(s[k]) !== String(DEFAULTS[k])) q.set(k, s[k]);
  const str = q.toString();
  return str ? `?${str}` : "";
}

const match = (p, s, skip) =>
  (skip === "transaction" || !s.transaction || p.usage === s.transaction) &&
  (skip === "type" || !s.type || p.propertyType === s.type) &&
  (skip === "quartier" || !s.quartier || p.area === s.quartier) &&
  (skip === "surface_min" || !s.surface_min || (p.surface || 0) >= +s.surface_min);

function filtered(s) {
  const list = PROPERTIES.filter((p) => match(p, s));
  if (s.tri === "surface-desc") list.sort((a, b) => (b.surface || 0) - (a.surface || 0));
  if (s.tri === "surface-asc") list.sort((a, b) => (a.surface || 0) - (b.surface || 0));
  return list;
}

/* ---------- custom select (WAI-ARIA select-only combobox) ---------- */
function makeSelect(host, { onChange }) {
  const id = "sel-" + host.dataset.select;
  host.innerHTML = `<button type="button" class="select__btn" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}" aria-labelledby="${host.dataset.labelledby} ${id}-v"><span id="${id}-v"></span><i aria-hidden="true"></i></button><ul class="select__list" role="listbox" id="${id}" tabindex="-1" aria-labelledby="${host.dataset.labelledby}"></ul>`;
  const btn = $("button", host), list = $("ul", host), val = $(`#${id}-v`, host);
  let options = [], value = "", active = -1;
  const open = () => {
    host.setAttribute("data-open", "");
    btn.setAttribute("aria-expanded", "true");
    active = Math.max(0, options.findIndex((o) => o.value === value));
    paintActive();
  };
  const close = () => { host.removeAttribute("data-open"); btn.setAttribute("aria-expanded", "false"); btn.removeAttribute("aria-activedescendant"); };
  const paintActive = () => {
    $$("li", list).forEach((li, i) => li.toggleAttribute("data-active", i === active));
    const li = $$("li", list)[active];
    if (li) { btn.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
  };
  const choose = (i) => { const o = options[i]; if (!o) return; close(); if (o.value !== value) onChange(o.value); btn.focus(); };
  btn.addEventListener("click", () => (host.hasAttribute("data-open") ? close() : open()));
  btn.addEventListener("keydown", (e) => {
    const isOpen = host.hasAttribute("data-open");
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      if (!isOpen) return open();
      if (e.key === "ArrowDown") active = Math.min(options.length - 1, active + 1);
      if (e.key === "ArrowUp") active = Math.max(0, active - 1);
      if (e.key === "Home") active = 0;
      if (e.key === "End") active = options.length - 1;
      paintActive();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      isOpen ? choose(active) : open();
    } else if (e.key === "Escape" && isOpen) { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab" && isOpen) close();
  });
  list.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) choose(+li.dataset.i); });
  document.addEventListener("pointerdown", (e) => { if (!host.contains(e.target)) close(); });
  return {
    set(opts, v) {
      options = opts; value = v;
      list.innerHTML = opts.map((o, i) => `<li role="option" id="${id}-${i}" data-i="${i}" aria-selected="${o.value === v}">${o.label}${o.n != null ? `<span class="n">${o.n}</span>` : ""}</li>`).join("");
      val.textContent = (opts.find((o) => o.value === v) || opts[0]).label;
    },
  };
}

export function initExplorer({ scrollToY }) {
  const root = $("[data-explorer]");
  const results = $("[data-results]", root);
  const countEl = $("[data-count]", root);
  const pager = $("[data-pager]", root);
  const empty = $("[data-empty]", root);
  const reset = $("[data-reset]", root);
  const typeGroup = $('[data-filter="type"]', root);
  const gsap = window.gsap;
  let state = parseQuery(location.search);
  let firstPaint = true;

  const set = (patch, { push = false } = {}) => {
    const next = { ...state, ...patch };
    if (!("page" in patch)) next.page = 1;
    state = next;
    const url = location.pathname + buildQuery(state);
    push ? history.pushState(null, "", url) : history.replaceState(null, "", url);
    render();
  };

  const selects = {
    quartier: makeSelect($('[data-select="quartier"]', root), { onChange: (v) => set({ quartier: v }) }),
    surface_min: makeSelect($('[data-select="surface_min"]', root), { onChange: (v) => set({ surface_min: v }) }),
    tri: makeSelect($('[data-select="tri"]', root), { onChange: (v) => set({ tri: v }) }),
  };

  typeGroup.addEventListener("change", (e) => set({ type: e.target.value }));
  reset.addEventListener("click", () => set({ ...DEFAULTS }));
  window.addEventListener("popstate", () => { state = parseQuery(location.search); render(); });
  pager.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-page]");
    if (!a) return;
    e.preventDefault();
    set({ page: +a.dataset.page }, { push: true });
    scrollToY(root.getBoundingClientRect().top + window.scrollY - 40);
  });

  function render() {
    // type chips (empty options hidden)
    const typeCounts = (k) => PROPERTIES.filter((p) => match(p, state, "type") && (!k || p.propertyType === k)).length;
    const types = ["", ...Object.keys(TYPE_LABELS)].filter((k) => !k || typeCounts(k) > 0 || state.type === k);
    typeGroup.innerHTML = types.map((k) => `<label><input type="radio" name="type" value="${k}"${state.type === k ? " checked" : ""}><span>${k ? TYPE_LABELS[k] : "Tous"} <small>(${typeCounts(k)})</small></span></label>`).join("");

    const areaCount = (a) => PROPERTIES.filter((p) => match(p, state, "quartier") && (!a || p.area === a)).length;
    selects.quartier.set([{ value: "", label: "Tous les secteurs", n: areaCount("") }, ...Object.keys(AREAS).filter((a) => areaCount(a) > 0 || state.quartier === a).map((a) => ({ value: a, label: a, n: areaCount(a) }))], state.quartier);
    const surfCount = (v) => PROPERTIES.filter((p) => match(p, state, "surface_min") && (!v || (p.surface || 0) >= +v)).length;
    selects.surface_min.set(Object.entries(SURFACES).map(([v, l]) => ({ value: v, label: l, n: surfCount(v) })), String(state.surface_min));
    selects.tri.set(Object.entries(SORTS).map(([v, l]) => ({ value: v, label: l })), state.tri);

    const list = filtered(state);
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    if (state.page > pages) state.page = pages;
    const slice = list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE);
    const what = state.transaction ? usageLabel(state.transaction).toLowerCase() : "à vendre";
    countEl.dataset.total = list.length;
    countEl.textContent = list.length
      ? `${list.length} ${list.length > 1 ? "biens" : "bien"} ${what}${pages > 1 ? ` · page ${state.page} sur ${pages}` : ""}`
      : "Aucun bien pour ces critères";
    if (!firstPaint || buildQuery(state)) {
      results.innerHTML = slice.map(cardHTML).join("");
      if (gsap && document.documentElement.dataset.motion !== "reduced") {
        gsap.from($$("[data-card]", results), { clipPath: "inset(0% 100% 100% 0%)", y: 20, duration: 0.9, ease: "power4.inOut", stagger: 0.08, clearProps: "clipPath,transform" });
      }
    }
    firstPaint = false;
    empty.hidden = list.length > 0;
    reset.hidden = !buildQuery({ ...state, page: 1, tri: "recent" });

    // pagination with real links
    if (pages <= 1) { pager.innerHTML = ""; return; }
    const link = (n, label = n, extra = "") => `<a href="${location.pathname}${buildQuery({ ...state, page: n })}" data-page="${n}"${n === state.page ? ' aria-current="page"' : ""}${extra}>${label}</a>`;
    const nums = [];
    for (let n = 1; n <= pages; n++) {
      if (n === 1 || n === pages || Math.abs(n - state.page) <= 1) nums.push(link(n));
      else if (nums.at(-1) !== "<span>…</span>") nums.push("<span>…</span>");
    }
    pager.innerHTML = (state.page > 1 ? link(state.page - 1, "‹", ' aria-label="Page précédente"') : "") + nums.join("") + (state.page < pages ? link(state.page + 1, "›", ' aria-label="Page suivante"') : "");
  }
  render();
}
