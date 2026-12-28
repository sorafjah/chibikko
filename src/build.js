// 動かないもの（床・壁・家具・街なみ）の形を組み立てる。DOM を使わないので、tools/bake.mjs からも同じ形を作れる
import * as T from '../vendor/three.js';

export const MAT = {           // k: 光を焼くときの明るさ係数、e: 光っている強さ
  plain:{k:1}, wall:{k:.95}, wood:{k:.85}, floorwood:{k:.8}, cloth:{k:.85}, rug:{k:.8}, tile:{k:.9},
  asphalt:{k:.85}, pave:{k:.85}, brick:{k:.8}, leaf:{k:.75}, grass:{k:.75}, bark:{k:.75}, siding:{k:.9},
  marble:{k:.92}, metal:{k:.8}, glossy:{k:1}, print:{k:.8}, lamp:{k:1,e:5}, panel:{k:1,e:7}, glow:{k:1,e:1.6}, concrete:{k:.88}
};
const C = new T.Color();
export function rng(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Build {
  constructor(seed = 1){ this.g = {}; this.solids = []; this.low = []; this.m = new T.Matrix4(); this.st = []; this.rnd = rng(seed); this.probe = null; }
  at(x, y, z, ry, fn){ this.st.push(this.m.clone()); this.m.multiply(new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); fn(); this.m = this.st.pop(); }
  tilt(x, y, z, rx, ry, rz, fn){ this.st.push(this.m.clone()); this.m.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); fn(); this.m = this.st.pop(); }
  grp(mat){ return this.g[mat] || (this.g[mat] = { p: [], n: [], u: [], c: [], i: [] }); }
  // p:位置配列 n:法線配列 i:面 col:色か関数
  add(mat, col, p, n, idx, o = {}){
    const g = this.grp(mat), b = g.p.length / 3, v = new T.Vector3(), w = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(this.m);
    const fn = typeof col === 'function'; if (!fn) C.set(col);
    for (let k = 0; k < p.length; k += 3){
      v.set(p[k], p[k+1], p[k+2]); w.set(n[k], n[k+1], n[k+2]);
      if (fn) C.set(col(v, w));
      const ln = Math.abs(w.x) > Math.abs(w.y) ? (Math.abs(w.x) > Math.abs(w.z) ? 0 : 2) : (Math.abs(w.y) > Math.abs(w.z) ? 1 : 2);
      const lv = v.clone();
      v.applyMatrix4(this.m); w.applyMatrix3(nm).normalize();
      g.p.push(v.x, v.y, v.z); g.n.push(w.x, w.y, w.z); g.c.push(C.r, C.g, C.b);
      if (o.uv) g.u.push(o.uv[k/3*2], o.uv[k/3*2+1]);
      else { const q = o.local ? lv : v; let a = ln === 0 ? q.z : q.x, d = ln === 1 ? q.z : q.y; if (o.swap) [a, d] = [d, a]; g.u.push(a + (o.du || 0), d + (o.dv || 0)); }
    }
    for (const k of idx) g.i.push(b + k);
  }
  // 面。o:原点 a,b:2辺（表は a×b の向き）
  quad(mat, col, o, a, b, step = .3, opt = {}){
    const A = new T.Vector3(...a), B = new T.Vector3(...b), O = new T.Vector3(...o), N = A.clone().cross(B).normalize();
    const nx = Math.max(1, Math.round(A.length() / step)), ny = Math.max(1, Math.round(B.length() / step));
    const p = [], n = [], ix = [], uv = opt.fit ? [] : null;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++){
      p.push(O.x + A.x*i/nx + B.x*j/ny, O.y + A.y*i/nx + B.y*j/ny, O.z + A.z*i/nx + B.z*j/ny); n.push(N.x, N.y, N.z);
      if (uv){ const f = opt.fit; uv.push(f[0] + (f[2]-f[0])*i/nx, f[1] + (f[3]-f[1])*j/ny); }
      if (i < nx && j < ny){ const q = j*(nx+1) + i; ix.push(q, q+1, q+nx+2, q, q+nx+2, q+nx+1); }
    }
    this.add(mat, col, p, n, ix, { ...opt, uv });
  }
  // 角のまるい箱。(x,y,z) は底面の中心
  box(mat, col, x, y, z, w, h, d, o = {}){
    const r = Math.min(o.r ?? .008, w/2.01, h/2.01, d/2.01), s = o.step || .35, H = [w/2, h/2, d/2];
    const ax = H.map(q => { const a = []; const m = Math.max(1, Math.round(2*(q-r)/s)); if (r > .012) a.push(-q, -q + r*.3); else if (r > 0) a.push(-q); for (let i = 0; i <= m; i++) a.push(-(q-r) + 2*(q-r)*i/m); if (r > .012) a.push(q - r*.3, q); else if (r > 0) a.push(q); return a; });
    const p = [], n = [], ix = [], t = [0, 0, 0], sk = o.skip || '';
    for (let f = 0; f < 6; f++){
      if (sk.includes('xXyYzZ'[f])) continue;
      const k = f >> 1, sg = f & 1 ? 1 : -1, a = (k+1) % 3, b = (k+2) % 3, base = p.length / 3;
      for (const vb of ax[b]) for (const va of ax[a]){
        t[k] = sg*H[k]; t[a] = va; t[b] = vb;
        const c = t.map((q, i) => Math.max(-H[i]+r, Math.min(H[i]-r, q)));
        let e = t.map((q, i) => q - c[i]); let l = Math.hypot(...e);
        if (l < 1e-6 || r <= 0){ e = [0,0,0]; e[k] = sg; l = 1; }
        e = e.map(q => q/l);
        for (let i = 0; i < 3; i++) p.push((r > 0 ? c[i] + e[i]*r : t[i]) + (i === 0 ? x : i === 1 ? y + h/2 : z));
        n.push(...e);
      }
      const na = ax[a].length, nb = ax[b].length;
      for (let j = 0; j < nb-1; j++) for (let i = 0; i < na-1; i++){ const q = base + j*na + i; sg > 0 ? ix.push(q, q+1, q+na+1, q, q+na+1, q+na) : ix.push(q, q+na+1, q+1, q, q+na, q+na+1); }
    }
    this.add(mat, col, p, n, ix, o);
    if (o.solid) this.solid(x, z, w, d, o.top ?? y + h);
  }
  // 回転体。pr:[[半径,高さ],...] 下から上へ
  lathe(mat, col, x, y, z, pr, o = {}){
    const s = o.seg || 16, p = [], n = [], ix = [], m = pr.length, sx = o.sx || 1, sz = o.sz || 1;
    for (let j = 0; j < m; j++){
      const a = pr[Math.max(0, j-1)], b = pr[Math.min(m-1, j+1)]; let nr = b[1]-a[1], ny = a[0]-b[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      for (let i = 0; i <= s; i++){ const t = i/s*Math.PI*2, c = Math.cos(t), q = Math.sin(t); p.push(x + c*pr[j][0]*sx, y + pr[j][1], z + q*pr[j][0]*sz); n.push(c*nr, ny, q*nr);
        if (i < s && j < m-1){ const k = j*(s+1) + i; ix.push(k, k+s+2, k+1, k, k+s+1, k+s+2); } }
    }
    this.add(mat, col, p, n, ix, o);
  }
  cyl(mat, col, x, y, z, r0, r1, h, o = {}){
    const e = Math.min(.006, r0*.2 || .006, r1*.2 || .006), st = Math.max(1, Math.round(h / (o.step || .4)));
    const pr = []; if (!o.open) pr.push([0, 0], [Math.max(0, r0-e), 0]); for (let i = 0; i <= st; i++) pr.push([r0 + (r1-r0)*i/st, (i === 0 ? e : i === st ? h-e : h*i/st)]); if (!o.open) pr.push([Math.max(0, r1-e), h], [0, h]);
    this.lathe(mat, col, x, y, z, pr, o);
  }
  sph(mat, col, x, y, z, rx, ry = rx, rz = rx, o = {}){
    const g = o.ico ? null : new T.SphereGeometry(1, o.seg || 16, o.row || 10); const p = g.attributes.position.array, n = [], q = [];
    const N = o.noise || 0, r = o.ph || 0;
    for (let i = 0; i < p.length; i += 3){ const a = p[i], b = p[i+1], c = p[i+2], k = 1 + N*(Math.sin(a*5+r)*Math.sin(b*6+r*2)*Math.sin(c*5.5+r*3) + .5*Math.sin(a*11+r)*Math.sin(c*12+b*9)); q.push(x + a*rx*k, y + b*ry*k, z + c*rz*k); const l = Math.hypot(a/rx, b/ry, c/rz); n.push(a/rx/l, b/ry/l, c/rz/l); }
    this.add(mat, col, q, n, g.index.array, o);
  }
  // 点をつないだ管
  tube(mat, col, pts, r, o = {}){
    const cv = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), g = new T.TubeGeometry(cv, o.n || pts.length*4, r, o.seg || 8);
    this.add(mat, col, g.attributes.position.array, g.attributes.normal.array, g.index.array, o);
  }
  rod(mat, col, a, b, r, o = {}){ this.tube(mat, col, [a, b], r, { n: 1, ...o }); }
  // 葉のかたまり（木・生けがき）
  clump(col, x, y, z, rx, ry, rz, num, o = {}){
    const p = [], n = [], ix = [], cs = [], uv = [], R = this.rnd, S = o.size || .12, c0 = new T.Color(col), c1 = new T.Color();
    for (let i = 0; i < num; i++){
      const u = R()*2-1, t = R()*6.283, q = Math.sqrt(1-u*u), k = .72 + R()*.32, d = [q*Math.cos(t), u, q*Math.sin(t)];
      if (o.box){ const mx = Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])); d[0] /= mx; d[1] /= mx; d[2] /= mx; }
      const c = [x + d[0]*rx*k, y + d[1]*ry*k, z + d[2]*rz*k], e = new T.Euler(R()*6, R()*6, R()*6), a = new T.Vector3(S*(.7+R()*.6), 0, 0).applyEuler(e), b = new T.Vector3(0, S*(.7+R()*.6), 0).applyEuler(e), h = p.length/3;
      const l = Math.hypot(...d); c1.copy(c0).multiplyScalar(.7 + .45*R() + .18*d[1]);
      for (const [f, g] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ p.push(c[0]+a.x*f+b.x*g, c[1]+a.y*f+b.y*g, c[2]+a.z*f+b.z*g); n.push(d[0]/l, d[1]/l, d[2]/l); cs.push(c1.clone()); uv.push((f+1)/2, (g+1)/2); }
      ix.push(h, h+1, h+2, h, h+2, h+3);
    }
    let k = 0; this.add('leaf', () => cs[k++], p, n, ix, { uv });
  }
  solid(x, z, w, d, top = 2){ // ぶつかる場所（軸にそった四角）。at() の回転は90度単位だけ対応
    const a = new T.Vector3(x-w/2, 0, z-d/2).applyMatrix4(this.m), b = new T.Vector3(x+w/2, 0, z+d/2).applyMatrix4(this.m);
    const s = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), top }; this.solids.push(s); return s;
  }
  counts(){ let v = 0, t = 0; for (const k in this.g){ v += this.g[k].p.length/3; t += this.g[k].i.length/3; } return { v, t }; }
}
