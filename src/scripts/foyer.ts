// Accueil : une seule flamme, de la maison à l'usine.
// La flamme est un petit dessin WebGL, les bâtiments sont des traits sur un canevas 2D. Aucune photo, aucune bibliothèque.
import { calm as calme, clamp, roller, scrub } from './motion';
import { batiments, type P3, type Seg } from './batiments';

// La flamme : un jet étroit à la base, brassé par deux bruits qui montent, langues qui se détachent vers le haut.
// G : base (pixels), hauteur, force. M : 0 gaz (bleu), 1 mazout (doré).
const FRAG = `precision highp float;uniform vec2 R;uniform float T;uniform vec4 G;uniform float M;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float b(vec2 p){return n(p)*.55+n(p*2.1+7.3)*.3+n(p*4.3+1.7)*.15;}
void main(){vec2 f=(gl_FragCoord.xy-G.xy)/R.y/G.z;float y=f.y,t=T,m=smoothstep(.02,.75,y);vec3 o=vec3(0.);
 vec3 l=mix(vec3(.22,.4,1.),vec3(1.,.46,.13),M);
 if(abs(f.x)<1.&&y>-.08&&y<1.35){
  float u=b(vec2(f.x*2.7,y*1.8-t*1.5))-.5,k=b(vec2(f.x*6.+4.,y*3.8-t*3.1))-.5;
  float x=f.x+(u*.4+k*.17)*m+.05*sin(t*.9+y*2.2)*m,w=(.4+M*.05)*pow(max(0.,y+.03),.42)*pow(max(0.,1.2-y),.95);
  float v=1.-abs(x)/max(w,.001)+(u*1.25+k*.75)*m,p=step(-.03,y)*smoothstep(1.24,.8,y);
  float I=smoothstep(.02,.5,v)*p,c=smoothstep(.5,1.08,v)*smoothstep(1.,.25,y)*p,r=I*(1.-smoothstep(.3,.8,v));
  vec3 g=mix(vec3(.02,.09,.72),vec3(.13,.46,1.),smoothstep(0.,.9,v))*I*1.15+vec3(.3,.2,.9)*r*.35*y+vec3(.62,.86,1.)*c*.95+vec3(.1,.75,1.)*exp(-abs(y-.05)*17.)*exp(-f.x*f.x*70.)*.5;
  vec3 d=mix(vec3(.85,.09,.01),vec3(1.,.52,.06),smoothstep(.0,.65,v))*I*1.1+vec3(1.,.86,.42)*c*.95+vec3(.15,.3,1.)*exp(-abs(y-.03)*22.)*exp(-f.x*f.x*70.)*.5;
  o+=mix(g,d,M);
  float e=n(vec2(f.x*34.,y*30.-t*9.));o+=l*smoothstep(.93,1.,e)*smoothstep(.2,.8,y)*exp(-f.x*f.x*26.)*M*.9;
 }
 // la chaleur : halo, colonne d'air qui monte, lueur au sol
 float q=length(vec2(f.x*.9,y-.35)),z=1.+.05*sin(t*7.3)+.04*sin(t*11.9);
 o+=l*(exp(-q*2.)*.3+exp(-q*.62)*.12)*z;
 o+=l*exp(-abs(f.x)*1.25)*smoothstep(4.6,.7,y)*smoothstep(.1,1.3,y)*(.35+b(vec2(f.x*1.6,y*.9-t*.55)))*.17;
 o+=mix(vec3(.7,.84,1.),vec3(1.,.74,.42),M)*(exp(-length(vec2(f.x*.32,y*1.6))*13.)*.5+exp(-length(vec2(f.x*.26,y*1.5))*3.2)*.15)*z;
 o*=G.w;o+=(h(gl_FragCoord.xy+fract(T)*61.)-.5)/150.*G.w;o=max(o,0.);gl_FragColor=vec4(o,min(1.,max(o.r,max(o.g,o.b))));}`;

const sec = document.querySelector<HTMLElement>('[data-feu]');
if (sec) {
  const CALME = calme(), calm = () => CALME;
  const $ = <T extends Element>(s: string) => sec.querySelector<T>(s)!, pin = $<HTMLElement>('.pin'), monde = $<HTMLElement>('.monde'), place = $<HTMLElement>('.place'), feu = $<HTMLCanvasElement>('.feu-cv'), trait = $<HTMLCanvasElement>('.trait-cv'), c = trait.getContext('2d')!;
  const pas = [...sec.querySelectorAll<HTMLButtonElement>('.pas button')], kw = (f: 'gaz' | 'fioul') => pas.map((b) => Number(b.dataset[f])), rouleau = roller($<HTMLElement>('.roll')), live = sec.classList.contains('live');
  const B = batiments(), N = B[0].traits.length / 6, alea = Float32Array.from({ length: N }, (_, i) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); });
  let KW = kw('gaz');
  const doux = (t: number) => t * t * (3 - 2 * t), entre = (p: number, a: number, b: number) => doux(clamp((p - a) / (b - a))), mel = (a: number, b: number, k: number) => a + (b - a) * k;
  const ARRETS = [0.33, 0.52, 0.71, 0.95];
  // où en est-on ? -1 : étincelle, 0 : maison, 1 : immeuble, 2 : hôtel, 3 : usine
  const etape = (p: number) => -1 + entre(p, 0.17, 0.3) + entre(p, 0.37, 0.48) + entre(p, 0.56, 0.67) + entre(p, 0.76, 0.9);

  let fin = 1, lent = 0, W = 1, H = 1, dpr = 1, ech = 1, zone = { x: 0, y: 0, l: 1, h: 1 }, p = 0, but = 0, e = live ? -1 : 0, mazout = 0, vise = 0, T = 2, avant = 0, raf = 0, vu = false, cur = -2, bouche: [number, number] | null = null;

  /* ---------- la flamme ---------- */
  const gl = feu.getContext('webgl', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  let u: Record<string, WebGLUniformLocation | null> | undefined;
  if (gl) {
    const pr = gl.createProgram()!, sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); };
    sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'); sh(gl.FRAGMENT_SHADER, FRAG); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); u = Object.fromEntries(['R', 'T', 'G', 'M'].map((n) => [n, gl.getUniformLocation(pr, n)])); }
  }

  /* ---------- le brûleur d'où elle sort : la dernière image de la traversée, reprise telle quelle ---------- */
  const source = live ? [...document.querySelectorAll<HTMLElement>('[data-show].live .scene')].pop(): undefined;
  let brul: HTMLElement | null = null;
  if (source) { brul = source.cloneNode(true) as HTMLElement; brul.setAttribute('aria-hidden', 'true'); brul.inert = true; brul.classList.add('lit', 'reprise'); brul.removeAttribute('style'); brul.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); pin.prepend(brul); }
  const placer = () => { const b = brul?.querySelector<HTMLElement>('.b'), i = b?.querySelector('img'); if (!b || !i) return; b.style.transform = ''; const r = i.getBoundingClientRect(), o = pin.getBoundingClientRect(), m = getComputedStyle(b); if (r.width) bouche = [r.left - o.left + (parseFloat(m.getPropertyValue('--mx')) / 100) * r.width, r.top - o.top + (parseFloat(m.getPropertyValue('--my')) / 100) * r.height]; };

  const mesurer = () => {
    W = pin.clientWidth; H = pin.clientHeight; const o = pin.getBoundingClientRect(), r = place.getBoundingClientRect(); zone = { x: r.left - o.left, y: r.top - o.top, l: r.width, h: r.height };
    dpr = Math.min(devicePixelRatio || 1, 1.5) * (fin < 1 ? 0.7 : 1); trait.width = Math.round(W * dpr); trait.height = Math.round(H * dpr);
    ech = Math.min(1, 900 / Math.max(W, H)) * Math.min(devicePixelRatio || 1, W < 900 ? 0.85 : 1.25) * fin; feu.width = Math.round(W * ech); feu.height = Math.round(H * ech); gl?.viewport(0, 0, feu.width, feu.height);
    placer(); peindre();
  };

  /* ---------- le dessin ---------- */
  const taille = (i: number) => { const [fl, fh] = [[0.74, 0.62], [0.74, 0.86], [0.94, 0.86], [1.04, 0.96]][i]; return Math.min((zone.l * fl) / B[i].l, (zone.h * fh) / B[i].h); };
  const pos = new Float32Array(N * 4), prof = new Float32Array(N);
  function peindre() {
    const i = clamp(Math.floor(e), 0, 3), j = Math.min(3, i + 1), k = e < 0 ? 0 : e - i, ne = clamp(e + 1), tr = B[i].traits, ts = B[j].traits, ds = W < 900 ? 1.1 : 1.4;
    const s = mel(taille(i), taille(j), k) * mel(0.55, 1, ne), cx = zone.x + zone.l / 2, sol = zone.y + zone.h * 0.9;
    const yaw = -0.62 + clamp(p) * 0.55 + (calm() ? 0 : Math.sin(T * 0.22) * 0.07), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(0.17), sp = Math.sin(0.17), D = 13;
    const proj = (x: number, y: number, z: number): [number, number, number] => { const a = x * cy + z * sy, b = -x * sy + z * cy, g = D / (D + b); return [cx + a * g * s, sol - (y * cp + b * sp) * g * s, b]; };
    // la flamme part de la bouche du brûleur, puis gagne le centre
    const va = brul && bouche ? entre(p, 0.07, 0.2) : 1, fx = mel(bouche?.[0] ?? cx, cx, va), fy = mel(bouche ? bouche[1] + H * 0.03 : sol, sol - 0.04 * s, va);
    const hf = zone.h * mel(0.13, [0.17, 0.24, 0.31, 0.43][i] + k * ([0.17, 0.24, 0.31, 0.43][j] - [0.17, 0.24, 0.31, 0.43][i]), ne);
    if (gl && u) { gl.uniform2f(u.R, feu.width, feu.height); gl.uniform1f(u.T, T); gl.uniform4f(u.G, fx * ech, (H - fy) * ech, hf / H, live ? entre(p, 0.03, 0.12) : 1); gl.uniform1f(u.M, mazout); gl.drawArrays(gl.TRIANGLES, 0, 3); }

    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); if (ne <= 0) return;
    const chaud = (a: number) => `rgba(${mel(150, 255, mazout) | 0},${mel(185, 176, mazout) | 0},${mel(255, 96, mazout) | 0},${a})`;
    // le sol : bleu, blanc, rouge
    const g = c.createLinearGradient(cx - zone.l * 0.62, 0, cx + zone.l * 0.62, 0), lg = ne * mel(0.55, 1, clamp(e / 3)); g.addColorStop(0, 'rgba(74,99,255,0)'); g.addColorStop(0.22, '#4a63ff'); g.addColorStop(0.42, '#fff'); g.addColorStop(0.58, '#fff'); g.addColorStop(0.78, '#ff2436'); g.addColorStop(1, 'rgba(255,36,54,0)');
    c.strokeStyle = g; c.lineWidth = 2; c.globalAlpha = 0.9 * ne; c.beginPath(); c.ellipse(cx, sol + zone.l * 1.9 + 3, zone.l * 2.3, zone.l * 1.9, 0, -Math.PI / 2 - 0.27 * lg, -Math.PI / 2 + 0.27 * lg); c.stroke();

    for (let n = 0; n < N; n++) {
      const o = n * 6, d = alea[n] * 0.3, q = k > 0 ? doux(clamp(k * 1.3 - d)) : 0, a = ne < 1 ? doux(clamp(ne * 1.3 - d)) : 1, m = (t: number) => (tr[o + t] + (ts[o + t] - tr[o + t]) * q) * a;
      const A = proj(m(0), m(1), m(2)), Z = proj(m(3), m(4), m(5));
      pos[n * 4] = A[0]; pos[n * 4 + 1] = A[1]; pos[n * 4 + 2] = Z[0]; pos[n * 4 + 3] = Z[1]; prof[n] = (A[2] + Z[2]) / 2;
    }
    // les façades : pleines loin de la flamme, transparentes tout près, pour qu'on la voie brûler à l'intérieur
    const place1 = e < 0 ? 0 : 1 - clamp(k * 3.2), place2 = clamp(k * 3.2 - 2.2), pose = [[i, e < 0 ? 0 : place1 * clamp((ne - 0.75) * 4)], [j, place2]] as [number, number][];
    for (const [q, al] of pose) if (al > 0.01) {
      const fs = B[q].faces.map((x) => { const pts = x.p.map((t) => proj(...t)); return { pts, ton: x.ton, d: pts.reduce((m, t) => m + t[2], 0) / pts.length }; }).sort((x, y) => y.d - x.d);
      for (const x of fs) { const v = x.ton; c.globalAlpha = al * 0.62; c.fillStyle = `rgb(${(mel(6, 46, v) + mazout * 26 * v) | 0},${(mel(8, 58, v) + mazout * 6 * v) | 0},${(mel(44, 158, v) - mazout * 46 * v) | 0})`; c.beginPath(); x.pts.forEach(([X, Y], m) => (m ? c.lineTo(X, Y) : c.moveTo(X, Y))); c.fill(); }
    }
    c.globalAlpha = 1; if (place1 > 0.01 || place2 > 0.01) { c.globalCompositeOperation = 'destination-out'; const trou = c.createRadialGradient(cx, sol - hf * 0.5, hf * 0.1, cx, sol - hf * 0.5, hf * 1.25); trou.addColorStop(0, 'rgba(0,0,0,.94)'); trou.addColorStop(0.45, 'rgba(0,0,0,.7)'); trou.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = trou; c.fillRect(cx - hf * 1.3, sol - hf * 1.8, hf * 2.6, hf * 2.6); c.globalCompositeOperation = 'source-over'; }

    const lum = c.createRadialGradient(cx, sol - hf * 0.5, 0, cx, sol - hf * 0.5, zone.h * 0.95); lum.addColorStop(0, '#fff'); lum.addColorStop(0.3, chaud(1)); lum.addColorStop(1, 'rgba(120,140,255,.55)');
    c.strokeStyle = lum; c.lineCap = 'round';
    const passe = (devant: boolean, larg: number, al: number) => { c.beginPath(); for (let n = 0; n < N; n++) if (prof[n] < 0 === devant) { c.moveTo(pos[n * 4], pos[n * 4 + 1]); c.lineTo(pos[n * 4 + 2], pos[n * 4 + 3]); } c.lineWidth = larg; c.globalAlpha = al * ne; c.stroke(); };
    passe(false, ds, 0.42); if (fin === 1) passe(true, ds * 5, 0.09); passe(true, ds, 0.95);
    // les fenêtres s'éclairent quand le bâtiment est en place
    const eclaire = (v: P3[][], al: number) => { if (al <= 0.01) return; c.fillStyle = lum; v.forEach((w, n) => { c.globalAlpha = al * 0.5 * clamp(al * 2.2 - alea[n]); c.beginPath(); w.forEach((t, m) => { const [x, y] = proj(...t); m ? c.lineTo(x, y) : c.moveTo(x, y); }); c.fill(); }); };
    for (const [q, al] of pose) if (al > 0.01) { eclaire(B[q].vitres, al); orner(B[q], al, proj, s, lum); }
    c.globalAlpha = 1;
  }

  /* ---------- le décor : il pousse du sol quand le bâtiment est en place ---------- */
  const bouffee = document.createElement('canvas'); bouffee.width = bouffee.height = 64; { const q = bouffee.getContext('2d')!, d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(214,222,255,.9)'); d.addColorStop(0.5, 'rgba(190,202,255,.35)'); d.addColorStop(1, 'rgba(180,195,255,0)'); q.fillStyle = d; q.fillRect(0, 0, 64, 64); }
  // le mot de l'enseigne, écrit une seule fois quand la police est prête
  const mot = document.createElement('canvas'); document.fonts.ready.then(() => { const q = mot.getContext('2d')!, f = `600 60px ${getComputedStyle(pin).fontFamily}`, t = pas[2].querySelector('b')!.textContent!.toLocaleUpperCase(); q.font = f; mot.width = Math.ceil(q.measureText(t).width) + 8; mot.height = 90; q.font = f; q.fillStyle = '#000091'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, mot.width / 2, 48); });
  type Proj = (x: number, y: number, z: number) => [number, number, number];
  function orner(b: (typeof B)[0], al: number, proj: Proj, s: number, lum: CanvasGradient) {
    const g = doux(al); c.strokeStyle = lum; c.lineWidth = W < 900 ? 0.9 : 1.1; c.globalAlpha = 0.72 * al; c.beginPath();
    b.decor.forEach(([p, q]: Seg) => { const [x, y] = proj(p[0], p[1] * g, p[2]), [X, Y] = proj(q[0], q[1] * g, q[2]); c.moveTo(x, y); c.lineTo(X, Y); }); c.stroke();
    if (b.enseigne) { const v = b.enseigne.map((t) => proj(...t)); const mx = (v[0][0] + v[2][0]) / 2, my = (v[0][1] + v[2][1]) / 2, gl = Math.abs(v[1][0] - v[0][0]) * 1.7, gh = Math.abs(v[3][1] - v[0][1]) * 4; c.globalAlpha = 0.55 * al; c.drawImage(bouffee, mx - gl / 2, my - gh / 2, gl, gh); c.globalAlpha = 0.9 * al; c.fillStyle = '#fff'; c.beginPath(); v.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); if (b === B[2]) { const h = v[0][1] - v[3][1], l = Math.abs(v[1][0] - v[0][0]); const k = Math.min((h * 0.72) / 60, l / 4.2 / 60); if (mot.width && mot.height === 90) c.drawImage(mot, mx - (mot.width * k) / 2, my - (mot.height * k) / 2, mot.width * k, mot.height * k); } }
    for (const t of b.lampes) { const [x, y] = proj(...t), r = 0.42 * s; c.globalAlpha = 0.55 * al; c.drawImage(bouffee, x - r / 2, y - r / 2, r, r); }
    b.fumees.forEach((t, m) => { const nb = fin < 1 ? 4 : 7; for (let i = 0; i < nb; i++) { const u = (T * 0.11 + i / nb + m * 0.37) % 1, [x, y] = proj(t[0] + u * u * 0.75 + Math.sin(T * 0.5 + i * 2) * 0.05 * u, t[1] + u * 1.15, t[2]), r = (0.16 + u * 0.75) * s; c.globalAlpha = 0.3 * al * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.5); c.drawImage(bouffee, x - r / 2, y - r / 2, r, r); } });
    c.globalAlpha = 1;
  }

  /* ---------- le temps ---------- */
  const carte = $<HTMLAnchorElement>('.adapte'), fiches: Record<'gaz' | 'fioul', { ref: string; meta: string; href: string; fam: string }[]> = JSON.parse(carte.dataset.fiches!); let energie: 'gaz' | 'fioul' = 'gaz', montre = 'MG3/1';
  const adapter = (n: number) => { const f = fiches[energie][n]; if (f.ref === montre) return; montre = f.ref; carte.href = f.href; carte.querySelector('[data-ref]')!.textContent = f.ref; carte.querySelector('[data-meta]')!.textContent = f.meta; carte.querySelectorAll<HTMLElement>('[data-fam]').forEach((x) => x.classList.toggle('on', x.dataset.fam === f.fam)); };
  const texte = () => { const r = clamp(e, 0, 3), i = Math.min(2, Math.floor(r)); rouleau(Math.round(KW[i] * (KW[i + 1] / KW[i]) ** (r - i))); const n = clamp(Math.round(e), 0, 3); if (n !== cur) { cur = n; pas.forEach((b, k) => (k === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); } adapter(n); };
  const image = (n: number) => {
    raf = 0; const dt = Math.min(0.05, (n - avant) / 1000 || 0.016); avant = n; if (!calm()) T += dt;
    // téléphone lent : on dessine moins fin, pas moins souvent
    lent = dt > 0.03 ? lent + 1 : Math.max(0, lent - 0.5); if (lent > 12 && fin === 1) { fin = 0.7; mesurer(); }
    const d = vise - mazout, f = but - e; mazout = calm() || Math.abs(d) < 0.004 ? vise : mazout + d * Math.min(1, dt * 5); if (!live) { e = calm() || Math.abs(f) < 0.004 ? but : e + f * Math.min(1, dt * 4); texte(); }
    peindre(); if (vu && !document.hidden && (!calm() || mazout !== vise)) raf = requestAnimationFrame(image);
  };
  const reveiller = () => { if (!raf) { avant = performance.now(); raf = requestAnimationFrame(image); } };
  new IntersectionObserver((x) => { vu = x[0].isIntersecting; if (vu) reveiller(); }, { rootMargin: '15% 0px' }).observe(sec); document.addEventListener('visibilitychange', reveiller);

  if (live) {
    const b = brul?.querySelector<HTMLElement>('.b'), copie = brul?.querySelector<HTMLElement>('.copy');
    const avancer = (v: number) => {
      p = v; e = etape(p); texte(); pin.classList.toggle('vu', p > 0.0005); pin.inert = p <= 0.0005;
      if (brul && b && copie) {
        copie.style.opacity = String(1 - clamp(p / 0.05)); b.style.transform = `scale(${(1 + entre(p, 0.02, 0.17) * 0.6).toFixed(4)})`; const o = entre(p, 0.045, 0.17);
        const [x, y] = bouche ?? [W / 2, H / 2]; monde.style.clipPath = o >= 1 ? 'none' : `circle(${(o * Math.hypot(Math.max(x, W - x), Math.max(y, H - y))).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`; brul.style.visibility = o >= 1 ? 'hidden' : 'visible';
      }
      $<HTMLElement>('.tx').style.opacity = $<HTMLElement>('.pas').style.opacity = String(entre(p, 0.12, 0.2));
      if (vu) reveiller();
    };
    const m = scrub(sec, pin, avancer); pas.forEach((x, i) => x.addEventListener('click', () => m.to(ARRETS[i])));
  } else { e = but = 3; p = 1; pas.forEach((x, i) => x.addEventListener('click', () => { but = i; reveiller(); })); texte(); }
  new ResizeObserver(mesurer).observe(pin); brul?.querySelectorAll('img').forEach((i) => i.addEventListener('load', mesurer)); mesurer();

  /* ---------- gaz ou mazout : la couleur change ici, et le choix suit dans le sélecteur du dessous ---------- */
  sec.querySelectorAll<HTMLInputElement>('[name=feu-energie]').forEach((r) => r.addEventListener('change', () => {
    const f = r.value as 'gaz' | 'fioul'; vise = f === 'fioul' ? 1 : 0; KW = kw(f); energie = f; pas.forEach((b, i) => { const k = b.querySelector('bdi')!; k.textContent = k.textContent!.replace(/\d+/, String(KW[i])); }); texte(); reveiller(); const s = document.querySelector<HTMLInputElement>(`[data-ruler] [name=fuel][value=${r.value}]`); if (s && !s.checked) { s.checked = true; s.dispatchEvent(new Event('change', { bubbles: true })); }
  }));
}
