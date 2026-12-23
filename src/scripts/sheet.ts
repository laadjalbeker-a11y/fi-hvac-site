import { calm, carry, depth, frame, rtl, swipe, wiper } from './motion';
type At = [number, number, number] | null;
const top = document.querySelector<HTMLElement>('[data-sheet]')!, $ = <T extends HTMLElement>(s: string) => top.querySelector<T>(s)!;
const info: Record<string, { ref: string; kw: string; max: number; pdf: string; kb: number; quote: string }> = JSON.parse(top.dataset.sheet!);

// ---------- Capacité : la puissance, les cotes, la bride, la courbe et le devis suivent le choix. L'adresse le garde.
const radios = [...top.querySelectorAll<HTMLInputElement>('[name=capacite]')], picks = [...document.querySelectorAll<HTMLButtonElement>('[data-pick]')], parts = [...document.querySelectorAll<HTMLElement>('[data-of]')];
let cap = radios[0].value;
const kw = $('[data-kw]');
const roll = (text: string, up: boolean) => {
  if (calm()) { kw.textContent = text; return; }
  kw.replaceChildren(...[...text].map((c) => { const s = document.createElement('span'); s.className = 'ch-'; s.textContent = c; return s; }));
  [...kw.children].forEach((s, i) => s.animate([{ transform: `translateY(${up ? 55 : -55}%)`, opacity: 0, filter: 'blur(2px)' }, { transform: 'none', opacity: 1, filter: 'none' }], { duration: 250, delay: i * 18, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' }));
};
const trace = (host: ParentNode) => { if (!calm()) host.querySelectorAll('.on .trace').forEach((p) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)' })); };
const set = (slug: string, user = true) => {
  const d = info[slug]; if (!d) return; const up = d.max > info[cap].max, same = slug === cap; cap = slug;
  radios.forEach((r) => (r.checked = r.value === slug)); picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === slug))); parts.forEach((p) => p.classList.toggle('on', p.dataset.of === slug));
  if (!same) roll(d.kw, up);
  const q = $<HTMLAnchorElement>('[data-quote]'), p = $<HTMLAnchorElement>('[data-pdf]'); q.href = top.dataset.devis + encodeURIComponent(d.ref); q.textContent = d.quote; p.href = d.pdf; $('[data-kb]').textContent = `(${d.kb} ${top.dataset.unit})`;
  if (!user || same) return;
  const u = new URL(location.href); u.searchParams.set('capacite', slug); history.replaceState(null, '', u); $('[data-say]').textContent = `${d.ref}, ${d.kw} kW`; trace(document);
};
radios.forEach((r) => r.addEventListener('change', () => set(r.value))); picks.forEach((b) => b.addEventListener('click', () => set(b.dataset.pick!)));
set(new URLSearchParams(location.search).get('capacite') ?? cap, false);

// ---------- Photos : la suivante s'ouvre en cercle, un clic rapproche
const view = $('.view'), shots = [...view.querySelectorAll<HTMLElement>('.shot')], thumbs = [...top.querySelectorAll<HTMLButtonElement>('.thumbs button:not([data-z])')], zoom = $<HTMLButtonElement>('[data-z]');
const wipe = wiper(shots), cam = (i: number) => shots[i].querySelector<HTMLElement>('.cam')!; let cur = 0, at: At = null, clean = 0;
const put = (next: At) => { at = next; frame(view, cam(cur), at ?? undefined); view.classList.toggle('zoomed', !!at); zoom.textContent = at ? top.dataset.unzoom! : top.dataset.zoom!; };
const show = (k: number) => {
  if (k === cur || !shots[k]) return; const r = thumbs[k].getBoundingClientRect(), v = view.getBoundingClientRect(); put(null); view.classList.add('many'); cur = k;
  wipe(k, ((r.left + r.width / 2 - v.left) / v.width) * 100, 100); clearTimeout(clean); clean = window.setTimeout(() => view.classList.remove('many'), 560); thumbs.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
};
const c01 = (v: number) => Math.min(1, Math.max(0, v));
thumbs.forEach((b, k) => b.addEventListener('click', () => show(k))); zoom.addEventListener('click', () => put(at ? null : [0.5, 0.45, 1.8]));
view.addEventListener('click', (e) => { if (at) return put(null); const q = cam(cur).querySelector('img')!.getBoundingClientRect(); put([c01((e.clientX - q.left) / q.width), c01((e.clientY - q.top) / q.height), 1.8]); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && at) put(null); }); addEventListener('resize', () => at && put(at)); swipe(view, (s) => show(cur + s)); depth(top);

// ---------- Onglets. Sans JavaScript, les quatre parties se lisent l'une après l'autre.
const tabs = document.querySelector<HTMLElement>('[data-tabs]')!, pans = [...tabs.querySelectorAll<HTMLElement>(':scope > section')], bar = tabs.querySelector<HTMLElement>('.bar')!, list = tabs.querySelector<HTMLElement>('[role=tablist]')!, line = document.createElement('i');
const btns = pans.map((p) => { const b = document.createElement('button'); b.type = 'button'; b.id = `onglet-${p.id}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', p.id); b.textContent = p.dataset.tab!; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.tabIndex = -1; list.append(b); return b; });
list.append(line); let on = -1;
const under = () => { const b = btns[on]; line.style.transform = `translateX(${b.offsetLeft}px) scaleX(${b.offsetWidth / 100})`; };
const enter = (p: HTMLElement) => { if (calm()) return; p.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); trace(p); p.querySelectorAll('.on .cote').forEach((c, i) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 60 + i * 45, fill: 'backwards' })); };
const tab = (i: number, user = true) => {
  if (i === on || !pans[i]) return; on = i; btns.forEach((b, j) => { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; }); pans.forEach((p, j) => (p.hidden = j !== i)); under();
  if (!user) return; history.replaceState(null, '', `${location.search}#${pans[i].id}`);
  const y = tabs.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(bar).top); if (scrollY > y) scrollTo({ top: y, behavior: 'instant' }); enter(pans[i]);
};
btns.forEach((b, i) => { b.addEventListener('click', () => tab(i)); b.addEventListener('keydown', (e) => { const d = ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[e.key], to = e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : d ? (i + d + btns.length) % btns.length : -1; if (to < 0) return; e.preventDefault(); tab(to); btns[to].focus(); }); });
const asked = pans.findIndex((p) => `#${p.id}` === location.hash); tab(Math.max(0, asked), false); if (asked >= 0) requestAnimationFrame(() => scrollTo({ top: tabs.offsetTop - parseFloat(getComputedStyle(bar).top), behavior: 'instant' }));
document.fonts?.ready.then(under); addEventListener('resize', under);
document.querySelectorAll<HTMLAnchorElement>('[data-carry]').forEach((a) => a.addEventListener('click', () => carry(a.closest('li')!.querySelector('img'), a.dataset.carry!)));
