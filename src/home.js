// いえ：居間・食堂・台所の一間。家族（ママ・パパ）と大きな犬がいる
import { cell } from './kit.js';
export const LIGHT = { dir: [-.36, .66, .72], sun: [4.4, 3.8, 3.0], zen: [.55, .85, 1.45], hor: [1.25, 1.4, 1.5], gnd: [.35, .36, .3], gain: 1.9, exp: 1.2, fill: 1.1, desat: .5 };
export const PROBE = { x: -4.3, z: -3.3, y: .75, s: .6, nx: 15, nz: 12 };
export const BOUNDS = { min: [-4.5, 0, -3.5], max: [4.5, 2.42, 3.5], eye: [-.6, .75, .3] };
export function layout(B){
  B.probe = PROBE;
  const W = '#efe7d8', OAK = '#c89a66', OAK2 = '#a9774a', DARK = '#6d4a32';
  // 床・天井・壁
  B.quad('floorwood', '#c9935c', [-4.5, 0, 3.5], [9, 0, 0], [0, 0, -7], .1);
  B.quad('wall', '#f7f3ea', [-4.5, 2.42, -3.5], [9, 0, 0], [0, 0, 7], .25);
  B.quad('wall', W, [-4.5, 0, -3.5], [9, 0, 0], [0, 2.42, 0], .16);
  B.quad('wall', W, [4.5, 0, -3.5], [0, 0, 7], [0, 2.42, 0], .16);
  B.quad('wall', '#a9c3bd', [-4.5, 0, 3.5], [0, 0, -7], [0, 2.42, 0], .16);
  // 南の壁（大きなはき出し窓 x -3.4〜.4）
  B.quad('wall', W, [4.5, 0, 3.5], [-4.1, 0, 0], [0, 2.42, 0], .16); B.quad('wall', W, [-3.4, 0, 3.5], [-1.1, 0, 0], [0, 2.42, 0], .16); B.quad('wall', W, [.4, 2.1, 3.5], [-3.8, 0, 0], [0, .32, 0], .16);
  for (const [x, z, w, d] of [[-3.95, 3.49, 1.1, .03], [2.45, 3.49, 4.1, .03], [-4.49, 0, .03, 7], [4.49, 0, .03, 7], [-1.1, -3.49, 6.8, .03]]) B.box('plain', '#fbf8f1', x, 0, z, w, .07, d, { r: .004 });
  // 外壁の厚みと窓わく
  B.box('plain', '#d8d2c4', -4.64, -.1, 0, .2, 2.7, 7.6); B.box('plain', '#d8d2c4', 4.64, -.1, 0, .2, 2.7, 7.6); B.box('plain', '#d8d2c4', 0, 2.47, 0, 9.6, .2, 7.7); B.box('plain', '#d8d2c4', 0, -.1, -3.62, 9.4, 2.7, .2);
  B.box('plain', '#d8d2c4', 2.47, 0, 3.62, 4.14, 2.5, .2); B.box('plain', '#d8d2c4', -3.98, 0, 3.62, 1.16, 2.5, .2); B.box('plain', '#d8d2c4', -1.5, 2.1, 3.62, 3.9, .4, .2);
  for (const x of [-3.38, -1.54, -1.46, .38]) B.box('plain', '#f4f2ec', x, .02, 3.58, .055, 2.08, .06); for (const y of [0, 2.06]) B.box('plain', '#f4f2ec', -1.5, y, 3.58, 3.8, .045, .08);
  // 庭
  B.quad('concrete', '#c8c2b4', [-4.5, -.03, 4.9], [6, 0, 0], [0, 0, -1.4], .25); B.quad('grass', '#7ba24c', [-9, -.06, 11], [18, 0, 0], [0, 0, -7.4], .4);
  for (let x = -7; x < 6; x += .16) B.box('wood', '#e8dcc6', x, 0, 7.6, .11, 1.05 + (x*50|0)%2*.02, .025, { r: .005, step: 1 }); B.box('wood', '#d9ccb4', -.5, .3, 7.64, 13, .07, .03); B.box('wood', '#d9ccb4', -.5, .8, 7.64, 13, .07, .03);
  B.clump('#5d8f45', -5, .5, 7, .9, .6, .5, 130, { size: .16 }); B.clump('#74a551', 1.6, .45, 7, 1.1, .5, .4, 130, { size: .16 }); B.cyl('bark', '#7a604a', -2.9, 0, 8.6, .13, .08, 2.2); B.clump('#7fb35a', -2.9, 2.8, 8.6, 1.5, 1.1, 1.3, 420, { size: .2 });
  for (let i = 0; i < 9; i++) B.sph('plain', ['#f0b8c8', '#fff3c9', '#e88f8f'][i%3], .6 + i*.24, .78 + (i%3)*.09, 6.6 + (i%2)*.2, .05, .04, .05, { seg: 8, row: 6 });
  // ラグ
  B.lathe('rug', '#e9d8b8', -2.35, 0, .35, [[1.5, 0], [1.5, .012], [1.46, .016], [1.3, .017], [1.0, .017], [.7, .017], [.4, .017], [.15, .017], [0, .017]], { seg: 48, sx: 1, sz: .86 }); B.lathe('rug', '#d98a5b', -2.35, .002, .35, [[1.28, .0155], [1.25, .0165], [1.18, .0165], [1.15, .0155]], { seg: 48, sz: .86 });
  // ソファ（西の壁ぎわ、東むき）
  B.at(-3.98, 0, .35, Math.PI/2, () => {
    B.box('cloth', '#5f7f86', 0, .1, .02, 2.05, .24, .86, { r: .05, step: .12 }); B.box('cloth', '#668890', 0, .3, -.32, 2.0, .52, .24, { r: .09, step: .12 });
    for (const s of [-1, 1]){ B.box('cloth', '#6b8d95', s*.46, .33, .08, .9, .16, .72, { r: .06, step: .12 }); B.box('cloth', '#587880', s*1.0, .1, .02, .2, .52, .88, { r: .07, step: .12 }); for (const z of [-.3, .34]) B.cyl('wood', DARK, s*.9, 0, z, .018, .026, .11, { seg: 10 }); }
    B.tilt(.66, .62, -.08, -.35, .2, .1, () => B.box('cloth', '#e0a04a', 0, -.19, 0, .42, .4, .13, { r: .06, step: .1 }));
    B.solid(0, .02, 2.25, .92);
  });
  // テレビ台とテレビ
  B.at(-2.2, 0, -3.18, 0, () => { B.box('wood', OAK, 0, .1, 0, 1.9, .3, .42, { r: .012, step: .15, solid: 1 }); for (const x of [-.8, .8]) B.box('wood', OAK2, x, 0, 0, .05, .1, .3); for (const x of [-.48, .48]) B.box('wood', OAK2, x, .14, .212, .9, .22, .012); for (const x of [-.12, .12]) B.sph('metal', '#c9a262', x, .25, .225, .013);
    B.box('glossy', '#17191c', 0, .47, -.05, 1.3, .74, .035, { r: .01 }); B.box('plain', '#222', 0, .4, -.04, .5, .018, .22); B.box('plain', '#222', 0, .41, -.05, .08, .1, .04);
    B.box('plain', '#f2efe6', .78, .4, .02, .13, .19, .13, { r: .03 }); B.box('print', '#fff', -.78, .4, -.06, .2, .16, .02, { r: 0 }); });
  // 壁の絵・時計
  for (const [x, y, w, h, c, r] of [[-3.9, 1.35, .42, .55, 0, 0], [-.95, 1.5, .36, .36, 1, 0], [-.5, 1.32, .26, .34, 2, 0]]){ B.box('wood', OAK2, x, y-h/2-.02, -3.485, w+.05, h+.05, .022, { r: .004 }); B.quad('print', '#fff', [x-w/2, y-h/2, -3.47], [w, 0, 0], [0, h, 0], .3, { fit: cell(c, r) }); }
  B.at(1.1, 1.92, 3.47, Math.PI, () => { B.tilt(0, 0, 0, Math.PI/2, 0, 0, () => B.cyl('wood', OAK2, 0, -.01, 0, .16, .16, .035, { seg: 28 })); B.quad('print', '#fff', [-.14, -.14, .027], [.28, 0, 0], [0, .28, 0], .3, { fit: cell(3, 0) }); });
  // 扉（北）
  B.box('wood', OAK, .38, 0, -3.47, .84, 2.02, .04, { r: .006, step: .3 }); for (const x of [-.08, .84]) B.box('plain', '#fbf8f1', x, 0, -3.46, .07, 2.08, .07); B.box('plain', '#fbf8f1', .38, 2.03, -3.46, .99, .07, .07); for (const y of [.18, 1.08]) B.box('wood', '#d3a874', .38, y, -3.445, .6, .78, .01, { r: .004 }); B.cyl('metal', '#c9c4b8', .7, .95, -3.43, .012, .012, .02); B.rod('metal', '#c9c4b8', [.71, .96, -3.39], [.6, .96, -3.39], .011); B.rod('metal', '#c9c4b8', [.71, .96, -3.45], [.71, .96, -3.39], .011);
  // 台所
  B.at(2.55, 0, -3.18, 0, () => {
    B.box('wood', '#e9e3d6', 0, .08, 0, 2.7, .77, .6, { r: .006, step: .15 }); B.box('plain', '#3a3632', 0, 0, -.03, 2.66, .09, .52); B.box('glossy', '#5b5a57', 0, .85, .015, 2.76, .035, .66, { r: .008, step: .15 });
    for (let i = 0; i < 5; i++){ const x = -1.08 + i*.54; B.box('wood', '#f2ede2', x, .12, .305, .52, .5, .018, { r: .005, step: .2 }); B.box('wood', '#f2ede2', x, .64, .305, .52, .18, .018, { r: .005 }); B.rod('metal', '#b9b4a8', [x-.1, .58, .335], [x+.1, .58, .335], .006); B.rod('metal', '#b9b4a8', [x-.1, .73, .335], [x+.1, .73, .335], .006); }
    B.quad('tile', '#dfe9e6', [-1.38, .885, -.295], [2.76, 0, 0], [0, .62, 0], .15); B.box('wood', '#efe9dc', 0, 1.5, -.12, 2.7, .72, .36, { r: .006, step: .2 }); for (let i = 0; i < 5; i++) B.box('wood', '#f6f2e8', -1.08 + i*.54, 1.52, .068, .52, .68, .018, { r: .005, step: .25 });
    B.box('panel', '#ffe9c4', 0, 1.485, -.1, 1.8, .012, .05); B.box('metal', '#d6d6d2', -.55, .872, 0, .66, .012, .42); B.box('plain', '#8f908c', -.55, .885, 0, .56, .003, .33); B.tube('metal', '#e2e2de', [[-.55, .88, -.22], [-.55, 1.12, -.23], [-.55, 1.2, -.14], [-.55, 1.12, -.06]], .013);
    B.box('glossy', '#141414', .62, .886, 0, .6, .008, .46); // コンロ
    B.lathe('metal', '#c9544a', .48, .9, .04, [[0, 0], [.1, 0], [.112, .012], [.115, .11], [.12, .115], [.12, .12], [.06, .14], [0, .145]], { seg: 22 }); B.sph('plain', '#222', .48, 1.055, .04, .016); 
    B.lathe('metal', '#4a4d50', .8, .9, -.06, [[0, 0], [.09, 0], [.125, .04], [.128, .042], [.09, .006], [0, .006]], { seg: 22 }); B.rod('plain', '#2a2320', [.84, .935, .05], [.92, .955, .27], .013);
    for (let i = 0; i < 4; i++) B.cyl('plain', ['#d9a441', '#c96f4a', '#7d9a6a', '#eee3cb'][i], -1.2 + i*.11, .885, -.18, .038, .038, .14 + i%2*.03, { seg: 12 }); B.cyl('wood', OAK, .12, .885, -.2, .05, .055, .15); for (let i = 0; i < 4; i++) B.rod('wood', OAK2, [.12, 1.0, -.2], [.09 + i*.025, 1.2, -.22 + i*.012], .006);
    B.solid(0, 0, 2.76, .66); });
  B.box('metal', '#dfe1df', 4.13, .03, -2.98, .68, 1.78, .7, { r: .02, step: .2, solid: 1 }); B.box('plain', '#a9aba8', 4.13, 1.13, -2.625, .66, .008, .01); for (const [y, h] of [[1.2, .4], [.6, .4]]) B.box('metal', '#aaa', 3.86, y, -2.6, .02, h, .03); B.quad('print', '#fff', [4.12, 1.3, -2.622], [.2, 0, 0], [0, .24, 0], .3, { fit: cell(1, 1) }); B.quad('print', '#fff', [4.0, .82, -2.622], [.17, 0, 0], [0, .17, 0], .3, { fit: cell(0, 1) });
  // 食卓。下にもぐれる高さ
  B.at(2.25, 0, -.35, 0, () => {
    B.box('wood', OAK, 0, .665, 0, 1.5, .035, .86, { r: .012, step: .1 }); B.box('wood', OAK2, 0, .59, 0, 1.3, .075, .66, { r: .005 }); for (const x of [-.66, .66]) for (const z of [-.35, .35]){ B.box('wood', OAK2, x, 0, z, .062, .66, .062, { r: .01, step: .15 }); B.solid(x, z, .08, .08); }
    B.cyl('plain', '#f3efe6', .42, .705, -.14, .12, .13, .02); B.lathe('plain', '#6d92a5', .1, .705, -.2, [[0, 0], [.04, 0], [.075, .045], [.078, .046], [.04, .008], [0, .008]], { seg: 20 }); for (let i = 0; i < 4; i++) B.sph('plain', ['#d8433a', '#e9a13b', '#c93b36', '#8fae4a'][i], .1 + Math.cos(i*1.6)*.035, .75, -.2 + Math.sin(i*1.6)*.03, .032, .03, .032);
    for (const [x, z, r] of [[-.4, -.62, 0], [.42, -.62, 0], [.46, .66, Math.PI], [1.02, 0, -Math.PI/2]]) B.at(x, 0, z, r, () => { B.box('wood', OAK, 0, .4, 0, .42, .03, .4, { r: .012, step: .14 }); B.box('cloth', '#d9775a', 0, .428, .01, .38, .03, .36, { r: .014, step: .14 }); for (const a of [-.18, .18]) for (const b of [-.17, .17]) B.box('wood', OAK2, a, 0, b, .035, b < 0 ? .84 : .41, .035, { r: .008, step: .2 }); for (const y of [.55, .74]) B.box('wood', OAK, 0, y, -.175, .36, .08, .02, { r: .006 }); B.solid(0, 0, .42, .4, .43); });
    B.lathe('lamp', '#ffdfae', 0, 1.45, 0, [[0, 0], [.13, 0], [.13, .004]], { seg: 24 }); B.lathe('cloth', '#e6d3a8', 0, 1.42, 0, [[.23, 0], [.235, .004], [.09, .22], [.03, .235]], { seg: 28 }); B.rod('plain', '#333', [0, 1.65, 0], [0, 2.42, 0], .005); });
  B.low.push({ x0: 1.5, x1: 3.0, z0: -.78, z1: .08, h: .5 });
  // 本だなとおもちゃ箱（東の壁）
  B.at(4.3, 0, 1.55, -Math.PI/2, () => {
    for (const x of [-.6, 0, .6]) B.box('wood', OAK, x, 0, 0, .025, 1.0, .32, { step: .12 }); for (const y of [.02, .34, .66, .985]) B.box('wood', OAK, 0, y, 0, 1.22, .024, .32, { step: .12 }); B.quad('wood', '#d8b384', [-.6, 0, -.14], [1.2, 0, 0], [0, 1, 0], .12); B.solid(0, 0, 1.25, .34);
    const R = B.rnd, pal = ['#c94f42', '#e2a73e', '#4f7f8f', '#7c9a5e', '#e9dfc9', '#8a5a78', '#df8a5c', '#3f5570']; for (const [y, x0, x1] of [[.364, -.57, -.03], [.684, -.57, -.05], [.684, .05, .5], [.044, .05, .4]]){ let x = x0; while (x < x1){ const w = .012 + R()*.03, h = .18 + R()*.09; B.box('plain', pal[R()*8|0], x + w/2, y, .02 + R()*.03, w*.94, h, .19, { r: .002, step: 1 }); x += w; } }
    B.box('cloth', '#d9c39a', -.3, .045, .02, .46, .24, .27, { r: .03, step: .1 }); B.sph('cloth', '#b98a5a', .3, .45, .03, .085, .1, .075, { seg: 12 }); B.sph('cloth', '#b98a5a', .3, .57, .04, .07, .065, .065, { seg: 12 }); for (const s of [-1, 1]){ B.sph('cloth', '#b98a5a', .3+s*.05, .625, .03, .025, .025, .015); B.sph('plain', '#221', .3+s*.025, .58, .1, .008); }
    B.cyl('plain', '#d9d2c2', .35, 1.01, 0, .06, .075, .12); B.clump('#6fa05a', .35, 1.24, 0, .16, .16, .14, 46, { size: .06 }); B.quad('print', '#fff', [-.45, 1.01, .02], [.22, 0, 0], [0, .16, -.05], .3, { fit: cell(2, 1) }); });
  // 観葉植物
  B.cyl('plain', '#e6ddcd', .85, 0, 3.12, .14, .18, .3, { seg: 20, step: .1 }); B.cyl('bark', '#4c3a2c', .85, .285, 3.12, .165, .165, .01); B.solid(.85, 3.12, .36, .36); for (let i = 0; i < 9; i++){ const a = i*2.4, l = .3 + (i%3)*.15; B.tube('plain', '#5d7a43', [[.85, .29, 3.12], [.85 + Math.cos(a)*l*.3, .6 + i*.05, 3.12 + Math.sin(a)*l*.25], [.85 + Math.cos(a)*l*.8, .8 + i*.07, 3.12 + Math.sin(a)*l*.6]], .007, { seg: 5 }); B.clump('#4f8a4c', .85 + Math.cos(a)*l*.85, .82 + i*.07, 3.12 + Math.sin(a)*l*.6, .13, .06, .12, 7, { size: .13 }); }
  // 犬のベッド
  B.lathe('cloth', '#8d7a68', 3.75, 0, 2.75, [[.5, 0], [.53, .05], [.5, .14], [.42, .15], [.37, .08], [.3, .06], [0, .06]], { seg: 30, sz: .86 });
  // 積み木・ボール・絵本
  const tb = ['#d8513f', '#e8b23c', '#4d8f9c', '#7da65a'];
  for (const [x, z, r, y, c] of [[-1.55, -.75, .3, 0, 0], [-1.4, -.62, .9, 0, 1], [-1.48, -.7, .1, .062, 2], [-1.2, -.85, .5, 0, 3], [-1.75, -.5, 1.2, 0, 2]]) B.at(x, y, z, r, () => B.box('wood', tb[c], 0, 0, 0, .062, .062, .062, { r: .006, step: 1 })); B.at(-1.02, 0, -.6, .6, () => B.tilt(0, .03, 0, 0, 0, Math.PI/2, () => B.cyl('wood', tb[1], 0, -.05, 0, .03, .03, .1, { seg: 14 })));
  B.sph('plain', c => c.y > .17 ? '#e05a45' : c.y > .1 ? '#fbf4e6' : '#4a8fa8', .9, .13, 2.2, .13, .13, .13, { seg: 24, row: 18 }); B.solid(.9, 2.2, .2, .2, .2);
  B.at(-3.0, .018, -.72, .4, () => { B.box('plain', '#fff', -.1, 0, 0, .2, .006, .26); B.box('plain', '#fff', .1, 0, 0, .2, .006, .26); B.quad('print', '#fff', [-.2, .008, .13], [.4, 0, 0], [0, 0, -.26], .3, { fit: cell(2, 1) }); });
  // 小さな台（ティッシュ箱がのる）
  B.at(-1.5, 0, 1.9, 0, () => { B.cyl('wood', OAK, 0, .3, 0, .27, .27, .03, { seg: 28 }); for (let i = 0; i < 3; i++){ const a = i*2.09; B.rod('wood', OAK2, [Math.cos(a)*.2, 0, Math.sin(a)*.2], [Math.cos(a)*.12, .31, Math.sin(a)*.12], .014); } B.solid(0, 0, .46, .46, .33); });
}
export function prints(g, s){ // 絵や時計
  const P = (c, r, f) => { g.save(); g.translate(c*s, r*s); g.beginPath(); g.rect(0, 0, s, s); g.clip(); f(); g.restore(); };
  g.fillStyle = '#fff'; g.fillRect(0, 0, 4*s, 4*s);
  P(0,0, () => { g.fillStyle = '#f2ead9'; g.fillRect(0,0,s,s); g.fillStyle = '#d9774f'; g.beginPath(); g.arc(s*.62,s*.34,s*.17,0,7); g.fill(); for (const [y,c] of [[.55,'#8fb0a0'],[.68,'#5d8a86'],[.82,'#2f5a63']]){ g.fillStyle = c; g.beginPath(); g.moveTo(0,s*y); for (let x=0;x<=s;x+=8) g.lineTo(x, s*y+Math.sin(x/s*5+y*9)*s*.05); g.lineTo(s,s); g.lineTo(0,s); g.fill(); } });
  P(1,0, () => { g.fillStyle = '#e8b45a'; g.fillRect(0,0,s,s); g.fillStyle = '#fbf3df'; g.beginPath(); g.ellipse(s*.5,s*.56,s*.24,s*.28,0,0,7); g.fill(); g.fillStyle = '#c24d3e'; g.fillRect(s*.44,s*.2,s*.12,s*.12); });
  P(2,0, () => { g.fillStyle = '#fdfbf4'; g.fillRect(0,0,s,s); const c = ['#e0533f','#3f86b5','#e9b83a','#5b9c57']; g.lineWidth = 7; g.lineCap = 'round'; for (let i=0;i<4;i++){ g.strokeStyle = c[i]; g.beginPath(); for (let k=0;k<30;k++) g.lineTo(s*(.5+.33*Math.sin(k*.9+i)*Math.cos(k*.31)), s*(.5+.33*Math.cos(k*.7+i*2))); g.stroke(); } });
  P(3,0, () => { g.fillStyle = '#fbf8ef'; g.beginPath(); g.arc(s/2,s/2,s*.48,0,7); g.fill(); g.fillStyle = '#3a332c'; for (let i=0;i<12;i++){ const a=i*Math.PI/6; g.beginPath(); g.arc(s/2+Math.sin(a)*s*.39, s/2-Math.cos(a)*s*.39, i%3?4:8, 0, 7); g.fill(); } g.strokeStyle = '#3a332c'; g.lineCap='round'; g.lineWidth = 10; g.beginPath(); g.moveTo(s/2,s/2); g.lineTo(s*.35,s*.36); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(s/2,s/2); g.lineTo(s*.68,s*.2); g.stroke(); });
  P(0,1, () => { g.fillStyle = '#fbe38a'; g.fillRect(0,0,s,s); g.fillStyle='#554'; g.font = `700 ${s*.16}px sans-serif`; g.textAlign='center'; g.fillText('牛乳',s/2,s*.4); g.fillText('たまご',s/2,s*.65); });
  P(1,1, () => { g.fillStyle = '#fff'; g.fillRect(0,0,s,s); g.fillStyle = '#c9513f'; g.fillRect(0,0,s,s*.2); g.strokeStyle = '#bbb'; g.lineWidth = 2; for (let i=1;i<7;i++){ g.beginPath(); g.moveTo(i*s/7,s*.2); g.lineTo(i*s/7,s); g.stroke(); } for (let i=1;i<5;i++){ g.beginPath(); g.moveTo(0,s*.2+i*s*.16); g.lineTo(s,s*.2+i*s*.16); g.stroke(); } });
  P(2,1, () => { g.fillStyle = '#bfe0e6'; g.fillRect(0,0,s,s); g.fillStyle = '#8dbb62'; g.fillRect(0,s*.7,s,s*.3); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s*.27,s*.62,s*.14,s*.1,0,0,7); g.fill(); g.beginPath(); g.arc(s*.4,s*.52,s*.06,0,7); g.fill(); g.fillStyle = '#e2664b'; g.beginPath(); g.arc(s*.74,s*.4,s*.12,0,7); g.fill(); g.fillStyle='rgba(0,0,0,.15)'; g.fillRect(s*.495,0,s*.01,s); });
}
