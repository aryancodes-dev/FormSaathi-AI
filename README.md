# FormSaathi AI

A voice-first, multilingual prototype helping people understand public services and government schemes in simpler language.

## Features
- Mobile-first interface with Hindi, Bengali and English language modes
- Browser speech recognition (Chrome/Edge where supported) and text-to-speech
- Guided question flow, document checklist, and next-step guidance
- Follow-up conversation, repeat response, text fallback
- FastAPI backend with demo responses (no API key required)
- Docker Compose: one-command startup

> **Prototype disclaimer:** Scheme guidance is illustrative. The app does not submit applications or guarantee eligibility. Verify current rules with official government sources before acting.

## Run with Docker
Prerequisite: Docker Desktop / Docker Engine installed.

```bash
docker compose up --build
```

Then open http://localhost:8080

## Run without Docker
Backend:
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8000
```
Frontend: serve `frontend` directory with any static server and configure API URL to backend. Easiest with Docker Compose.

## Voice support
Speech recognition is browser-dependent. Use Chrome or Edge and allow microphone access. If voice recognition is unavailable, use the text input. Browser voice is processed by browser/device speech services and may require internet; do not speak sensitive personal data.

## Project layout
- `frontend/` UI
- `backend/` API
- `pitch_deck.pdf` pitch deck
- `youtube_demo_script.md` demo script
- `Dockerfile` backend
- `docker-compose.yml` complete stack

## Submission checklist
- [ ] Public GitHub repository with code and Docker files
- [ ] YouTube demo (public or unlisted, <=3 minutes)
- [ ] Pitch deck PDF <=10 MB
- [ ] Optional deployed live link

## Discoverability and accessibility files
The frontend includes `robots.txt`, `sitemap.xml`, `llms.txt`, a web manifest, SVG favicon, metadata, Open Graph, Twitter metadata and JSON-LD. Replace the placeholder domain before production deployment. SEO does not guarantee rankings or AI citations.

Also included: 404 page, SEO/SXO launch checklist, focus-visible states, skip navigation and reduced-motion support.
