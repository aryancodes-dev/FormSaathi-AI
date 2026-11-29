# Cloudflare Workers deployment checklist

## Included in this archive
- `wrangler.jsonc`: Worker entry, static frontend assets, Workers AI binding, API routes, dynamic robots/sitemap routes, observability.
- `worker.js`: same-origin API, Cloudflare AI chat, best-effort search, validation, basic ephemeral throttling, security headers.
- `frontend/`: static installable PWA.


## Deploy from Cloudflare's Git integration
1. Select this GitHub repository and the root directory.
2. Build command: leave empty (no build step is required).
3. Deploy command: `npx wrangler deploy`.
4. Preview command: leave empty.
5. Preview builds: optional; keep off for initial deployment.
6. Cloudflare Access: off for a public civic help app.
7. Keep the root `wrangler.jsonc` configuration. The Workers AI binding is configured as `AI`.
8. Deploy and check the generated `workers.dev` URL.
9. Open `/api/health`; expected JSON includes `status: ok`, `ai: configured`, and `cloud: true`. This confirms the binding is configured, not a live inference test.
10. Test a simple chat question, then a question with live web research enabled.


## Limits and truth
- Cloudflare free usage quotas are not unlimited and can change. AI may stop responding when quota/model availability limits are reached.
- The in-memory rate limiter is best-effort and may reset or differ between isolates; it is not a global security barrier.
- DuckDuckGo HTML search is best-effort. Search snippets/links are not independently verified.
- Do not advertise the application as guaranteed 24/7, unlimited, official, or as a scheme-approval/application-submission service.
- Do not share secrets or sensitive identifiers in chat.


## Local checks
- `node --check worker.js`
- `node --check frontend/app.js`
- `node --check frontend/sw.js`
- `python verify_project.py`

The above are static checks only; they do not prove a successful cloud deployment or live AI/search integration.
