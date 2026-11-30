# Cloudflare Workers deployment checklist

## Included in this archive
- `wrangler.jsonc`: Worker entry, static frontend assets, Workers AI binding, API routes, dynamic robots/sitemap routes, observability.
- `worker.js`: Cloudflare AI chat, best-effort search, validation, basic ephemeral throttling, security headers, and CORS for the GitHub Pages frontend.
- `frontend/`: static installable PWA.


## Frontend / API connection
- Frontend now sends chat and health requests to `https://formsaathi-ai.aryankumarshah05.workers.dev`.
- Worker allows CORS from `https://aryancodes-dev.github.io`.
- Markdown headings, bold text, lists, links, and inline code are rendered as readable elements.
- Empty list items and the noisy no-search-results warning are removed from the chat UI.
- Service worker cache was bumped to v3 so clients can refresh updated frontend assets.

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
