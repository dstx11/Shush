import { readFile, readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import routes from '../src/data/routes.json' with { type: 'json' };

export const roster = Object.keys(routes).find(path => routes[path].page === 'RosterPage');
export const pageFile = path => (path === '/' ? 'index' : path.slice(1)) + '.html';

export async function profileRoutes(dist) {
  const files = await readdir(join(dist, roster.slice(1)));
  const profiles = files.filter(name => /^[a-z0-9-]+\.html$/.test(name)).map(name => roster + '/' + name.slice(0, -5));
  if (profiles.length !== 7) throw new Error('Expected seven shareable player profiles');
  return profiles;
}

export async function checkRenderedLinks(dist) {
  const errors = [];
  const pages = new Map();
  const origin = 'https://shush.pt';
  const profiles = await profileRoutes(dist);
  for (const path of [...Object.keys(routes), ...profiles]) {
    const html = await readFile(join(dist, pageFile(path)), 'utf8');
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
    pages.set(path, { html, ids });
    const player = path.startsWith(roster + '/') ? path.split('/').pop() : null;
    const image = player ? '/social/player-' + player + '.jpg' : routes[path].image;
    await access(join(dist, image.slice(1)));
    for (const tag of ['property="og:image"', 'name="twitter:image"']) {
      if (!html.includes(tag + ' content="' + origin + image + '"')) errors.push(path + ': incorrect ' + tag);
    }
    if (player) {
      await access(join(dist, 'assets/campaign/' + player + '-mask.svg'));
      const name = html.match(/id="selected-player-name"[^>]*>([^<]+)/)?.[1];
      if (!name || !html.includes('<title>' + name + ' · #') || !html.includes('data-player="' + player + '"') ||
          !html.includes('rel="canonical" href="' + origin + path + '"') || !html.includes('property="og:url" content="' + origin + path + '"'))
        errors.push(path + ': incorrect profile metadata or selected player');
    }
  }
  const studio = await readFile(join(dist, 'silencio/index.html'), 'utf8');
  pages.set('/silencio/', { html: studio, ids: new Set() });
  if (!pages.get('/').html.includes('href="/silencio/"') ||
      !studio.includes('name="robots" content="noindex,follow"') ||
      !studio.includes('href="/esports/valorant/roster"') ||
      !studio.includes('id="screen"')) errors.push('Incomplete poster studio or missing entry link');
  for (const [, asset] of studio.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    await access(join(dist, asset.slice(1)));
  }
  function checkTarget(from, href) {
    const url = new URL(href.replaceAll('&amp;', '&'), origin + from);
    if (url.origin !== origin || url.pathname.startsWith('/assets/')) return;
    const target = pages.get(url.pathname);
    if (!target || (url.hash && !target.ids.has(decodeURIComponent(url.hash.slice(1))))) errors.push(from + ' → ' + href);
  }
  for (const [path, {html}] of pages) {
    for (const link of html.matchAll(/<a\s[^>]*?\bhref="([^"]+)"/g)) checkTarget(path, link[1]);
  }
  const redirects = await readFile(join(dist, '_redirects'), 'utf8');
  for (const [, from, to] of redirects.matchAll(/^(\/\S*)\s+(\/\S*)\s+30[1278]/gm)) checkTarget(from, to);
  return errors;
}
