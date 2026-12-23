// Page « Nouveautés » : lance la flamme, le bouton pause, et l'image fixe si le dessin est impossible
import type { Etat } from './flamme';
const box = document.querySelector<HTMLElement>('.nuit')!, q = new URLSearchParams(location.search).get('t');
let held = false, seen = true;
const e: Etat = { w: 0, h: 0, dpr: devicePixelRatio, on: true, vers: 0, ...(q !== null && { t: Number(q) }) };
const mesure = () => { e.w = box.clientWidth; e.h = box.clientHeight; e.on = seen && !held && !document.hidden; };

function start() {
  const cv = document.createElement('canvas'), pz = document.createElement('button'); let suite: (e: Etat) => void = () => {};
  const envoi = (souffle = false) => { mesure(); suite({ ...e, souffle }); };
  const dire = (m: 'pret' | 'non') => {
    if (m === 'non') { cv.remove(); pz.remove(); box.classList.add('fixe'); return; }
    if (q !== null) { (window as any).pret = 1; return; }
    const say = () => { pz.setAttribute('aria-pressed', String(held)); pz.setAttribute('aria-label', held ? box.dataset.play! : box.dataset.pause!); }; pz.type = 'button'; pz.className = 'pz'; say(); box.append(pz);
    pz.addEventListener('click', () => { held = !held; say(); envoi(); });
  };
  mesure(); box.prepend(cv);
  if ('transferControlToOffscreen' in cv && 'Worker' in window) {
    const o = cv.transferControlToOffscreen(), wk = new Worker(new URL('./nuit.worker.ts', import.meta.url), { type: 'module' });
    wk.onmessage = (m) => dire(m.data); wk.onerror = () => dire('non'); wk.postMessage({ cv: o, e }, [o]); suite = (n) => wk.postMessage({ e: n });
  } else import('./flamme').then(async (m) => { suite = await m.flamme(cv, { ...e }, dire); }).catch(() => dire('non'));
  // la flamme se penche à peine vers le pointeur ; un appui la ravive
  let dernier = 0; const vers = (v: number) => { if (Math.abs(v - dernier) < 0.01) return; e.vers = dernier = v; envoi(); };
  box.addEventListener('pointermove', (p) => vers(Math.max(-1, Math.min(1, (p.clientX / e.w) * 2 - 1)) * 0.16)); box.addEventListener('pointerleave', () => vers(0)); box.addEventListener('pointerdown', (p) => { if (p.target !== pz) envoi(true); });
  document.addEventListener('visibilitychange', () => envoi()); new IntersectionObserver((i) => { if (seen !== i[0].isIntersecting) { seen = i[0].isIntersecting; envoi(); } }).observe(box);
  let rz = 0; new ResizeObserver(() => { if (box.clientWidth === e.w && box.clientHeight === e.h) return; clearTimeout(rz); rz = window.setTimeout(() => envoi(), 60); }).observe(box);
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches || q !== null) try { start(); } catch { box.classList.add('fixe'); }
