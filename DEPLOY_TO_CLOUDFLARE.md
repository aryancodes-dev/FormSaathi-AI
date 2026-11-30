# Cloudflare Git deployment — follow these values

On the Cloudflare “Set up your application” screen after choosing this GitHub repository:

- **Project / Worker name:** `formsaathi-ai` (keep)
- **Build command:** empty
- **Deploy command:** `npx wrangler deploy`
- **Preview command:** empty
- **Preview builds:** Off for the first deployment
- **Protect with Cloudflare Access:** Off (public visitor access)
- **Root directory:** repository root (leave blank/default)
- **Advanced settings / token:** leave automatically generated/default; do not paste or share a token
- **Variables:** none required for the Workers AI binding in the included `wrangler.jsonc`

Then deploy. If Cloudflare presents a permission confirmation, review the permissions and confirm only through the Cloudflare UI. Never send API tokens in chat.


## After deployment

1. Open the deployed `workers.dev` address.
2. Visit `/api/health` — `ai: configured` confirms the binding exists but is **not** a model inference test.
3. Send a simple test prompt in the app with web research turned off.
4. If the AI returns an error, open the Worker logs in Cloudflare and check AI binding/quota/model availability.
5. Test with web research turned on separately. Search is best-effort and may return no sources.
6. Confirm installability on Android Chrome and test offline shell (offline AI is not supported).


## GitHub Pages frontend deployment (repository root)

This project also publishes the static website from the repository root on GitHub Pages. The ZIP contains root copies of `index.html`, `app.js`, `style.css`, `sw.js`, icons, and other static files for GitHub Pages, as well as the `frontend/` directory used by Cloudflare Workers assets. Keep both sets in sync when editing the frontend.

After replacing the repository files with this package, allow GitHub Pages to finish publishing. The browser frontend now calls the Cloudflare Worker API at `https://formsaathi-ai.aryankumarshah05.workers.dev`; it is no longer using relative `/api/*` paths on GitHub Pages.

The Worker CORS allow-list includes `https://aryancodes-dev.github.io` and localhost development origins. If you later use a different custom website domain, add that exact origin to `ALLOWED_ORIGINS` in `worker.js` and redeploy.

## Repair package order

1. Upload/replace the repository files from this ZIP and commit to GitHub.
2. In Cloudflare, deploy the updated root `worker.js` and `wrangler.jsonc` with `npx wrangler deploy` (or your existing Git-connected Worker build).
3. Wait for both GitHub Pages and Cloudflare deployments to finish.
4. Open the Pages site in a private/incognito window or hard-refresh.
5. Open `/api/health` on the Worker URL, then send a test chat with Live web research turned off.
6. Test live web research separately.

Health status only confirms the Worker and AI binding are configured; it does not guarantee model inference or search succeeded.
