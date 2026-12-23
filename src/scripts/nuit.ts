// Page « Nouveautés » : flammes, air chaud et silhouettes dessinés dans un seul canevas WebGL, sans bibliothèque.
const FRAG = `precision highp float;
uniform vec2 R;uniform float T,V;uniform sampler2D W,A,B,C;uniform vec4 r0,r1,r2,m0,m1,m2,d0,d1,d2;uniform vec3 O,P;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return .6*n(p)+.28*n(p*2.1+7.)+.12*n(p*4.3+3.);}
float plume(vec2 p,vec4 m,vec4 d){vec2 q=p-m.xy-vec2(d.x*m.w*(1.-d.w),0.);float u=-q.y,w=m.w*1.1+max(u,0.)*.34;return exp(-q.x*q.x/(w*w))*smoothstep(-m.w,m.w*2.,u)*exp(-max(u,0.)/(R.y*.7));}
vec3 tint(float o){return mix(vec3(.24,.44,1.),vec3(1.,.5,.16),o);}
float lamp(vec2 p,vec4 m,float k){vec2 q=(p-m.xy)/(m.w*k);return 1./(1.+dot(q,q)*dot(q,q)+dot(q,q));}
vec3 fire(float i,float o){vec3 c=mix(mix(vec3(.16,.08,.42),vec3(.16,.42,1.),smoothstep(0.,.6,i)),mix(vec3(.4,.06,0.),vec3(1.,.42,.07),i),o);return c*i+pow(i,3.)*mix(vec3(.72,.62,.45),vec3(.75,.6,.35),o);}
vec3 flame(vec2 p,vec4 m,vec4 d,float s){vec2 q=p-m.xy;float I;
 if(d.w>.5){vec2 e=q/m.zw;float r=length(e);if(r>1.3)return vec3(0);float f=fb(e*2.3-normalize(e+1e-4)*T*.8+s);I=smoothstep(1.02,.1,r+(f-.5)*.9)*(.55+.45*smoothstep(.0,.45,r));I*=.85;}
 else{float x=dot(q,d.xy)/m.w,y=(q.y*d.x-q.x*d.y)*sign(d.x)/m.w+.16*x*x;if(x<-.6||x>2.6||abs(y)>1.6)return vec3(0);float b=x/1.85,w=.78*(1.-.5*b),f=fb(vec2(x*1.15-T*2.,y*1.7+s*9.));I=smoothstep(0.,.62,1.-b*1.1-abs(y)/w*.78+(f-.5)*1.05)*smoothstep(-.42,.12,x);}
 return fire(clamp(I,0.,1.),d.z);}
vec3 body(vec3 c,vec2 p,vec4 r,vec4 t,vec3 L){return mix(c,t.rgb*L,t.a);}
vec4 get(sampler2D s,vec2 p,vec4 r){vec2 u=(p-r.xy)/r.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0);return texture2D(s,u);}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float S=R.y/800.;
 float H=O.x*plume(p,m0,d0)+O.y*plume(p,m1,d1)+O.z*plume(p,m2,d2)*1.2;vec2 g=(p-P.xy)/(R.y*.17);H+=P.z*exp(-dot(g,g));
 vec2 k=p/S;vec2 D=vec2(n(k*vec2(.0055,.021)+vec2(0.,T*1.25)),n(k*vec2(.006,.016)+vec2(31.,T*1.05)))-.5;D+=(vec2(n(k*vec2(.012,.055)+vec2(9.,T*2.6)),.5)-.5)*.2;
 float y=p.y/R.y;float z=mix(58.,12.,smoothstep(.35,1.,V))*min(H,1.2)*S;float a=texture2D(W,(p+D*vec2(1.,.55)*z)/R).a;
 float v=smoothstep(0.,1.,V*2.1-(1.-y)*.95-(fb(k*.009+vec2(0.,T*.35))-.3)*.9);
 vec3 c=vec3(.018,.018,.021);
 vec3 l0=tint(d0.z)*O.x,l1=tint(d1.z)*O.y,l2=tint(d2.z)*O.z;
 c+=(l0*lamp(p,m0,3.4)+l1*lamp(p,m1,3.4)+l2*lamp(p,m2,3.4))*.085;
 c=mix(c,vec3(.55,.565,.59)*(.93+.14*min(H,1.)),a*v);
 p+=D*vec2(.9,.4)*min(H,1.)*9.*S*step(0.,p.y);
 vec3 L=vec3(.026)+l0*lamp(p,m0,1.9)*.9+l1*lamp(p,m1,2.)+l2*lamp(p,m2,1.9)*.9;
 c=body(c,p,r0,get(A,p,r0),L);c+=flame(p,m0,d0,1.)*O.x;c=body(c,p,r1,get(B,p,r1),L);c+=flame(p,m1,d1,4.)*O.y;c=body(c,p,r2,get(C,p,r2),L);c+=flame(p,m2,d2,7.)*O.z;
 gl_FragColor=vec4(c+(h(p+fract(T))-.5)/170.,1.);}`;

const box = document.querySelector<HTMLElement>('[data-nuit]')!, h1 = box.querySelector('h1')!;
const conf: { img: { s: string; l: string; a: number }[]; pause: string; play: string } = JSON.parse(box.dataset.nuit!);
// Chaque brûleur : bouche (x, y, demi-largeur, demi-hauteur, en fraction de la photo), sens de la flamme, mazout ?, vu de face ?
const B = [{ m: [0.935, 0.31, 0.045, 0.14], d: [1, 0.1], oil: 0, front: 0 }, { m: [0.115, 0.21, 0.08, 0.15], d: [-1, 0.06], oil: 1, front: 0 }, { m: [0.417, 0.297, 0.1, 0.16], d: [0, -1], oil: 0, front: 1 }];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, q = new URLSearchParams(location.search);
const load = (u: string) => new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; });

async function start() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: false, antialias: false, failIfMajorPerformanceCaveat: !q.has('test') }); if (!gl) return;
  const small = innerWidth < 900, imgs = await Promise.all([...conf.img.map((i) => load(small ? i.s : i.l)), document.fonts.ready]);
  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (q.has('test')) console.error(gl.getProgramInfoLog(pr), gl.getError()); return; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(pr, n), tex = (k: number, s: TexImageSource, n: string) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.uniform1i(U(n), k); };
  (imgs.slice(0, 3) as HTMLImageElement[]).forEach((i, k) => tex(k + 1, i, 'ABC'[k]));
  const uT = U('T'), uV = U('V'), uO = U('O'), uP = U('P'); let scale = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.25), w = 0, h = 0, at: number[][] = [];

  const word = () => {
    const c = document.createElement('canvas'), x = c.getContext('2d')!, s = getComputedStyle(h1), b = box.getBoundingClientRect(); c.width = cv.width; c.height = cv.height; x.scale(scale, scale);
    x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; (x as any).fontStretch = 'expanded'; (x as any).letterSpacing = s.letterSpacing; x.direction = s.direction as CanvasDirection; x.textAlign = 'center'; x.fillStyle = '#fff';
    h1.querySelectorAll('span').forEach((e) => { const r = e.getBoundingClientRect(), t = e.textContent!, k = x.measureText(t); x.fillText(t, r.left - b.left + r.width / 2, r.top - b.top + r.height / 2 + (k.fontBoundingBoxAscent - k.fontBoundingBoxDescent) / 2); });
    tex(0, c, 'W');
  };
  const layout = () => {
    w = box.clientWidth; h = box.clientHeight; cv.width = Math.round(w * scale); cv.height = Math.round(h * scale); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('R'), cv.width, cv.height);
    const tall = w / h < 1, P = tall ? [[0.22, 0.27, 0.83], [0.8, 0.26, 0.79], [0.5, 0.31, 1.03]] : [[0.262, 0.52, 1.13], [0.752, 0.48, 1.07], [0.5, 0.47, 1.05]]; // bouche en x, hauteur, bas
    at = B.map((b, i) => { const H = P[i][1] * h, W = H * conf.img[i].a, x = P[i][0] * w - b.m[0] * W, y = P[i][2] * h - H, M = [x + b.m[0] * W, y + b.m[1] * H, b.m[2] * W, b.m[3] * H], z = Math.hypot(b.d[0], b.d[1]);
      gl.uniform4f(U(`r${i}`), x * scale, y * scale, W * scale, H * scale); gl.uniform4f(U(`m${i}`), M[0] * scale, M[1] * scale, M[2] * scale, M[3] * scale); gl.uniform4f(U(`d${i}`), b.d[0] / z, b.d[1] / z, b.oil, b.front); return M; });
    word();
  };
  const cl = (v: number) => Math.min(1, Math.max(0, v)), ease = (v: number) => { v = cl(v); return v * v * (3 - 2 * v); }, ON = [0.5, 1.2, 1.9], boost = [0, 0, 0], ptr = { x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0 };
  const wave = (t: number, k: number) => 0.9 + 0.06 * Math.sin(t * 1.7 + k * 2.1) + 0.04 * Math.sin(t * 4.3 + k);
  const draw = (t: number) => {
    gl.uniform1f(uT, t % 600); gl.uniform1f(uV, ease((t - 1.5) / 3)); gl.uniform3f(uO, ...(ON.map((a, k) => ease((t - a) / 0.8) * (wave(t, k) + boost[k] * 0.55)) as [number, number, number])); gl.uniform3f(uP, ptr.x * scale, ptr.y * scale, ptr.s); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  box.prepend(cv); box.classList.add('on'); layout();
  if (q.has('t')) { draw(Number(q.get('t'))); (window as any).pret = 1; return; }

  let t = 0, last = 0, raf = 0, slow = 0, seen = true, held = false;
  const tick = (n: number) => {
    raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (n - last) / 1000 || 0.016); if (last && n - last < 15) return; last = n; t += dt;
    ptr.x += (ptr.tx - ptr.x) * 0.09; ptr.y += (ptr.ty - ptr.y) * 0.09; ptr.s += (ptr.ts - ptr.s) * 0.05; boost.forEach((b, k) => (boost[k] = Math.max(0, b - dt * 0.7))); draw(t);
    // appareil lent : on réduit la finesse du dessin, pas la fluidité
    slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && scale > 0.6) { scale = Math.max(0.6, scale * 0.72); slow = 0; layout(); }
  };
  const run = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !held && !document.hidden) raf = requestAnimationFrame(tick); };
  const pz = document.createElement('button'); pz.type = 'button'; pz.className = 'pz'; const say = () => { pz.setAttribute('aria-pressed', String(held)); pz.setAttribute('aria-label', held ? conf.play : conf.pause); }; say(); box.append(pz);
  pz.addEventListener('click', () => { held = !held; say(); run(); });
  const move = (e: PointerEvent) => { const b = box.getBoundingClientRect(); ptr.tx = e.clientX - b.left; ptr.ty = e.clientY - b.top; if (!ptr.ts) { ptr.x = ptr.tx; ptr.y = ptr.ty; } ptr.ts = 0.75; };
  box.addEventListener('pointermove', move); box.addEventListener('pointerdown', (e) => { move(e); at.forEach((m, k) => { if (Math.hypot(ptr.tx - m[0], ptr.ty - m[1]) < Math.max(70, m[3] * 2.6)) boost[k] = 1; }); }); box.addEventListener('pointerleave', () => (ptr.ts = 0)); box.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') ptr.ts = 0; }); box.addEventListener('pointercancel', () => (ptr.ts = 0));
  document.addEventListener('visibilitychange', run); new IntersectionObserver((e) => { seen = e[0].isIntersecting; run(); }).observe(box); let rz = 0; new ResizeObserver(() => { if (box.clientWidth === w && box.clientHeight === h) return; clearTimeout(rz); rz = window.setTimeout(() => { layout(); if (held) draw(t); }, 80); }).observe(box);
  cv.addEventListener('webglcontextlost', () => { held = true; box.classList.remove('on'); cv.remove(); pz.remove(); cancelAnimationFrame(raf); });
}
if (!still) start().catch(() => {});
export {};
