import { calm, frame } from './wipe';
const rtl = document.documentElement.dir === 'rtl';

// ---------- Pièces du brûleur : la photo se rapproche de la pièce choisie
const parts = document.querySelector<HTMLElement>('[data-parts]');
if (parts) {
  const at: [number, number, number][] = JSON.parse(parts.dataset.parts!);
  const stage = parts.querySelector<HTMLElement>('.pstage')!, cam = parts.querySelector<HTMLElement>('.cam')!, all = parts.querySelector<HTMLButtonElement>('[data-all]')!;
  const btns = [...parts.querySelectorAll<HTMLButtonElement>('[data-part]')];
  parts.classList.add('js');
  let cur = -1;
  const go = (i: number) => {
    cur = i === cur ? -1 : i;
    btns.forEach((b, j) => { b.setAttribute('aria-expanded', String(j === cur)); b.closest('li')!.classList.toggle('open', j === cur); });
    all.hidden = cur < 0; frame(stage, cam, cur < 0 ? undefined : at[cur]);
  };
  btns.forEach((b, i) => { b.disabled = false; b.addEventListener('click', () => go(i)); });
  all.addEventListener('click', () => { const b = btns[cur]; go(cur); b?.focus(); });
  addEventListener('resize', () => cur >= 0 && frame(stage, cam, at[cur]));
}

// ---------- Scènes d'ouverture et galerie, liées au défilement
const show = document.querySelector<HTMLElement>('[data-show]'), strip = document.querySelector<HTMLElement>('[data-strip]');
const load = async () => {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  if (show?.classList.contains('live')) {
    const pin = show.querySelector<HTMLElement>('.pin')!, scenes = [...pin.querySelectorAll<HTMLElement>('.scene')];
    const ph = scenes.map((s) => s.querySelector<HTMLElement>('.ph img')!), copy = scenes.map((s) => s.querySelector<HTMLElement>('.copy')!), big = scenes.map((s) => s.querySelector<HTMLElement>('.big')!);
    const links = [...show.querySelectorAll<HTMLAnchorElement>('[data-go]')], mouth = scenes.map((s) => s.dataset.mouth!.split(',').map(Number));
    const last = scenes.length - 1, total = last + 0.45;
    // position de la bouche du brûleur dans l'écran
    const pos = (i: number) => {
      let l = 0, t = 0; let e: HTMLElement | null = ph[i];
      while (e && e !== pin) { l += e.offsetLeft; t += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
      return [l + mouth[i][0] * ph[i].offsetWidth, t + mouth[i][1] * ph[i].offsetHeight];
    };
    const circle = (i: number, open: boolean) => { const [x, y] = pos(i), W = pin.offsetWidth, H = pin.offsetHeight; const r = open ? Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 4 : 0; return `circle(${r}px at ${x}px ${y}px)`; };
    let now = 0;
    const state = (p: number) => {
      const t = p * total, i = Math.min(last, Math.floor(t + 0.3));
      links.forEach((a, j) => a.style.setProperty('--w', String(Math.min(1, Math.max(0, t - j + (j === last ? 0.55 : 0))))));
      if (i !== now) { now = i; links.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); scenes.forEach((s, j) => (s.inert = j !== i)); }
    };
    scenes.forEach((s, j) => (s.inert = j !== 0));
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: show, start: () => `top top+=${pin.offsetTop || parseFloat(getComputedStyle(pin).top)}`, end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true, onUpdate: (s) => state(s.progress) } });
    for (let i = 0; i < last; i++) {
      const [mx, my] = mouth[i];
      tl.to(ph[i], { scale: 1.4, transformOrigin: `${mx * 100}% ${my * 100}%`, duration: 0.7, ease: 'power2.in' }, i + 0.25)
        .to(copy[i], { opacity: 0, x: rtl ? 40 : -40, duration: 0.3 }, i + 0.3)
        .fromTo(scenes[i + 1], { clipPath: () => circle(i, false) }, { clipPath: () => circle(i, true), duration: 0.6, ease: 'power1.in' }, i + 0.38)
        .fromTo(ph[i + 1], { scale: 0.7 }, { scale: 1, duration: 0.6, ease: 'power2.out', immediateRender: false }, i + 0.42)
        .fromTo(big[i + 1], { xPercent: rtl ? -14 : 14 }, { xPercent: 0, duration: 0.6, ease: 'power2.out' }, i + 0.42)
        .fromTo(copy[i + 1], { opacity: 0 }, { opacity: 1, duration: 0.2 }, i + 0.8);
    }
    tl.to({}, { duration: 0.45 }, last);
    links.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); const st = tl.scrollTrigger!; scrollTo({ top: st.start + ((st.end - st.start) * (i ? i + 0.1 : 0)) / total, behavior: calm() ? 'auto' : 'smooth' }); }));
  }

  if (strip && !calm() && matchMedia('(min-width: 900px)').matches) {
    strip.classList.add('run');
    const rail = strip.querySelector<HTMLElement>('.rail')!, ul = rail.querySelector('ul')!;
    const dist = () => (ul.scrollWidth - rail.clientWidth) * (rtl ? 1 : -1);
    gsap.fromTo(ul, { x: 0 }, { x: dist, ease: 'none', scrollTrigger: { trigger: strip, start: 'top 75%', end: 'bottom 15%', scrub: 0.6, invalidateOnRefresh: true } });
  }
  ScrollTrigger.refresh();
};
if (!calm()) {
  let done = false;
  const evs = ['scroll', 'pointermove', 'keydown', 'touchstart'];
  const once = () => { if (done) return; done = true; evs.forEach((e) => removeEventListener(e, once)); load().catch(() => show?.classList.remove('live')); };
  evs.forEach((e) => addEventListener(e, once, { passive: true }));
  if (scrollY > 10) once(); else setTimeout(once, 2000);
}
