import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site?.toString() || 'https://clawrere.github.io').replace(/\/+$/, '');
  const staticRoutes = [
    '/',
    '/portfolio/',
    '/effects/',
    '/posts/',
    '/links/',
    '/tools/',
    '/tools/recommend/',
    '/tools/dayly/',
    '/about/',
    '/messageboard/',
    '/planet/',
    '/entertain/',
    '/entertain/gallery/',
    '/entertain/music/',
    '/entertain/rain/',
    '/entertain/fireworks/',
  ];

  const projects = (await getCollection('projects')).filter((p) => !p.data.hidden);
  const posts = (await getCollection('posts')).filter((p) => !p.data.hidden && !p.data.hide);

  const urls = [
    ...staticRoutes.map((r) => `${baseUrl}${r}`),
    ...projects.map((p) => `${baseUrl}/portfolio/${encodeURIComponent(p.id)}/`),
    ...posts.map((p) => `${baseUrl}/posts/${encodeURIComponent(p.id)}/`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
