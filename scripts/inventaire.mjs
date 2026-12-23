// Inventaire des informations du site construit.
//   node scripts/inventaire.mjs            enregistre controle/inventaire.json et controle/inventaire.md
//   node scripts/inventaire.mjs --comparer compare le site actuel à l'inventaire enregistré
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serveur.mjs';
const files = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : [join(d, n)]));
const pages = files('dist').filter((f) => /[\\/](fr|en|ar)[\\/].*index\.html$/.test(f)).map((f) => '/' + f.replace(/\\/g, '/').replace(/^dist\//, '').replace('index.html', '')).sort();
const srv = await serve('dist'), b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ javaScriptEnabled: false }), page = await ctx.newPage(); // sans JavaScript : tout le contenu est dans la page
const inv = {};
for (const p of pages) {
  await page.goto(srv.url + p, { waitUntil: 'domcontentloaded' });
  inv[p] = await page.evaluate(() => {
    const clean = (s) => s.replace(/[\u2066\u2069\u200f\u200e]/g, '').replace(/\s+/g, ' ').trim(), uniq = (a) => [...new Set(a.filter(Boolean))];
    const blocs = 'h1,h2,h3,p,dt,dd,th,td,li,button,label,legend,option,figcaption,summary,a,strong';
    const textes = [...document.querySelectorAll(blocs)].filter((e) => !e.closest('script,style,svg,[aria-hidden=true]') && !e.querySelector(blocs)).map((e) => clean(e.textContent));
    return {
      noms: uniq([...document.querySelectorAll('[aria-label]')].map((e) => clean(e.getAttribute('aria-label')))), tout: [clean(document.querySelector('main').textContent)], titre: document.title, description: document.querySelector('meta[name=description]')?.content,
      textes: uniq(textes), liens: uniq([...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h !== '#')),
      images: uniq([...document.querySelectorAll('main img')].map((i) => i.getAttribute('src').replace(/-\d+\.webp$/, ''))), schemas: uniq([...document.querySelectorAll('svg[aria-label]')].map((s) => clean(s.getAttribute('aria-label')) + ' : ' + clean(s.textContent))),
      champs: uniq([...document.querySelectorAll('main input[name], main select[name], main textarea[name]')].map((c) => c.name + (c.required ? '*' : ''))),
    };
  });
}
await b.close(); srv.close();
const tot = (lang, k) => new Set(Object.entries(inv).filter(([p]) => p.startsWith(`/${lang}/`)).flatMap(([, v]) => v[k]));
if (process.argv.includes('--comparer')) {
  const old = JSON.parse(readFileSync('controle/inventaire.json', 'utf8')); let perte = 0;
  for (const lang of ['fr', 'ar']) {
    for (const p of Object.keys(old).filter((x) => x.startsWith(`/${lang}/`))) if (!inv[p]) { perte++; console.log('page disparue', p); }
    const now = [...tot(lang, 'textes'), ...tot(lang, 'noms'), ...tot(lang, 'tout')].join(' ¦ '), dit = (x) => x.split(/(?<=[.!?؟]) /).every((f) => now.includes(f.trim())); // phrase par phrase : un texte peut être découpé
    for (const k of ['textes', 'liens', 'images', 'schemas', 'champs']) {
      const a = new Set(Object.entries(old).filter(([p]) => p.startsWith(`/${lang}/`)).flatMap(([, v]) => v[k])), c = tot(lang, k);
      const lost = [...a].filter((x) => !c.has(x) && !(k === 'textes' && dit(x))); perte += lost.length;
      console.log(`${lang} ${k} : ${a.size} avant, ${lost.length} perdu(s)`); lost.slice(0, 40).forEach((x) => console.log('   -', x));
    }
  }
  process.exit(perte ? 1 : 0);
}
if (!existsSync('controle')) mkdirSync('controle');
writeFileSync('controle/inventaire.json', JSON.stringify(inv, null, 1));
const L = ['# Inventaire du site avant la refonte', '', `${pages.length} pages. Le détail complet est dans \`inventaire.json\`.`, '', '| | Français | Arabe |', '|---|---:|---:|'];
for (const [k, n] of [['textes', 'Textes différents'], ['liens', 'Liens différents'], ['images', 'Images'], ['schemas', 'Schémas et courbes'], ['champs', 'Champs de formulaire']]) L.push(`| ${n} | ${tot('fr', k).size} | ${tot('ar', k).size} |`);
L.push(`| Fiches PDF | ${[...tot('fr', 'liens')].filter((x) => x.endsWith('-fr.pdf')).length} | ${[...tot('ar', 'liens')].filter((x) => x.endsWith('-ar.pdf')).length} |`, '', '| Page | Textes | Liens |', '|---|---:|---:|', ...Object.entries(inv).map(([p, v]) => `| \`${p}\` | ${v.textes.length} | ${v.liens.length} |`));
writeFileSync('controle/inventaire.md', L.join('\n') + '\n'); console.log(L.slice(2, 14).join('\n'));
