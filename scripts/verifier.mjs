// Contrôle le site construit : liens, débordements, erreurs, noms interdits, données. Usage : npm run check:site [dossier-captures]
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serveur.mjs';
const shots = process.argv[2];
const errors = [];
const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]));
const all = files('dist'), html = all.filter((f) => f.endsWith('.html'));

// 1. Liens internes et noms interdits
// Mots à ne jamais publier : liste personnelle, facultative, gardée hors du dépôt (tableau JSON d'expressions)
const liste = 'mots-interdits.local.json';
const banned = existsSync(liste) ? JSON.parse(readFileSync(liste, 'utf8')).map((m) => new RegExp(m, 'i')) : [];
for (const f of all.filter((f) => /\.(html|js|css|svg|xml|txt|php)$/.test(f))) { const s = readFileSync(f, 'utf8'); for (const b of banned) if (b.test(s)) errors.push(`${f} contient ${b}`); if (f !== join('dist', 'api', 'envoi.php') && /\{(ref|n|kw|min|max|low|model|family|range)\}/.test(s.replace(/<script[\s\S]*?<\/script>/g, '').replace(/data-(?:form|selector|list)=(?:"[^"]*"|'[^']*')/g, '')) && f.endsWith('.html')) errors.push(`${f} : variable non remplacée`); }
for (const f of all) for (const b of banned) if (b.test(f)) errors.push(`nom de fichier ${f}`);
const targets = new Set();
for (const f of html) for (const m of readFileSync(f, 'utf8').matchAll(/(?:href|src|action)="(\/[^"#]*)(#[^"]*)?"/g)) targets.add(m[1].split('?')[0]);
for (const t of targets) { const p = join('dist', decodeURIComponent(t)); if (!existsSync(p) || (statSync(p).isDirectory() && !existsSync(join(p, 'index.html')))) errors.push(`lien mort ${t}`); }
const titles = {}; for (const f of html) { const s = readFileSync(f, 'utf8'), k = s.match(/<title>(.*?)<\/title>/)?.[1]; (titles[k] ??= []).push(f); }
for (const [k, v] of Object.entries(titles)) if (v.length > 1) errors.push(`titre en double ${k}`);

// 2. Rendu
const srv = await serve('dist');
const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch({ channel: 'msedge' }));
const pages = ['', 'societe/', 'bruleurs-fioul/', 'bruleurs-gaz/', 'bruleurs-gaz/mg34-1-z-zm/', 'bruleurs-fioul/ml5-1/', 'bruleurs-gaz/mg10-1/', 'documentation/', 'services/', 'contact/', 'devis/', 'mentions-legales/', 'confidentialite/'];
if (shots) mkdirSync(shots, { recursive: true });
for (const w of [375, 768, 1440]) {
  const ctx = await b.newContext({ viewport: { width: w, height: w === 375 ? 812 : w === 768 ? 1024 : 900 }, reducedMotion: 'reduce' });
  for (const lang of ['fr', 'ar']) for (const p of pages) {
    const page = await ctx.newPage(), id = `${lang}/${p} @${w}`;
    page.on('console', (m) => m.type() === 'error' && errors.push(`${id} console : ${m.text()}`)); page.on('pageerror', (e) => errors.push(`${id} script : ${e.message}`));
    await page.goto(`${srv.url}/${lang}/${p}`, { waitUntil: 'networkidle' });
    const over = await page.evaluate(() => {
      const W = document.documentElement.clientWidth, out = [];
      if (document.documentElement.scrollWidth > W) out.push(`largeur ${document.documentElement.scrollWidth}`);
      for (const e of document.querySelectorAll('main *, header *, footer *')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1) && !e.closest('.big, .sr, .hp, .skip, .big, .slide, .view, .rail, .cam') && getComputedStyle(e).visibility !== 'hidden') { out.push(`${e.tagName}.${e.getAttribute('class') ?? ''} ${Math.round(r.left)}..${Math.round(r.right)}`); if (out.length > 3) break; } }
      return out;
    });
    if (over.length) errors.push(`${id} débordement : ${over.join(' | ')}`);
    if (shots) { await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); }); await page.waitForLoadState('networkidle'); await page.screenshot({ path: join(shots, `${lang}-${p.replace(/\//g, '_') || 'accueil'}-${w}.png`), fullPage: true }); }
    await page.close();
  }
  await ctx.close();
}
await b.close(); srv.close();
console.log(`${html.length} pages, ${targets.size} liens internes`);
console.log(errors.length ? errors.join('\n') : 'Aucune erreur');
process.exit(errors.length ? 1 : 0);
