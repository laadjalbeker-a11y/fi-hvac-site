// Éléments partagés par les deux maquettes de l'accueil
export const S = {
  gas34: { img: 'gaz-34-44', mouth: [0.945, 0.33], glow: [0.055, 0.13], tone: 'gas34', name: 'MG34 et MG44', min: '45', max: 550 },
  oil2: { img: 'fioul-2-allures', mouth: [0.93, 0.32], glow: [0.07, 0.17], tone: 'oil2', name: 'ML34 et ML44', min: '97', max: 485 },
  gasM: { img: 'gaz-modulant', mouth: [0.815, 0.27], glow: [0.07, 0.17], tone: 'gasM', name: 'MG10 à MG20 modulants', min: '42', max: 220 },
  oil1: { img: 'fioul-1-allure', mouth: [0.1, 0.235], glow: [0.08, 0.14], tone: 'oil1', name: 'ML3 à ML20', min: '23,8', max: 240 },
  gas1: { img: 'gaz-1-allure', mouth: [0.745, 0.36], glow: [0.05, 0.13], tone: 'gas1', name: 'MG3 à MG20', min: '11', max: 220 },
};
// référence, énergie, série, min 1re allure, min utile, max
export const P = [
  ['MG3/1', 'gaz', 'gas1', 0, 11, 35], ['ML3/1', 'fioul', 'oil1', 0, 23.8, 35.5], ['ML5/1', 'fioul', 'oil1', 0, 28, 60], ['MG5/1', 'gaz', 'gas1', 0, 28, 60], ['MG10/1', 'gaz', 'gas1', 0, 42, 116], ['MG10/Z-ZM', 'gaz', 'gasM', 0, 42, 116],
  ['ML10/1', 'fioul', 'oil1', 0, 54, 120], ['MG15/1', 'gaz', 'gas1', 0, 81, 175], ['MG15/Z-ZM', 'gaz', 'gasM', 0, 81, 175], ['MG20/1', 'gaz', 'gas1', 0, 81, 220], ['MG20/Z-ZM', 'gaz', 'gasM', 0, 81, 220],
  ['ML15/1', 'fioul', 'oil1', 0, 95, 175], ['ML20/1', 'fioul', 'oil1', 0, 95, 240], ['MG34/1-Z-ZM', 'gaz', 'gas34', 45, 125, 390], ['ML34/1-Z', 'fioul', 'oil2', 97, 154, 395], ['MG44/Z-ZM', 'gaz', 'gas34', 80, 203, 550], ['ML44/Z', 'fioul', 'oil2', 155, 235, 485],
].map(([ref, fuel, fam, low, min, max]) => ({ ref, fuel, fam, low, min, max, href: `/fr/bruleurs-${fuel}/${ref.toLowerCase().replace('/', '-')}/` }));
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pos = (kw) => Math.log(kw / 11) / Math.log(50);
export const val = (p) => 11 * 50 ** p;
export const hits = (kw, fuel) => P.filter((p) => (!fuel || p.fuel === fuel) && kw >= p.min && kw <= p.max);
export const best = (kw, fuel) => hits(kw, fuel).sort((a, b) => Math.abs(Math.log((a.min * a.max) / kw ** 2)) - Math.abs(Math.log((b.min * b.max) / kw ** 2)))[0];

export const burner = (k, eager) => { const s = S[k], src = (e) => [360, 640, 960].map((w) => `/public/img/${s.img}-${w}.${e} ${w}w`).join(','); return `<div class="b" style="--mx:${s.mouth[0] * 100}%;--my:${s.mouth[1] * 100}%;--gw:${s.glow[0] * 200}%;--gh:${s.glow[1] * 200}%"><picture><source type="image/avif" srcset="${src('avif')}" sizes="(min-width:900px) 760px, 88vw"><img src="/public/img/${s.img}-960.webp" alt="" ${eager ? '' : 'loading="lazy"'}></picture><i class="glow"></i></div>`; };

/** Chiffres qui défilent, colonne par colonne */
export function roller(el) {
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = Array.from({ length: 3 }, () => `<span class="col"><span class="strip">${[...'0123456789'].map((d) => `<b>${d}</b>`).join('')}</span></span>`).join('');
  const cols = [...el.children];
  return (n) => { const d = String(Math.round(n)).padStart(3, ' '); cols.forEach((c, i) => { c.classList.toggle('off', d[i] === ' '); if (d[i] !== ' ') c.firstChild.style.transform = `translateY(${-d[i] * 10}%)`; }); };
}
/** Profondeur : la photo, le chiffre et le fond se décalent différemment sous la souris */
export function depth(el) {
  if (calm || !matchMedia('(hover: hover)').matches) return;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const tick = () => { x += (tx - x) * 0.12; y += (ty - y) * 0.12; el.style.setProperty('--dx', x.toFixed(4)); el.style.setProperty('--dy', y.toFixed(4)); raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0; };
  el.addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; raf ||= requestAnimationFrame(tick); });
}
/** Position de la bouche du brûleur dans la scène */
export function mouth(stage, scene) { const s = stage.getBoundingClientRect(), i = scene.querySelector('img').getBoundingClientRect(), m = S[scene.dataset.k].mouth; return [i.left - s.left + m[0] * i.width, i.top - s.top + m[1] * i.height]; }
