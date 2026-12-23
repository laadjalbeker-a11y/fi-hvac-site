// Mouvements du site, sans bibliothèque : transform, opacity et clip-path uniquement.
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const rtl = document.documentElement.dir === 'rtl';
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const OUT = 'cubic-bezier(.2, .8, .2, 1)', INOUT = 'cubic-bezier(.4, 0, .2, 1)';

/** Chiffres qui défilent, colonne par colonne. Le nombre écrit dans la page reste lisible sans JavaScript. */
export function roller(el: HTMLElement) {
  const strip = `<span class="col"><span class="strip">${[...'0123456789'].map((d) => `<b>${d}</b>`).join('')}</span></span>`;
  const first = Number(el.textContent); el.innerHTML = strip.repeat(3);
  const cols = [...el.children] as HTMLElement[];
  const set = (n: number) => { const d = String(Math.round(n)).padStart(3, ' '); cols.forEach((c, i) => { c.classList.toggle('off', d[i] === ' '); if (d[i] !== ' ') (c.firstElementChild as HTMLElement).style.transform = `translateY(${-Number(d[i]) * 10}%)`; }); };
  set(first); return set;
}

/** Profondeur : la photo, le chiffre et le fond ne bougent pas de la même distance sous la souris. */
export function depth(el: HTMLElement) {
  if (calm() || !matchMedia('(hover: hover)').matches) return;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const tick = () => { x += (tx - x) * 0.12; y += (ty - y) * 0.12; el.style.setProperty('--dx', x.toFixed(4)); el.style.setProperty('--dy', y.toFixed(4)); raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0; };
  const go = () => { raf ||= requestAnimationFrame(tick); };
  el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; go(); });
  el.addEventListener('pointerleave', () => { tx = ty = 0; go(); });
}

/** Suit le défilement natif : rend une valeur de 0 à 1, adoucie, tant que la scène collante traverse sa piste. */
export function scrub(track: HTMLElement, pin: HTMLElement, draw: (t: number) => void) {
  let now = 0, goal = 0, raf = 0;
  const read = () => clamp((parseFloat(getComputedStyle(pin).top) - track.getBoundingClientRect().top) / Math.max(1, track.offsetHeight - pin.offsetHeight));
  const tick = () => { now += (goal - now) * 0.24; if (Math.abs(goal - now) < 0.0004) now = goal; draw(now); raf = now === goal ? 0 : requestAnimationFrame(tick); };
  const jump = () => { now = goal = read(); draw(now); };
  addEventListener('scroll', () => { goal = read(); if (goal !== now) raf ||= requestAnimationFrame(tick); }, { passive: true });
  addEventListener('resize', jump); jump();
  return { value: () => goal, jump, to: (t: number) => scrollTo({ top: track.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(pin).top) + t * (track.offsetHeight - pin.offsetHeight), behavior: calm() ? 'instant' : 'smooth' }) };
}

const mouthOf = (host: HTMLElement, shot: HTMLElement): [number, number] => {
  const h = host.getBoundingClientRect(), i = shot.querySelector('img')!.getBoundingClientRect(), [x, y] = (shot.dataset.mouth ?? '.5,.5').split(',').map(Number);
  return i.width ? [i.left - h.left + x * i.width, i.top - h.top + y * i.height] : [h.width / 2, h.height / 2];
};

/** Scène à plusieurs brûleurs : on passe de l'un à l'autre à travers la bouche du premier.
 *  Les textes posés dessus changent de couleur exactement au bord du cercle. */
export function stage(play: HTMLElement) {
  const box = play.querySelector<HTMLElement>('.shots')!, shots = [...box.querySelectorAll<HTMLElement>(':scope > .shot')], ui = play.querySelector<HTMLElement>('.ui')!;
  let cur = Math.max(0, shots.findIndex((s) => s.classList.contains('on'))), z = 1, end: (() => void) | undefined;
  const settle = () => { shots.forEach((s, i) => { s.classList.toggle('on', i === cur); s.classList.toggle('lit', i === cur); }); };
  settle();
  // Un clic pendant le passage termine l'animation et atteint quand même le bouton visé
  let late = 0;
  play.addEventListener('pointerdown', () => { if (end) { end(); late = performance.now(); } }, true);
  play.addEventListener('click', (e) => { if (performance.now() - late > 700) return; late = 0; if ((e.target as Element).closest('a, button')) return; const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('a, button'); if (hit && ui.contains(hit)) hit.click(); });
  return {
    get cur() { return cur; }, shot: () => shots[cur],
    show(i: number) {
      if (i === cur || !shots[i]) return;
      end?.();
      const old = shots[cur], el = shots[i], tone = el.dataset.tone!; cur = i;
      if (calm()) { ui.className = `ui ${tone}`; return settle(); }
      const [x, y] = mouthOf(play, old), r = Math.hypot(Math.max(x, play.clientWidth - x), Math.max(y, play.clientHeight - y)), at = `at ${x}px ${y}px`;
      const ghost = ui.cloneNode(true) as HTMLElement; ghost.inert = true; ghost.setAttribute('aria-hidden', 'true'); ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); ghost.querySelectorAll('[name]').forEach((n) => n.removeAttribute('name'));
      ghost.style.zIndex = String(++z); box.append(ghost);
      ui.querySelectorAll('[data-scroll]').forEach((n, k) => { ghost.querySelectorAll('[data-scroll]')[k].scrollLeft = n.scrollLeft; });
      ui.className = `ui ${tone}`; el.style.zIndex = String(++z); el.classList.add('on');
      const kf = [{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${r}px ${at})` }], o = { duration: 560, easing: INOUT };
      const runs = [el.animate(kf, o), ui.animate(kf, o), el.querySelector('.b')!.animate([{ transform: 'scale(.72)' }, { transform: 'none' }], { duration: 620, easing: OUT }), old.querySelector('.b')!.animate([{ transform: 'none' }, { transform: 'scale(1.25)' }], { duration: 560, easing: INOUT })];
      let over = false; const stop = () => { if (over) return; over = true; runs.forEach((a) => a.cancel()); ghost.remove(); settle(); end = undefined; };
      end = stop; runs[0].onfinish = stop;
    },
  };
}

/** Galerie simple : la photo suivante s'ouvre en cercle à partir d'un point. */
export function wiper(items: HTMLElement[], start = 0) {
  let cur = start, z = 1, anim: Animation | undefined;
  const settle = () => items.forEach((el, i) => { el.classList.toggle('on', i === cur); if (i !== cur) el.style.zIndex = ''; });
  return (next: number, x = 50, y = 50, duration = 520) => {
    if (next === cur || !items[next]) return;
    anim?.cancel(); settle(); cur = next;
    const el = items[next]; el.style.zIndex = String(++z); el.classList.add('on');
    if (calm()) return settle();
    const a = (anim = el.animate([{ clipPath: `circle(0% at ${x}% ${y}%)` }, { clipPath: `circle(150% at ${x}% ${y}%)` }], { duration, easing: INOUT }));
    a.onfinish = settle;
  };
}

/** Cadre un point de l'image au centre de sa scène. at = [x, y, agrandissement], ou rien pour la vue entière. */
export function frame(host: HTMLElement, cam: HTMLElement, at?: [number, number, number]) {
  if (!at) { cam.style.transform = ''; return; }
  const img = cam.querySelector('img')!, [x, y, s] = at;
  let l = img.offsetLeft, t = img.offsetTop, p = img.offsetParent as HTMLElement | null;
  while (p && p !== cam) { l += p.offsetLeft; t += p.offsetTop; p = p.offsetParent as HTMLElement | null; }
  cam.style.transform = `translate(${host.clientWidth / 2 - (l + x * img.offsetWidth) * s}px, ${host.clientHeight / 2 - (t + y * img.offsetHeight) * s}px) scale(${s})`;
}

/** Glissement horizontal du doigt, sans gêner le défilement vertical. sens = 1 : suivant, -1 : précédent. */
export function swipe(el: HTMLElement, fn: (sens: 1 | -1) => void) {
  let x = 0, y = 0;
  el.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) fn((dx < 0) !== rtl ? 1 : -1); });
}

/** La photo affichée se prolonge jusqu'à la page ouverte. */
export const carry = (img: Element | null | undefined, name: string) => { document.querySelectorAll<HTMLElement>('main img').forEach((i) => (i.style.viewTransitionName = 'none')); if (img) (img as HTMLElement).style.viewTransitionName = name; };
