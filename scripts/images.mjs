// Génère les versions AVIF/WebP (jamais agrandies) et src/data/images.json
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('public/img', { recursive: true });
const src = (n) => `assets-source/${n}.png`;
const photos = ['fioul-1-allure', 'fioul-2-allures', 'gaz-1-allure', 'gaz-modulant', 'gaz-34-44', 'gaz-1-allure-face', 'gaz-1-allure-profil', 'gaz-modulant-face'];
// détails : [source, gauche, haut, droite, bas] en fraction de l'image
const details = {
  'detail-fioul-1-tete': ['fioul-1-allure', 0, 0.02, 0.47, 0.52],
  'detail-fioul-2-tete': ['fioul-2-allures', 0.48, 0, 1, 0.58],
  'detail-gaz-1-rampe': ['gaz-1-allure', 0.48, 0.2, 1, 0.9],
  'detail-gaz-modulant-tete': ['gaz-modulant', 0.38, 0.04, 0.88, 0.6],
  'detail-gaz-modulant-servo': ['gaz-modulant', 0, 0.32, 0.3, 0.88],
  'detail-gaz-34-rampe': ['gaz-34-44', 0, 0.36, 0.63, 0.95],
  'detail-gaz-34-tete': ['gaz-34-44', 0.5, 0.06, 1, 0.6],
};
const brides = ['bride-ml-ovale', 'bride-ml-ovale-90', 'bride-mg-ovale', 'bride-mg-carree', 'bride-carree-34-44'];
const out = {};
async function emit(name, img) {
  const { width, height } = await sharp(await img.clone().png().toBuffer()).metadata();
  const widths = [...new Set([360, 640, 960, width].filter((w) => w <= width))];
  for (const w of widths) {
    await img.clone().resize(w).avif({ quality: 62 }).toFile(`public/img/${name}-${w}.avif`);
    await img.clone().resize(w).webp({ quality: 82, alphaQuality: 90 }).toFile(`public/img/${name}-${w}.webp`);
  }
  out[name] = { width, height, widths };
}
// Le halo blanc posé sous ces deux brûleurs ne convient qu'à un fond blanc : on l'efface
// bord inférieur du capot, en fraction de l'image : tout ce qui est dessous est effacé
const halos = { 'fioul-1-allure': 0.8, 'gaz-1-allure': 0.62 };
const bords = { 'fioul-1-allure': [[0, 0.8], [0.116, 0.818], [0.693, 0.899], [0.946, 0.834], [1, 0.8]], 'gaz-1-allure': [[0, 0.82], [0.013, 0.832], [0.203, 0.968], [0.5, 0.872]] };
const sous = (n, fx, fy) => { const b = bords[n]; for (let k = 1; k < b.length; k++) if (fx <= b[k][0]) { const [a, c] = [b[k - 1], b[k]]; return fy > a[1] + ((fx - a[0]) / (c[0] - a[0])) * (c[1] - a[1]); } return false; };
async function sansHalo(n) {
  const { data, info } = await sharp(src(n)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = Math.round(info.height * halos[n]); y < info.height; y++) for (let x = 0; x < info.width; x++) { const i = (y * info.width + x) * 4; if (data[i + 3] < 250 || sous(n, x / info.width, y / info.height)) data[i + 3] = 0; }
  return sharp(data, { raw: info }).png().toBuffer();
}
for (const n of photos) {
  let buf = await sharp(halos[n] ? await sansHalo(n) : src(n)).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png().toBuffer();
  await emit(n, sharp(buf));
}
for (const [n, [s, x0, y0, x1, y1]] of Object.entries(details)) {
  const m = await sharp(src(s)).metadata();
  const buf = await sharp(src(s)).extract({ left: Math.round(x0 * m.width), top: Math.round(y0 * m.height), width: Math.round((x1 - x0) * m.width), height: Math.round((y1 - y0) * m.height) }).flatten({ background: '#ffffff' }).png().toBuffer();
  await emit(n, sharp(buf));
}
for (const n of brides) await emit(n, sharp(src(n)));
// image de partage
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#e6eaee' } })
  .composite([{ input: { create: { width: 420, height: 630, channels: 3, background: '#253f80' } }, left: 780, top: 0 },
    { input: await sharp(src('gaz-34-44')).resize({ height: 470 }).png().toBuffer(), left: 420, top: 120 },
    { input: await sharp('public/logo.svg', { density: 300 }).resize(330).png().toBuffer(), left: 60, top: 60 }])
  .jpeg({ quality: 84 }).toFile('public/partage.jpg');
writeFileSync('src/data/images.json', JSON.stringify(out, null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.width}x${v.height}`).join('\n'));
