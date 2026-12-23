import { clamp, depth, rtl, scrub, swipe } from './motion';

const show = document.querySelector<HTMLElement>('[data-show].live');
if (show) {
  const pin = show.querySelector<HTMLElement>('.pin')!, sc = [...pin.querySelectorAll<HTMLElement>('.scene')], ph = sc.map((s) => s.querySelector<HTMLElement>('.b')!), tx = sc.map((s) => s.querySelector<HTMLElement>('.copy')!);
  const bar = pin.querySelector<HTMLElement>('.dots')!, dots = [...bar.querySelectorAll('button')], last = sc.length - 1;
  const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), ease = (t: number) => t * t * (3 - 2 * t);
  let M: [number, number][] = [], cur = -1, step = 0;
  // la bouche de chaque brûleur, mesurée sans ses transformations
  const measure = () => { M = ph.map((b) => { const m = getComputedStyle(b); let l = b.offsetLeft, t = b.offsetTop, p = b.offsetParent as HTMLElement | null; while (p && p !== pin) { l += p.offsetLeft; t += p.offsetTop; p = p.offsetParent as HTMLElement | null; } return [l + (parseFloat(m.getPropertyValue('--mx')) / 100) * b.offsetWidth, t + (parseFloat(m.getPropertyValue('--my')) / 100) * b.offsetHeight]; }); };
  // t = 1,5 : à mi-chemin entre la 2e et la 3e série. Un temps de pose, un passage bref, un temps de pose.
  const draw = (v: number) => {
    const t = v * last, W = pin.clientWidth, H = pin.clientHeight; step = t;
    sc.forEach((s, i) => {
      const open = i ? ease(seg(t, i - 0.74, i - 0.24)) : 1, out = i < last ? ease(seg(t, i + 0.2, i + 0.76)) : 0, enter = i ? ease(seg(t, i - 0.74, i - 0.14)) : 1;
      if (i) { const [x, y] = M[i - 1], r = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)); s.style.clipPath = open >= 1 ? 'none' : `circle(${(open * r).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`; }
      s.style.visibility = open > 0 && t < i + 0.78 ? 'visible' : 'hidden';
      ph[i].style.transform = `scale(${((1 + out * 0.45) * (0.74 + 0.26 * enter)).toFixed(4)})`;
      tx[i].style.opacity = String(Math.min(1 - seg(t, i + 0.12, i + 0.34), i ? seg(t, i - 0.34, i - 0.12) : 1));
    });
    const c = clamp(Math.round(t), 0, last);
    if (c !== cur) { cur = c; dots.forEach((d, i) => (i === c ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'))); bar.classList.toggle('w', /t-oil/.test(sc[c].className)); sc.forEach((s, i) => { s.inert = i !== c; s.classList.toggle('lit', i === c); }); }
  };
  measure();
  const move = scrub(show, pin, draw), go = (i: number) => move.to(clamp(i, 0, last) / last), again = () => { measure(); draw(move.value()); };
  pin.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; if (!i.complete) i.addEventListener('load', again); });
  new ResizeObserver(again).observe(pin);
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  pin.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); const n = clamp(Math.round(step) + ((e.key === 'ArrowRight') !== rtl ? 1 : -1), 0, last); go(n); if ((e.target as HTMLElement).closest('.dots')) dots[n].focus({ preventScroll: true }); });
  swipe(pin, (s) => go(Math.round(step) + s));
  depth(pin);
}
