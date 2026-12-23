import { calm, carry, depth, frame, rtl, swipe, wiper } from './motion';
type At = [number, number, number] | null;

// ---------- Galerie : passage en cercle entre deux photos, rapprochement vers un détail de la même photo
const gal = document.querySelector<HTMLElement>('[data-gal]')!;
const views: At[] = JSON.parse(gal.dataset.gal!), view = gal.querySelector<HTMLElement>('.view')!, shots = [...view.querySelectorAll<HTMLElement>('.shot')], box = gal.querySelector<HTMLElement>('.thumbs')!, thumbs = [...box.querySelectorAll('button')];
box.hidden = thumbs.length < 2;
const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'zbtn'; btn.textContent = gal.dataset.zoom!; gal.append(btn); view.classList.add('can');
const wipe = wiper(shots), of = (k: number) => shots.findIndex((s) => s.dataset.img === thumbs[k].dataset.img), cam = (i: number) => shots[i].querySelector<HTMLElement>('.cam')!;
const cap = gal.querySelector<HTMLElement>('[data-cap]')!; let cur = 0, at: At = null, clean = 0;
const put = (next: At) => { at = next; frame(view, cam(of(cur)), at ?? undefined); view.classList.toggle('zoomed', !!at); btn.textContent = at ? gal.dataset.unzoom! : gal.dataset.zoom!; };
const show = (k: number) => {
  if (!thumbs[k]) return; const a = of(cur), n = of(k), r = thumbs[k].getBoundingClientRect(), v = view.getBoundingClientRect();
  if (a !== n) { view.classList.add('many'); cam(n).style.transform = ''; wipe(n, ((r.left + r.width / 2 - v.left) / v.width) * 100, 100); clearTimeout(clean); clean = window.setTimeout(() => view.classList.remove('many'), 560); }
  cap.textContent = thumbs[k].dataset.label ?? '';
  cur = k; thumbs.forEach((c, j) => c.setAttribute('aria-pressed', String(j === k))); put(views[k]);
};
btn.addEventListener('click', () => put(at ? null : [0.5, 0.45, 1.8]));
view.addEventListener('click', (e) => { if (at) return put(null); const q = cam(of(cur)).querySelector('img')!.getBoundingClientRect(), c = (v: number) => Math.min(1, Math.max(0, v)); put([c((e.clientX - q.left) / q.width), c((e.clientY - q.top) / q.height), 1.8]); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && at) put(null); });
addEventListener('resize', () => at && put(at)); thumbs.forEach((b, k) => b.addEventListener('click', () => show(k))); swipe(view, (s) => show(cur + s)); depth(gal);

// ---------- Onglets. Sans JavaScript, les quatre parties se lisent l'une après l'autre.
const tabs = document.querySelector<HTMLElement>('[data-tabs]')!, pans = [...tabs.querySelectorAll<HTMLElement>(':scope > section')];
const bar = document.createElement('div'); bar.className = 'bar'; bar.innerHTML = '<div class="wrap" role="tablist"></div>'; const list = bar.firstElementChild as HTMLElement; list.setAttribute('aria-label', tabs.dataset.label!);
const line = document.createElement('i');
const btns = pans.map((p) => { const b = document.createElement('button'); b.type = 'button'; b.id = `onglet-${p.id}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', p.id); b.textContent = p.dataset.tab!; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.tabIndex = -1; list.append(b); return b; });
list.append(line); tabs.prepend(bar);
let on = -1;
const under = () => { const b = btns[on]; line.style.transform = `translateX(${b.offsetLeft}px) scaleX(${b.offsetWidth / 100})`; };
const enter = (p: HTMLElement) => {
  if (calm()) return; p.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  p.querySelector('.trace')?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 750, easing: 'cubic-bezier(.4, 0, .2, 1)' });
  p.querySelectorAll('.cote').forEach((c, i) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 60 + i * 45, fill: 'backwards' }));
};
const tab = (i: number, user = true) => {
  if (i === on || !pans[i]) return; on = i; btns.forEach((b, j) => { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; }); pans.forEach((p, j) => (p.hidden = j !== i)); under();
  if (!user) return; history.replaceState(null, '', `#${pans[i].id}`);
  const top = tabs.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(bar).top); if (scrollY > top) scrollTo({ top, behavior: 'instant' }); enter(pans[i]);
};
btns.forEach((b, i) => { b.addEventListener('click', () => tab(i)); b.addEventListener('keydown', (e) => { const d = ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[e.key]; const to = e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : d ? (i + d + btns.length) % btns.length : -1; if (to < 0) return; e.preventDefault(); tab(to); btns[to].focus(); }); });
const asked = pans.findIndex((p) => `#${p.id}` === location.hash); tab(Math.max(0, asked), false); if (asked >= 0) requestAnimationFrame(() => scrollTo({ top: tabs.offsetTop - bar.offsetTop - parseFloat(getComputedStyle(bar).top), behavior: 'instant' }));
document.fonts?.ready.then(under); addEventListener('resize', under);

// ---------- Pièces du brûleur : la photo se rapproche de la ligne ouverte
const parts = document.querySelector<HTMLElement>('[data-parts]');
if (parts) {
  const pos: [number, number, number][] = JSON.parse(parts.dataset.parts!), host = parts.querySelector<HTMLElement>('.pst')!, c = parts.querySelector<HTMLElement>('.cam')!, all = parts.querySelector<HTMLButtonElement>('[data-all]')!, rows = [...parts.querySelectorAll('details')];
  const go = () => { const i = rows.findIndex((r) => r.open); all.hidden = i < 0; if (i < 0) return frame(host, c); const pad = c.offsetLeft, padT = c.offsetTop; frame(host, c, pos[i]); c.style.transform = `translate(${-pad}px, ${-padT}px) ${c.style.transform}`; };
  rows.forEach((r) => r.addEventListener('toggle', go)); all.addEventListener('click', () => { const r = rows.find((x) => x.open); if (r) { r.open = false; r.querySelector('summary')!.focus(); } }); addEventListener('resize', go);
}
document.querySelectorAll<HTMLAnchorElement>('[data-carry]').forEach((a) => a.addEventListener('click', () => carry(a.closest('li')!.querySelector('img'), a.dataset.carry!)));
