// Génère les 34 fiches PDF dans public/telechargements (nécessite Chrome ou Edge)
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serveur.mjs';
execSync('npx astro build --outDir .fiches', { stdio: 'inherit', env: { ...process.env, FICHES: '1' } });
const srv = await serve('.fiches');
const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch({ channel: 'msedge' }));
const page = await b.newPage();
let count = 0;
for (const lang of ['fr', 'ar']) {
  mkdirSync(`public/telechargements/${lang}`, { recursive: true });
  for (const slug of readdirSync(`.fiches/fiche/${lang}`)) {
    await page.goto(`${srv.url}/fiche/${lang}/${slug}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: `public/telechargements/${lang}/fi-hvac-${slug}-${lang}.pdf`, preferCSSPageSize: true, printBackground: true, tagged: true });
    count++;
  }
}
await b.close(); srv.close(); rmSync('.fiches', { recursive: true, force: true });
console.log(count, 'fiches PDF');
