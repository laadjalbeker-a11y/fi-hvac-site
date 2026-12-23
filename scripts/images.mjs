// Génère les versions AVIF/WebP (jamais agrandies) et src/data/images.json
import sharp from 'sharp';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
// Photos du client, déjà détourées dans assets-source/client. « node scripts/images.mjs client » ne refait que celles-ci.
async function client() {
  const sizes = {};
  await Promise.all(readdirSync('assets-source/client').map(async (f) => {
    const name = f.replace('.webp', ''), file = `assets-source/client/${f}`, { width, height } = await sharp(file).metadata(), widths = [...new Set([360, 640, 960, Math.min(width, 1440)].filter((w) => w <= width))];
    for (const w of widths) { await sharp(file).resize(w).avif({ quality: 60 }).toFile(`public/img/${name}-${w}.avif`); await sharp(file).resize(w).webp({ quality: 80, alphaQuality: 90 }).toFile(`public/img/${name}-${w}.webp`); }
    const W = widths.at(-1); sizes[name] = { width: W, height: Math.round((height * W) / width), widths };
  }));
  return Object.fromEntries(Object.entries(sizes).sort());
}
// Accueil : la même photo dans l'ombre, éclairée seulement par la flamme de sa bouche (x, y en fraction de la photo)
const bouches = { 'mg-1': [0.72, 0.385], 'mgz-1': [0.82, 0.295], 'mg34-1': [0.935, 0.31], 'ml-1': [0.115, 0.21], 'ml34-1': [0.914, 0.33] };
async function nuit() {
  const sizes = {};
  await Promise.all(Object.entries(bouches).map(async ([name, [x, y]]) => {
    const base = await sharp(`assets-source/client/${name}.webp`).resize({ width: 1440, withoutEnlargement: true }).png().toBuffer(), { width: w, height: h } = await sharp(base).metadata();
    const lumiere = Buffer.from(`<svg width="${w}" height="${h}"><defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x * w} ${(y - 0.06) * h}) scale(${w * 0.46} ${h * 0.62})"><stop offset=".18" stop-color="#fff"/><stop offset=".52" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
    const clair = await sharp(base).composite([{ input: lumiere, blend: 'dest-in' }]).png().toBuffer(), sombre = await sharp(base).linear([0.4, 0.4, 0.43, 1], [0, 0, 0, 0]).png().toBuffer();
    const img = await sharp(sombre).composite([{ input: clair }]).png().toBuffer(), widths = [...new Set([360, 640, 960, w].filter((v) => v <= w))];
    for (const v of widths) { await sharp(img).resize(v).avif({ quality: 60 }).toFile(`public/img/nuit-${name}-${v}.avif`); await sharp(img).resize(v).webp({ quality: 80, alphaQuality: 90 }).toFile(`public/img/nuit-${name}-${v}.webp`); }
    sizes[`nuit-${name}`] = { width: w, height: h, widths };
  }));
  return Object.fromEntries(Object.entries(sizes).sort());
}
if (process.argv[2] === 'nuit') { const f = 'src/data/images.json'; writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), ...(await nuit()) }, null, 1)); process.exit(0); }
if (process.argv[2] === 'client') { mkdirSync('public/img', { recursive: true }); const f = 'src/data/images.json'; writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), ...(await client()) }, null, 1)); process.exit(0); }
mkdirSync('public/img', { recursive: true });
const src = (n) => `assets-source/${n}.png`;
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
for (const n of brides) await emit(n, sharp(src(n)));
// image de partage
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#e6eaee' } })
  .composite([{ input: { create: { width: 420, height: 630, channels: 3, background: '#000091' } }, left: 780, top: 0 },
    { input: await sharp('assets-source/client/mg34-1.webp').resize({ height: 470 }).png().toBuffer(), left: 420, top: 120 },
    { input: await sharp('public/logo.svg', { density: 300 }).resize(330).png().toBuffer(), left: 60, top: 60 }])
  .jpeg({ quality: 84 }).toFile('public/partage.jpg');
Object.assign(out, await client(), await nuit());
writeFileSync('src/data/images.json', JSON.stringify(out, null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.width}x${v.height}`).join('\n'));
