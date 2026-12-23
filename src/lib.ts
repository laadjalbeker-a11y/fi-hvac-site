import fr, { type Dict } from './i18n/fr';
import en from './i18n/en';
import ar from './i18n/ar';
import { burners, type Product } from './data/products';
import { existsSync, statSync } from 'node:fs';

export type Lang = 'fr' | 'en' | 'ar';
export const langs: Lang[] = ['fr', 'en', 'ar'];
/** Libellés du bouton de langue */
export const langName: Record<Lang, [string, string]> = { fr: ['FR', 'Français'], en: ['EN', 'English'], ar: ['العربية', 'العربية'] };
export const hreflang: Record<Lang, string> = { fr: 'fr-DZ', en: 'en', ar: 'ar-DZ' };
/** Langues qui existaient avant l'anglais : elles seules ont d'anciennes adresses */
export const oldLangs: Lang[] = ['fr', 'ar'];
export const oldPaths = () => oldLangs.map((lang) => ({ params: { lang } }));
export const langPaths = () => langs.map((lang) => ({ params: { lang } }));

/** En arabe, isole de gauche à droite les références, nombres et unités (« 550 kW », « MG34/1-Z-ZM »). */
const LTR = /[A-Za-z0-9{][A-Za-z0-9{}.,/&°"'\-–+ \u00a0]*[A-Za-z0-9}"]/g;
export const iso = (s: string) => (s.includes('\u2066') ? s : s.replace(LTR, (m) => (/^\d+$/.test(m) || /^[A-Za-z]+$/.test(m) ? m : `\u2066${m}\u2069`)));
const walk = (v: any, key = ''): any => {
  if (typeof v === 'string') return ['title', 'desc', 'lang', 'hreflang', 'dir'].includes(key) ? v : iso(v);
  if (Array.isArray(v)) return v.map((x) => walk(x));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
  return v;
};
const dicts: Record<Lang, Dict> = { fr, en, ar: walk(ar) };
export const dict = (lang: string | undefined) => dicts[(lang as Lang) ?? 'fr'];

export const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
export const strip = (s: string) => s.replace(/[\u2066\u2069]/g, '');
export const count = (d: { count0: string; count1: string; count2: string; countN: string }, n: number) =>
  n === 0 ? d.count0 : n === 1 ? d.count1 : n === 2 ? d.count2 : fmt(d.countN, { n });

export const routes = {
  societe: 'societe', produits: 'produits', documentation: 'documentation', contact: 'contact',
} as const;
export const burnerPath = (b: { slug: string }) => `produits/${b.slug}`;
export const link = (lang: string, path = '') => `/${lang}/${path ? `${path}/` : ''}`;
/** Poids d'un fichier, avec l'unité de la langue */
export const kb = (lang: string, v: number) => `${v} ${lang === 'fr' ? 'Ko' : 'KB'}`;
/** Fiche d'un brûleur, avec la capacité déjà choisie */
export const capLink = (lang: string, p: Product) => `${link(lang, burnerPath(burners.find((b) => b.family === p.family)!))}?capacite=${p.slug}`;
export const pdfPath = (lang: string, slug: string) => `/telechargements/${lang}/fi-hvac-${slug}-${lang}.pdf`;
export const pdfSize = (lang: string, slug: string) => {
  const f = `public${pdfPath(lang, slug)}`;
  return existsSync(f) ? Math.round(statSync(f).size / 1024) : 0;
};
export const modeText = (t: Dict, modes: ('1' | '2' | 'm')[]) =>
  modes.map((m, i) => (i && t.lang !== 'ar' ? t.mode[m].toLowerCase() : t.mode[m])).join({ fr: ' ou ', en: ' or ', ar: ' أو ' }[t.lang as Lang]);
