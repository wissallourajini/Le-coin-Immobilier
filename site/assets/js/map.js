// Leaflet maps: OSM tiles toned to the indigo ground, markers drawn from the logo,
// honest positions (areas as ~900 m circles, the office as an approximate circle).
import { AGENCY, AREAS, PROPERTIES } from "./data.js";

let loading = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/assets/vendor/leaflet.css";
    document.head.appendChild(css);
    const s = document.createElement("script");
    s.src = "/assets/vendor/leaflet.js";
    s.onload = () => resolve(window.L);
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return loading;
}

const pinSVG = (active) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="-6" y="-6" width="112" height="112" fill="#040227"/><path fill="#EBAD0E" d="M0 0H100V21H91V8.6H9V91.4H21.6V100H0Z"/><path fill="${active ? "#EBAD0E" : "#fff"}" fill-rule="evenodd" d="M24.8 25.3H100V100H24.8ZM31.7 32.2V93.1H93.1V32.2Z"/><g fill="#EBAD0E"><rect x="64.4" y="44.7" width="7.3" height="7.3"/><rect x="74.3" y="44.7" width="7.3" height="7.3"/><rect x="64.4" y="54.6" width="7.3" height="7.3"/><rect x="74.3" y="54.6" width="7.3" height="7.3"/></g></svg>`;

export async function mountMap(el) {
  let L;
  try { L = await loadLeaflet(); } catch {
    el.querySelector(".map__fallback").textContent = "La carte n’a pas pu être chargée.";
    return;
  }
  el.querySelector(".map__fallback")?.remove();
  const holder = document.createElement("div");
  holder.style.cssText = "position:absolute;inset:0";
  el.appendChild(holder);

  const map = L.map(holder, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(map);
  const icon = (active) => L.divIcon({ className: "pin", html: pinSVG(active), iconSize: [34, 34], iconAnchor: [17, 17] });
  const circleStyle = { color: "#EBAD0E", weight: 1.5, fillColor: "#EBAD0E", fillOpacity: 0.12 };

  if (el.dataset.map === "area") {
    const a = AREAS[el.dataset.area];
    if (!a) { el.remove(); return; }
    map.setView([a.lat, a.lng], 14);
    L.circle([a.lat, a.lng], { radius: 900, ...circleStyle }).addTo(map);
    L.marker([a.lat, a.lng], { icon: icon(true), keyboard: false }).addTo(map);
    return;
  }

  // office mode: the agency (approximate) + the areas where its listings are
  const o = AGENCY.office;
  L.circle([o.lat, o.lng], { radius: 700, ...circleStyle, fillOpacity: 0.18 }).addTo(map);
  L.marker([o.lat, o.lng], { icon: icon(true), title: "Le Coin Immobilier" })
    .addTo(map)
    .bindPopup(`<b>Le Coin Immobilier</b>${AGENCY.address}<br><a href="${AGENCY.phones[0].href}">${AGENCY.phones[0].label}</a>${PROPERTIES.filter((p) => AREAS[p.area] && AREAS[p.area].lat === o.lat).map((p) => `<br><a href="/biens/${p.slug}/">${p.title}</a>`).join("")}`);
  const bounds = [[o.lat, o.lng]];
  Object.entries(AREAS).forEach(([name, a]) => {
    const list = PROPERTIES.filter((p) => p.area === name);
    if (!list.length || (a.lat === o.lat && a.lng === o.lng)) return;
    L.circle([a.lat, a.lng], { radius: 900, ...circleStyle, dashArray: "4 6" }).addTo(map);
    L.marker([a.lat, a.lng], { icon: icon(false), title: name })
      .addTo(map)
      .bindPopup(`<b>${name}</b>${list.map((p) => `<a href="/biens/${p.slug}/">${p.title}</a>`).join("<br>")}`);
    bounds.push([a.lat, a.lng]);
  });
  map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 });
}
