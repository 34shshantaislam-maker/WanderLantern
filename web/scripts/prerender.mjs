// Prerender-lite: after `vite build`, write a static HTML shell per public
// route (home, static pages, 25 spots, 75 tours, blog posts) with the right
// title/meta/OG/canonical/hreflang/JSON-LD plus a <noscript> content summary.
// Crawlers and social scrapers that don't run JS still see correct metadata;
// real browsers boot the same React app from the shell. Also refreshes
// dist/sitemap.xml + dist/robots.txt from the same shared SEO data.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPOTS, PACKAGES, BLOG, spotById } from '../../shared/data.js';
import {
  SITE_URL, STATIC_ROUTES, EXTRA_CONTENT, organizationLd, websiteLd, breadcrumbLd,
  spotLd, tourLd, productLd, faqLd, blogLd, spotTitle, spotDesc, tourTitle, tourDesc,
  blogTitle, sitemapEntries, buildSitemapXml, buildRobotsTxt,
} from '../../shared/seo.js';

const webDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(webDir, 'dist');
const base = (process.env.VITE_SITE_URL || SITE_URL).replace(/\/$/, '');
if (!existsSync(join(dist, 'index.html'))) { console.error('dist/index.html missing — run vite build first'); process.exit(1); }
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function render({ path, title, desc, image = '/images/hero.webp', type = 'website', jsonLd = [], noscript = '' }) {
  const url = `${base}${path}`;
  const img = image.startsWith('http') ? image : `${base}${image}`;
  const head = [
    `<meta name="description" content="${esc(desc)}" data-seo="1"/>`,
    `<meta name="robots" content="index, follow" data-seo="1"/>`,
    `<link rel="canonical" href="${esc(url)}" data-seo="1"/>`,
    `<link rel="alternate" hreflang="en" href="${esc(url)}" data-seo="1"/>`,
    `<link rel="alternate" hreflang="bn" href="${esc(url)}?lang=bn" data-seo="1"/>`,
    `<link rel="alternate" hreflang="x-default" href="${esc(url)}" data-seo="1"/>`,
    `<meta property="og:site_name" content="WanderLantern" data-seo="1"/>`,
    `<meta property="og:type" content="${type}" data-seo="1"/>`,
    `<meta property="og:title" content="${esc(title)}" data-seo="1"/>`,
    `<meta property="og:description" content="${esc(desc)}" data-seo="1"/>`,
    `<meta property="og:url" content="${esc(url)}" data-seo="1"/>`,
    `<meta property="og:image" content="${esc(img)}" data-seo="1"/>`,
    `<meta name="twitter:card" content="summary_large_image" data-seo="1"/>`,
    `<meta name="twitter:title" content="${esc(title)}" data-seo="1"/>`,
    `<meta name="twitter:description" content="${esc(desc)}" data-seo="1"/>`,
    `<meta name="twitter:image" content="${esc(img)}" data-seo="1"/>`,
    ...jsonLd.map((ld) => `<script type="application/ld+json" data-seo="1">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`),
  ].join('\n');
  let html = shell
    .replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<[^>]*data-seo="1"[^>]*>\n?/g, '')
    .replace('</head>', `${head}\n</head>`);
  if (noscript) html = html.replace('<div id="root"></div>', `<div id="root"></div>\n<noscript><main style="font-family:sans-serif;max-width:760px;margin:40px auto;padding:0 20px">${noscript}</main></noscript>`);
  const out = path === '/' ? join(dist, 'index.html') : join(dist, path.slice(1), 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  return out;
}

const posts = [...BLOG, ...EXTRA_CONTENT];
let count = 0;
for (const r of STATIC_ROUTES) {
  const jsonLd = r.path === '/' ? [organizationLd(base), websiteLd(base)]
    : r.path === '/faq' ? [faqLd()]
    : [breadcrumbLd(base, [['Home', '/'], [r.title.split('|')[0].trim(), r.path]])];
  render({ path: r.path, title: r.title, desc: r.desc, jsonLd,
    noscript: `<h1>${esc(r.title)}</h1><p>${esc(r.desc)}</p><p><a href="/tours">Browse 75 Bangladesh tour packages</a> · <a href="/destinations">25 destinations</a> · Call 01617105850</p>` });
  count += 1;
}
for (const s of SPOTS) {
  render({ path: `/spot/${s.id}`, title: spotTitle(s), desc: spotDesc(s), image: `/images/spots/${s.id}.webp`,
    jsonLd: [spotLd(base, s), breadcrumbLd(base, [['Home', '/'], ['Destinations', '/destinations'], [s.name, `/spot/${s.id}`]])],
    noscript: `<h1>${esc(s.name)} Tour Packages</h1><p>${esc(s.desc)}</p><ul>${s.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul><p>Budget, standard and luxury packages from ৳${s.basePrice}. 20% advance, 80% cash on tour day. <a href="/destinations">All destinations</a></p>` });
  count += 1;
}
for (const p of PACKAGES) {
  const s = spotById(p.spotId);
  render({ path: `/tour/${p.id}`, title: tourTitle(p, s), desc: tourDesc(p, s), image: `/images/spots/${s.id}.webp`,
    jsonLd: [tourLd(base, p, s), productLd(base, p, s), breadcrumbLd(base, [['Home', '/'], ['Tours', '/tours'], [s.name, `/spot/${s.id}`], [p.name, `/tour/${p.id}`]])],
    noscript: `<h1>${esc(p.name)}</h1><p>${esc(tourDesc(p, s))}</p><h2>Itinerary</h2><ol>${p.itinerary.map((d) => `<li>${esc(d.title)} — ${esc(d.desc)}</li>`).join('')}</ol><p><a href="/spot/${s.id}">More ${esc(s.name)} packages</a> · Call 01617105850 to book.</p>` });
  count += 1;
}
for (const b of posts) {
  render({ path: `/blog/${b.id}`, title: blogTitle(b), desc: b.excerpt, type: 'article',
    jsonLd: [blogLd(base, b), breadcrumbLd(base, [['Home', '/'], ['Blog', '/blog'], [b.title, `/blog/${b.id}`]])],
    noscript: `<h1>${esc(b.title)}</h1><p>${esc(b.excerpt)}</p>${(b.body || []).map((x) => `<p>${esc(x)}</p>`).join('')}` });
  count += 1;
}
const entries = sitemapEntries({ spots: SPOTS, packages: PACKAGES, posts });
writeFileSync(join(dist, 'sitemap.xml'), buildSitemapXml(base, entries));
writeFileSync(join(dist, 'robots.txt'), buildRobotsTxt(base));
console.log(`prerender: ${count} HTML shells, sitemap ${entries.length} URLs (base ${base})`);
