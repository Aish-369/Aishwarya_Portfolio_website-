import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pages = ['src/index.html', 'src/privacy.html', 'src/404.html'];

test('all HTML pages have unique IDs and valid in-page links', () => {
  for (const file of pages) {
    const html = read(file);
    const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, file + ' contains duplicate IDs');
    for (const [, target] of html.matchAll(/href=["']#([^"']*)["']/g)) {
      if (target) assert.ok(ids.includes(target), file + ' links to missing #' + target);
    }
  }
});

test('all referenced local images exist in the source tree', () => {
  const html = read('src/index.html') + read('src/privacy.html') + read('src/404.html');
  for (const [, src] of html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
    if (/^(https?:|data:)/i.test(src)) continue;
    const file = src.startsWith('/images/')
      ? path.join(root, 'src', src.slice(1))
      : path.join(root, 'src', 'static', src);
    assert.ok(fs.existsSync(file), 'Missing local image: ' + src);
  }
});

test('Netlify publishes the production build output', () => {
  const config = read('netlify.toml');
  assert.match(config, /^\[build\]/m);
  assert.match(config, /^\s*command\s*=\s*["']npm run build["']/m);
  assert.match(config, /^\s*publish\s*=\s*["']dist["']/m);
});

test('new-tab external links use noopener protection', () => {
  for (const file of pages) {
    const html = read(file);
    for (const match of html.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)) {
      const tag = match[0];
      const rel = tag.match(/rel=["']([^"']*)["']/i)?.[1]?.split(/\s+/) ?? [];
      assert.ok(rel.includes('noopener'), file + ' has a target=_blank link without rel=noopener');
    }
  }
});

test('portfolio JavaScript parses without syntax errors', () => {
  assert.doesNotThrow(() => new vm.Script(read('src/js/main.js')));
});

test('contact form fields match the JavaScript submission contract', () => {
  const html = read('src/index.html');
  const js = read('src/js/main.js');
  for (const name of ['name', 'email', 'project', 'message', 'website']) {
    assert.match(html, new RegExp("name=[\"']" + name + "[\"']"));
    assert.ok(js.includes("fd.get('" + name + "')"), 'main.js must read ' + name);
  }
  assert.match(html, /id=["']form-status["']/);
  assert.match(html, /aria-live=["']polite["']/);
});

test('package manifest and lockfile are in sync', () => {
  const manifest = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(lock.lockfileVersion, 3);
  assert.equal(lock.name, manifest.name);
  assert.equal(lock.version, manifest.version);
  assert.deepEqual(lock.packages[''].devDependencies, manifest.devDependencies);
});

test('security headers include the expected baseline protections', () => {
  const headers = read('src/static/_headers');
  for (const header of [
    'Content-Security-Policy:',
    'Strict-Transport-Security:',
    'X-Content-Type-Options: nosniff',
    'X-Frame-Options: DENY',
    'Referrer-Policy:',
    'Permissions-Policy:'
  ]) assert.ok(headers.includes(header), 'Missing security header: ' + header);
});

test('build inputs and self-hosted font packages are present', () => {
  for (const file of [...pages, 'src/js/main.js', 'src/input.css', 'src/static/_headers', 'src/static/vercel.json']) {
    assert.ok(fs.existsSync(path.join(root, file)), 'Missing build input: ' + file);
  }
  const manifest = JSON.parse(read('package.json'));
  for (const name of Object.keys(manifest.devDependencies)) {
    assert.ok(name.startsWith('@fontsource-variable/') || name === 'tailwindcss');
  }
});

test('portfolio images have alt text and lazy loading', () => {
  const html = read('src/index.html');
  const tags = html.match(/<img[^>]*>/gi) || [];
  assert.ok(tags.length > 0, 'Expected portfolio images');
  for (const tag of tags) {
    assert.match(tag, /alt=["'][^"']+["']/i, 'Every image needs alt text');
    assert.match(tag, /loading=["'](?:lazy|eager)["']/i, 'Images need an explicit loading strategy');
  }
  assert.match(tags[0], /loading=["']eager["'][^>]*fetchpriority=["']high["']/i, 'The above-the-fold profile image should be prioritized');
  for (const tag of tags.slice(1)) {
    assert.match(tag, /loading=["']lazy["']/i, 'Off-screen images should load lazily');
  }
});

test('Lighthouse accessibility findings stay fixed without changing layout', () => {
  const html = read('src/index.html');
  assert.match(html, /aria-label=["']Aish["']/);
  assert.match(html, /text-gray-600">University/);
  assert.match(html, /text-gray-300 md:flex-row/);
  assert.match(html, /text-gray-300 rotate-\[-2deg\]">made with curiosity/);
});

test('large portfolio images declare intrinsic dimensions', () => {
  const html = read('src/index.html');
  assert.match(html, /src=["']\/images\/aishhh\.png["'][^>]*width=["']1254["'][^>]*height=["']1254["']/);
  assert.match(html, /src=["']\/images\/soultalk_app\.png["'][^>]*width=["']1149["'][^>]*height=["']1369["']/);
  assert.match(html, /src=["']\/images\/trophy\.jpeg["'][^>]*width=["']1200["'][^>]*height=["']1600["']/);
});

test('privacy policy matches the current email-app contact flow', () => {
  const privacy = read('src/privacy.html');
  assert.ok(privacy.includes("opens your device's email app"));
  assert.ok(privacy.includes('does not currently submit contact-form messages to a hosted form service'));
});

test('More projects section loads public repositories from the GitHub API', () => {
  const html = read('src/index.html');
  const js = read('src/js/main.js');
  assert.match(html, /id=["']github-projects["']/);
  assert.match(html, /id=["']github-project-status["']/);
  assert.ok(js.includes('https://api.github.com/users/Aish-369/repos?type=public'));
  assert.ok(js.includes("repo.name !== 'Aishwarya_Portfolio_website-'"));
  assert.ok(js.includes("repo.name !== 'SoulTalk---AI-Based-Mental-Health-Support-Chatbot'"));
  assert.ok(js.includes('heading.textContent = repo.name'));
  assert.ok(js.includes("repo.html_url.startsWith('https://github.com/Aish-369/')"));
  assert.ok(!js.includes('.innerHTML ='));
});

test('Netlify production builds derive canonical metadata from the primary site URL', () => {
  const build = read('scripts/build.mjs');
  assert.match(build, /process\.env\.CONTEXT === 'production'/);
  assert.match(build, /process\.env\.URL/);
  assert.match(build, /process\.env\.SITE_URL/);
  assert.match(build, /process\.env\.COMMIT_REF/);
  assert.match(build, /build-info\.txt/);
});

test('GitHub API origin is allowed by every deployed Content Security Policy', () => {
  const index = read('src/index.html');
  const headers = read('src/static/_headers');
  const vercel = read('src/static/vercel.json');
  for (const [file, content] of [['index.html', index], ['_headers', headers], ['vercel.json', vercel]]) {
    assert.ok(content.includes('https://api.github.com'), file + ' CSP must allow the read-only GitHub API');
  }
});
