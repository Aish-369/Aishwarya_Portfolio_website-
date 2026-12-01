# Aishwarya Pawar — Portfolio

A static portfolio website. The existing visual design is intentionally preserved. Tailwind CSS is built locally, fonts are self-hosted, and deployment security headers are included.

## Requirements

- Node.js 18 or newer
- npm

## Local development and verification

```bash
npm ci
npm test
npm run build
```

To generate canonical URLs and a sitemap for a manual production build:

```bash
# macOS / Linux
SITE_URL=https://your-domain.com npm run build

# Windows PowerShell
$env:SITE_URL="https://your-domain.com"
npm run build
```

Netlify production builds automatically use Netlify's primary site URL when `CONTEXT=production`. Deploy previews deliberately omit canonical URLs and the sitemap so preview domains are not advertised to search engines.

The deployable website is generated in `dist/`. Do not edit generated files directly; update their source files under `src/` and rebuild.

## Source assets

The checked-in image files in `src/images/` are:

- `aishhh.png`
- `soultalk_app.png`
- `trophy.jpeg`
- `wolfie.png`
- `wolfie2.png`

The build copies the available images automatically. Keep filenames and references in sync when replacing assets.

## Contact form

The contact form currently uses a mail-app fallback. To enable hosted form delivery, configure `FORM_ENDPOINT` in `src/js/main.js` with your HTTPS Formspree endpoint. This requires creating/configuring the form with the provider; no endpoint or credentials are committed to this repository.

If a different provider is used, update the CSP `connect-src` and `form-action` directives in `src/index.html`, `src/privacy.html`, `src/static/_headers`, and `src/static/vercel.json`.

## Deployment

Build the site and publish the contents of `dist/`.

- Netlify: publish `dist/`; its `_headers` file configures response headers. Production builds derive canonical URLs and the sitemap from Netlify's primary site URL.
- Vercel: publish `dist/`; its `vercel.json` configures response headers.
- GitHub Pages: publish `dist/`; GitHub Pages does not apply the custom response-header file, so only supported HTML meta policies apply.

## Quality and security checks

- `npm test` runs dependency-free Node.js checks for HTML anchors/IDs, local images, external-link safety, JavaScript syntax, contact form wiring, lockfile consistency, security headers, and build inputs.
- GitHub Actions runs `npm ci`, `npm audit`, tests, and a production build with canonical URL and sitemap verification for pushes and pull requests.
- Dependabot checks npm and GitHub Actions dependencies weekly. Tailwind CSS major upgrades are intentionally held back until the v3-based build configuration is migrated and visually regression-tested.
- No frontend redesign, analytics, tracking scripts, or runtime framework has been introduced.
