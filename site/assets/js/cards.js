// Listing markup shared by the build (server HTML) and the browser (re-render after filtering).
import { fmtSurface, fmtPrice, typeLabel, usageLabel } from "./data.js";

const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const MARK = `<svg class="mark plate__mark" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path class="mark__gold" d="M0 0H100V21H91V8.6H9V91.4H21.6V100H0Z"/><path class="mark__frame" fill-rule="evenodd" d="M24.8 25.3H100V100H24.8ZM31.7 32.2V93.1H93.1V32.2Z"/><g class="mark__win"><rect x="64.4" y="44.7" width="7.3" height="7.3"/><rect x="74.3" y="44.7" width="7.3" height="7.3"/><rect x="64.4" y="54.6" width="7.3" height="7.3"/><rect x="74.3" y="54.6" width="7.3" height="7.3"/></g></svg>`;

const media = (p, lazy = true) =>
  p.images.length
    ? `<img src="${p.images[0].src}" alt="${esc(p.images[0].alt)}" width="${p.images[0].w}" height="${p.images[0].h}"${lazy ? ' loading="lazy"' : ""} decoding="async">` +
      (p.images[1] ? `<img class="alt" src="${p.images[1].src}" alt="" width="${p.images[1].w}" height="${p.images[1].h}" loading="lazy" decoding="async">` : "")
    : `<div class="plate">${MARK}<p>Photos sur demande</p></div>`;

const facts = (p) =>
  [p.surface && fmtSurface(p.surface), p.roomsNote || (p.rooms && `${p.rooms} chambres`), ...p.highlights.slice(0, 2)]
    .filter(Boolean)
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 3);

// Home: one large folio per listing, stacked (each sticks, the next slides over it).
export const folioHTML = (p, i, total) => `
<article class="folio" style="--i:${i}" data-folio>
  <a class="folio__media bracketed" href="/biens/${p.slug}/" data-cursor="Voir" tabindex="-1" aria-hidden="true">${media(p)}</a>
  <div class="folio__body">
    <p class="folio__count"><span>${String(i + 1).padStart(2, "0")}</span> / ${String(total).padStart(2, "0")}</p>
    <p class="folio__meta"><span class="tag">${usageLabel(p.usage)}</span>${typeLabel(p.propertyType)} · ${esc(p.area)}</p>
    <h3 class="folio__title"><a href="/biens/${p.slug}/">${esc(p.title)}</a></h3>
    <ul class="folio__facts">${facts(p).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
    <p class="folio__price">${fmtPrice(p.priceFinal)}</p>
    <a class="btn btn--line" href="/biens/${p.slug}/"><span>Découvrir le bien</span></a>
  </div>
</article>`;

// Listing page: bracketed folio card.
export const cardHTML = (p) => `
<article class="card" data-card>
  <a class="card__media bracketed" href="/biens/${p.slug}/" data-cursor="Voir">${media(p)}
    <span class="card__tag">${usageLabel(p.usage)}</span>
  </a>
  <div class="card__body">
    <p class="card__meta">${typeLabel(p.propertyType)} · ${esc(p.area)} <span class="ref">${p.reference}</span></p>
    <h3 class="card__title"><a href="/biens/${p.slug}/">${esc(p.title)}</a></h3>
    <p class="card__facts">${facts(p).map(esc).join('<span aria-hidden="true"> · </span>')}</p>
    <p class="card__price">${fmtPrice(p.priceFinal)}</p>
  </div>
</article>`;
