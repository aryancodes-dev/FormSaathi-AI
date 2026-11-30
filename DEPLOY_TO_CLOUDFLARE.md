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


## Frontend CORS note
The Worker now permits the GitHub Pages frontend origin `https://aryancodes-dev.github.io`. If you change the frontend hosting domain, update the `ALLOWED_ORIGINS` set in `worker.js` before deployment.
