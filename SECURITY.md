# Security notes
- This Cloudflare Worker build serves the frontend and API from the same origin. It does not require a local server, Docker, Ollama, or a client-side API key.
- AI inference is through Cloudflare Workers AI binding. Usage is subject to account quotas, provider availability, and model limits.
- The Worker applies input validation, a request-size limit, same-origin checks, security headers, and a best-effort per-isolate rate limiter. The rate limiter is ephemeral and is not a durable/global security control.
- Do not send personal identifiers, Aadhaar, OTPs, passwords, PINs, bank details, or confidential documents.
- Search results and AI outputs may be inaccurate or malicious. Search links are not independently verified; automated official-domain labeling is only a hostname check.
- The app does not provide government authentication, application submission, payments, approval, or status tracking.
- Before a large public launch, consider Cloudflare WAF/Turnstile, stronger rate limiting, monitoring, incident response, privacy/legal review, and a contact/abuse-report process.
- Report suspected vulnerabilities privately to the project maintainer; do not include secrets in reports.
