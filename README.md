# FormSaathi AI — reviewed, no canned answers

A self-hosted civic-information helper. It runs a real local language model (Ollama) and attempts live web search. It does **not** use hardcoded demo replies. If AI is unavailable, it displays an error instead of faking an answer.


## Reality / scope

**Implemented in this ZIP:**
- Real local inference via Ollama; default `gemma3:4b` model pulled at first startup.
- Search attempt for each chat question (DuckDuckGo HTML; may be blocked, empty, or non-authoritative).
- Source links shown as search results. Official-domain status is a hostname classification only, not proof that content is correct/current.
- Preliminary scheme/eligibility reasoning based on model plus supplied evidence. It is not an official decision or verification.
- Multilingual text prompting; browser-dependent speech-to-text and speech playback.
- PWA manifest, install prompt in supported browsers, app icons, service worker for the shell, offline fallback, and responsive UI.
- Chat is not persisted to a server or local storage by this build.

**Not implemented (not faked):**
- Government portal authentication, application submission, payment, approval, application-status tracking, or official eligibility decisions.
- A curated, versioned government scheme database or guaranteed real-time official-source validation.
- Cloud-hosted AI endpoint. Local AI is run on the machine hosting Docker; this is not an AI service hosted for your phone.
- Play Store-ready Android APK/AAB. The web app is PWA-installable; Android store packaging is a separate step below.

Do not enter Aadhaar numbers, OTPs, passwords, bank account numbers, PINs, or sensitive documents in chat. AI output may be wrong. Confirm scheme conditions on official portals.

## Start on Windows (Docker Desktop)
1. Install Docker Desktop: https://www.docker.com/products/docker-desktop/
2. Start Docker Desktop and wait for it to be ready.
3. Extract this folder and double-click `start_windows.bat`.
4. First start downloads Docker images and the model (several GB; may take a while).
5. Open **http://localhost:8080**.

Alternative: in this folder, run `docker compose up --build`. Wait for `model-setup` to finish. Health/status is at `http://localhost:8080/api/health`.
Stop with `docker compose down`. Preserve the model by not adding `-v`; `docker compose down -v` removes model storage.

## PWA install

- Local install testing: open `http://localhost:8080` in a supported Chromium browser. Chrome/Edge on desktop show the install control when installability criteria are met; on Android Chrome use menu **Install app** / **Add to Home screen** if offered.
- A PWA for public use requires a public HTTPS website. `localhost` is installable for development but is not a public deployment.
- Service worker caches the static app shell only. It does not cache chat/API responses and offline chat will not work.
- To deploy publicly, host the frontend and API on HTTPS, configure a secure reverse proxy, authentication/rate limiting, privacy notice, monitoring and appropriate AI/search policies. The included compose ports are bound to loopback to reduce accidental exposure. The sample nginx route is intended for local use.

## Play Store path (PWA -> Android)

The PWA itself can be installed by users in Chrome. To distribute through Google Play, package the HTTPS-hosted PWA as a Trusted Web Activity (TWA) using Bubblewrap after the website is live:

1. Deploy the PWA to an HTTPS domain you control.
2. Install Node.js LTS and Android Studio/Android SDK on your build machine.
3. Install Bubblewrap: `npm install -g @bubblewrap/cli`.
4. Run `bubblewrap init --manifest https://YOUR_DOMAIN/manifest.webmanifest` and follow the prompts using your app identity and signing key.
5. Build an Android App Bundle using Bubblewrap's generated project (`bubblewrap build`). Keep your signing key backed up securely.
6. Host `/.well-known/assetlinks.json` with the Digital Asset Links values generated for your signed app; verify the TWA association.
7. Test the signed AAB on real Android devices and complete Play Console policy, privacy, target SDK, data-safety, and store-listing requirements before submission.

This is a deployment checklist, not a prebuilt or verified Play Store package. Do not upload until testing and Play requirements are complete.


## Browser voice support

Speech recognition is provided by the browser and may depend on browser version, language availability, microphone permission, and network/provider services. Speech synthesis uses the device/browser voices. If unavailable, use text chat.


## Developer checks

Run Python syntax check:

```bash
python -m py_compile backend/app.py
```

Check JavaScript syntax with Node if installed:

```bash
node --check frontend/app.js
node --check frontend/sw.js
```

Check Compose configuration:

```bash
docker compose config
```

These static checks do not replace a live Docker/model/web-search integration test.

## Service endpoints (local)
- Web: `http://localhost:8080`
- API health: `http://localhost:8080/api/health`
- Ollama is bound to loopback on port 11434.

## SEO deployment reminder
`frontend/sitemap.xml` contains a domain placeholder. Replace it with the real HTTPS host before publishing. SEO metadata and crawler files do not guarantee ranking or AI search visibility.

## License
MIT (review third-party components and applicable service policies before redistribution).
