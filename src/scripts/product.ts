import { frame, wiper } from './wipe';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Galerie : passage en cercle entre deux photos, rapprochement vers un détail de la même photo
const gal = document.querySelector<HTMLElement>('[data-gal]');
if (gal) {
  type At = [number, number, number] | null;
  const views: At[] = JSON.parse(gal.dataset.gal!);
  const view = gal.querySelector<HTMLElement>('.view')!, shots = [...view.querySelectorAll<HTMLElement>('.shot')], box = gal.querySelector<HTMLElement>('.thumbs')!, thumbs = [...box.querySelectorAll('button')];
  if (thumbs.length > 1) box.hidden = false;
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'zbtn'; btn.textContent = gal.dataset.zoom!; view.append(btn); view.classList.add('can');
  const go = wiper(shots), of = (k: number) => shots.findIndex((s) => s.dataset.img === thumbs[k].dataset.img), cam = (i: number) => shots[i].querySelector<HTMLElement>('.cam')!;
  let cur = 0, at: At = null, clean = 0;
  const put = (next: At) => { at = next; frame(view, cam(of(cur)), at ?? undefined); view.classList.toggle('zoomed', !!at); btn.textContent = at ? gal.dataset.unzoom! : gal.dataset.zoom!; };
  btn.addEventListener('click', (e) => { e.stopPropagation(); put(at ? null : [0.5, 0.45, 1.8]); });
  view.addEventListener('click', (e) => { if (at) return put(null); const q = cam(of(cur)).querySelector('img')!.getBoundingClientRect(); put([Math.min(1, Math.max(0, (e.clientX - q.left) / q.width)), Math.min(1, Math.max(0, (e.clientY - q.top) / q.height)), 1.8]); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && at) put(null); });
  addEventListener('resize', () => at && put(at));
  thumbs.forEach((b, k) => b.addEventListener('click', () => {
    const a = of(cur), n = of(k), r = b.getBoundingClientRect(), v = view.getBoundingClientRect();
    if (a !== n) { view.classList.add('many'); cam(n).style.transform = ''; go(n, ((r.left + r.width / 2 - v.left) / v.width) * 100, 100); clearTimeout(clean); clean = window.setTimeout(() => view.classList.remove('many'), 700); }
    cur = k; thumbs.forEach((c, j) => c.setAttribute('aria-pressed', String(j === k))); put(views[k]);
  }));
}

// La courbe se trace et les cotes se posent, une fois, à l'arrivée dans l'écran
if (!calm && 'IntersectionObserver' in window) {
  const parts = [...document.querySelectorAll<HTMLElement>('[data-anim]')].filter((s) => s.getBoundingClientRect().top > innerHeight);
  if (parts.length) {
    const ready = import('gsap');
    const io = new IntersectionObserver((es) => es.forEach(async (e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const { gsap } = await ready, el = e.target;
      const trace = el.querySelector('.trace'), cotes = el.querySelectorAll('.cote');
      if (trace) { gsap.fromTo(trace, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }); gsap.fromTo(el.querySelectorAll('.zone, .me'), { opacity: 0 }, { opacity: 1, duration: 0.5, delay: 0.5 }); }
      if (cotes.length) gsap.fromTo(cotes, { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.09 });
    }), { threshold: 0.3 });
    parts.forEach((p) => io.observe(p));
  }
}
export {};
