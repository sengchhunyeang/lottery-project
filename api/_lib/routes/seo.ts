// Files for search engines, built from the live menu:
//   GET /sitemap.xml  every public page + each active product (with its photo)
//   GET /robots.txt   allow the shop, keep crawlers out of the back office,
//                     cart/checkout/order pages and the API
// vercel.json rewrites both paths to this function; the Vite dev server does
// the same. The host is SITE_URL when set (so Google sees one canonical
// address), otherwise the address the request came to.
import { query } from '../db.js';

function siteUrl(request: Request): string {
  const fromEnv = process.env.SITE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  const url = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host;
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '');
  return `${proto}://${host}`;
}

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function absolute(site: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${site}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

const CACHE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';

export async function sitemap(request: Request): Promise<Response> {
  const site = siteUrl(request);
  const products = await query<{ id: string; name: string; image_url: string; updated_at: Date }>(
    `select id, name, image_url, updated_at from products where active order by featured desc, created_at desc, id`
  );
  const newest = products.reduce<Date | null>(
    (max, p) => (!max || p.updated_at > max ? p.updated_at : max),
    null
  );
  const menuDate = (newest ?? new Date()).toISOString();

  const pages: { loc: string; lastmod?: string; changefreq: string; priority: string; image?: { loc: string; title: string } }[] = [
    { loc: `${site}/`, lastmod: menuDate, changefreq: 'daily', priority: '1.0' },
    { loc: `${site}/products`, lastmod: menuDate, changefreq: 'daily', priority: '0.9' },
    ...products.map((p) => ({
      loc: `${site}/products/${encodeURIComponent(p.id)}`,
      lastmod: new Date(p.updated_at).toISOString(),
      changefreq: 'weekly',
      priority: '0.8',
      image: p.image_url ? { loc: absolute(site, p.image_url), title: p.name } : undefined,
    })),
    { loc: `${site}/about`, changefreq: 'monthly', priority: '0.5' },
    { loc: `${site}/contact`, changefreq: 'monthly', priority: '0.5' },
  ];

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...pages.map((p) =>
      [
        '  <url>',
        `    <loc>${xmlEscape(p.loc)}</loc>`,
        p.lastmod ? `    <lastmod>${p.lastmod}</lastmod>` : '',
        `    <changefreq>${p.changefreq}</changefreq>`,
        `    <priority>${p.priority}</priority>`,
        p.image
          ? `    <image:image><image:loc>${xmlEscape(p.image.loc)}</image:loc><image:title>${xmlEscape(p.image.title)}</image:title></image:image>`
          : '',
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n')
    ),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': CACHE },
  });
}

export async function robots(request: Request): Promise<Response> {
  const site = siteUrl(request);
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /order-success/',
    'Disallow: /track-order',
    'Disallow: /api/',
    // The menu data and product photos load from /api; Google needs them to
    // render pages, so these stay open.
    'Allow: /api/bootstrap',
    'Allow: /api/file',
    '',
    `Sitemap: ${site}/sitemap.xml`,
    '',
  ].join('\n');
  return new Response(body, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': CACHE },
  });
}
