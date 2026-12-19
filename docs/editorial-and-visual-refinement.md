# Bilingual editorial and visual refinement

## Editorial approach
- English and Indonesian homepage copy revised as separate natural-language editions. Lead with recognisable business situations and specific deliverables rather than broad technology claims.
- The homepage contains no prose semicolons or em dashes; its three em dashes are placeholders for unknown values. Technical labels and file formats remain where they serve a purpose.
- Use case introductions, process steps, benefits and optional implementation notes have different jobs. The optional notes describe prerequisites, production considerations and demo scope, rather than repeating the business story.
- The hero has an immediate link to the business examples. Demo and consultation actions now sit alongside the business outcome.
- Lab introductory text, bilingual business guides and technical explanations have been revised without changing the demonstrated calculations, simulation state, import/export rules, security controls or module navigation. The Indonesian Lab still has English technical controls and outputs.

## Visual details and data provenance
| Case | Refinement and boundary |
| --- | --- |
| Reconciliation | TX-701 shows Rp30,000 difference. Across seven unique references, two exact matches, one amount difference, two missing-side references and two duplicate references. |
| Inventory | Aligns the Surabaya Control panel example to the lab's 26 recorded units and 24 counted units. 38 opening minus 12 dispatched is an illustrative movement history, not a live ledger. Bars are scaled to 38. |
| Workforce | Shift end and exit time leave two hours elapsed. Two hours requested, none approved yet. The actual lab reports attendance and does not calculate payroll or approve overtime. |
| Device events | One badge event with two deliveries of the same ID yields one record. Identity and event type are explicit. No live hardware. |
| Purchasing | Four book and counted units, five incoming, projected nine, reorder point ten, target twenty, suggested eleven. Count and duplicate-request checks shown. A request does not place an order. |
| Reporting | 76 rows in the fictional dataset, 72 accepted and 4 rejected (one duplicate ID, one zero quantity, one invalid date and one missing product). Passing checks is not proof that a sale occurred. |
| AI classification | The sample Indonesian request is classified as Finance by the default local model. Departments represent destinations, not probabilities. Payment approval is out of scope. |
| Forecast | Actual last seven synthetic daily values: 27, 29, 34, 29, 36, 16, 10. Same-weekday forecast 27, mean absolute error 0.79 against 8.71 for previous-day baseline on 34 prior-date predictions within 84 days of fictional data. No guarantee of future accuracy. |

## Checks
19 unit/regression checks, including a new cross-surface check for sample values in both homepage languages. Chromium smoke includes all eight examples in both languages at four viewport widths, keyboard and disclosure behaviour, all eleven lab modules, CSV guards, persistence and concurrent writes, CSP and page errors. Visual QA included desktop and mobile screenshots, reduced-motion and animation behaviour, and JavaScript-free access to static cases. Wrangler deployment dry run included.

No new external libraries or services, no changes to the real production site until merged, and no claim of a new penetration test.
