// La flamme et l'horizon de la page « Nouveautés » : un seul canevas WebGL, sans bibliothèque ni photo.
// Tourne dans un fil séparé (nuit.worker.ts), ou dans la page pour les navigateurs qui ne le permettent pas.
// Distances en hauteurs d'écran. G : sommet de l'arc, rayon, hauteur de flamme, demi-largeur éclairée. E : arc, flamme, souffle, penchant.
const FRAG = `precision highp float;uniform vec2 R;uniform float T;uniform vec4 G,E;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 p=vec2(gl_FragCoord.x-R.x*.5,R.y-gl_FragCoord.y)/R.y;
 float d=length(p-vec2(0.,G.x+G.y))-G.y,x=clamp(p.x/G.w,-1.,1.),s=x-.05*sin(T*.21),up=step(0.,d);
 vec3 W=vec3(1.,.97,.94),c=mix(W,s<0.?vec3(.1,.2,1.):vec3(1.,.07,.12),smoothstep(.03,.42,abs(s)));
 float bell=pow(max(0.,1.-x*x),1.7)*(1.-smoothstep(max(E.x,.3)*.2,max(E.x,.3),abs(x)))*smoothstep(0.,.3,E.x),b=1.+.13*sin(T*.55);
 float core=exp(-abs(d)*950.)*1.05+exp(-abs(d)*210.)*.42,air=d>0.?(exp(-d*22.)*.24+exp(-d*6.5/b)*.085)*b:exp(d*70.)*.22,ring=exp(-abs(d+.034)*620.)*.12+exp(-abs(d+.058)*700.)*.055;
 vec3 o=vec3(.017,.017,.02)*mix(.5,1.,up)+c*(core+air+ring)*bell;
 float H=G.z*max(E.y,.02)*(1.+.025*sin(T*2.3)+.018*sin(T*5.1+1.)+E.z*.3),k=smoothstep(.02,.35,E.y)*(1.+.04*sin(T*3.7)+E.z*.25);
 vec2 f=(p-vec2(0.,G.x-.004))/H;float y=-f.y,q=y*y;
 float X=f.x-q*(.055*sin(y*2.4-T*1.5)+.035*sin(y*4.3-T*2.7+1.)+.03*sin(T*.63)+E.w);
 float w=.44*pow(max(0.,y+.015),.4)*pow(max(0.,1.-y),.86)*(1.+.05*sin(y*5.-T*3.1)),a=abs(X),i=step(0.,y)*step(y,1.);
 float rim=smoothstep(w,w*.84,a)*smoothstep(w*.22,w*.86,a)*i;
 float soft=smoothstep(w*1.02,w*.5,a)*i,hot=pow(smoothstep(w*.95,0.,a),1.5)*smoothstep(.16,.6,y)*smoothstep(1.,.72,y)*i;
 o=mix(o,o*.35,soft*.6*k);o+=(mix(vec3(.05,.17,1.),vec3(.32,.6,1.),y)*rim*1.05+vec3(.12,.32,1.)*soft*(.24+.45*y)+vec3(.78,.9,1.)*hot*.82)*k;
 vec2 g=(p-vec2(0.,G.x-.004))/G.z;float r=length(vec2(g.x*.9,g.y+.22));o+=vec3(.3,.45,1.)*(exp(-r*1.5)*.2+exp(-r*.45/b)*.05)*mix(.3,1.,up)*k*b;
 float u=length(vec2(p.x*.34,d));o+=W*(exp(-u*70.)*.5+exp(-u*15.)*.17*b)*mix(.25,1.,step(-.002,d))*k;
 o+=vec3(.55,.62,.95)*exp(-g.x*g.x*14.-max(0.,g.y)*2.1)*(1.-up)*.16*k;
 gl_FragColor=vec4(o+(h(gl_FragCoord.xy+fract(T)*61.)-.5)/150.,1.);}`;

export interface Etat { w: number; h: number; dpr: number; on: boolean; vers: number; souffle?: boolean; t?: number }

export async function flamme(cv: HTMLCanvasElement | OffscreenCanvas, e: Etat, dire: (m: 'pret' | 'non') => void) {
  const fixe = e.t !== undefined, gl = (cv as HTMLCanvasElement).getContext('webgl', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: !fixe }); if (!gl) { dire('non'); return () => {}; }
  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  // la carte graphique prépare le dessin de son côté : on attend sans bloquer
  const ext = gl.getExtension('KHR_parallel_shader_compile'); gl.flush();
  if (ext) while (!gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR) && !gl.isContextLost()) await new Promise((r) => setTimeout(r, 30));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { dire('non'); return () => {}; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const [uR, uT, uG, uE] = ['R', 'T', 'G', 'E'].map((n) => gl.getUniformLocation(pr, n));
  let scale = Math.min(e.dpr || 1, e.w < 900 ? 2 : 1.25), lean = 0, puff = 0, t = 0, last = 0, raf = 0, slow = 0;
  const step = (v: number, a: number, b: number) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
  const layout = () => {
    cv.width = Math.round(e.w * scale); cv.height = Math.round(e.h * scale); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uR, cv.width, cv.height);
    const A = e.w / e.h, k = step(A, 0.62, 1.35); gl.uniform4f(uG, mix(0.46, 0.515, k), mix(0.66, 1.62, k) * Math.max(1, A / 1.9), mix(0.1, 0.158, k), A * mix(0.554, 0.485, k));
  };
  // arrivée : une étincelle, la flamme monte, puis l'arc s'allume depuis le centre
  const draw = () => { const f = step(t, 0.25, 1.5); gl.uniform1f(uT, t); gl.uniform4f(uE, 3.2 * step(t, 0.7, 3.8) ** 1.4 + 0.001, f + 0.12 * Math.sin(Math.PI * step(t, 0.9, 2.3)), puff, lean); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const tick = (n: number) => {
    raf = requestAnimationFrame(tick); if (last && n - last < 15) return; const dt = Math.min(0.05, (n - last) / 1000 || 0.016); last = n; t += dt;
    lean += (e.vers - lean) * 0.04; puff = Math.max(0, puff - dt * 0.8); draw();
    // appareil lent : on réduit la finesse du dessin, pas la fluidité
    slow = dt > 0.042 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && scale > 0.7) { scale = Math.max(0.7, scale * 0.72); slow = 0; layout(); }
  };
  const run = () => { cancelAnimationFrame(raf); last = 0; if (e.on) raf = requestAnimationFrame(tick); };
  cv.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); e.on = false; dire('non'); });
  layout(); if (fixe) { t = e.t!; draw(); } else run(); dire('pret');
  return (n: Etat) => { const taille = n.w !== e.w || n.h !== e.h, marche = n.on !== e.on; e = n; if (n.souffle) puff = 1; if (taille) { layout(); draw(); } if (marche) run(); };
}
