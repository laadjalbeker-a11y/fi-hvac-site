import { calm, carry, clamp, depth, roller, stage } from './motion';
type Pt = [number, number];
interface Row { min: number; max: number; fuel: string; c: Pt[]; ref: string; slug: string; href: string; fam: number; meta: string }

const root = document.querySelector<HTMLElement>('[data-ruler]');
if (root) {
  const data: { rows: Row[]; txt: Record<string, string>; quoteUrl: string } = JSON.parse(root.dataset.ruler!);
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!, play = $<HTMLElement>('.play');
  const grip = $<HTMLInputElement>('[data-range]'), kwIn = $<HTMLInputElement>('#kw'), mbar = $<HTMLInputElement>('#mbar'), quote = $<HTMLAnchorElement>('[data-quote]'), countEl = $<HTMLElement>('[data-count]'), chart = $<HTMLElement>('.chart');
  const who = $<HTMLElement>('[data-who]'), ref = $<HTMLElement>('[data-ref]'), meta = $<HTMLElement>('[data-meta]'), best = $<HTMLAnchorElement>('[data-best]'), none = $<HTMLElement>('[data-none]'), svg = $<SVGSVGElement>('.rail svg');
  const items = [...chart.children] as HTMLElement[], chips = [...root.querySelectorAll<HTMLButtonElement>('[data-kw]')];
  const nums = [...root.querySelectorAll<HTMLElement>('.num .roll')].map(roller), scene = stage(play);
  const pos = (v: number) => Math.log(v / 11) / Math.log(50), val = (q: number) => 11 * 50 ** q, long = () => Math.max(1500, innerWidth * 1.7);
  let p = pos(120), shown = '', raf = 0;

  const ruler = () => {
    const W = long(); let o = '';
    for (const k of [11, 12, 14, 16, 18, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 250, 300, 350, 400, 450, 500, 550]) { const x = (pos(k) * W).toFixed(1), big = [11, 20, 35, 60, 100, 200, 350, 550].includes(k); o += `<line x1="${x}" x2="${x}" y1="0" y2="${big ? 42 : 22}" stroke-width="${big ? 2.5 : 1.5}" opacity="${big ? 1 : 0.55}"/>${big ? `<text x="${x}" y="78">${k}</text>` : ''}`; }
    svg.innerHTML = o;
  };
  /** pression maximale lue sur la courbe à cette puissance */
  const limit = (c: Pt[], x: number) => { for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const [a, b] = [c[i - 1], c[i]]; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return -Infinity; };

  const draw = () => {
    const kw = Math.round(val(p)), fuel = $<HTMLInputElement>('[name=fuel]:checked').value, mb = mbar.value === '' ? null : Number(mbar.value);
    svg.style.transform = `translateX(${(-p * long()).toFixed(1)}px)`; nums.forEach((f) => f(kw));
    grip.value = String(p * 1000); if (document.activeElement !== kwIn) kwIn.value = String(kw);
    const hits = data.rows.filter((r, i) => { const inFuel = !fuel || r.fuel === fuel, ok = inFuel && kw >= r.min && kw <= r.max && (mb === null || mb <= limit(r.c, kw) + 1e-6); items[i].classList.toggle('hit', ok); items[i].classList.toggle('out', !inFuel); return ok; });
    chart.style.setProperty('--p-n', p.toFixed(4)); const n = hits.length, tx = data.txt[n < 3 ? `count${n}` : 'countN'].replace('{n}', String(n)); if (countEl.textContent !== tx) countEl.textContent = tx;
    who.hidden = !n; none.hidden = n > 0;
    chips.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.kw) === kw)));
    quote.textContent = data.txt.quote.replace('{kw}', String(kw)); quote.href = `${data.quoteUrl}?puissance=${kw}${fuel ? `&energie=${fuel}` : ''}`;
    if (!n) { grip.setAttribute('aria-valuetext', `${kw} kW`); return; }
    const gap = (r: Row) => Math.abs(Math.log((r.min * r.max) / (kw * kw))), m = hits.reduce((a, b) => (gap(b) < gap(a) ? b : a));
    grip.setAttribute('aria-valuetext', `${kw} kW, ${m.ref}`);
    if (m.ref !== shown) { const go = () => { ref.textContent = m.ref; meta.textContent = m.meta; best.href = m.href; best.dataset.slug = m.slug; }; const first = !shown; shown = m.ref; if (first) go(); else { scene.show(m.fam); go(); } }
  };
  const move = (q: number) => { p = clamp(q); draw(); };
  const glide = (to: number) => { cancelAnimationFrame(raf); const f = p, t0 = performance.now(), d = calm() ? 0 : 600; const s = (n: number) => { const k = d ? clamp((n - t0) / d) : 1; move(f + (to - f) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(s); }; raf = requestAnimationFrame(s); };

  // Glisser avec élan, sur la règle ou sur la photo. Un geste vertical fait défiler la page normalement.
  let drag: { x: number; p: number; id: number; t: number; on: boolean } | null = null, v = 0;
  play.addEventListener('pointerdown', (e) => { if (e.button || (e.target as Element).closest('a, button')) return; cancelAnimationFrame(raf); drag = { x: e.clientX, p, id: e.pointerId, t: performance.now(), on: false }; v = 0; });
  play.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x;
    if (!drag.on) { if (Math.abs(dx) < 6) return; drag.on = true; play.setPointerCapture(drag.id); }
    const q = drag.p - dx / long(), n = performance.now(); v = 0.7 * v + 0.3 * ((q - p) / Math.max(1, n - drag.t)); drag.t = n; move(q);
  });
  const up = () => { const on = drag?.on; drag = null; if (!on || calm()) return; let t = performance.now(); const s = (n: number) => { const dt = n - t; t = n; v *= 0.994 ** dt; move(p + v * dt); if (Math.abs(v) > 0.00002) raf = requestAnimationFrame(s); }; raf = requestAnimationFrame(s); };
  play.addEventListener('pointerup', up); play.addEventListener('pointercancel', () => (drag = null)); play.addEventListener('dragstart', (e) => e.preventDefault());

  grip.addEventListener('input', () => { cancelAnimationFrame(raf); move(Number(grip.value) / 1000); });
  kwIn.addEventListener('input', () => { const n = Number(kwIn.value); if (n >= 11 && n <= 550) { cancelAnimationFrame(raf); move(pos(n)); } }); kwIn.addEventListener('change', () => { const n = clamp(Number(kwIn.value) || 120, 11, 550); kwIn.value = String(n); move(pos(n)); });
  chips.forEach((b) => b.addEventListener('click', () => glide(pos(Number(b.dataset.kw)))));
  mbar.addEventListener('input', draw); root.querySelectorAll('[name=fuel]').forEach((r) => r.addEventListener('change', draw));
  best.addEventListener('click', () => carry(scene.shot().querySelector('img'), `p-${best.dataset.slug}`));
  ruler(); draw(); addEventListener('resize', () => { ruler(); draw(); }); depth(play);
}
