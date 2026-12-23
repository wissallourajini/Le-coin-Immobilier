// Tiny static build: wraps src/pages/*.html in the shared layout and generates one page per listing.
// No dependencies. Run: node scripts/build.mjs
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = root; // the repository root is the website
const data = await import(pathToFileURL(join(site, "assets/js/data.js")).href);
const { AGENCY, PROPERTIES, fmtSurface, fmtPrice, typeLabel, usageLabel } = data;
const { folioHTML, cardHTML } = await import(pathToFileURL(join(site, "assets/js/cards.js")).href);

const VERSION = Date.now().toString(36);
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const MARK = (cls = "mark") => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  <path class="mark__gold" d="M0 0H100V21H91V8.6H9V91.4H21.6V100H0Z"/>
  <path class="mark__frame" fill-rule="evenodd" d="M24.8 25.3H100V100H24.8ZM31.7 32.2V93.1H93.1V32.2Z"/>
  <g class="mark__win"><rect x="64.4" y="44.7" width="7.3" height="7.3"/><rect x="74.3" y="44.7" width="7.3" height="7.3"/><rect x="64.4" y="54.6" width="7.3" height="7.3"/><rect x="74.3" y="54.6" width="7.3" height="7.3"/></g>
</svg>`;

const NAV = [
  { href: "/biens/", key: "biens", label: "Nos biens" },
  { href: "/#cap", key: "kelibia", label: "Kélibia" },
  { href: "/#marches", key: "marches", label: "Facilités 5 ans" },
  { href: "/confier/", key: "confier", label: "Confier un bien" },
  { href: "/agence/", key: "agence", label: "L’agence" },
  { href: "/contact/", key: "contact", label: "Contact" },
];

const header = (page) => `
<a class="skip" href="#contenu">Aller au contenu</a>
<header class="hdr" data-hdr>
  <a class="hdr__logo" href="/" data-logo aria-label="${AGENCY.name} — retour en haut de l’accueil">
    ${MARK()}
    <span class="wordmark"><span>LE COIN</span><span>IMMOBILIER</span></span>
  </a>
  <nav class="hdr__nav" aria-label="Navigation principale" data-navbar>
    ${NAV.map((n) => `<a href="${n.href}" data-nav="${n.key}"${n.key === page ? ' aria-current="page"' : ""}>${n.label}</a>`).join("\n    ")}
    <span class="hdr__bracket" aria-hidden="true"></span>
  </nav>
  <a class="hdr__phone" href="${AGENCY.phones[0].href}"><span class="dot" aria-hidden="true"></span>${AGENCY.phones[0].label}</a>
  <button class="hdr__menu" type="button" aria-expanded="false" aria-controls="drawer" data-menu><span>Menu</span><i aria-hidden="true"></i></button>
</header>
<div class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="Menu" data-drawer hidden>
  <div class="drawer__inner">
    <nav aria-label="Menu mobile">
      ${NAV.map((n, i) => `<a href="${n.href}" style="--i:${i}"><span class="num">0${i + 1}</span>${n.label}</a>`).join("\n      ")}
    </nav>
    <div class="drawer__foot">
      <p class="ar" lang="ar" dir="rtl">${AGENCY.motto}</p>
      ${AGENCY.phones.map((p) => `<a href="${p.href}">${p.label}</a>`).join("")}
      <a href="mailto:${AGENCY.email}">${AGENCY.email}</a>
    </div>
    <button class="drawer__close" type="button" data-menu-close>Fermer</button>
  </div>
</div>`;

const footer = () => `
<footer class="ftr">
  <div class="ftr__top">
    <a class="ftr__brand" href="/" data-logo aria-label="${AGENCY.name} — retour en haut de l’accueil">${MARK("mark mark--xl")}</a>
    <div class="ftr__motto">
      <p class="ar" lang="ar" dir="rtl">${AGENCY.motto}</p>
      <p class="fr">${AGENCY.mottoFr}</p>
    </div>
  </div>
  <div class="ftr__grid">
    <div><h2>Agence</h2><p>${AGENCY.address}</p></div>
    <div><h2>Appeler</h2>${AGENCY.phones.map((p) => `<p><a class="lnk" href="${p.href}">${p.label}</a></p>`).join("")}</div>
    <div><h2>Écrire</h2><p><a class="lnk" href="mailto:${AGENCY.email}">${AGENCY.email}</a></p></div>
    <div><h2>Suivre</h2><p><a class="lnk" href="${AGENCY.facebook}" target="_blank" rel="noopener noreferrer">Facebook</a></p><p><a class="lnk" href="${AGENCY.instagram}" target="_blank" rel="noopener noreferrer">Instagram</a></p></div>
    <div><h2>Parcourir</h2>${NAV.map((n) => `<p><a class="lnk" href="${n.href}">${n.label}</a></p>`).join("")}</div>
  </div>
  <div class="ftr__bar">
    <p>© ${new Date().getFullYear()} ${AGENCY.fullName}. Démonstration — maquette non officielle, informations issues de la page publique de l’agence.</p>
    <p class="orion">Made with <span class="heart" aria-hidden="true">♥</span> by <a href="https://orioncrm.fr" target="_blank" rel="noopener noreferrer" aria-label="ORION — s’ouvre dans un nouvel onglet">ORION</a></p>
  </div>
</footer>
<div class="sweep" aria-hidden="true" data-sweep><i></i><i></i></div>
<div class="cursor" aria-hidden="true" data-cursor-el><span class="cursor__l"></span><span class="cursor__label"></span></div>`;

const layout = ({ title, description, page, body, canonical = "/", extraHead = "" }) => `<!DOCTYPE html>
<html lang="fr" data-page="${page}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#040227">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:locale" content="fr_TN">
<link rel="canonical" href="${canonical}">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<script>
(function(){var d=document.documentElement;d.setAttribute('data-js','');
var r=window.matchMedia('(prefers-reduced-motion: reduce)').matches;d.setAttribute('data-motion',r?'reduced':'full');
try{if(!r&&d.dataset.page==='home'&&!sessionStorage.getItem('lc-intro'))d.setAttribute('data-intro','play');
if(sessionStorage.getItem('lc-sweep')==='1'&&!r)d.setAttribute('data-arrive','');}catch(e){}
setTimeout(function(){d.setAttribute('data-failsafe','')},6000);})();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Albert+Sans:wght@300;400;500;600&family=Aref+Ruqaa:wght@400;700&family=Marcellus&family=Montserrat:wght@500;600&display=swap">
<link rel="stylesheet" href="/assets/css/site.css?v=${VERSION}">
<script type="importmap">{"imports":{"three":"/assets/vendor/three/three.module.min.js","three/addons/":"/assets/vendor/three/addons/"}}</script>
${page === "home" ? '<link rel="modulepreload" href="/assets/vendor/three/three.module.min.js">' : ""}
${extraHead}
<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  name: AGENCY.fullName,
  email: AGENCY.email,
  telephone: AGENCY.phones.map((p) => p.href.replace("tel:", "")),
  address: { "@type": "PostalAddress", streetAddress: "Rue de l'Environnement", addressLocality: "Kélibia", addressRegion: "Nabeul", addressCountry: "TN" },
  sameAs: [AGENCY.facebook, AGENCY.instagram],
})}</script>
</head>
<body>
${header(page)}
<main id="contenu" tabindex="-1">
${body}
</main>
${footer()}
<script src="/assets/vendor/gsap.min.js" defer></script>
<script src="/assets/vendor/ScrollTrigger.min.js" defer></script>
<script src="/assets/vendor/lenis.min.js" defer></script>
<script type="module" src="/assets/js/main.js?v=${VERSION}"></script>
</body>
</html>
`;

// ---------- listing detail page ----------
const detailBody = (p) => {
  const others = PROPERTIES.filter((o) => o.slug !== p.slug);
  const specs = [
    ["Type", typeLabel(p.propertyType)],
    ["Transaction", usageLabel(p.usage)],
    ["Secteur", p.area],
    p.surface && ["Surface", fmtSurface(p.surface)],
    p.rooms && ["Chambres", p.roomsNote || `${p.rooms}`],
    p.parkingSpots && ["Garage", "Oui"],
    ["Référence", p.reference],
  ].filter(Boolean);
  const gallery = p.images.length
    ? `<div class="gal" data-gallery>
        <button class="gal__main bracketed" type="button" data-gal-open="0" data-cursor="Agrandir" aria-label="Agrandir la photo 1 sur ${p.images.length}">
          <img src="${p.images[0].src}" alt="${esc(p.images[0].alt)}" width="${p.images[0].w}" height="${p.images[0].h}" fetchpriority="high">
        </button>
        <div class="gal__thumbs">
          ${p.images.slice(1).map((im, i) => `<button class="gal__thumb" type="button" data-gal-open="${i + 1}" data-cursor="Voir" aria-label="Agrandir la photo ${i + 2} sur ${p.images.length}"><img src="${im.src}" alt="${esc(im.alt)}" width="${im.w}" height="${im.h}" loading="lazy"></button>`).join("")}
        </div>
        <p class="gal__note">Photos publiées par l’agence (format réseau social, ${p.images[0].w} px).</p>
      </div>`
    : `<div class="plate plate--lg bracketed">${MARK("mark plate__mark")}<p>Photos sur demande</p><span>La villa n’a pas encore de photos publiées. Appelez l’agence pour les recevoir.</span></div>`;
  const ask = encodeURIComponent(`Bonjour, je suis intéressé(e) par « ${p.title} » (réf. ${p.reference}). Pouvez-vous me donner plus d’informations et une date de visite ?`);
  return `
<article class="detail" data-detail="${p.slug}">
  <nav class="crumbs" aria-label="Fil d’Ariane"><a href="/">Accueil</a><span>/</span><a href="/biens/">Nos biens</a><span>/</span><span aria-current="page">${esc(p.title)}</span></nav>
  <header class="detail__head">
    <p class="detail__meta"><span class="tag">${usageLabel(p.usage)}</span>${typeLabel(p.propertyType)} · ${p.area}</p>
    <h1 class="display" data-split>${esc(p.title)}</h1>
    <p class="detail__price">${fmtPrice(p.priceFinal)}<small> · réf. ${p.reference}</small></p>
  </header>
  ${gallery}
  <div class="detail__cols">
    <div class="detail__text" data-reveal>
      <h2 class="h3">Ce que l’agence en dit</h2>
      <p class="pre">${esc(p.description)}</p>
      ${p.amenities.length ? `<ul class="chips" aria-label="Équipements">${p.amenities.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
    </div>
    <aside class="detail__card bracketed" data-reveal>
      <dl class="specs">${specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <a class="btn btn--gold" href="${AGENCY.phones[0].href}" data-magnetic><span>Appeler ${AGENCY.phones[0].label}</span></a>
      <a class="btn btn--line" href="mailto:${AGENCY.email}?subject=${encodeURIComponent(`Visite — ${p.title} (${p.reference})`)}&body=${ask}"><span>Demander une visite par e-mail</span></a>
      <p class="fine">Le formulaire ouvre votre messagerie : rien n’est envoyé sans vous.</p>
    </aside>
  </div>
  <section class="detail__map" aria-labelledby="map-${p.slug}">
    <h2 class="h3" id="map-${p.slug}">Le secteur : ${p.area}</h2>
    <div class="map bracketed" data-map="area" data-area="${esc(p.area)}" role="region" aria-label="Carte du secteur ${esc(p.area)}"><p class="map__fallback">Carte en chargement…</p></div>
    <p class="fine">Position approximative du quartier — l’adresse exacte est communiquée par l’agence.</p>
  </section>
  ${others.length ? `<section class="detail__more"><h2 class="h3">Un autre bien de l’agence</h2><div class="folio-grid" data-folio-grid data-exclude="${p.slug}"></div></section>` : ""}
</article>
<div class="lightbox" data-lightbox hidden role="dialog" aria-modal="true" aria-label="Galerie photo">
  <button class="lightbox__close" type="button" data-lb-close>Fermer</button>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Photo précédente">‹</button>
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Photo suivante">›</button>
</div>
<script type="application/json" id="gallery-data">${JSON.stringify(p.images)}</script>`;
};

// ---------- write pages ----------
const out = async (path, html) => {
  const file = join(site, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  console.log("wrote", path);
};

const pagesDir = join(root, "src/pages");
for (const f of await readdir(pagesDir)) {
  const raw = await readFile(join(pagesDir, f), "utf8");
  const m = raw.match(/^<!--meta (\{[\s\S]*?\})-->\n?/);
  const meta = JSON.parse(m[1]);
  const body = raw
    .slice(m[0].length)
    .replace(/\{\{MARK\}\}/g, MARK())
    .replace(/\{\{MARK_XL\}\}/g, MARK("mark mark--xl"))
    .replace(/\{\{PHONE1\}\}/g, AGENCY.phones[0].label)
    .replace(/\{\{PHONE1_HREF\}\}/g, AGENCY.phones[0].href)
    .replace(/\{\{PHONE2\}\}/g, AGENCY.phones[1].label)
    .replace(/\{\{PHONE2_HREF\}\}/g, AGENCY.phones[1].href)
    .replace(/\{\{EMAIL\}\}/g, AGENCY.email)
    .replace(/\{\{ADDRESS\}\}/g, AGENCY.address)
    .replace(/\{\{MOTTO\}\}/g, AGENCY.motto)
    .replace(/\{\{MOTTO_FR\}\}/g, AGENCY.mottoFr)
    .replace(/\{\{FACEBOOK\}\}/g, AGENCY.facebook)
    .replace(/\{\{INSTAGRAM\}\}/g, AGENCY.instagram)
    .replace(/\{\{COUNT\}\}/g, String(PROPERTIES.length))
    .replace(/\{\{FOLIOS\}\}/g, PROPERTIES.map((p, i) => folioHTML(p, i, PROPERTIES.length)).join(""))
    .replace(/\{\{CARDS\}\}/g, PROPERTIES.map(cardHTML).join(""));
  await out(meta.out, layout({ ...meta, body }));
}

for (const p of PROPERTIES) {
  await out(
    `biens/${p.slug}/index.html`,
    layout({
      title: `${p.title} — ${typeLabel(p.propertyType)} ${usageLabel(p.usage).toLowerCase()} à ${p.area} | ${AGENCY.name}`,
      description: `${typeLabel(p.propertyType)} ${usageLabel(p.usage).toLowerCase()} à ${p.area}, ${fmtSurface(p.surface)}. ${p.highlights.join(", ")}. ${AGENCY.fullName}.`,
      page: "detail",
      canonical: `/biens/${p.slug}/`,
      extraHead: p.images[0] ? `<meta property="og:image" content="${p.images[0].src}">` : "",
      body: detailBody(p),
    })
  );
}

await out("assets/img/favicon.svg", MARK("m").replace('class="m"', 'xmlns="http://www.w3.org/2000/svg"').replace(/class="mark__gold"/, 'fill="#EBAD0E"').replace(/class="mark__frame"/, 'fill="#fff"').replace(/class="mark__win"/, 'fill="#EBAD0E"').replace("<svg ", '<svg style="background:#040227" '));
