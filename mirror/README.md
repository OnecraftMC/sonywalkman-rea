# sonywalkman.aiziza.com — full local mirror

Static mirror of `https://sonywalkman.aiziza.com/` extracted from the supplied
HAR (`/data/home/sony/walkman.har`) and completed with the site's own static
assets. Runs locally with no build step and no external services.

## Run

```bash
python3 server.py            # http://127.0.0.1:3000
PORT=8080 python3 server.py  # other port
HOST=0.0.0.0 PORT=8080 python3 server.py   # expose on LAN / deploy
```

Deploy: any static host works for `public/` (nginx, Caddy, GitHub Pages,
Cloudflare Pages, Netlify). Only `POST /api/newsletter` needs a backend; a
stand-in is built into `server.py` and is not required for the pages to render.

## Layout

- `public/` — the mirrored site (1,298 files, ~116 MB)
  - `index.html`, `gallery/index.html`, `legal/privacy-policy/index.html`,
    `legal/cookie-policy/index.html` — prerendered Next.js HTML (byte-identical
    to the live pages captured in the HAR)
  - `_next/static/` — 23 JS chunks, 4 CSS files, fonts
  - `static/` — GLB models (4), TV mp4 clips (8), walkman/ads/founders webp
    originals and `static/_optimized/` responsive variants
  - `_rsc/` — captured Next.js RSC flight payloads, replayed when a client
    navigates with `?_rsc=...`
  - `manifest.webmanifest`, `favicon.png`, `logo*.png`
- `server.py` — dependency-free HTTP server: clean URLs, `Range` for
  video/GLB, `text/x-component` for RSC, `POST /api/newsletter` parity stub.

## Verification

- All 4 routes return 200 locally; byte sizes match the HAR entries
  (`index.html` 588,888 bytes; `/gallery` 392,903; privacy 408,109; cookie 396,381).
- Every asset reference in HTML/CSS/JS resolves locally (0 missing).
- Headless Chromium comparison against the live site, `/` route:
  title `Home · Sony Walkman`, 80 images / 0 broken, 11 canvases, 14 links,
  loader progress advancing. Screenshot at 7 s shows the same 3D Walkman model
  and loading indicator as the live site.
- `/gallery` renders the same Photosensitivity Warning gate as the live site.
- `POST /api/newsletter` returns `{"ok":true}` for valid multipart/urlencoded
  data and `invalid-name` / `invalid-email` / `consent` for invalid data.

## Known limits

- `/api/newsletter` is a local stub; the original backend is not mirrored.
- The live site has no `/robots.txt` or `/sitemap.xml`; both return 404 here too.
- `?_rsc=` responses are replayed from the capture; dynamic states that were not
  captured fall back to a 404 and the client does a full page load.

## Local customization

- `public/_custom/hide-section2-images.css` hides all images in the home page's
  second section (`section.logo-reveal`) via a single `display: none` rule linked
  from `public/index.html`. Delete that `<link>` line to restore the original look.
