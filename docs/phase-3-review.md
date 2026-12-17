# Phase 3: standalone site review

## Source and scope
- Live reference: https://www.spu.co.id/page/digital-solutions (content reviewed December 17, 2026).
- Preserve the five capabilities, four use-case categories, individual engineering credentials, three-stage engagement model, product discovery and existing contact methods.
- The live source identifies the legal entity as PT. Sentra Prima Utama Expertindo. Confirm the legal name before launch.
- Previous website had legacy store navigation, catalog and unrelated content around the digital division; the standalone site removes that dependency.
- Engineering Lab currently stays on the original site. No independent lab deployment, source migration, or full runtime audit is claimed.

## Design and architecture
- Dependency-free static HTML and shared CSS, not Astro at this stage; there is no compelling build requirement for two pages.
- English at / and Bahasa Indonesia at /id/, with identical section anchors, visible language links and hreflang/canonical metadata.
- Editorial green/neutral palette, diagram, responsive grids, visible focus states, keyboard skip link; no client-side JavaScript.
- Existing public contact address and WhatsApp link retained from the original page. Email purchase deferred.
- Prior employers are text only, not partner logos. Application examples and product discovery are explicitly illustrative.
- Keep noindex during review. Remove only at approved launch, then add sitemap and robots policy. Confirm preview URLs are not indexed; consider X-Robots-Tag on preview host separately.
- Current restrictive static CSP is compatible with this self-contained website. Reassess for independent Engineering Lab rather than weakening the corporate site.

## Manual preview acceptance checks
1. Open both routes using Cloudflare preview or local Wrangler.
2. Test 320, 375, 768, 1024 and 1440 px widths; check no clipping or horizontal scrolling, nav and CTA visibility.
3. Keyboard navigate through skip link, nav, language links and CTAs; check focus and headings.
4. Verify existing email, WhatsApp, LinkedIn, original demo and parent site targets; confirm Indonesian copy and legal name.
5. Validate HTTPS, www redirect, error page, canonical/hreflang, CSP and browser console.
6. Test with a screen reader, automated accessibility checker and Lighthouse; do not claim scores before testing.
7. Verify Cloudflare preview is connected to this branch and approval before merge.
8. At launch, remove noindex, add sitemap, validate canonical URLs and submit to search engines; defer analytics and Zoho until approved.

No production DNS, Worker settings, npm dependencies, or email configuration are changed by this PR.
