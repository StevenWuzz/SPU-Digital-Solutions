# SPU Digital Solutions

Standalone corporate website for SPU Digital Solutions, prepared for Cloudflare Workers with Static Assets. The current page is a temporary deployment smoke test, not the migrated production website or Engineering Lab.

## Structure

- `public/`: the only directory published to visitors (HTML, CSS, images, static headers and 404 page).
- `wrangler.jsonc`: assets-only Worker configuration, with no server-side runtime required.
- `package.json`: pinned Wrangler development dependency and local commands.
- `.nvmrc`: Node.js 22 baseline.

## Local development

Use Node.js 22 or newer supported LTS and npm.

```sh
npm install
npm run dev
npm run check
```

Open the local address printed by Wrangler. The check command performs a deployment dry run, not a production deployment. Commit the npm-generated `package-lock.json` after the first successful install; it is intentionally not fabricated. Subsequent installs can use `npm ci`.

## Cloudflare Workers Builds

Connect this repository to a Worker using the following settings:

| Setting | Value |
| --- | --- |
| Project name | spu-digital-solutions |
| Production branch | main |
| Root directory | / (repository root) |
| Build command | Leave empty (no bundling needed) |
| Deploy command | npx wrangler deploy |
| Preview command | Keep the Cloudflare default, or use npx wrangler versions upload for version previews |
| NODE_VERSION (if required) | 22 |

Cloudflare installs dependencies during its build process. Test the generated workers.dev URL before connecting the custom domain. In Worker Settings > Domains & Routes, add spudigital.com as a Custom Domain once the DNS zone is active. Remove conflicting temporary DNS records if necessary. Configure www separately (e.g. a redirect preserving paths and query strings). Do not modify email MX/TXT records for this deployment.

For manual deployment (requires Cloudflare authentication):

```sh
npm run deploy
```

## Release checklist

- Verify the homepage, stylesheet, favicon and an unknown URL (404).
- Confirm HTTPS and canonical-domain redirect.
- Migrate the final standalone website and remove its temporary noindex meta tag only when approved for public launch.
- Review the strict temporary Content Security Policy before adding scripts, analytics, forms or external resources.
- Keep Engineering Lab as a separate deployment at lab.spudigital.com; test WASM, Workers and origin-specific storage after migration.
- Do not commit credentials, private client data, or API secrets. This repository is currently public; `private: true` in package.json prevents npm publication, not GitHub visibility.

## References

- [Cloudflare static assets](https://developers.cloudflare.com/workers/static-assets/)
- [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
