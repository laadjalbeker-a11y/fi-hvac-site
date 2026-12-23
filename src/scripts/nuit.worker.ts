// Fil séparé : la page reste libre pendant que la flamme se dessine
import { flamme, type Etat } from './flamme';
let suite: ((e: Etat) => void) | undefined, attente: Etat | undefined;
onmessage = async (m: MessageEvent<{ cv?: OffscreenCanvas; e: Etat }>) => {
  if (!m.data.cv) { if (suite) suite(m.data.e); else attente = m.data.e; return; }
  suite = await flamme(m.data.cv, m.data.e, (x) => postMessage(x)); if (attente) suite(attente);
};
