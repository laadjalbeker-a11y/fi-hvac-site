// Petit serveur statique pour les contrôles locaux
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { createGzip } from 'node:zlib';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain', '.jpg': 'image/jpeg' };
export const serve = (dir, port = 0) => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    let f = join(dir, normalize(decodeURIComponent(q.url.split('?')[0]))), code = 200;
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f) || q.method === 'POST' || f.endsWith('.php')) { f = join(dir, '404.html'); code = 404; }
    const e = extname(f), h = { 'Content-Type': types[e] ?? 'application/octet-stream', 'Cache-Control': 'max-age=3600' };
    if (!existsSync(f)) { r.writeHead(404); return r.end(); }
    if (['.html', '.css', '.js', '.svg', '.xml'].includes(e)) { r.writeHead(code, { ...h, 'Content-Encoding': 'gzip' }); createReadStream(f).pipe(createGzip()).pipe(r); } else { r.writeHead(code, h); createReadStream(f).pipe(r); }
  }).listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}`, close: () => s.close() }));
});
if (process.argv[1]?.endsWith('serveur.mjs')) console.log((await serve(process.argv[2] ?? 'dist', Number(process.argv[3] ?? 4321))).url);
