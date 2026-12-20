import { wiper } from './wipe';
type Pt = [number, number];
interface Data { rows: { min: number; max: number; fuel: string; c: Pt[]; ref: string; href: string; fam: number }[]; txt: Record<string, string>; quoteUrl: string }

const root = document.querySelector<HTMLElement>('[data-selector]');
if (root) {
  const data: Data = JSON.parse(root.dataset.selector!);
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const kwIn = $<HTMLInputElement>('#kw'), mbar = $<HTMLInputElement>('#mbar'), slide = $<HTMLInputElement>('[data-range]');
  const chart = $<HTMLElement>('.chart'), out = $<HTMLOutputElement>('[data-out]'), countEl = $<HTMLElement>('[data-count]'), none = $<HTMLElement>('[data-none]'), quote = $<HTMLAnchorElement>('[data-quote]');
  const items = [...root.querySelectorAll<HTMLElement>('.chart li')];
  const presets = [...root.querySelectorAll<HTMLButtonElement>('[data-kw]')];
  const pos = (v: number) => (Math.log(v / 11) / Math.log(50)) * 100;
  const val = (p: number) => 11 * Math.pow(50, p / 1000);
  const clamp = (v: number) => Math.min(550, Math.max(11, v));
  let kw = 120;
  const shots = [...root.querySelectorAll<HTMLElement>('.shot')], read = $<HTMLElement>('[data-read]'), best = $<HTMLAnchorElement>('[data-best]');
  let fam = Math.max(0, shots.findIndex((s) => s.classList.contains('on')));
  const go = wiper(shots, fam);
  const tone = () => read.classList.toggle('inv', /t-oil/.test(shots[fam].className));
  tone();
  const picture = (hit: Data['rows']) => {
    read.querySelector('p')!.hidden = !hit.length; if (!hit.length) return;
    const score = (r: Data['rows'][0]) => Math.abs(Math.log((r.min * r.max) / (kw * kw)));
    const r = hit.reduce((a, b) => (score(b) < score(a) ? b : a));
    best.querySelector('bdi')!.textContent = r.ref; best.href = r.href;
    if (r.fam === fam) return;
    const img = shots[fam].querySelector('img')!, box = root.querySelector('.view')!.getBoundingClientRect(), q = img.getBoundingClientRect(), [mx, my] = shots[fam].dataset.mouth!.split(',').map(Number);
    fam = r.fam; go(fam, ((q.left - box.left + mx * q.width) / box.width) * 100, ((q.top - box.top + my * q.height) / box.height) * 100); tone();
  };

  /** pression maximale lue sur la courbe à cette puissance */
  const limit = (c: Pt[], x: number) => {
    for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const [a, b] = [c[i - 1], c[i]]; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
    return -Infinity;
  };
  const draw = () => {
    const fuel = $<HTMLInputElement>('[name=fuel]:checked').value;
    const p = mbar.value === '' ? null : Number(mbar.value);
    let hits = 0; const ok2: Data['rows'] = [];
    data.rows.forEach((r, i) => {
      const inFuel = !fuel || r.fuel === fuel;
      const ok = inFuel && kw >= r.min && kw <= r.max && (p === null || p <= limit(r.c, kw) + 1e-6);
      items[i].classList.toggle('hit', ok); items[i].classList.toggle('out', !inFuel); if (ok) { hits++; ok2.push(r); }
    });
    const label = `${Math.round(kw)} kW`;
    chart.style.setProperty('--p', `${pos(kw)}%`); out.value = String(Math.round(kw)); slide.setAttribute('aria-valuetext', label);
    const txt = data.txt[hits < 3 ? `count${hits}` : 'countN'].replace('{n}', String(hits)); if (countEl.textContent !== txt) countEl.textContent = txt;
    none.hidden = hits > 0; picture(ok2);
    quote.textContent = data.txt.quote.replace('{kw}', String(Math.round(kw)));
    quote.href = `${data.quoteUrl}?puissance=${Math.round(kw)}${fuel ? `&energie=${fuel}` : ''}`;
    presets.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.kw) === Math.round(kw))));
  };
  const set = (v: number, from?: 'num' | 'slide') => { kw = clamp(v); if (from !== 'num') kwIn.value = String(Math.round(kw)); if (from !== 'slide') slide.value = String(Math.round(pos(kw) * 10)); draw(); };

  slide.addEventListener('input', () => set(Math.round(val(Number(slide.value))), 'slide'));
  kwIn.addEventListener('input', () => { const v = Number(kwIn.value); if (v >= 11 && v <= 550) set(v, 'num'); });
  kwIn.addEventListener('change', () => set(Number(kwIn.value) || 120));
  mbar.addEventListener('input', draw);
  root.querySelectorAll('[name=fuel]').forEach((r) => r.addEventListener('change', draw));
  // Usage courant : le repère glisse jusqu'à la nouvelle puissance
  let raf = 0;
  presets.forEach((b) => b.addEventListener('click', () => {
    const to = pos(Number(b.dataset.kw)), from = pos(kw), t0 = performance.now();
    cancelAnimationFrame(raf);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return set(Number(b.dataset.kw));
    const step = (now: number) => { const k = Math.min(1, (now - t0) / 300), e = 1 - Math.pow(1 - k, 3); if (k < 1) { set(val((from + (to - from) * e) * 10)); raf = requestAnimationFrame(step); } else set(Number(b.dataset.kw)); };
    raf = requestAnimationFrame(step);
  }));
  set(120);
}
