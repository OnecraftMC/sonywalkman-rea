# sonywalkman.aiziza.com — REA reverse engineering

Static + network reverse engineering of `https://sonywalkman.aiziza.com/` (Sony Walkman tribute site) using REA (`rea-agents@6.7.0`).

Full report: [REVERSE-ENGINEERING-sonywalkman.md](REVERSE-ENGINEERING-sonywalkman.md)

## Evidence

- `evidence/walkman.rea.har` — HAR input for REA (`inspect_web_network_capture`), binary bodies >100 KB removed so the decoder does not hit `RangeError`
- `evidence/capture.json` — REA evidence `ev_380e7aecf68482d26b6799ccdef71b07b46d461836a77410b4325055028998f8`
- `evidence/site/` — HTML, 23 JS chunks, 3 CSS files extracted from the HAR, used as input for `analyze_javascript_application` (evidence `ev_7859f3b1b9589f9d9691e6c1087e97c33810f381e485d2faddb6214cad8d4e04`)

Not committed: the 92 MB raw JS application graph JSON (`jsapp.clean.json`); regenerate with:

```bash
rea analyze-javascript-application evidence/site --format json > jsapp.json
```

## Quick findings

- Next.js App Router, prerendered pages, nginx. Routes: `/`, `/gallery`, `/legal/privacy-policy`, `/legal/cookie-policy`.
- Only application endpoint: `POST /api/newsletter` (`full_name`, `email`, `consent`); not called in the capture.
- Three.js hero with 4 GLB models (~9.3 MB), 37 Walkman models 1979–2004, 8 TV mp4 clips, GSAP 3.15.0.
- No cookies, no auth headers, no `Set-Cookie`, no server actions in the capture.
- Analytics: GTM `GTM-KFZRL6HG`, GA4 `G-54W7K5L4F0`.
