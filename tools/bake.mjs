// 使い方: node tools/bake.mjs [home|town|mall] [サンプル数]
// src の layout() と同じ形を作り、光を計算して assets/<名前>.bin に書く。形を変えたら必ず焼き直す
import fs from 'fs'; import { execFileSync } from 'child_process'; import os from 'os'; import path from 'path';
import { Build, MAT } from '../src/build.js';
const [,, only, sppArg] = process.argv, root = path.dirname(import.meta.dirname);
const exe = path.join(os.tmpdir(), 'chibikko-bake');
execFileSync('gcc', ['-O3', '-w', '-march=native', '-ffast-math', path.join(root, 'tools/bake.c'), '-o', exe, '-lm', '-lpthread']);
for (const name of only && only !== 'all' ? [only] : ['home', 'town', 'mall']){
  const S = await import(`../src/${name}.js`), B = new Build(7); S.layout(B);
  const P = [], N = [], A = [], I = [], E = []; let b = 0;
  for (const k in B.g){ const g = B.g[k], m = MAT[k]; if (!m) throw 'MAT ' + k;
    for (const x of g.p) P.push(x); for (const x of g.n) N.push(x); for (const x of g.c) A.push(Math.min(.9, x*(m.e ? 1 : m.k)));
    for (const x of g.i) I.push(b + x); for (let i = 0; i < g.i.length/3; i++) E.push(m.e || 0); b += g.p.length/3; }
  const pr = [], q = S.PROBE; for (let j = 0; j < q.nz; j++) for (let i = 0; i < q.nx; i++) pr.push(q.x + i*q.s, q.y, q.z + j*q.s);
  const L = S.LIGHT, spp = +(sppArg || 512), h = new Int32Array([b, I.length/3, pr.length/3, spp]);
  const s = new Float32Array([...L.dir, ...L.sun, ...L.zen, ...L.hor, ...L.gnd, L.gain || 1, L.fill || 0, L.desat || 0]);
  const tmp = path.join(os.tmpdir(), name + '.in'), out = path.join(root, 'assets', name + '.bin');
  fs.writeFileSync(tmp, Buffer.concat([h, s, new Float32Array(P), new Float32Array(N), new Float32Array(A), new Int32Array(I), new Float32Array(E), new Float32Array(pr)].map(a => Buffer.from(a.buffer))));
  const t = Date.now(); execFileSync(exe, [tmp, out]); console.log(name, B.counts(), 'solids', B.solids.length, ((Date.now()-t)/1000).toFixed(1) + 's', fs.statSync(out).size);
}
