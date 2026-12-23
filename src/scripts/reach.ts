import { clamp, roller, rtl, scrub, swipe } from './motion';
const box = document.querySelector<HTMLElement>('[data-reach].live');
if (box) {
  const pin = box.querySelector<HTMLElement>('.pin3')!, svg = box.querySelector<SVGSVGElement>('.sky')!, cam = box.querySelector<SVGGElement>('.cam')!, steps = [...box.querySelectorAll('li')], blds = [...box.querySelectorAll('.bld')], btns = [...box.querySelectorAll('button')];
  const kws: number[] = JSON.parse(box.dataset.kw!), num = roller(box.querySelector<HTMLElement>('[data-num]')!), END = steps.length;
  svg.removeAttribute('viewBox');
  // Chaque arrêt : milieu du bâtiment, largeur et hauteur dans le dessin (sol à y = 800)
  const at = [[120, 240, 215], [450, 296, 505], [870, 440, 628], [1500, 700, 706], [925, 1850, 706]];
  let view: { x: number; s: number; ax: number }[] = [], gy = 0, cur = -1, last = 0;
  const layout = () => {
    const W = pin.clientWidth, H = pin.clientHeight, big = W >= 900; gy = H * (big ? 0.86 : 0.8);
    view = at.map(([x, w, h], i) => (i === END ? { x, ax: W / 2, s: Math.min((W * 0.95) / w, (H * (big ? 0.52 : 0.6)) / h) } : { x, ax: big ? W * (rtl ? 0.27 : 0.73) : W / 2, s: Math.min((W * (big ? 0.48 : 0.94)) / w, (H * (big ? 0.68 : 0.44)) / h) }));
  };
  const mix = (a: number, b: number, f: number) => a + (b - a) * f, soft = (f: number) => { const k = clamp((f - 0.16) / 0.68); return k * k * (3 - 2 * k); };
  const draw = (t: number) => {
    last = t; const u = t * END, k = Math.min(END - 1, Math.floor(u)), f = soft(u - k), a = view[k], b = view[k + 1], s = Math.exp(mix(Math.log(a.s), Math.log(b.s), f));
    // le point visé glisse avec le zoom, pour un recul de caméra régulier
    const q = Math.abs(b.s - a.s) < 1e-6 ? f : (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s), x = mix(a.x, b.x, Number.isFinite(q) ? clamp(q) : f), ax = mix(a.ax, b.ax, f);
    cam.setAttribute('transform', `translate(${(ax - x * s).toFixed(2)} ${(gy - 800 * s).toFixed(2)}) scale(${s.toFixed(5)})`);
    num(Math.round(Math.exp(mix(Math.log(kws[k]), Math.log(kws[Math.min(END - 1, k + 1)]), f))));
    const i = Math.min(END, k + (f > 0.5 ? 1 : 0)); if (i === cur) return; cur = i; const on = Math.min(i, END - 1);
    box.classList.toggle('fin', i === END); steps.forEach((el, j) => el.classList.toggle('on', j === on)); steps.forEach((el, j) => el.classList.toggle('lit', j === on)); blds.forEach((g, j) => { g.classList.toggle('warm', j <= i); g.classList.toggle('cur', j === i); });
    btns.forEach((el, j) => (j === i ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current')));
  };
  layout(); const go = scrub(box, pin, draw), to = (i: number) => go.to(clamp(i, 0, END) / END);
  new ResizeObserver(() => { layout(); draw(last); }).observe(pin);
  btns.forEach((el, i) => { el.addEventListener('click', () => to(i)); el.addEventListener('keydown', (e) => { const d = ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[e.key]; if (!d || !btns[i + d]) return; e.preventDefault(); btns[i + d].focus({ preventScroll: true }); to(i + d); }); });
  swipe(pin, (d) => to(cur + d));
}
