/** Passage d'une image à l'autre : la nouvelle s'ouvre en cercle à partir d'un point. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function wiper(items: HTMLElement[], start = 0) {
  let cur = start, z = 1, anim: Animation | undefined;
  const settle = () => items.forEach((el, i) => { el.classList.toggle('on', i === cur); if (i !== cur) el.style.zIndex = ''; });
  return (next: number, x = 50, y = 50, duration = 650) => {
    if (next === cur || !items[next]) return;
    anim?.cancel(); settle();
    cur = next;
    const el = items[next];
    el.style.zIndex = String(++z); el.classList.add('on');
    if (calm()) return settle();
    const at = `at ${x}% ${y}%`;
    const a = (anim = el.animate([{ clipPath: `circle(0% ${at})` }, { clipPath: `circle(150% ${at})` }], { duration, easing: 'cubic-bezier(.45, 0, .2, 1)' }));
    el.querySelector('img')?.animate([{ scale: 0.82 }, { scale: 1 }], { duration: duration + 150, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    a.onfinish = settle;
  };
}

/** Cadre un point de l'image au centre de sa scène. at = [x, y, agrandissement], ou rien pour la vue entière. */
export function frame(stage: HTMLElement, cam: HTMLElement, at?: [number, number, number]) {
  const img = cam.querySelector('img')!;
  if (!at) { cam.style.transform = ''; return; }
  const [x, y, s] = at, W = stage.clientWidth, H = stage.clientHeight;
  let l = img.offsetLeft, t = img.offsetTop, p = img.offsetParent as HTMLElement | null;
  while (p && p !== cam) { l += p.offsetLeft; t += p.offsetTop; p = p.offsetParent as HTMLElement | null; }
  cam.style.transform = `translate(${W / 2 - (l + x * img.offsetWidth) * s}px, ${H / 2 - (t + y * img.offsetHeight) * s}px) scale(${s})`;
}
