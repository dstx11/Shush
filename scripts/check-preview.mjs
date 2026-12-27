import destinations from '../src/data/routes.json' with { type: 'json' };
import { profileRoutes } from './check-rendered-links.mjs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';

// Cloudflare documents lowercase branch aliases with non-alphanumerics
// replaced by hyphens. The deployed alias for this project is capped at 28
// characters (confirmed by the Cloudflare Pages check on PR #7).
// A URL argument also supports immutable deploy audits.
const branch = process.env.SHUSH_PREVIEW_BRANCH;
const base = process.argv[2] ?? (branch ? `https://${branch.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 28).replace(/-+$/, '')}.shush-4n1.pages.dev` : undefined);
if (!base || new URL(base).protocol !== 'https:') throw new Error('Pass an HTTPS preview URL or SHUSH_PREVIEW_BRANCH.');
const production = new URL(base).hostname === 'shush.pt';
const routes = [...Object.keys(destinations), ...await profileRoutes(fileURLToPath(new URL('../dist/', import.meta.url)))];
const localIndex = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const studioLocal = await readFile(new URL('../dist/silencio/index.html', import.meta.url), 'utf8');
const studioEntry = studioLocal.match(/<script[^>]+src="([^"]+)"/)?.[1];
assert.ok(studioEntry, 'studio entry script must exist');
const entry = localIndex.match(/<script[^>]+src="([^"]+)"/)?.[1];
assert.ok(entry, 'production entry script must exist');

async function get(path) {
  return fetch(new URL(path, base), { signal: AbortSignal.timeout(10_000), redirect: 'manual', cache: 'no-store' });
}

// Wait for this build, not just a successful response from an older deploy.
let ready = false;
for (let attempt = 0; attempt < 20; attempt++) {
  try {
    const response = await get('/');
    const html = await response.text();
    if (response.status === 200 && html.includes(`src="${entry}"`)) {
      // The app hash can be unchanged when only the studio was edited.
      const studio = await get('/silencio/');
      const editor = await studio.text();
      if (studio.ok && editor.includes(`src="${studioEntry}"`)) { ready = true; break; }
    }
    assert.ok(![401, 403, 429].includes(response.status), `Preview access refused: ${response.status}`);
  } catch (error) {
    if (error instanceof assert.AssertionError) throw error;
    if (attempt === 19) throw error;
  }
  console.log('Waiting for the current Cloudflare build...');
  await setTimeout(10_000);
}
assert.ok(ready, 'Cloudflare did not publish the current build within the bounded wait.');

function checkSecurity(response) {
  assert.match(response.headers.get('strict-transport-security') ?? '', /max-age=15552000/);
  assert.match(response.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(response.headers.get('cross-origin-opener-policy'), 'same-origin');
  assert.match(response.headers.get('permissions-policy') ?? '', /camera=\(\)/);
}

const studioResponse = await get('/silencio/');
assert.equal(studioResponse.status, 200, 'poster studio');
checkSecurity(studioResponse);
const studioPage = await studioResponse.text();
assert.ok(studioPage.includes('name="robots" content="noindex,follow"'));
for (const [, asset] of studioLocal.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)) {
  assert.ok(studioPage.includes(asset), 'poster studio asset differs from the current build');
  const response = await get(asset);
  assert.equal(response.status, 200, asset);
  assert.match(response.headers.get('content-type') ?? '', asset.endsWith('.js') ? /javascript/ : /text\/css/);
}
console.log('PASS /silencio/ and matching editor assets.');

for (const path of routes) {
  const local = await readFile(new URL(`../dist/${path === '/' ? 'index' : path.slice(1)}.html`, import.meta.url), 'utf8');
  const response = await get(path);
  assert.equal(response.status, 200, path);
  checkSecurity(response);
  if (production) assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /noindex/);
  else assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/);
  const html = await response.text();
  for (const pattern of [/<title>.*?<\/title>/, /<meta name="description"[^>]+>/, /<meta name="robots"[^>]+>/, /<script id="shush-schema" type="application\/ld\+json">.*?<\/script>/, /<link rel="canonical"[^>]+>/, /<meta property="og:title"[^>]+>/, /<meta property="og:image"[^>]+>/, /<meta name="twitter:title"[^>]+>/]) {
    const expected = local.match(pattern)?.[0];
    assert.ok(expected && html.includes(expected), `${path}: static metadata differs from this build`);
  }
  console.log(`PASS ${path}: 200, route metadata, security and correct indexing policy`);
}

const missing = await get('/shush-audit-unknown-route');
assert.equal(missing.status, 404, 'unknown direct URLs must return a real 404');
assert.match(await missing.text(), /noindex/);
checkSecurity(missing);
const redirect = await get('/content/more');
assert.equal(redirect.status, 301);
assert.equal(new URL(redirect.headers.get('location'), base).href, new URL('/content#creator-more', base).href);
const second = await get('/content/th0maz7');
assert.equal(second.status, 301);
assert.equal(new URL(second.headers.get('location'), base).href, new URL('/content#creator-th0maz7', base).href);
const asset = await get(entry);
assert.equal(asset.status, 200, 'current production entry asset must be available');
assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable', 'versioned entry cache');
console.log('PASS real 404, canonical redirect and current entry asset.');

for (const path of ['/robots.txt', '/sitemap.xml']) {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  const expected = await readFile(new URL(`../dist${path}`, import.meta.url), 'utf8');
  const actual = await response.text();
  if (path === '/robots.txt') {
    // Cloudflare may prepend its managed AI crawler policy on custom domains.
    // Verify our source remains intact AND that search crawlers remain allowed.
    const source = actual.replace(/# BEGIN Cloudflare Managed content[\s\S]*?# END Cloudflare Managed Content/gi, '');
    const directives = (text) => text.split(/\r?\n/).map(line => line.replace(/#.*/, '').trim()).filter(Boolean).join('\n');
    assert.equal(directives(source), directives(expected), 'source robots policy differs');
    let agents = [];
    let hasRules = false;
    for (const line of directives(actual).split('\n')) {
      const colon = line.indexOf(':');
      const key = line.slice(0, colon).trim().toLowerCase();
      const value = line.slice(colon + 1).trim().toLowerCase();
      if (key === 'user-agent') {
        if (hasRules) agents = [];
        agents.push(value);
        hasRules = false;
      } else {
        hasRules = true;
        if (key === 'disallow' && value && agents.some(agent => ['*', 'googlebot', 'bingbot'].includes(agent)))
          assert.fail(`Search crawling restricted by robots.txt: ${agents.join(', ')} ${value}`);
      }
    }
  } else assert.equal(actual.trim(), expected.trim(), `${path}: deployed sitemap differs`);
}
console.log('PASS robots.txt and generated sitemap.');
