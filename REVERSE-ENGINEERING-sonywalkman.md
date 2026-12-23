# Laporan Rekayasa Balik — `https://sonywalkman.aiziza.com/`

**Tanggal:** 2026-12-23
**Target:** `/data/home/sony/walkman.har` (HAR 1.2, WebInspector/Chrome 147, 205 entri, 26,909,297 byte)

## 1. Bukti yang dipakai

| Bukti | ID / lokasi |
|---|---|
| HAR asli | `/data/home/sony/walkman.har` |
| HAR diperbaiki (hapus `serverIPAddress: ""` pada 6 entri) | `/data/home/sony/walkman.repaired.har` |
| HAR varian REA (body biner >100 KB dihapus agar decoder tidak RangeError) | `/data/home/sony/walkman.rea.har` |
| Evidence REA capture | `ev_380e7aecf68482d26b6799ccdef71b07b46d461836a77410b4325055028998f8` |
| Evidence REA JS app | `ev_7859f3b1b9589f9d9691e6c1087e97c33810f381e485d2faddb6214cad8d4e04` |
| Output REA | `/data/home/sony/capture.json`, `/data/home/sony/jsapp.clean.json` |
| Salinan aset untuk analisis statis | `/data/home/sony/site/` (index.html + 23 JS + 3 CSS) |

Catatan alat:
- `inspect_web_network_capture` menolak HAR asli: `HAR schema validation failed: format (must match format "ipv4")` pada `/log/entries/193/serverIPAddress` (nilainya `""`, 6 entri).
- Setelah diperbaiki, decoder gagal `RangeError` karena body base64 besar (glb/mp4/webp). Dengan body biner >100 KB dihapus, 205 record ter-decode (`total_records: 205`).
- `analyze_javascript_application` pada `/data/home/sony/site` berhasil: 24 file relevan, 22 file JS ter-parse, 267 modul, 524 node, 1157 edge, 928 findings, 0 parse failure. Coverage `partial`.

## 2. Ringkasan situs

Situs tribute Sony Walkman satu halaman (plus `/gallery`, `/legal/privacy-policy`, `/legal/cookie-policy`), Next.js App Router, konten pra-render (`x-nextjs-prerender: 1`), nginx. Fitur utama:
- Hero 3D Three.js: model GLB `walkman-player.glb`, `walkman-cassette.glb`, `Sony Tv.glb`, `Sony Logo.glb` (total ~9,3 MB).
- 37 model Walkman 1979–2004 dengan foto dan catatan (`page-923469053377c332.js`, modul 3183).
- TV interaktif memutar 8 klip mp4 (`/static/tv/*.mp4`), audio via `AudioContext` (highpass/lowpass).
- Galeri foto (`/gallery`), form newsletter di footer.
- Animasi GSAP 3.15.0 + ScrollTrigger/SplitText; transisi halaman custom (panel `page-transition`).
- Cookie consent disimpan di `localStorage` key `cookie-consent`; event `cookie-consent:change`/`:open`.
- Analitik: GTM `GTM-KFZRL6HG`, GA4 `G-54W7K5L4F0`, `page_view` terkirim, `npa=1`, `gcs=G101` (consent denied).

## 3. Jaringan (HAR)

- Host: 203× `sonywalkman.aiziza.com`, 1× `googletagmanager.com`, 1× `google-analytics.com`.
- Method: 204 GET, 1 POST (`/g/collect`, 204).
- Status: 185×200, 11×304, 6×0 (media aborted), 2×206, 1×204.
- Body total ~19,96 MB. Aset terbesar: 4 GLB, 1 HTML 585 KB, CSS 377 KB, JS 356 KB, GTM 558 KB.
- Tidak ada cookie, tidak ada header auth, tidak ada `Set-Cookie`, tidak ada `Next-Action`/server action di HAR.
- Referer awal request dokumen: `https://gsap.com/`.
- Header keamanan: CSP `frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`, HSTS 2 tahun, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` kamera/mic/geo/payment/usb off.

## 4. Endpoint aplikasi

Satu-satunya endpoint aplikasi: `POST /api/newsletter` (form footer, `action="/api/newsletter"`).
Payload `FormData`: `full_name`, `email`, `consent`. Header `Accept: application/json`. Respons diharapkan `{ok:true}` atau `{ok:false,error:"..."}`.

Kode error yang ditangani klien (`layout-05ca199976148c08.js`, modul 8148):
`invalid-email`, `invalid-name`, `consent`, `rate-limited`, `timeout`, `unavailable`, `failed`, `early`.

Validasi klien: nama 1–200 char (trim + collapse spasi), email regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` max 254, consent checkbox wajib, submit <5 detik dari render ditolak (`early`). Tidak ada request ke endpoint ini di HAR.

Endpoint pihak ketiga dari JS (bukan aplikasi): `/_next/image` (image optimizer Next), `https://www.google.com/ccm/geo` (gtm.js).

## 5. Temuan statis (REA JS graph)

- 45 node `endpoint`, mayoritas false positive: nama ekstensi WebGL (`WEBGL_lose_context`, `KHR_parallel_shader_compile`, dll.) dari three.js dan variabel GTM. Yang nyata: `/_next/image`, `/_next/image/`, `https://www.google.com/ccm/geo`.
- 5 node `storage`: `localStorage.getItem/setItem` tanpa nama (cookie consent) + `_gcl_ls` (GA).
- 1 node `worker`, 1 `electron-renderer` (false positive dari pola library).
- 267 modul; chunk page: `page-923469053377c332.js` (home), `page-096a306de0d5f080.js` (gallery), `page-7a929520bd2e0ef7.js` (legal + cookie consent).
- Dynamic import chunks: `648` (TV video), `786` (Sony Logo), `826` (tidak ada di HAR), `847` (Sony Tv).
- Loader 3D: `873-9dfc9efe1c2f0ce9.js` berisi GLTFLoader + DRACO + Meshopt + KTX2 (tidak ada file DRACO/KTX2 terunduh di HAR; GLB tidak terkompresi).
- Model GLB memakai nama node spesifik: `WM_Lid`, `WM_Lid_Window`, `WM_Lid_Window_Frame`, `WM_Lid_Logo_SONY`, `WM_Lid_Logo_WALKMAN`, `WM_Label_Arrow`, `CS_Reel_Hub_Top/Bottom`, `WM_Reel_Spindle_Top/Bottom`.
- Tidak ada source map (`sourceMappingURL` tidak ada).
- Metadata: title `Home · Sony Walkman`, description `A tribute to the greatest small rectangle ever made.`, manifest PWA `Sony Walkman` theme `#FFFDE4`.
- Kontak/tautan eksternal: `emmanuel@aiziza.com`, `aiziza.com`, `studiocoopr.com`, X/IG/LinkedIn `manlikeaizi`.

## 6. Hal yang tidak bisa dipastikan

- Isi/implementasi server `/api/newsletter` — tidak ada request di HAR, tidak ada kode server di bundel.
- Apakah `/gallery` punya gambar tambahan yang tidak terunduh — RSC `/gallery` ada di HAR tetapi tidak ada `/static/gallery*` request.
- Versi Next.js dan React — tidak ditemukan string versi di bundel/HAR.
- Perilaku runtime setelah interaksi (klik, submit form, scroll) — HAR hanya merekam satu sesi pasif 6,5 menit.
