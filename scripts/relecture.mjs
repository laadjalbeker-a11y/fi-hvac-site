// Écrit les textes français et arabes côte à côte, pour relecture
import { writeFileSync } from 'node:fs';
import fr from '../src/i18n/fr.ts';
import ar from '../src/i18n/ar.ts';
const out = ['# Relecture des textes arabes, site FI HVAC', '', 'Corrigez la colonne de droite, puis reportez la correction dans `src/i18n/ar.ts` au repère indiqué.', ''];
const clean = (s) => s.replace(/[\u2066\u2069\u200f]/g, '').replace(/\|/g, '\\|');
const walk = (a, b, key) => { if (typeof a === 'string') { out.push(`| \`${key}\` | ${clean(a)} | ${clean(b)} |`); } else for (const k of Object.keys(a)) walk(a[k], b[k], key ? `${key}.${k}` : k); };
for (const k of Object.keys(fr)) { if (typeof fr[k] === 'string') continue; out.push(`## ${k}`, '', '| Repère | Français | العربية |', '|---|---|---:|'); walk(fr[k], ar[k], k); out.push(''); }
writeFileSync('relecture-arabe.md', out.join('\n'));
console.log(out.filter((l) => l.startsWith('| `')).length, 'textes');
