# Use-case presentation revision — 20 December 2026

The previous version provided comprehensive business cases but required reading three substantial paragraphs before the example and benefit were understood. The redesign preserves the full bilingual context while presenting the essential information visually.

## Visible hierarchy

1. A short, recognizable business problem.
2. A purpose-built visual instrument with exact, synthetic figures and a clearly labeled result.
3. A three-step proposed solution, an intended business benefit and practical measurement criteria.
4. Links to the relevant functional Engineering Lab module or a project discussion.
5. Native, collapsed-by-default implementation details containing the prior full business context, implementation requirements and measurement/limitations.

Eight illustrations deliberately use different structures, not an identical ledger repeated eight times.

| Case | Visual | Accuracy / explanation |
| --- | --- | --- |
| Finance | Side-by-side source records and exception card | Rp1,280,000 − Rp1,250,000 = Rp30,000; discrepancy requires review, not proof of fraud or loss |
| Inventory | Opening-minus-dispatched equation and count comparison | 40 − 12 = 28 expected; actual 26, shortage 2; both bars share 40-unit scale |
| HR | Shift-exit timeline and review gate | Two hours elapsed, but approval is pending; attendance alone does not establish overtime entitlement |
| Facilities | Two deliveries of one event and accepted/rejected outcomes | Stable shared event ID, one record; no live hardware |
| Purchasing | Stock/receipt/proposed quantity bar with threshold | 4 + 5 = 9 projected; threshold 10; target 20; suggestion 11, not yet inventory |
| Reporting | Receipt count and proportionate validated/exception bar | 72 + 4 = 76; 1 duplicate and 3 rejected rows; validation is not verification of underlying sales |
| AI triage | Request and candidate team selection | Finance is suggested for sample message; no invented confidence score, uncertain messages reviewed manually |
| Demand planning | Estimates and comparative error bars | Next Monday estimate 27; two methods' mean absolute error 0.79 and 8.71 on the synthetic series, not real client performance |

Visual data are illustrative, not live telemetry. The charts are CSS and semantic HTML with the actual values expressed as text, not decorative images; color is supplemental. The diagrams are not externally fetched and require no new script or dependency. Existing tab functionality and the real Lab are preserved. Motion is a brief entrance effect on selected cases and respects reduced-motion preferences.

## QA

- All eight cases in both languages tested at 320, 390, 768 and 1440 CSS pixels in Chromium, including tab keyboard navigation, expandable detail, exact Lab route and horizontal overflow checks.
- Captured desktop and mobile screenshots for all eight visual cases and checked representative panels visually. Checked reduced-motion and animation-enabled modes.
- Tested JavaScript-disabled rendering: all cases and native expandable details remain accessible.
- Existing 18 automated regression tests and full browser smoke test across all 11 Lab modules passed. Wrangler dry-run passed. No new JavaScript, permissions, runtime data collection or application dependencies were added.

The existing Lab’s English technical controls and bilingual business guidance and existing production indexing policy are unchanged. This is a UI/content revision, not a new security certification or client implementation.
