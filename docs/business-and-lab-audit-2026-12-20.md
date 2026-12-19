# Business content and Engineering Lab audit — 20 December 2026

## Scope

Reviewed both corporate homepages, shared styles/scripts, both lab entry routes, all existing lab modules and the static deployment configuration. Main at review start: `eeae5b7eb1affc86cc8ea52fdfe07bf73bae4a23`. The four production routes returned HTTP 200 before the proposed changes. Changes are reviewed through a branch preview before production.

## Business content

The previous four short scenarios were plausible but did not explain a real business process, inputs, exception handling, implementation scope or how outcomes could be measured. The revised English and Indonesian homepages identify SPU as a consulting and custom software business in the hero, clarify its service scope and delivery process, and give eight worked examples:

| Scenario | Business problem, proposed solution and observable outcome | Lab demonstration |
|---|---|---|
| Finance | Bank settlements versus sales; unique reference and amount matching, review queue | Reconciliation; 7 unique references, 2 exact matches, 5 exceptions, Rp3.1m matched |
| Sales and inventory | Record movements and compare physical count, review shortages before adjustment | Fixed stock snapshot and count difference |
| Human resources | Consolidate schedules/attendance; manager decides eligible overtime before payroll | Historical attendance reporting; approval demonstrated separately |
| Facilities/security | Validate events and deduplicate retries; investigate records | Local gate-event simulation, invalid/duplicate rejection |
| Purchasing | Check count, projected stock and existing requests before approval | Stock 4 + incoming 5; threshold 10; target 20; suggested 11 |
| Management reporting | Standardize files, validate and flag rows; trace report to source | 76 sample records, 72 valid, 4 rejected; filters and CSV |
| AI-assisted operations | Classify requests and refer uncertain cases to human review; policy lookup | TF-IDF centroid classifier and BM25 lexical retrieval |
| Demand planning | Compare day-ahead methods using historical daily observations, review before replenishment | 84-day synthetic series; weekly baseline next estimate 27 units, backtest MAE 0.79 vs last-value 8.71 |

All figures are explicitly illustrative, not client projects or certified accuracy. The homepage check now validates positive integer sales receipts and duplicate references; refunds/returns are outside its scope. Language variants remain aligned. The lab's business guidance is bilingual; technical controls and results are English. Existing corporate credentials, contact details and noindex policy are preserved; confirm the site's indexing policy and legal entity before a search launch.

## Technical findings and changes

| Area | Finding | Resolution |
|---|---|---|
| Reconciliation | Finance case previously lacked a matching executable exercise | Added a deterministic exact-match module with two input fixtures, unique-reference grouping, exceptions, difference calculation and CSV |
| Inventory and workflow | Reorder suggestion ignored confirmed incoming stock, count differences and already-approved requests; Admin could submit but could not decide their own role's requests | Added physical count and variance, projected stock and target; mismatch blocks requests; pending/approved requests block duplicates; Operator submits and Approver decides; approved intent is not a purchase order |
| Forecast | Irregular observed-date data could mislead visitors about calendar forecasts; aggregate completed quantities were labelled demand | Separate 84-day calendar-daily complete synthetic fixture for one product/branch, with recorded zero and weekly pattern; next-day sales (not demand), rolling origin backtest, last-value and weekly baselines; report MAE/RMSE, prevent selecting on the same evaluation from being called an independent test |
| Classifier | Similar top scores could yield an arbitrary route; scores not probabilities | Abstain for weak feature overlap, threshold or top-two gap below 0.03; small synthetic validation explicitly not a calibrated production model |
| Anomaly and retrieval | Synthetic flags/search needed clearer business meaning | Labels describe order quantities, human investigation, lexical relevance; documents are English-only example policies; no semantic/LLM claim |
| Attendance and events | Last badge event does not prove the person is physically present; historical attendance and gate event fixture are separate | Label last reported direction, note no verified occupancy; explicitly reject invalid and replayed events |
| Reporting | Sales values were described as revenue; export of displayed sales table did not round-trip through schema | Completed recorded order values only; accepted-sales CSV uses import schema (may transform formula-like strings) |
| Monitoring | API existence and synchronous rendering could be mistaken for measured system performance | State exactly what is checked and excluded. No worker/WASM execution, production uptime, backend or security certification |

## Security review

Scope: public static HTML/JS/CSS, synthetic client-side input, browser IndexedDB, data export, same-origin HEAD request, security headers, dependencies and local Chromium behavior. There is no authenticated backend, cloud storage, database service, privileged action or payment integration to test in this project. This is a code review, local adversarial-input regression test and configuration review, not a third-party penetration test or certification.

| Finding | Risk in this demo | Change / evidence |
|---|---|---|
| Untrusted CSV text / metadata | Excessively long invalid fields could be stored and rendered; hidden control/format characters could obscure identifiers; '*' conflicted with the all-branches filter | 1 MiB, 5,000 rows and 7-column bounds; strict UTF-8 decoding, NFC, length/range/date checks, reserved wildcard and hidden characters rejected, exception previews truncated and sanitized |
| Spreadsheet formula injection | CSV import/export boundary can activate formula-shaped text in spreadsheet software | NFKC-aware detection for leading formula/control/format characters, alphanumeric TEXT: prefix, quote escaping, numeric results kept numeric. Export warning and regression tests. Not a universal guarantee across spreadsheet programs or subsequent edits. |
| DOM XSS / prototype pollution | Imported/stored data must not become markup, executable code or special object keys | DOM textContent and createElement, allowlisted fixed sources, Map/Set for grouping; reviewed all public scripts for dynamic HTML/eval/document.write and network calls. Local browser test used harmless script-shaped text, verified no HTML node was created. |
| IndexedDB tampering | Client can modify local state; old validation insufficient for request/event semantic consistency | Reconstruct accepted records and derived totals, strict v2 schema, verify request references and quantity, role/status consistency, timestamp, identifier uniqueness and active request uniqueness; bounded history/records. Invalid saved state falls back to memory with visible warning. |
| Concurrent tabs | Stale snapshot could overwrite another tab's recorded changes | Atomic read/compare/write revision check in IndexedDB transaction; conflict stops persistence and explicitly prompts refresh/export. Local two-tab test passed. |
| Network & browser capabilities | Unnecessary browser permissions, frames/workers and broad implicit CSP | Explicit script/style/connect same-origin, no nested frames or workers, deny frame embedding, no form submission, no referrer, nosniff and camera/microphone/location/payment/USB denied. HEAD probe is fixed same-origin, no credentials, no redirects. Header policy preserves existing remote credential images on corporate homepage. |
| Authorization / audit | Anyone can change roles or edit local storage | Intentional public simulation: explicit non-security boundary. No secrets or personal data should be entered. History editable, not immutable; SHA-256 is an example primitive, not authentication. |
| Dependencies | No runtime package dependencies; development toolchain still has supply-chain risk | Pinned Wrangler and committed the generated npm lockfile with integrity hashes. Clean npm ci, npm audit (zero advisories on review date, not a guarantee), and Wrangler dry-run all passed. |

No high- or critical-severity exploitable issue was identified within this reviewed static-demo scope. Real production applications still require server-side identity/authorization, request validation, secure secrets management, authenticated integrations, audit integrity, backups, privacy controls, monitoring and a separate threat model/security test. IndexedDB is shared by this origin and is not confidential or tamper-proof. Imported CSV must be invented data; the public lab should never receive actual business records. Existing browser-local simulated workflow/event/history records from schema v1 start fresh because policy semantics changed; valid v1 sales records are restored when they pass the updated validation. To clear invalid storage, use browser site-data settings (only synthetic records should exist).

References: [OWASP HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html), [OWASP DOM XSS prevention](https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html), [OWASP CSV Injection](https://owasp.org/www-community/attacks/CSV_Injection).

## Repeatable tests

- `npm test`: isolated Node.js regression suite for input parsing, formulas, financial matching, replenishment, forecasting, model/retrieval sanity, timestamp validation and local snapshot reconstruction.
- `npm run check`: Wrangler dry-run of the static assets.
- Browser smoke test (optional QA tooling, not published): `npm install --no-save playwright`, then `npx playwright install chromium`, then `node tests/browser-smoke.cjs`. Set CHROMIUM_EXECUTABLE to use an existing compatible Chromium binary. Test runs against an ephemeral local HTTP server using the site's real headers and does not send test data to production. Browser test checks both homepages, all eight scenario tabs, all eleven modules, invalid and duplicate device events, CSV with malicious-looking inert test strings, local persistence, cross-route behavior, conflict protection, and a 390px mobile viewport. External corporate credential logos are blocked during this test; it does not verify their remote availability.
- Use the resulting branch preview to review the website visually, then merge only after approval and verify the production paths.
