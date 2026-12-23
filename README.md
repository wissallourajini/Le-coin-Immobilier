# Le Coin Immobilier — Kélibia

Website concept for Le Coin Immobilier, real-estate agency in Kélibia (Nabeul, Tunisia).
Demo built by [ORION](https://orioncrm.fr); not indexed by search engines.

Static site: HTML, CSS and ES modules. Three.js, GSAP, Lenis and Leaflet are vendored in `site/assets/vendor/`,
so nothing needs to be installed.

## Run locally

```sh
node scripts/build.mjs   # writes the HTML pages into site/ from src/
node scripts/serve.mjs   # serves site/ on http://localhost:3017
```

Requires Node 18 or later.

## Structure

- `src/pages/` — page templates (front matter + HTML)
- `scripts/build.mjs` — builds the pages, the listing pages (`/biens/<slug>/`) and the favicon
- `site/` — the deployable site (upload this folder to any static host)
- `site/assets/js/data.js` — agency details and listings
