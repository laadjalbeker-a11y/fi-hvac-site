import images from './images.json';

export type Fuel = 'fioul' | 'gaz';
export type Mode = '1' | '2' | 'm';
export type Family = 'oil1' | 'oil2' | 'gas1' | 'gasM' | 'gas34';
export type Pt = [number, number]; // [kW, mbar]
export interface Flange { img: string; dims: [string, string][] }
export interface Product {
  ref: string; slug: string; model: string; fuel: Fuel; family: Family; modes: Mode[];
  /** min–max : plage utile ; low : puissance minimale en 1re allure */
  min: number; max: number; low?: number; flow?: [number, number]; kg: number;
  dims: Record<string, string>; flange: Flange | null; chart: string;
}

const dims = (A: number, D: number, E: number, F: string, H: number, I: number, extra: Record<string, string>) =>
  ({ A: `${A}`, D: `${D}`, E: `${E}`, F, H: `${H}`, I: `${I}`, ...extra });

const mlA: Flange = { img: 'bride-ml-ovale', dims: [['C1', '130'], ['C2', '150'], ['F', '180'], ['Q', '45°'], ['R', '11'], ['S', '72'], ['T', '75']] };
const mlB: Flange = { img: 'bride-ml-ovale', dims: [['C1', '140'], ['C2', '170'], ['F', '189'], ['Q', '45°'], ['R', '11'], ['S', '83'], ['T', '83']] };
const mlC: Flange = { img: 'bride-ml-ovale-90', dims: [['C1', '160'], ['C2', '190'], ['F', '213'], ['Q', '90°'], ['R', '11'], ['S', '99'], ['T', '99']] };
const mgA: Flange = { img: 'bride-mg-ovale', dims: [['C', '130'], ['C1', '140'], ['F', '180'], ['Q', '45°'], ['R', '11']] };
const mgB: Flange = { img: 'bride-mg-carree', dims: [['A1', '155'], ['A2', '200'], ['B1', '155'], ['B2', '200'], ['C', '170'], ['F', '170'], ['Q', '90°'], ['R', '11']] };
const carree: Flange = { img: 'bride-carree-34-44', dims: [['D1', '160'], ['D2', '224'], ['Ø', 'M8']] };

const dML15 = dims(350, 298, 295, '118', 125, 230, { L: '41' });
const dMG3 = dims(252, 215, 230, '100', 91, 165, { M: 'Rp 3/8"' });
const dMG5 = dims(305, 262, 330, '105', 92, 190, { M: 'Rp 1/2"' });
const dMG10 = dims(305, 262, 330, '110', 105, 190, { M: 'Rp 3/4"' });
const dMG15 = dims(350, 298, 389, '120', 125, 230, { M: 'Rp 3/4"' });
const dML34 = (H: number) => dims(442, 422, 508, '216–351', H, 305, { L: '138', O: '780–915' });
const dMG34 = (H: number) => dims(442, 422, 508, '216–351', H, 305, { L: '138', M: '1"1/2', N: '84', O: '780', V: '177' });

const raw: Omit<Product, 'slug' | 'model'>[] = [
  { ref: 'ML3/1', fuel: 'fioul', family: 'oil1', modes: ['1'], min: 23.8, max: 35.5, flow: [2, 3], kg: 10, dims: dims(252, 215, 203, '86', 89, 164, { L: '19' }), flange: mlA, chart: 'oilS' },
  { ref: 'ML5/1', fuel: 'fioul', family: 'oil1', modes: ['1'], min: 28, max: 60, flow: [2.3, 5], kg: 12, dims: dims(305, 262, 261, '107', 89, 180, { L: '40' }), flange: mlA, chart: 'oilS' },
  { ref: 'ML10/1', fuel: 'fioul', family: 'oil1', modes: ['1'], min: 54, max: 120, flow: [4.5, 10], kg: 13, dims: dims(305, 262, 261, '108', 105, 204, { L: '40' }), flange: mlB, chart: 'oilM' },
  { ref: 'ML15/1', fuel: 'fioul', family: 'oil1', modes: ['1'], min: 95, max: 175, flow: [8, 14.58], kg: 16, dims: dML15, flange: mlC, chart: 'oilL' },
  { ref: 'ML20/1', fuel: 'fioul', family: 'oil1', modes: ['1'], min: 95, max: 240, flow: [8, 20], kg: 16, dims: dML15, flange: mlC, chart: 'oilL' },
  { ref: 'ML34/1-Z', fuel: 'fioul', family: 'oil2', modes: ['2'], low: 97, min: 154, max: 395, kg: 32, dims: dML34(140), flange: carree, chart: 'oilXL' },
  { ref: 'ML44/Z', fuel: 'fioul', family: 'oil2', modes: ['2'], low: 155, min: 235, max: 485, kg: 33, dims: dML34(152), flange: carree, chart: 'oilXL' },
  { ref: 'MG3/1', fuel: 'gaz', family: 'gas1', modes: ['1'], min: 11, max: 35, kg: 9.5, dims: dMG3, flange: mgA, chart: 'gasS' },
  { ref: 'MG5/1', fuel: 'gaz', family: 'gas1', modes: ['1'], min: 28, max: 60, kg: 11, dims: dMG5, flange: mgA, chart: 'gasS' },
  { ref: 'MG10/1', fuel: 'gaz', family: 'gas1', modes: ['1'], min: 42, max: 116, kg: 16, dims: dMG10, flange: null, chart: 'gasM' },
  { ref: 'MG15/1', fuel: 'gaz', family: 'gas1', modes: ['1'], min: 81, max: 175, kg: 19, dims: dMG15, flange: mgB, chart: 'gasM' },
  { ref: 'MG20/1', fuel: 'gaz', family: 'gas1', modes: ['1'], min: 81, max: 220, kg: 20, dims: dMG15, flange: mgB, chart: 'gasM' },
  { ref: 'MG10/Z-ZM', fuel: 'gaz', family: 'gasM', modes: ['2', 'm'], min: 42, max: 116, kg: 16, dims: dMG10, flange: null, chart: 'gasM' },
  { ref: 'MG15/Z-ZM', fuel: 'gaz', family: 'gasM', modes: ['2', 'm'], min: 81, max: 175, kg: 19, dims: dMG15, flange: mgB, chart: 'gasM' },
  { ref: 'MG20/Z-ZM', fuel: 'gaz', family: 'gasM', modes: ['2', 'm'], min: 81, max: 220, kg: 20, dims: dMG15, flange: mgB, chart: 'gasM' },
  { ref: 'MG34/1-Z-ZM', fuel: 'gaz', family: 'gas34', modes: ['2', 'm'], low: 45, min: 125, max: 390, kg: 32, dims: dMG34(140), flange: carree, chart: 'gasXL' },
  { ref: 'MG44/Z-ZM', fuel: 'gaz', family: 'gas34', modes: ['2', 'm'], low: 80, min: 203, max: 550, kg: 33, dims: dMG34(152), flange: carree, chart: 'gasXL' },
];
export const products: Product[] = raw.map((p) => ({ ...p, slug: p.ref.toLowerCase().replace('/', '-'), model: p.ref.split('/')[0] }));

/** Courbes relevées sur les diagrammes du catalogue, bornées par le tableau des puissances. */
export const curves: Record<string, Pt[]> = {
  ML3: [[23.8, 0.7], [35.5, 0.1]],
  ML5: [[28, 0.8], [60, 0.1]],
  ML10: [[54, 0.8], [120, 0.3]],
  ML15: [[95, 1.87], [175, 0.3]],
  ML20: [[95, 1.87], [240, 0.35]],
  ML34: [[154, 6], [306, 5], [395, 0.5]],
  ML44: [[235, 8], [356, 6], [485, 0]],
  MG3: [[11, 0.6], [35, 0.3]],
  MG5: [[28, 0.94], [41, 0.78], [60, 0.1]],
  MG10: [[42, 1.6], [106, 0.35], [116, 0]],
  MG15: [[81, 4.2], [175, 2.6]],
  MG20: [[81, 4.2], [175, 2.72], [220, 0.6]],
  MG34: [[125, 7], [299, 6], [390, 0.25]],
  MG44: [[203, 8], [401, 7], [550, 0.25]],
};
export const modCurves: Record<string, Pt[]> = {
  ML34: [[97, 2.2], [154, 6]], ML44: [[155, 0.7], [235, 8]],
  MG34: [[45, 1.7], [125, 7]], MG44: [[80, 0.3], [203, 8]],
};
export const charts: Record<string, { models: string[]; x: [number, number, number]; y: [number, number, number] }> = {
  oilS: { models: ['ML3', 'ML5'], x: [10, 70, 10], y: [0, 1, 0.2] },
  oilM: { models: ['ML10'], x: [40, 130, 10], y: [0, 1, 0.2] },
  oilL: { models: ['ML15', 'ML20'], x: [80, 260, 20], y: [0, 2.5, 0.5] },
  oilXL: { models: ['ML34', 'ML44'], x: [0, 600, 100], y: [-1, 9, 1] },
  gasS: { models: ['MG3', 'MG5'], x: [0, 70, 10], y: [0, 1.2, 0.2] },
  gasM: { models: ['MG10', 'MG15', 'MG20'], x: [20, 240, 20], y: [0, 5, 1] },
  gasXL: { models: ['MG34', 'MG44'], x: [0, 600, 100], y: [-1, 9, 1] },
};

/** Séries présentées sur l'accueil, dans l'ordre de passage */
export const series: { family: Family; max: number; min: number }[] = [
  { family: 'gas34', min: 45, max: 550 }, { family: 'oil2', min: 97, max: 485 }, { family: 'gasM', min: 42, max: 220 }, { family: 'oil1', min: 23.8, max: 240 }, { family: 'gas1', min: 11, max: 220 },
];
export const imageData = images as Record<string, { width: number; height: number; widths: number[] }>;

/** Virgule décimale en français et en arabe technique algérien, point en anglais */
export const n = (v: number, lang = 'fr') => (lang === 'en' ? String(v) : String(v).replace('.', ','));
export const range = (p: Product, lang = 'fr') => `${p.low ? `${n(p.low, lang)}/` : ''}${n(p.min, lang)}–${n(p.max, lang)}`;
/** Échelle logarithmique 11–550 kW, en pourcentage */
export const KW_MIN = 11;
export const KW_MAX = 550;
export const pos = (kw: number) => (Math.log(kw / KW_MIN) / Math.log(KW_MAX / KW_MIN)) * 100;

/** Les 5 brûleurs du catalogue (page 3). Chaque référence est une capacité de l'un d'eux. */
export interface Shot { img: string; mouth?: [number, number]; glow?: [number, number] }
export interface BurnerLine { family: Family; fuel: Fuel; slug: string; name: string; shots: Shot[] }
export const burners: BurnerLine[] = [
  { family: 'oil1', fuel: 'fioul', slug: 'bruleur-mazout-ml', name: 'ML', shots: [{ img: 'ml-1', mouth: [0.115, 0.21], glow: [0.085, 0.16] }, { img: 'ml-2' }, { img: 'ml-3' }] },
  { family: 'oil2', fuel: 'fioul', slug: 'bruleur-mazout-ml-34-44', name: 'ML 34-44', shots: [{ img: 'ml34-1', mouth: [0.914, 0.33], glow: [0.065, 0.165] }, { img: 'ml34-3' }, { img: 'ml34-2' }, { img: 'ml34-4' }] },
  { family: 'gas1', fuel: 'gaz', slug: 'bruleur-gaz-mg', name: 'MG', shots: [{ img: 'mg-1', mouth: [0.72, 0.385], glow: [0.045, 0.15] }, { img: 'mg-2' }, { img: 'mg-3' }] },
  { family: 'gasM', fuel: 'gaz', slug: 'bruleur-gaz-mg-z-zm', name: 'MG Z-ZM', shots: [{ img: 'mgz-1', mouth: [0.82, 0.295], glow: [0.055, 0.17] }, { img: 'mgz-2' }] },
  { family: 'gas34', fuel: 'gaz', slug: 'bruleur-gaz-mg-34-44', name: 'MG 34-44', shots: [{ img: 'mg34-1', mouth: [0.935, 0.31], glow: [0.05, 0.15] }, { img: 'mg34-2' }, { img: 'mg34-3' }] },
];
export const sizesOf = (b: BurnerLine) => products.filter((p) => p.family === b.family);
/** Plage du brûleur, toutes capacités comprises. La puissance de 1re allure est donnée capacité par capacité. */
export const span = (b: BurnerLine, lang = 'fr') => { const s = sizesOf(b); return `${n(Math.min(...s.map((p) => p.min)), lang)}–${n(Math.max(...s.map((p) => p.max)), lang)}`; };
/** Photo principale de chaque brûleur, avec la position de sa bouche */
export const photos = Object.fromEntries(burners.map((b) => [b.family, { main: b.shots[0].img, mouth: b.shots[0].mouth!, glow: b.shots[0].glow! }])) as Record<Family, { main: string; mouth: [number, number]; glow: [number, number] }>;
