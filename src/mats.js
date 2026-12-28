// 材質と模様。焼き込んだ光、映り込み、「夢中になるとまわりが消える」効果をひとつのシェーダーにまとめる
import * as T from '../vendor/three.js';
import { rng } from './build.js';

export const U = {
  uFocus: { value: new T.Vector3() }, uFK: { value: 0 }, uFR: { value: 1.2 }, uFTint: { value: new T.Color(1, 1, 1) },
  uEnv: { value: null }, uEMin: { value: new T.Vector3(-9, 0, -9) }, uEMax: { value: new T.Vector3(9, 4, 9) }, uEPos: { value: new T.Vector3() },
  uTime: { value: 0 }
};
const size = 512;
function cv(fn, w = size, h = w){ const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h, rng(w*7 + h + fn.length)); return c; }
function speck(g, w, h, R, n, a, r = 1.2, l = 0){ for (let i = 0; i < n; i++){ g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${a*R()})`; const s = r*(.5+R()); g.fillRect(R()*w, R()*h, s + l*R(), s); } }
// 模様は明るさ1前後の白っぽい地に描き、色は形のほうの頂点色でつける
const TEX = {
  wood: [1.2, null, (g, w, h, R) => { g.fillStyle = '#eee'; g.fillRect(0,0,w,h); for (let i = 0; i < 260; i++){ const y = R()*h, a = .03+R()*.09; g.strokeStyle = `rgba(${R()<.6?'70,35,10':'255,250,235'},${a})`; g.lineWidth = .6+R()*2.2; g.beginPath(); for (let x = -20; x <= w+20; x += 32) g.lineTo(x, y + Math.sin(x*6.283/w + i)*3 + Math.sin(x*12.566/w + i*2)*1.5); g.stroke(); } }],
  floorwood: [1.8, null, (g, w, h, R) => { const n = 12, ph = h/n; for (let j = 0; j < n; j++){ let x = -R()*w*.5; const x0 = x; while (x < w){ const l = w*(.42+R()*.25), v = 205+R()*48|0; for (const ox of [0]){ g.fillStyle = `rgb(${v},${v-3-R()*6},${v-8-R()*12})`; g.fillRect(x+ox, j*ph, l, ph); } g.save(); g.beginPath(); g.rect(x, j*ph, l, ph); g.clip(); for (let i = 0; i < 26; i++){ g.strokeStyle = `rgba(${R()<.7?'80,40,10':'255,245,220'},${.03+R()*.09})`; g.lineWidth = .5+R()*1.8; const y = j*ph + R()*ph, s = R()*6; g.beginPath(); for (let q = x; q <= x+l+20; q += 20) g.lineTo(q, y + Math.sin(q*.013+s)*2.6); g.stroke(); } g.restore(); g.fillStyle = 'rgba(40,20,5,.45)'; g.fillRect(x+l-1, j*ph, 1.6, ph); x += l; } g.fillStyle = 'rgba(40,20,5,.42)'; g.fillRect(0, j*ph, w, 1.5); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, j*ph+1.6, w, 1); } }],
  cloth: [.35, null, (g, w, h, R) => { g.fillStyle = '#e8e8e8'; g.fillRect(0,0,w,h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8){ const o = ((x+y)/8)&1; g.fillStyle = `rgba(0,0,0,${.05+R()*.09})`; o ? g.fillRect(x, y+5, 7, 2) : g.fillRect(x+5, y, 2, 7); g.fillStyle = `rgba(255,255,255,${.2+R()*.3})`; o ? g.fillRect(x, y+2, 7, 2) : g.fillRect(x+2, y, 2, 7); } }],
  rug: [.9, null, (g, w, h, R) => { g.fillStyle = '#ddd'; g.fillRect(0,0,w,h); for (let i = 0; i < 15000; i++){ const a = R()*6.28, l = 4+R()*7, x = R()*w, y = R()*h, v = R()<.5; g.strokeStyle = v ? `rgba(0,0,0,${R()*.2})` : `rgba(255,255,255,${R()*.45})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x+Math.cos(a)*l, y+Math.sin(a)*l); g.stroke(); } }],
  wall: [1.4, null, (g, w, h, R) => { g.fillStyle = '#f7f7f7'; g.fillRect(0,0,w,h); speck(g,w,h,R,9000,.05,2.4,3); }],
  concrete: [2.2, null, (g, w, h, R) => { g.fillStyle = '#ececec'; g.fillRect(0,0,w,h); for (let i = 0; i < 90; i++){ const x = R()*w, y = R()*h, r = 20+R()*70; const q = g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0, `rgba(${R()<.6?'60,60,60':'255,255,255'},.07)`); q.addColorStop(1,'rgba(128,128,128,0)'); g.fillStyle = q; g.fillRect(x-r,y-r,2*r,2*r); } speck(g,w,h,R,7000,.12,1.6); }],
  asphalt: [1.6, null, (g, w, h, R) => { g.fillStyle = '#d4d4d4'; g.fillRect(0,0,w,h); for (let i = 0; i < 16000; i++){ const v = R()*255|0; g.fillStyle = `rgba(${v},${v},${v},.38)`; const s = 1+R()*3; g.beginPath(); g.arc(R()*w, R()*h, s*.7, 0, 7); g.fill(); } }],
  pave: [1.2, null, (g, w, h, R) => { const n = 4, m = 8, a = w/n, b = h/m; g.fillStyle = '#8b8b88'; g.fillRect(0,0,w,h); for (let j = 0; j < m; j++) for (let i = -1; i < n; i++){ const v = 205+R()*46|0; g.fillStyle = `rgb(${v},${v-2},${v-5})`; g.fillRect(i*a + (j&1)*a/2 + 2, j*b + 2, a-4, b-4); if (i < 0 && j&1){ g.fillRect(w - a/2 + 2, j*b+2, a/2, b-4); } } speck(g,w,h,R,12000,.15,2); }],
  tile: [.6, null, (g, w, h, R) => { const n = 2, a = w/n; g.fillStyle = '#b5b5b0'; g.fillRect(0,0,w,h); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const v = 240+R()*12|0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i*a+2, j*a+2, a-4, a-4); } speck(g,w,h,R,2000,.03,3); }],
  marble: [2.4, null, (g, w, h, R) => { const n = 4, a = w/n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const v = 232+R()*18|0; g.fillStyle = `rgb(${v},${v-1},${v-3})`; g.fillRect(i*a, j*a, a, a); g.save(); g.beginPath(); g.rect(i*a,j*a,a,a); g.clip(); for (let k = 0; k < 9; k++){ g.strokeStyle = `rgba(110,100,90,${.03+R()*.08})`; g.lineWidth = .5+R()*2; let x = i*a+R()*a, y = j*a-9; g.beginPath(); g.moveTo(x,y); while (y < j*a+a+9){ x += (R()-.5)*30; y += 16; g.lineTo(x,y); } g.stroke(); } g.restore(); } g.fillStyle = 'rgba(90,85,80,.5)'; for (let i = 0; i < n; i++){ g.fillRect(i*a, 0, 1.2, h); g.fillRect(0, i*a, w, 1.2); } speck(g,w,h,R,2500,.05,2); }],
  brick: [1.0, null, (g, w, h, R) => { const m = 12, n = 4, a = w/n, b = h/m; g.fillStyle = '#c9c4bc'; g.fillRect(0,0,w,h); for (let j = 0; j < m; j++) for (let i = -1; i <= n; i++){ const v = 185+((i+n)%n*37+j*53)%60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i*a+(j&1)*a/2+2, j*b+2, a-4, b-4); } speck(g,w,h,R,9000,.12,2.5); }],
  siding: [1.2, null, (g, w, h, R) => { g.fillStyle = '#f1f1f1'; g.fillRect(0,0,w,h); for (let j = 0; j < 8; j++){ const y = j*h/8, q = g.createLinearGradient(0,y,0,y+h/8); q.addColorStop(0,'rgba(0,0,0,.3)'); q.addColorStop(.08,'rgba(0,0,0,0)'); q.addColorStop(.92,'rgba(255,255,255,.2)'); q.addColorStop(1,'rgba(0,0,0,.12)'); g.fillStyle = q; g.fillRect(0,y,w,h/8); } speck(g,w,h,R,3000,.05,2,4); }],
  grass: [1.0, null, (g, w, h, R) => { g.fillStyle = '#c4c4b4'; g.fillRect(0,0,w,h); for (let i = 0; i < 13000; i++){ const x = R()*w, y = R()*h, l = 6+R()*12, v = 120+R()*135|0; g.strokeStyle = `rgba(${v},${v},${v*.8|0},.6)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(R()-.5)*7, y-l); g.stroke(); } }],
  bark: [.5, null, (g, w, h, R) => { g.fillStyle = '#c8c8c8'; g.fillRect(0,0,w,h); for (let i = 0; i < 900; i++){ const x = R()*w, y = R()*h; g.strokeStyle = `rgba(${R()<.6?'20,15,10':'255,250,240'},${.1+R()*.3})`; g.lineWidth = 1+R()*4; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(R()-.5)*14, y+20+R()*60); g.stroke(); } }],
  leaf: [1, null, (g, w, h, R) => { g.clearRect(0,0,w,h); for (let i = 0; i < 9; i++){ const x = w*(.2+.6*R()), y = h*(.2+.6*R()), a = R()*6.28, l = w*.26; g.save(); g.translate(x,y); g.rotate(a); const v = 200+R()*55|0; g.fillStyle = `rgb(${v},${v},${v*.86|0})`; g.beginPath(); g.moveTo(-l*.6,0); g.quadraticCurveTo(0,-l*.42,l*.6,0); g.quadraticCurveTo(0,l*.42,-l*.6,0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-l*.6,0); g.lineTo(l*.6,0); g.stroke(); g.restore(); } }, 128]
};
const texCache = {};
export function tex(k){ if (texCache[k]) return texCache[k]; const d = TEX[k], t = new T.CanvasTexture(cv(d[2], d[3] || size)); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (k !== 'leaf') t.repeat.setScalar(1/d[0]); t.userData.keep = 1; return texCache[k] = t; }
export function canvasTex(w, h, fn){ const t = new T.CanvasTexture(cv(fn, w, h)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }

const WHITE6 = () => Array.from({ length: 6 }, () => new T.Vector3(.6, .6, .6));
/* o: map, baked, gloss(0-1), rough(0-1), fur, sheen, emis, k */
export function mat(o = {}){
  const m = new T.MeshLambertMaterial({ vertexColors: o.vc !== false, map: o.map || null, side: o.side ?? T.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1, color: o.color ?? 0xffffff, depthWrite: o.depthWrite ?? true });
  if (o.alphaTest) m.alphaTest = o.alphaTest;
  const P = o.probe || { value: WHITE6() }; m.userData.probe = P;
  const D = [o.baked && 'BAKED', o.gloss && 'GLOSS', o.fur && 'FUR', o.sheen && 'SHEEN', o.emis && 'EMIS', o.water && 'WATER'].filter(Boolean);
  m.defines = {}; for (const d of D) m.defines[d] = 1;
  m.customProgramCacheKey = () => D.join();
  const un = { uP: P, uGloss: { value: o.gloss || 0 }, uRough: { value: o.rough || 0 }, uEmis: { value: o.emis || 0 }, uFur: { value: o.furLen || .03 }, uFurD: { value: o.furDen || 260 }, uDir: { value: 1 }, uFx: { value: 1 }, ...U }; m.userData.u = un;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vW;
#ifdef BAKED
attribute vec3 bake; varying vec3 vBake;
#endif
#ifdef FUR
attribute float shell; attribute float flen; varying float vShell; varying vec3 vRest; uniform float uFur;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef BAKED
vBake = bake;
#endif
#ifdef FUR
vShell = shell; vRest = position; transformed += (normal * shell + vec3(0., -.35*shell*shell, 0.)) * uFur * flen;
#endif`).replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 wq = vec4(transformed, 1.);
#ifdef USE_INSTANCING
wq = instanceMatrix * wq;
#endif
vW = (modelMatrix * wq).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; uniform vec3 uP[6]; uniform vec3 uFocus; uniform float uFK, uFR; uniform vec3 uFTint; uniform float uDir, uFx, uGloss, uRough, uEmis, uTime; uniform samplerCube uEnv; uniform vec3 uEMin, uEMax, uEPos;
#ifdef BAKED
varying vec3 vBake;
#endif
#ifdef FUR
varying float vShell; varying vec3 vRest; uniform float uFurD;
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
#endif`).replace('#include <map_fragment>', `
#ifdef FUR
if (vShell > .01){ vec3 q = vRest*uFurD; float n = max(h3(floor(q)), h3(floor(q*.61+7.3))*.9); if (n < vShell*.92+.08) discard; }
#endif
#include <map_fragment>`).replace('#include <opaque_fragment>', `
outgoingLight *= uDir; vec3 wN = inverseTransformDirection(normal, viewMatrix), V = normalize(cameraPosition - vW);
#ifdef BAKED
vec3 amb = vBake*vBake*4.;
#else
vec3 q2 = wN*wN; vec3 amb = q2.x*(wN.x>0.?uP[0]:uP[1]) + q2.y*(wN.y>0.?uP[2]:uP[3]) + q2.z*(wN.z>0.?uP[4]:uP[5]);
#endif
outgoingLight += diffuseColor.rgb*amb;
#ifdef FUR
outgoingLight *= .62 + .5*vShell;
#endif
float nv = clamp(dot(wN, V), 0., 1.);
#ifdef SHEEN
outgoingLight += (diffuseColor.rgb*.7+.06)*amb*pow(1.-nv, 3.)*.55;
#endif
#ifdef GLOSS
{ vec3 gn = wN;
#ifdef WATER
gn = normalize(wN + .011*vec3(sin(vW.x*13.+uTime*1.7)+sin(vW.z*17.-uTime*1.3), 0., cos(vW.z*15.+uTime*1.5)));
#endif
vec3 R = reflect(-V, gn); vec3 a = (uEMax-vW)/R, b = (uEMin-vW)/R, c = max(a,b); float t = min(min(c.x,c.y),c.z); vec3 r2 = vW + R*max(t,0.) - uEPos;
vec3 e = textureLod(uEnv, r2, uRough*6.).rgb; float F = .045 + .955*pow(1.-clamp(dot(gn,V),0.,1.), 5.);
#ifdef WATER
F = .42 + .58*F;
#endif
outgoingLight = mix(outgoingLight, min(e, vec3(6.)), clamp(uGloss*F, 0., 1.)); }
#endif
#ifdef EMIS
outgoingLight = diffuseColor.rgb*uEmis;
#endif
if (uFK > .001){ float d = distance(vW, uFocus); float k = smoothstep(uFR*.8, uFR*2.6, d)*uFK*uFx; float l = dot(outgoingLight, vec3(.3,.59,.11)); outgoingLight = mix(outgoingLight, (l*.75+.12)*uFTint, k*.86); }
#include <opaque_fragment>`);
  };
  return m;
}

const BK = { floorwood: { gloss: .55, rough: .5 }, marble: { gloss: .95, rough: .3 }, glossy: { gloss: .9, rough: .22 }, metal: { gloss: 1, rough: .4 }, tile: { gloss: .6, rough: .35 }, leaf: { side: T.DoubleSide, alphaTest: .5 }, lamp: { emis: 1.6 }, panel: { emis: 1.9 }, glow: { emis: 1.25 } };
// Build で組んだ形 + 焼いた光 → 描画用のかたまり
export async function buildStatic(B, name, prints){
  let buf = null; try { const r = await fetch(new URL(`../assets/${name}.bin`, import.meta.url)); if (r.ok) buf = new Uint8Array(await r.arrayBuffer()); } catch (e) {}
  const { v } = B.counts(), np = B.probe.nx*B.probe.nz, ok = buf && buf.length === v*3 + np*18; if (!ok) console.warn('光のデータが形と合いません', name, buf && buf.length, v*3 + np*18);
  const root = new T.Group(); let b = 0;
  for (const k in B.g){
    const d = B.g[k], n = d.p.length/3, geo = new T.BufferGeometry(), bk = new Uint8Array(n*4);
    for (let i = 0; i < n; i++){ const up = d.n[i*3+1]; for (let q = 0; q < 3; q++) bk[i*4+q] = ok ? buf[(b+i)*3+q] : 100 + up*25; } b += n;
    const c = new Uint8Array(n*4); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) c[i*4+q] = Math.sqrt(Math.min(1, d.c[i*3+q]))*255;
    geo.setAttribute('position', new T.Float32BufferAttribute(d.p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(d.u, 2));
    const nn = new Int8Array(n*4); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) nn[i*4+q] = Math.round(d.n[i*3+q]*127); geo.setAttribute('normal', new T.BufferAttribute(nn, 4, true));
    const col = new Float32Array(n*3); for (let i = 0; i < n*3; i++) col[i] = d.c[i]; geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setAttribute('bake', new T.BufferAttribute(bk, 4, true)); geo.setIndex(new T.BufferAttribute(new Uint32Array(d.i), 1));
    const m = mat({ baked: 1, map: k === 'print' ? prints : TEX[k] ? tex(k) : null, ...(BK[k] || {}) });
    const me = new T.Mesh(geo, m); me.castShadow = !['lamp','panel','glow','print'].includes(k); me.receiveShadow = true; me.name = k; me.matrixAutoUpdate = false; if (k === 'leaf') me.castShadow = true; root.add(me);
    d.p = d.n = d.u = d.c = d.i = null;
  }
  const pr = ok ? buf.subarray(v*3) : null, q = B.probe;
  root.userData.probeAt = (x, z, out) => { // その場所に届いている光を、人や犬にも当てる
    if (!pr) return; const fx = T.MathUtils.clamp((x-q.x)/q.s, 0, q.nx-1.001), fz = T.MathUtils.clamp((z-q.z)/q.s, 0, q.nz-1.001), i = fx|0, j = fz|0, a = fx-i, c = fz-j;
    for (let f = 0; f < 6; f++){ const g = [0,0,0]; for (let w = 0; w < 4; w++){ const o = ((j+(w>>1))*q.nx + i+(w&1))*18 + f*3, k = ((w&1)?a:1-a)*((w>>1)?c:1-c); for (let e = 0; e < 3; e++){ const s = pr[o+e]/255; g[e] += s*s*4*k; } } out[f].set(...g); } };
  return root;
}
