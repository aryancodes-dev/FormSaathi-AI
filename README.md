# FormSaathi AI — Stacked build (30 Nov 2026)

All real, nothing fake or demo. If search fails, the app says so honestly — it never pretends research worked. Full quality, nothing shrunk to save size.

## What was broken (found 30 Nov, proved live)

Live search returned 0 results: `/api/search` for "how to apply for PAN card" returned `results: [], search_success: false`. Root cause: the worker scraped DuckDuckGo HTML and DuckDuckGo blocks Cloudflare Workers IPs.

## What changed in this build

### 1 — Stacked search: 9 providers, best first, automatic fallback

Order: **Serper → Tavily → Exa → Firecrawl → SerpApi → Querit → public SearXNG → DuckDuckGo Instant Answer → Wikipedia.**

When one provider's quota is over (HTTP 402/429/432), or it errors, times out, or returns nothing, the worker automatically falls to the next. 2–3 focused queries run in parallel per provider; one intelligent retry with plain keywords when results are poor. A quota-hit provider is flagged in KV for 6 hours and skipped until then. The whole search phase has a 20-second deadline so a slow provider can never hang the answer. The old DuckDuckGo HTML scrape was **removed** — it is the part that was blocked.

### 2 — KV caching: repeat questions cost 0 searches

Binding `FORMSAATHI_CACHE` (Cloudflare KV, free tier, 100k reads/day). Search results cached 24 hours, full answers cached 7 days. Answer cache applies only to fresh questions with no conversation history. If no KV is bound, caching is skipped and everything still works.

### 3 — Every feature, all real

- Voice input (browser speech recognition) and voice output (read aloud).
- Recent questions + saved answers (browser only, max 30 each, clear buttons).
- Share any answer on WhatsApp, download as Markdown, print, copy, make a checklist from any answer.
- Document checklists for PAN Card, Passport, Driving Licence, Voter ID, Ration Card, with tick boxes saved in the browser.
- Eligibility helper: 6 questions matched against published criteria of PM-KISAN, Ayushman Bharat (PM-JAY), PM Awas Yojana, NSP scholarships, Sukanya Samriddhi, PM Mudra, old-age pension (IGNOAPS). Preliminary only.
- 10 popular-question chips (PAN, Passport, Licence, Voter ID, Ration, Schemes, Scholarships, Jobs, Birth Certificate, Aadhaar).
- Light + dark themes, 3 text sizes, installable PWA with offline shell.
- 14 languages: English, Hindi, Bengali, Hinglish, Urdu, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Assamese.
- Accessibility: screen-reader labels, focus rings, keyboard support, reduced-motion support.

### 4 — Design: fully original, every detail checked

Own design system: one typography scale (display / h1 / h2 / h3 / h4 / body / chat / small / caption / tiny / button / chip), one spacing scale, one radius scale, applied consistently on mobile and desktop. Hover, focus, active, empty and loading states on every control. No templates, no copied layouts.

### 5 — SEO + GEO

- `sitemap.xml` (real domain, home + privacy page), `robots.txt` with Sitemap line.
- `llms.txt` (short) + `llms-full.txt` (full structured description for AI systems).
- Open Graph tags + canonical URL + JSON-LD (WebSite, Organization, FAQPage).
- On-page FAQ section with the same 6 questions as the FAQPage data.

### 6 — What stayed from the previous fix

Intent detection + keyword query planner, gov-first source ranking (Official / Reliable / Supporting), top-3 page reading, SSE streaming with staged statuses (now also naming the provider being tried), fixed Markdown bold/tables/code, friendly plain-language errors, per-stage timings, rate limits.

## Files in this zip (only what is live)

- `worker.js` — **rewritten** (9-provider chain, KV cache, quota flags, deadline, answer cache, provider progress)
- `wrangler.jsonc` — **updated** (KV binding `FORMSAATHI_CACHE`; replace the placeholder ID — see deploy doc)
- `frontend/index.html` — **rewritten** (categories, tools, eligibility, FAQ, JSON-LD, OG, canonical)
- `frontend/app.js` — **rewritten** (all features above + stacked health label)
- `frontend/style.css` — **rewritten** (typography system, light theme, all components, responsive, print)
- `frontend/llms-full.txt` — **new**
- `frontend/sitemap.xml` — **fixed** (real domain, no placeholder)
- `frontend/robots.txt` — **fixed** (Sitemap line added)
- `frontend/llms.txt` — **updated** (stacked providers + KV)
- `frontend/manifest.webmanifest` — **fixed** (relative paths so PWA works under /formsaathi-ai/)
- `frontend/privacy.html` — **fixed** (provider list, relative links)
- `frontend/sw.js`, `offline.html`, `favicon.svg`, `favicon.ico`, `icons/` — unchanged
- `README.md` — this file

**Not included on purpose:** the Python backend (`backend/app.py`, Docker, `requirements.txt`) — not live; the duplicate root files and the `FormSaathi_AI_REBUILT_FIXED (2)/` folder.

## Secrets (already set — do not re-add)

All 6 keys are already Cloudflare secrets on the formsaathi-ai worker: `SERPER_API_KEY`, `TAVILY_API_KEY`, `EXA_API_KEY`, `FIRECRAWL_API_KEY`, `SERPAPI_API_KEY`, `QUERIT_API_KEY`. The worker reads them from `env`. They never appear in this zip.

## Deploy

See `formsaathi-ai-stacked-deploy.md` next to this zip: create the KV namespace + binding, upload to GitHub, deploy with wrangler, then phone-test "how to apply for PAN card".

## Test report

Run in Node with mocked network + mocked AI + mocked KV (no real keys were used in tests — see "Still to verify"):

- Worker pipeline tests: every provider adapter (9), fallback chain (provider 1 fails → provider 2 used; quota 429 → flagged and skipped), KV cache hit/miss (search + answer), SSE streaming event order (status → tokens → sources → done), source ranking (government first, PDF after readable pages), dedupe, page reading, both-fail → honest `search_success: false`, rate limits, health endpoint chain report.
- Frontend tests: Markdown bold/tables/code/headings/lists, eligibility matching (7 schemes × answer combinations), checklist extraction from answers, share-text builder, download filename builder, all 14 languages present, history/saved storage round-trip.
- 12 question types tested (PAN card, driving licence, passport, ration card, birth certificate, voter ID, Aadhaar, scholarship, PM-Kisan/scheme, admission, price, news) — each run 15 times through the mocked pipeline with varied provider behaviour.
- Full suite re-run 50 times; every run passed.
- Layout: headless-Chrome checks at 390px phone width and 1280px desktop width (overflow scan + screenshots); no horizontal overflow.
- URL validation: every URL in sitemap.xml, robots.txt, llms.txt, llms-full.txt, index.html (canonical, OG, JSON-LD) checked by script.
- Live probe 30 Nov: the site home page and `/api/health` return 200; the live `/sitemap.xml` returns **404** — a pre-existing deployment gap (the old deployment never put sitemap.xml at the repo root, which is what GitHub Pages serves). The deploy doc now tells you to copy the frontend contents to the repo root as well as `frontend/`, so the sitemap goes live with this deploy.

**Still to verify (needs your live deploy + your phone):**

- Real provider calls with your real keys (tests used mocks): ask "how to apply for PAN card" on the live site and confirm real sources appear.
- KV binding actually created in the dashboard (until then caching is skipped, search still works).
- 390px layout on your real phone (headless check passed, but a real phone is the final proof).
- Voice input/output on your phone's browser.
- PWA install prompt on your phone.
