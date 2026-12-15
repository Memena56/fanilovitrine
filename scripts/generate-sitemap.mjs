// Writes sitemap.xml into the built site, listing the fixed pages plus every
// news item, activity and product currently in the API.
// Runs during deploy, right after `ng build`. If the API can't be reached it
// still writes the fixed pages and never fails the deploy.
import { writeFileSync } from 'node:fs';

const SITE = 'https://fanilonimadagasikara.mg';
const API = process.env.SITEMAP_API_URL || `${SITE}/api`;
const OUT = process.argv[2] || 'dist/fanilovitrine/browser/sitemap.xml';

const fixed = [
  '/', '/mombamomba', '/mombamomba/tantara', '/mombamomba/mpitondra', '/mombamomba/aim-panahy',
  '/mombamomba/rafitra', '/mombamomba/diosezy', '/lahasa', '/vaovao', '/shop', '/ivotoerana',
];

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function paged(path) {
  const items = [];
  for (let page = 1; page <= 50; page++) {
    const res = await getJson(`${API}/${path}?page=${page}&limit=100`);
    items.push(...(res.data || []));
    if (!res.lastPage || page >= res.lastPage) break;
  }
  return items;
}

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : undefined);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const urls = fixed.map((p) => ({ loc: SITE + (p === '/' ? '/' : p) }));

for (const [label, load] of [
  ['news', async () => (await paged('news')).map((n) => ({ loc: `${SITE}/vaovao/${n.slug}`, lastmod: day(n.updatedAt || n.date) }))],
  ['events', async () => (await getJson(`${API}/events`)).map((e) => ({ loc: `${SITE}/lahasa/${e.slug}`, lastmod: day(e.updatedAt) }))],
  ['shop', async () => (await paged('shops')).map((a) => ({ loc: `${SITE}/shop/${a.slug}`, lastmod: day(a.updatedAt) }))],
]) {
  try {
    const found = (await load()).filter((u) => !u.loc.endsWith('/undefined'));
    urls.push(...found);
    console.log(`sitemap: ${found.length} ${label}`);
  } catch (err) {
    console.warn(`sitemap: skipped ${label} (${err.message})`);
  }
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
writeFileSync(OUT, xml);
console.log(`sitemap: wrote ${urls.length} addresses to ${OUT}`);
