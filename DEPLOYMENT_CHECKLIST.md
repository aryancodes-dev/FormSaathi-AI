# Deployment & release checklist (before a public launch)


## Must be completed by the project owner
- [ ] Choose and register a domain; configure DNS and HTTPS.
- [ ] Replace sitemap placeholder with actual domain; review robots/canonical/social metadata.
- [ ] Configure hosted backend with access control, quotas/rate limits, TLS, monitoring, secure secrets, and model resource planning. Do not publicly expose Ollama or an unauthenticated FastAPI endpoint.
- [ ] Review AI provider/model license, search-provider terms, data handling, and India privacy/legal requirements.
- [ ] Test live search, model failures, source quality, Bengali/Hindi speech, screen readers, mobile sizing, keyboard navigation, and reduced-motion settings.
- [ ] Create privacy notice, terms, contact/support, content-update/source policies, abuse-reporting process, and retention/deletion policy for public deployment.
- [ ] Remove placeholder sitemap/domain and verify links/crawlers.
- [ ] Build TWA/AAB only after HTTPS deployment; verify Digital Asset Links, signing, app icons, screenshots, target SDK, Play Data Safety, permissions, and Play policy compliance.
- [ ] Run automated tests and a manual device acceptance test; this archive's checks are static, not production acceptance.
