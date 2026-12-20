// Prépare la version d'essai pour GitHub Pages dans .apercu/fi-hvac-site (après npm run build).
// Le site y vit dans un sous-dossier : on adapte les adresses, et on demande aux moteurs de ne pas l'indexer.
import { cpSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const base = '/fi-hvac-site', out = join('.apercu', 'fi-hvac-site');
rmSync('.apercu', { recursive: true, force: true });
cpSync('dist', out, { recursive: true });
for (const f of ['api', '.htaccess', 'robots.txt', 'sitemap.xml']) rmSync(join(out, f), { recursive: true, force: true });
const racines = readdirSync(out).map((n) => n.replace(/[.]/g, '\\.')).filter((n) => n !== 'index\\.html').concat('api');
const re = new RegExp(`(?<![\\w.:/-])/(?=(?:${racines.join('|')})(?:[/"'&\`?#\\s)]|$))`, 'g');
const files = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : [join(d, n)]));
let n = 0;
for (const f of files(out).filter((x) => /\.(html|css|js)$/.test(x))) {
  let s = readFileSync(f, 'utf8').replace(re, () => { n++; return `${base}/`; });
  if (f.endsWith('.html')) s = s.replace(/<meta name="robots"[^>]*>/g, '').replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex, nofollow">');
  writeFileSync(f, s);
}
writeFileSync(join(out, '.nojekyll'), '');
console.log(n, 'adresses adaptées');
