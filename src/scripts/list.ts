import { carry, depth, roller, stage, swipe } from './motion';

const play = document.querySelector<HTMLElement>('[data-list]')!;
const txt = JSON.parse(play.dataset.list!), $ = <T extends Element>(s: string) => play.querySelector<T>(s)!;
const strip = $<HTMLElement>('.strip-m'), items = [...strip.children] as HTMLElement[], who = $<HTMLElement>('[data-who]'), ref = $<HTMLElement>('[data-ref]'), meta = $<HTMLElement>('[data-meta]'), open = $<HTMLAnchorElement>('[data-open]'), empty = $<HTMLElement>('[data-empty]');
const kw = $<HTMLInputElement>('#f-kw'), out = $<HTMLElement>('[data-n]'), box = $<HTMLDetailsElement>('.filter');
const nums = [...play.querySelectorAll<HTMLElement>('.num')].map(roller), scene = stage(play), touch = matchMedia('(hover: none)');
let cur = items[0], auto = 0;

const bring = (li: HTMLElement) => { const s = strip.getBoundingClientRect(), r = li.getBoundingClientRect(); auto = performance.now() + 500; strip.scrollBy({ left: r.left + r.width / 2 - s.left - s.width / 2, behavior: 'smooth' }); };
const pick = (li: HTMLElement | undefined, center = false) => {
  if (!li) return; if (center) bring(li); if (li === cur) return;
  cur = li; const a = li.querySelector('a')!; scene.show(Number(li.dataset.fam));
  items.forEach((x) => x.classList.toggle('cur', x === li)); ref.textContent = a.querySelector('bdi')!.textContent; meta.textContent = li.dataset.meta!; open.href = a.href; nums.forEach((f) => f(Math.round(Number(li.dataset.max))));
};
const shown = () => items.filter((x) => !x.hidden), next = (s: number) => pick(shown()[shown().indexOf(cur) + s], true);

items.forEach((li) => { const a = li.querySelector('a')!; li.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick(li)); a.addEventListener('focus', () => pick(li)); a.addEventListener('click', () => { pick(li); carry(scene.shot().querySelector('img'), `p-${li.dataset.slug}`); }); });
open.addEventListener('click', () => carry(scene.shot().querySelector('img'), `p-${cur.dataset.slug}`));
strip.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); const s = (e.key === 'ArrowRight') === (document.documentElement.dir !== 'rtl') ? 1 : -1; shown()[shown().indexOf(cur) + s]?.querySelector('a')!.focus(); });
swipe(play.querySelector('.shots')!, next); swipe(play.querySelector('.who')!, next);
// au doigt, le modèle au milieu de la bande est celui qui s'affiche
let raf = 0; strip.addEventListener('scroll', () => { if (!touch.matches || performance.now() < auto) return; raf ||= requestAnimationFrame(() => { raf = 0; const m = strip.scrollWidth - strip.clientWidth, x = m > 0 ? Math.abs(strip.scrollLeft) / m : 0, v = shown(); pick(v[Math.round(x * (v.length - 1))]); }); }, { passive: true });

const apply = () => {
  const v = Number(kw.value), mode = $<HTMLInputElement>('[name=mode]:checked').value;
  items.forEach((li) => (li.hidden = !((!v || (v >= Number(li.dataset.min) && v <= Number(li.dataset.max))) && (!mode || li.dataset.modes!.split(' ').includes(mode)))));
  const s = shown(), n = s.length; out.textContent = txt[n < 3 ? `count${n}` : 'countN'].replace('{n}', n); who.hidden = !n; empty.hidden = n > 0; if (n && cur.hidden) pick(s[0]);
};
const save = () => { const u = new URLSearchParams(), m = $<HTMLInputElement>('[name=mode]:checked').value; if (kw.value) u.set('puissance', kw.value); if (m) u.set('mode', m); history.replaceState(null, '', `${location.pathname}${u.size ? `?${u}` : ''}`); };
box.addEventListener('input', () => { apply(); save(); });
$<HTMLElement>('[data-reset]').addEventListener('click', () => { kw.value = ''; $<HTMLInputElement>('[name=mode][value=""]').checked = true; apply(); save(); });
document.addEventListener('click', (e) => { if (box.open && !box.contains(e.target as Node)) box.open = false; }); document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.open) { box.open = false; box.querySelector('summary')!.focus(); } });
// les filtres sont dans l'adresse : ils restent au retour en arrière
const u = new URLSearchParams(location.search), m = [...play.querySelectorAll<HTMLInputElement>('[name=mode]')].find((r) => r.value === (u.get('mode') ?? '')); kw.value = u.get('puissance') ?? ''; if (m) m.checked = true; apply();
// arrivée depuis une série de l'accueil : …/bruleurs-gaz/#gasM
const from = location.hash.slice(1); if (from) pick(items.find((x) => x.dataset.family === from), true);
depth(play);
