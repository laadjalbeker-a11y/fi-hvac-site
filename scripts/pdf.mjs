// Génère les 15 fiches PDF (5 brûleurs, 3 langues) dans public/telechargements. Nécessite Chrome ou Edge.
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serveur.mjs';
execSync('npx astro build --outDir .fiches', { stdio: 'inherit', env: { ...process.env, FICHES: '1' } });
const srv = await serve('.fiches');
const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch({ channel: 'msedge' }));
const done = await Promise.all(['fr', 'en', 'ar'].map(async (lang) => {
  mkdirSync(`public/telechargements/${lang}`, { recursive: true });
  const page = await b.newPage(), slugs = readdirSync(`.fiches/fiche/${lang}`);
  for (const slug of slugs) {
    await page.goto(`${srv.url}/fiche/${lang}/${slug}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const trop = await page.evaluate(() => [...document.querySelectorAll('.pg')].flatMap((p, i) => { const bas = (p.querySelector('.ct') ? p.querySelector('.remind') : p.querySelector('footer')).getBoundingClientRect().top; return [...p.children].filter((e) => !e.matches('.ct, .remind, footer') && e.getBoundingClientRect().bottom > bas + 1).map((e) => `page ${i + 1} ${e.tagName}.${e.className}`); }));
    if (trop.length) console.log(`Trop long : ${lang}/${slug} ${trop.join(', ')}`);
    await page.pdf({ path: `public/telechargements/${lang}/fi-hvac-${slug}-${lang}.pdf`, preferCSSPageSize: true, printBackground: true, tagged: true });
  }
  return slugs.length;
}));
await b.close(); srv.close(); rmSync('.fiches', { recursive: true, force: true });
console.log(done.reduce((a, c) => a + c, 0), 'fiches PDF');
