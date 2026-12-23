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
Object.assign(out, await client());
writeFileSync('src/data/images.json', JSON.stringify(out, null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.width}x${v.height}`).join('\n'));
