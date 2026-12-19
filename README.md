# SPU Digital Solutions

Corporate website and interactive Engineering Lab for SPU Digital Solutions, hosted on Cloudflare Workers with Static Assets. No server-side runtime is required for these demonstrations.

## Structure

- `public/index.html` and `public/id/index.html`: English and Indonesian corporate pages.
- `public/lab/index.html` and `public/id/lab/index.html`: standalone Engineering Lab entry pages. Business guides are in English and Indonesian; technical controls and results are currently in English.
- `public/css/engineering-lab.css` and `public/js/engineering-lab.js`: shared styles and functional demonstration logic.
- `public/`: the static asset directory, including shared site assets, headers and 404 page.
- `wrangler.jsonc`: assets-only Worker configuration.
- `package.json`: pinned Wrangler dependency and local commands.
- `.nvmrc`: Node.js 22 baseline.

## Local development

Use Node.js 22 or newer supported LTS and npm.

```sh
npm ci
npm run dev
npm test
npm run check
```

Open the local address printed by Wrangler. Visit both `/lab/` and `/id/lab/`. The check command performs a deployment dry run, not a production deployment. The committed `package-lock.json` pins the dependency tree for repeatable installs and audits.

## Cloudflare Workers Builds

The existing Worker and custom domain are reused. No separate Worker, subdomain or new DNS record is needed for the lab.

| Setting | Value |
| --- | --- |
| Worker name | spu-digital-solutions |
| Production branch | main |
| Root directory | / (repository root) |
| Build command | Leave empty (no bundling needed) |
| Deploy command | npx wrangler deploy |
| Preview builds | Enable for non-production branches if not already enabled |
| NODE_VERSION (if required) | 22 |

Keep the existing working preview command and domain configuration. Do not modify email MX/TXT records. Review the branch preview before merging into main; after merging, check the production build and the live URLs. Preview deployments have their own browser origin and local demo data.

For manual deployment (requires Cloudflare authentication; publishes to production):

```sh
npm run deploy
```

## Engineering Lab migration

The lab was recovered from the original SPU Digital Solutions page and runs as a standalone static application without its legacy iframe. It provides eleven modules (Overview, Sales, Inventory, Workforce, Data Engineering, Reconciliation, Workflows, Integrations, Applied AI and ML, Access Control, and System Monitor).

Only synthetic records should be entered. The lab is a client-side demonstration, not a hosted enterprise system. Role checks and device events are simulations, the AI examples run locally, and the monitor detects browser API availability rather than benchmarking Web Workers or WebAssembly execution.

The old site and the new site use different origins. IndexedDB records on the legacy origin cannot automatically carry over. The new lab starts with the sample dataset; users can export their synthetic sales CSV in the old lab and import it in the new one if they want to preserve those sales records. The English and Indonesian entry routes on the new origin share browser-local state. Other legacy local state starts fresh. The schema-v2 upgrade also starts the purchase and event simulations fresh on this origin while keeping valid saved sales data. The lab uses optimistic revision checks to avoid stale-tab overwrites. The old page remains intact until the new deployment is verified.

## Release checklist

- Verify the homepage, stylesheet, favicon and an unknown URL (404).
- Confirm HTTPS and the custom domain; keep the existing indexing policy unless intentionally changed.
- Open the lab from both corporate homepages and confirm page navigation, language links and return links.
- Visit all eleven modules. Filter the sales data, export the sample CSV, import a synthetic CSV, and inspect rejected records.
- Run reconciliation to identify two exact matches and five exception references. Create a simulated purchase request as Operator and decide it as Approver. Generate a device event, replay it, and send an invalid event to verify validation.
- Exercise forecasting, classification, anomaly detection and document retrieval; verify role simulation and browser diagnostics.
- Refresh the page and verify that local demo data persists where IndexedDB is available. Reset sample records after testing.
- Verify the lab on phone and desktop. Check the browser console for script and Content Security Policy errors.
- Check that the new paths load on the production custom domain after deployment. Only then consider replacing the legacy lab entry point with a link to the new site.
- Do not commit credentials, private client data or API secrets. The repository is public.

## Business and security audit

See [Business content and Engineering Lab audit](docs/business-and-lab-audit-2026-12-20.md) for the eight worked business scenarios, security findings, scope limitations and repeatable tests.

## References

- [Cloudflare static assets](https://developers.cloudflare.com/workers/static-assets/)
- [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
