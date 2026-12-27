// Quatre bâtiments en traits de lumière. Même nombre de traits pour chacun : l'un devient l'autre.
// Unités libres : x largeur, y hauteur (sol à 0), z profondeur. La flamme brûle au centre, au sol.
export type P3 = [number, number, number];
export interface Face { p: P3[]; ton: number }
export type Seg = [P3, P3];
/** traits : ce qui se transforme. Le reste (façades, vitres, décor, fumées, lampes) apparaît quand le bâtiment est en place. */
export interface Batiment { traits: Float32Array; vitres: P3[][]; faces: Face[]; decor: Seg[]; fumees: P3[]; lampes: P3[]; enseigne: P3[] | null; l: number; h: number }

const boite = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Seg[] => {
  const c = (y: number): P3[] => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], a = c(y0), b = c(y1);
  return [0, 1, 2, 3].flatMap((i): Seg[] => [[a[i], a[(i + 1) % 4]], [b[i], b[(i + 1) % 4]], [a[i], b[i]]]);
};
const tour = (x0: number, x1: number, y: number, z0: number, z1: number): Seg[] => { const c: P3[] = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]; return [0, 1, 2, 3].map((i): Seg => [c[i], c[(i + 1) % 4]]); };
const vitre = (x: number, y: number, z: number, w: number, h: number): P3[] => [[x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z]];
const contour = (v: P3[]): Seg[] => v.map((p, i): Seg => [p, v[(i + 1) % v.length]]);
const rond = (cx: number, cz: number, r: number, y0: number, y1: number, n = 8, haut = r): Seg[] => {
  const p = (i: number, y: number, q: number): P3 => [cx + q * Math.cos((i / n) * 6.2832), y, cz + q * Math.sin((i / n) * 6.2832)];
  return Array.from({ length: n }, (_, i): Seg[] => [[p(i, y0, r), p(i + 1, y0, r)], [p(i, y1, haut), p(i + 1, y1, haut)], ...(i % 2 ? [] : [[p(i, y0, r), p(i, y1, haut)] as Seg])]).flat();
};

/** Façades d'un volume, avec leur lumière : 0 sombre, 1 clair. */
const murs = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, toit = true): Face[] => [
  { p: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], ton: 0.1 }, { p: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], ton: 0.2 }, { p: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], ton: 0.32 },
  ...(toit ? [{ p: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]] as P3[], ton: 0.75 }] : []), { p: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], ton: 0.5 },
];
const arbre = (x: number, z: number, h: number): Seg[] => { const s: Seg[] = [[[x, 0, z], [x, h * 0.3, z]]]; for (const [y, r, t] of [[0.26, 0.24, 0.74], [0.52, 0.18, 1]]) for (let i = 0; i < 7; i++) { const a = (k: number): P3 => [x + Math.cos((k / 7) * 6.2832) * r * h, y * h, z + Math.sin((k / 7) * 6.2832) * r * h]; s.push([a(i), a(i + 1)], [a(i), [x, t * h, z]]); } return s; };
const lampadaire = (x: number, z: number, h: number, sens = 1): Seg[] => [[[x, 0, z], [x, h, z]], [[x, h, z], [x + 0.16 * sens, h + 0.04, z]]];

function maison(): [Seg[], P3[][]] {
  const x = 1, z = 0.75, m = 0.95, f = 1.62, d = 0.12, v = [vitre(-0.58, 0.52, -z, 0.17, 0.17), vitre(0.58, 0.52, -z, 0.17, 0.17), vitre(0, 1.2, -z, 0.12, 0.12)];
  const s: Seg[] = [...boite(-x, x, 0, m, -z, z)];
  for (const a of [-z - d, z + d]) s.push([[-x - d, m - 0.09, a], [0, f, a]], [[0, f, a], [x + d, m - 0.09, a]]);
  s.push([[0, f, -z - d], [0, f, z + d]], [[-x - d, m - 0.09, -z - d], [-x - d, m - 0.09, z + d]], [[x + d, m - 0.09, -z - d], [x + d, m - 0.09, z + d]]);
  s.push(...boite(0.45, 0.68, 1.25, 1.85, 0.15, 0.38), [[-0.17, 0, -z], [-0.17, 0.62, -z]], [[-0.17, 0.62, -z], [0.17, 0.62, -z]], [[0.17, 0.62, -z], [0.17, 0, -z]]);
  return [[...s, ...v.flatMap(contour)], v];
}
function immeuble(): [Seg[], P3[][]] {
  const x = 1.05, z = 0.8, h = 3.1, v: P3[][] = [];
  for (let e = 0; e < 4; e++) for (const c of [-0.68, 0, 0.68]) if (e || c) v.push(vitre(c, 0.45 + e * 0.75, -z, 0.17, 0.2));
  const s = [...boite(-x, x, 0, h, -z, z), ...boite(-0.35, 0.35, h, h + 0.32, -0.25, 0.3)];
  for (let e = 1; e < 4; e++) s.push(...tour(-x, x, e * 0.75 + 0.08, -z, z));
  s.push([[-0.2, 0, -z], [-0.2, 0.6, -z]], [[-0.2, 0.6, -z], [0.2, 0.6, -z]], [[0.2, 0.6, -z], [0.2, 0, -z]]);
  return [[...s, ...v.flatMap(contour)], v];
}
function hotel(): [Seg[], P3[][]] {
  const z = 0.75, v: P3[][] = [];
  for (let e = 0; e < 3; e++) for (const c of [-1.75, -1.15, 1.15, 1.75]) v.push(vitre(c, 0.5 + e * 0.68, -z, 0.17, 0.19));
  for (let e = 1; e < 5; e++) v.push(vitre(0, 0.42 + e * 0.62, -z - 0.2, 0.36, 0.17));
  const s = [...boite(-2.15, -0.7, 0, 2.2, -z, z), ...boite(0.7, 2.15, 0, 2.2, -z, z), ...boite(-0.7, 0.7, 0, 3.25, -z - 0.2, z)];
  for (const y of [0.82, 1.5]) s.push([[-2.15, y, -z], [-0.7, y, -z]], [[0.7, y, -z], [2.15, y, -z]], [[-2.15, y, -z], [-2.15, y, z]], [[2.15, y, -z], [2.15, y, z]]);
  s.push([[-0.55, 0.6, -z - 0.2], [-0.55, 0.5, -z - 0.7]], [[0.55, 0.6, -z - 0.2], [0.55, 0.5, -z - 0.7]], [[-0.55, 0.5, -z - 0.7], [0.55, 0.5, -z - 0.7]], [[-0.55, 0.5, -z - 0.7], [-0.55, 0, -z - 0.7]], [[0.55, 0.5, -z - 0.7], [0.55, 0, -z - 0.7]]);
  return [[...s, ...v.flatMap(contour)], v];
}
function usine(): [Seg[], P3[][]] {
  const x0 = -2.9, z = 1.1, m = 1.35, w = 1.05, v: P3[][] = [], s: Seg[] = [...boite(x0, x0 + 4 * w, 0, m, -z, z)];
  for (let i = 0; i < 4; i++) {
    const a = x0 + i * w, b = a + w; v.push(vitre(a + w / 2, 0.86, -z, 0.36, 0.16));
    for (const q of [-z, z]) s.push([[a, m, q], [a, m + 0.62, q]], [[a, m + 0.62, q], [b, m, q]]);
    s.push([[a, m + 0.62, -z], [a, m + 0.62, z]]);
  }
  s.push([[-0.45, 0, -z], [-0.45, 0.56, -z]], [[-0.45, 0.56, -z], [0.35, 0.56, -z]], [[0.35, 0.56, -z], [0.35, 0, -z]]);
  s.push(...rond(1.85, 0.35, 0.26, 0, 4.1, 8, 0.17), ...rond(2.6, 0.45, 0.24, 0, 3.4, 8, 0.16), ...rond(2.35, -0.75, 0.5, 0, 1.15, 8));
  return [[...s, ...v.flatMap(contour)], v];
}

const long = ([a, b]: Seg) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Coupe les plus longs traits jusqu'au nombre voulu. */
function completer(s: Seg[], n: number): Seg[] {
  const q = [...s];
  while (q.length < n) { let k = 0; q.forEach((e, i) => { if (long(e) > long(q[k])) k = i; }); const [a, b] = q[k], m = a.map((t, i) => (t + b[i]) / 2) as P3; q.splice(k, 1, [a, m], [m, b]); }
  return q;
}
/** Chaque trait rejoint celui qui lui ressemble le plus dans le bâtiment suivant : même direction, même endroit.
 *  Les murs s'étirent au lieu de se disperser. */
function apparier(avant: Seg[], apres: Seg[], [l0, h0]: number[], [l1, h1]: number[]): Seg[] {
  const fiche = (s: Seg, l: number, h: number) => { const d = long(s) || 1; return { d: s[0].map((t, i) => (s[1][i] - t) / d), m: [(s[0][0] + s[1][0]) / l, (s[0][1] + s[1][1]) / 2 / h, (s[0][2] + s[1][2]) / 3], n: d / h }; };
  const A = avant.map((s) => fiche(s, l0, h0)), B = apres.map((s) => fiche(s, l1, h1)), prix: [number, number, number][] = [];
  A.forEach((x, i) => B.forEach((y, j) => prix.push([3 * (1 - Math.abs(x.d[0] * y.d[0] + x.d[1] * y.d[1] + x.d[2] * y.d[2])) + Math.hypot(x.m[0] - y.m[0], x.m[1] - y.m[1], (x.m[2] - y.m[2]) * 0.8) + 0.4 * Math.abs(x.n - y.n), i, j])));
  prix.sort((x, y) => x[0] - y[0]); const res: Seg[] = new Array(avant.length), pris = new Set<number>();
  for (const [, i, j] of prix) if (!res[i] && !pris.has(j)) { pris.add(j); const s = apres[j], x = A[i].d, y = B[j].d; res[i] = x[0] * y[0] + x[1] * y[1] + x[2] * y[2] < 0 ? [s[1], s[0]] : s; }
  return res;
}
type Habit = Omit<Batiment, 'traits' | 'vitres' | 'l' | 'h'>;
const habits: (() => Habit)[] = [
  () => { const x = 1, z = 0.75, m = 0.95, f = 1.62, X = 1.12, Z = 0.87, b = m - 0.09; return {
    faces: [...murs(-x, x, 0, m, -z, z, false), { p: [[-X, b, Z], [0, f, Z], [0, f, -Z], [-X, b, -Z]], ton: 0.55 }, { p: [[X, b, Z], [0, f, Z], [0, f, -Z], [X, b, -Z]], ton: 0.85 }, { p: [[-x, m, -z], [0, f, -z], [x, m, -z]], ton: 0.5 }, ...murs(0.45, 0.68, 1.25, 1.85, 0.15, 0.38)],
    decor: [...arbre(-1.75, 0.35, 1.25), ...arbre(1.72, -0.25, 0.95), ...[-1.5, -1.25, -1, -0.75, -0.5].flatMap((q): Seg[] => [[[q, 0, -1.35], [q, 0.24, -1.35]]]), [[-1.5, 0.17, -1.35], [-0.5, 0.17, -1.35]], ...[0.5, 0.75, 1, 1.25, 1.5].flatMap((q): Seg[] => [[[q, 0, -1.35], [q, 0.24, -1.35]]]), [[0.5, 0.17, -1.35], [1.5, 0.17, -1.35]], [[-0.17, 0, -z], [-0.3, 0, -1.35]], [[0.17, 0, -z], [0.3, 0, -1.35]], ...tour(-0.62, -0.54, 0.52, -z, -z), [[-0.58, 0.35, -z], [-0.58, 0.69, -z]], [[0.58, 0.35, -z], [0.58, 0.69, -z]]],
    fumees: [[0.56, 1.88, 0.26]], lampes: [[0.3, 0.7, -0.8]], enseigne: null }; },
  () => { const z = 0.8, balcon = (y: number, x0: number, x1: number): Seg[] => [...boite(x0, x1, y, y + 0.2, -z - 0.26, -z), ...[0.25, 0.5, 0.75].map((q): Seg => [[x0 + (x1 - x0) * q, y, -z - 0.26], [x0 + (x1 - x0) * q, y + 0.2, -z - 0.26]])]; return {
    faces: [...murs(-1.05, 1.05, 0, 3.1, -z, z), ...murs(-0.35, 0.35, 3.1, 3.42, -0.25, 0.3)],
    decor: [...[0.9, 1.65, 2.4].flatMap((y) => [...balcon(y, 0.42, 0.95), ...balcon(y, -0.95, -0.42)]), ...arbre(-1.75, -0.2, 1.1), ...arbre(1.8, 0.3, 1.35), ...lampadaire(1.5, -1.2, 0.95, -1), [[-0.42, 0.66, -z], [-0.42, 0.62, -z - 0.32]], [[0.42, 0.66, -z], [0.42, 0.62, -z - 0.32]], [[-0.42, 0.62, -z - 0.32], [0.42, 0.62, -z - 0.32]], [[0.7, 3.1, 0.3], [0.7, 3.75, 0.3]], [[0.55, 3.62, 0.3], [0.85, 3.62, 0.3]], [[0.6, 3.5, 0.3], [0.8, 3.5, 0.3]]],
    fumees: [[-0.05, 3.46, 0.05]], lampes: [[1.34, 0.97, -1.2]], enseigne: null }; },
  () => { const z = 0.75, d = -z - 0.2; return {
    faces: [...murs(-2.15, -0.7, 0, 2.2, -z, z), ...murs(0.7, 2.15, 0, 2.2, -z, z), ...murs(-0.7, 0.7, 0, 3.25, d, z), { p: [[-0.55, 0.6, d], [0.55, 0.6, d], [0.55, 0.5, -z - 0.7], [-0.55, 0.5, -z - 0.7]], ton: 0.9 }],
    decor: [...boite(1.38, 1.62, 2.2, 2.58, 0.18, 0.42), ...arbre(-2.55, -0.6, 1), ...arbre(2.6, -0.5, 1.15), ...arbre(-1.5, -1.35, 0.55), ...arbre(1.5, -1.35, 0.55), ...lampadaire(-0.95, -1.7, 0.8), ...lampadaire(0.95, -1.7, 0.8, -1), ...[-0.5, 0, 0.5].flatMap((x): Seg[] => [[[x, 3.25, 0], [x, 3.75, 0]]]), ...[0.05, 0.1].flatMap((y, i): Seg[] => tour(-0.75 - i * -0.1, 0.75 - i * 0.1, y, -z - 0.95 + i * 0.1, -z - 0.7)), ...[-1.75, -1.15, 1.15, 1.75].flatMap((x): Seg[] => [0.27, 0.95, 1.63].map((y): Seg => [[x - 0.24, y, -z - 0.05], [x + 0.24, y, -z - 0.05]]))],
    fumees: [[1.5, 2.6, 0.3]], lampes: [[-0.79, 0.82, -1.7], [0.79, 0.82, -1.7]], enseigne: [[-0.42, 3.38, 0], [0.42, 3.38, 0], [0.42, 3.64, 0], [-0.42, 3.64, 0]] }; },
  () => { const x0 = -2.9, z = 1.1, m = 1.35, w = 1.05, t = m + 0.62; return {
    faces: [...murs(x0, x0 + 4 * w, 0, m, -z, z, false), ...[0, 1, 2, 3].flatMap((i): Face[] => { const a = x0 + i * w, b = a + w; return [{ p: [[a, m, -z], [a, m, z], [a, t, z], [a, t, -z]], ton: 0.95 }, { p: [[a, t, -z], [a, t, z], [b, m, z], [b, m, -z]], ton: 0.45 }, { p: [[a, m, -z], [a, t, -z], [b, m, -z]], ton: 0.5 }]; })],
    decor: [...[1.05, 1.45].flatMap((y) => rond(2.35, -0.75, 0.5, y - 0.28, y - 0.28, 8).slice(0, 8)), [[1.3, 1, -0.5], [1.85, 1, -0.75]], [[1.3, 0.92, -0.5], [1.85, 0.92, -0.75]], ...rond(1.85, 0.35, 0.21, 3, 3, 8).slice(0, 8), ...rond(1.85, 0.35, 0.18, 3.7, 3.7, 8).slice(0, 8), ...rond(2.6, 0.45, 0.19, 2.6, 2.6, 8).slice(0, 8), ...boite(-2.6, -1.7, 0.18, 0.72, -2.05, -1.65), ...boite(-1.7, -1.42, 0.18, 0.55, -2.05, -1.65), ...[-2.4, -1.95, -1.55].flatMap((x): Seg[] => Array.from({ length: 8 }, (_, i): Seg => { const q = (k: number): P3 => [x + 0.09 * Math.cos((k / 8) * 6.2832), 0.09 + 0.09 * Math.sin((k / 8) * 6.2832), -2.05]; return [q(i), q(i + 1)]; })), ...lampadaire(0.75, -1.7, 1, -1), ...arbre(-3.3, -0.4, 0.9), ...[-2.9, -1.85, -0.8, 0.25, 1.3].map((x): Seg => [[x, 0, -z], [x, m, -z]])],
    fumees: [[1.85, 4.14, 0.35], [2.6, 3.44, 0.45]], lampes: [[0.59, 1.02, -1.7]], enseigne: [[-0.42, 0.66, -z - 0.02], [0.32, 0.66, -z - 0.02], [0.32, 0.6, -z - 0.02], [-0.42, 0.6, -z - 0.02]] }; },
];
export function batiments(): Batiment[] {
  const bruts = [maison(), immeuble(), hotel(), usine()], n = Math.max(...bruts.map(([s]) => s.length)), T = [[2.6, 1.9], [2.7, 3.5], [4.7, 3.4], [6.2, 4.2]];
  let prec: Seg[] = [];
  return bruts.map(([s, vitres], i) => { const q = completer(s, n); prec = i ? apparier(prec, q, T[i - 1], T[i]) : q; return { ...habits[i](), traits: new Float32Array(prec.flat(2)), vitres, l: T[i][0], h: T[i][1] }; });
}
