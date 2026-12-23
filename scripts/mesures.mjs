// Mesure une page : hauteur en écrans, mots visibles au premier écran, poids. Usage : node scripts/mesures.mjs [chemin] [dossier]
import { chromium } from 'playwright-core'; import { serve } from './serveur.mjs';
const path = process.argv[2] ?? '/fr/', srv = await serve(process.argv[3] ?? 'dist'), b = await chromium.launch({ channel: 'chrome' });
for (const [w, h] of [[390, 780], [1440, 850]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 }), p = await c.newPage(); let kb = 0; const d = await c.newCDPSession(p); await d.send('Network.enable'); d.on('Network.loadingFinished', (e) => (kb += e.encodedDataLength / 1024));
  await p.goto(srv.url + path, { waitUntil: 'networkidle' }); await p.mouse.move(100, 200); await p.waitForTimeout(1500);
  const ecran = () => p.evaluate(() => { const W = document.createTreeWalker(document.querySelector('main') ?? document.body, NodeFilter.SHOW_TEXT); let n = 0; while (W.nextNode()) { const e = W.currentNode.parentElement; if (e.closest('script,style,[aria-hidden=true],.sr,[inert]') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const r = document.createRange(); r.selectNodeContents(W.currentNode); const q = r.getBoundingClientRect(); if (q.width && q.bottom > 60 && q.top < innerHeight && q.right > 0 && q.left < innerWidth) n += (W.currentNode.textContent.match(/[\p{L}\d][\p{L}\d’'.,/–-]*/gu) ?? []).length; } return n; });
  const H = await p.evaluate(() => document.querySelector('footer')?.getBoundingClientRect().top + scrollY || document.body.scrollHeight), mots = [];
  for (let y = 0; y < H; y += h) { await p.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await p.waitForTimeout(700); mots.push(await ecran()); }
  await p.waitForLoadState('networkidle'); console.log(`${path} ${w}px : ${(H / h).toFixed(1)} écrans, mots par écran ${mots.join(' ')}, ${Math.round(kb)} Ko après parcours complet`); await c.close();
}
await b.close(); srv.close();
