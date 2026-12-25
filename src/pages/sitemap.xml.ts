import type { APIRoute } from 'astro';

const LANGS = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'ro', 'ar'];
const PAGES = [
  '', 'projects', 'get-involved', 'support', 'what-we-do', 'contact',
  'services', 'code-of-conduct', 'values', 'privacy', 'impressum',
  'events', 'gifts', 'city', 'hostel', 'free-people-chat', 'playground',
  'shop', 'shop/admin', 'shop/grapheneos-phones',
];
const SITE = 'https://wwfp.global';
const lastmod = new Date().toISOString().slice(0, 10);

export const GET: APIRoute = () => {
  const urls = LANGS.flatMap(lang =>
    PAGES.map(p => `<url><loc>${SITE}/${lang}${p ? '/' + p : ''}</loc><lastmod>${lastmod}</lastmod></url>`)
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
