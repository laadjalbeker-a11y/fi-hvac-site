import site from '../config/site.json';
import { products } from '../data/products';
import { langs, link, productPath, routes } from '../lib';
export const GET = () => {
  const paths = ['', ...Object.values(routes), 'devis', ...products.map(productPath)];
  const urls = paths.flatMap((p) => langs.map((l) => `<url><loc>${site.url}${link(l, p)}</loc>${langs.map((a) => `<xhtml:link rel="alternate" hreflang="${a}-DZ" href="${site.url}${link(a, p)}"/>`).join('')}</url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
