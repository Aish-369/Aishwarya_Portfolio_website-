// Builds the deploy-ready folder: dist/
// Usage:  npm run build            (no canonical/sitemap)
//         SITE_URL=https://your-domain.com npm run build
// Netlify production builds use its primary URL automatically.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');
const netlifyProductionUrl = process.env.CONTEXT === 'production' ? process.env.URL : '';
const SITE = (process.env.SITE_URL || netlifyProductionUrl || '').trim().replace(/\/+$/, '');

if (SITE && !/^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(SITE)) {
  console.error('SITE_URL must start with https:// (example: https://aishwarya.dev)');
  process.exit(1);
}

const MARK = '%SITE_URL%';
const fill = (text) =>
  SITE
    ? text.split(MARK).join(SITE)
    : text
        .split('\n')
        .filter((line) => !line.includes(MARK))
        .join('\n');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'assets', 'css'), { recursive: true });
fs.mkdirSync(path.join(dist, 'assets', 'js'), { recursive: true });
fs.mkdirSync(path.join(dist, 'assets', 'fonts'), { recursive: true });
fs.mkdirSync(path.join(dist, 'images'), { recursive: true });

// HTML pages
for (const page of ['index.html', 'privacy.html', '404.html']) {
  const text = fs.readFileSync(path.join(src, page), 'utf8');
  fs.writeFileSync(path.join(dist, page), fill(text));
}

// JS
fs.copyFileSync(path.join(src, 'js', 'main.js'), path.join(dist, 'assets', 'js', 'main.js'));

// Required visual assets: fail the build instead of silently deploying broken image paths.
const imgDir = path.join(src, 'images');
const requiredImages = ['aishhh.png', 'soultalk_app.png', 'trophy.jpeg', 'wolfie.png', 'wolfie2.png'];
for (const file of requiredImages) {
  const source = path.join(imgDir, file);
  if (!fs.existsSync(source) || !fs.statSync(source).isFile() || fs.statSync(source).size === 0) {
    console.error(`Missing required portfolio image: src/images/${file}`);
    process.exit(1);
  }
  fs.copyFileSync(source, path.join(dist, 'images', file));
}
// Static files (favicon, robots.txt, _headers, vercel.json)
const staticDir = path.join(src, 'static');
for (const f of fs.readdirSync(staticDir)) {
  const from = path.join(staticDir, f);
  const to = path.join(dist, f);
  if (/\.(txt|svg|json|xml)$/.test(f)) fs.writeFileSync(to, fill(fs.readFileSync(from, 'utf8')));
  else fs.copyFileSync(from, to);
}

// Self-hosted fonts from npm packages
const fonts = [
  ['@fontsource-variable/caveat', 'caveat-latin-wght-normal.woff2'],
  ['@fontsource-variable/dm-sans', 'dm-sans-latin-wght-normal.woff2'],
];
for (const [pkg, file] of fonts) {
  const from = path.join(root, 'node_modules', pkg, 'files', file);
  if (!fs.existsSync(from)) {
    console.error(`Missing font ${file}. Run "npm install" first.`);
    process.exit(1);
  }
  fs.copyFileSync(from, path.join(dist, 'assets', 'fonts', file));
}

// sitemap only when the real production domain is known
if (SITE) {
  const lastmod = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(
    path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE}/</loc><lastmod>${lastmod}</lastmod></url>\n  <url><loc>${SITE}/privacy.html</loc><lastmod>${lastmod}</lastmod></url>\n</urlset>\n`
  );
}

const buildRef = process.env.COMMIT_REF || process.env.GITHUB_SHA || 'local';
fs.writeFileSync(path.join(dist, 'build-info.txt'), buildRef + '\n');

console.log('dist/ ready' + (SITE ? ` for ${SITE}` : ' (no SITE_URL set: canonical/sitemap skipped)'));
