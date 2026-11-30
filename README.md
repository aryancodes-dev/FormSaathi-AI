# FormSaathi AI — Cloud-ready civic guidance PWA

FormSaathi AI is an independent, multilingual informational helper for Indian government/public services, forms, and scheme guidance. It is **not affiliated with a government** and does not log in to government accounts, submit forms, pay fees, approve benefits, or track applications.


## Cloud deployment (recommended)
This repository is configured for Cloudflare Workers, including static frontend assets and a Worker API. Your personal computer does not need to stay on after deployment.

### Deploy from the Cloudflare Git setup screen
1. Connect the GitHub repository.
2. Use the repository root as the project root.
3. **Build command:** leave blank.
4. **Deploy command:** `npx wrangler deploy`.
5. **Preview command:** leave blank.
6. Keep Preview builds disabled for the first deployment.
7. Keep Cloudflare Access disabled because the app is intended to be public.
8. Deploy. The root `wrangler.jsonc` config provides the `AI` binding, Worker entry, static asset directory, and API routing.


## Cloud endpoints
- `GET /api/health` — Worker and AI-binding configuration status (does not prove an inference test succeeded).
- `POST /api/chat` — AI response; JSON body: `{ "message": "...", "language": "English", "history": [], "use_web": true }`.
- `POST /api/search` — best-effort search discovery; JSON body: `{ "query": "..." }`.
- `/robots.txt` and `/sitemap.xml` — host-specific generated crawler files.

The cloud AI model currently configured is `@cf/google/gemma-4-26b-a4b-it` through Cloudflare Workers AI. Availability and free usage quotas are controlled by Cloudflare and may change. If quota is unavailable, the app reports an error instead of fabricating a response.


## Live search and source accuracy
Live search is best-effort DuckDuckGo HTML discovery. It can fail, return incomplete snippets, or show non-authoritative pages. The `official_domain` flag only checks the hostname against government-domain patterns; it is **not proof** that a source is authentic, current, or relevant. Confirm scheme rules on official portals.


## Privacy
Questions and recent chat context are sent to Cloudflare Workers AI for inference. If live search is enabled, the question is also sent to DuckDuckGo. The app does not persist chats in its own database or browser storage. Provider-side processing/retention is governed by their terms. Do not share Aadhaar, OTP, passwords, PINs, bank details, or sensitive documents. See `frontend/privacy.html`.


## Security limits
The Worker has request validation, a request-size cap, same-origin checks, response security headers, and a **best-effort per-isolate in-memory rate limit**. This rate limit is not global or durable. For a broader public launch, add/enable stronger edge abuse controls (e.g. WAF/Turnstile), monitoring, a support contact, incident handling, and a privacy/legal review.


## PWA
- Installable PWA with manifest and icons.
- Static app shell can be cached for offline viewing.
- Offline chat is unavailable because AI/API requests require network connectivity.
- HTTPS is provided by Cloudflare on the deployed URL.


## Optional local Docker version
The original local FastAPI/Ollama backend and Docker Compose files remain for local development only. They are not used by the Cloudflare Worker deployment. To run locally, install Docker Desktop, then use `docker compose up --build` from the repository root and open `http://localhost:8080`. Local model download may require several GB of disk and memory; the cloud deployment does not need Ollama.


## Static checks
Run:
```bash
node --check worker.js
node --check frontend/app.js
node --check frontend/sw.js
python verify_project.py
```
These checks are static and do not replace live cloud testing.


## SEO
The Worker generates a host-specific sitemap and robots file after deployment, so no placeholder domain is required. Metadata and crawler files do not guarantee search rankings or AI-search inclusion.


## Play Store path
The PWA can be installed from a compatible browser. A Play Store release requires separate TWA/AAB packaging, Digital Asset Links, signing-key management, policy/data-safety review, and device testing. It is not included in this ZIP.


## License
MIT; review third-party components and service policies before redistribution.

## Frontend/backend connection

GitHub Pages serves the repository-root static files. The frontend explicitly calls the Cloudflare Worker API (`https://formsaathi-ai.aryankumarshah05.workers.dev`). The Worker includes an allow-list for the GitHub Pages origin and handles CORS preflight requests. The `frontend/` folder is the asset directory configured for Cloudflare; root frontend copies are for GitHub Pages.

After updating, deploy the Worker and publish the GitHub Pages files. The health endpoint checks configuration, not successful AI inference.
