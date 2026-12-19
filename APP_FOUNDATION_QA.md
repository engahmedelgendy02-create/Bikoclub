# Issue #4 — app foundation

Separate branch from review/biko-v16. No deployment, merge, gameplay changes, or service-worker registration. The new parent-only guide links the manifest; no install prompts are injected into children's pages. Same-origin, root-relative start URL, scope, icons, and existing routes work on future company domains. The 192 and 512 PNG icons derive from the approved logo on a safe-area background.

## Actual Chrome QA
- 320, 375 and 430 CSS px, Arabic and English: all six layouts passed with no horizontal overflow (desktop Chrome iframe viewport sizes, not a physical handset).
- Manifest HTTP 200 with application/manifest+json; both real PNG icons HTTP 200, 192×192 and 512×512. Ten route responses HTTP 200, including the root redirect and install guide.
- Clicked the parent-page install link; Arabic guide opened. No registered service workers in isolated local preview. No private page caching or offline feature added.
- Actual Android/iOS home-screen installation and standalone launch still need physical devices after HTTPS domain deployment; browser-specific install affordances vary. The manifest is linked on the parent guide only, deliberately.

Reproduce: temporarily copy qa/app-foundation-qa.html to public/pwa-qa.html, start the project locally, and visit /pwa-qa.html. Remove the copy before deployment. Raw results: qa/app-foundation-results.json. Mobile screenshots: BIKO-pwa-375-ar.jpg and BIKO-pwa-430-en.jpg (shared separately with owner).
