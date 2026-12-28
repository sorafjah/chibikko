// はる（1歳2か月）。歩き・ふらつき・ころぶ・勝手に動く、をまとめる
import * as T from '../vendor/three.js';
import { babyHand, wrap } from './people.js';
import { mat } from './mats.js';
const lerp = T.MathUtils.lerp, cl = T.MathUtils.clamp, ex = (k, dt) => 1-Math.exp(-k*dt);
export const EYE = .68;
const HP = { // 手の位置 [x,y,z, rx,ry,rz, にぎり]（右手。左手は左右反転）
  walk: [.178, -.13, -.24, .55, .1, .25, .25], rest: [.2, -.2, -.23, .3, 0, .2, .3], reach: [.05, -.085, -.33, .62, .34, .12, .08], both: [.085, -.1, -.33, .62, .12, .1, .15], up: [.17, -.045, -.27, .75, -.1, .12, 0], floor: [.13, -.15, -.31, .3, .1, 0, 0], mouth: [.03, -.1, -.13, .9, .4, .4, .9], hide: [.135, -.075, -.2, 1.0, .35, .3, .15], flail: [.23, -.03, -.25, .7, .2, .6, 0], cling: [.12, -.085, -.25, .6, .15, .15, .65], off: [.25, -.45, -.2, .3, 0, 0, .3]
};
export class Player {
  constructor(view, snd){ this.v = view; this.s = snd; this.x = this.z = 0; this.yaw = 0; this.pitch = 0; this.eye = EYE; this.eyeT = EYE; this.spd = 0; this.ph = 0; this.mode = 'free'; this.path = null; this.lookT = null; this.sway = .5; this.wob = 0; this.t = 0; this.gy = 0; this.pose = 'walk'; this.poseR = null; this.offR = [0, 0, 0]; this.cam = new T.Vector3(); this.yv = 0; this.lsp = 1.5; this.lkx = 0; this.fallCd = 14; this.dist = 0; this.roll = 0; this.adult = null; this.stepsSince = 0; this.hardFloor = false;
    this.hr = babyHand(1); this.hl = babyHand(-1); for (const h of [this.hr, this.hl]){ view.cam.add(h.root); h.cur = [...HP.off]; h.root.scale.setScalar(.92); h.mat.userData.probe.value = this.hr.mat.userData.probe.value; h.mat.userData.u.uFx.value = .25; h.mat.userData.u.uP.value = this.hr.mat.userData.probe.value; }
    this.shoe = [-1, 1].map(s => { const g = new T.Group(), a = new T.Mesh(new T.SphereGeometry(1, 16, 10).scale(.032, .026, .062), mat({ vc: false, color: '#e2604a', probe: this.hr.mat.userData.probe })), b = new T.Mesh(new T.SphereGeometry(1, 16, 8).scale(.034, .011, .065), mat({ vc: false, color: '#fbf6ea', probe: this.hr.mat.userData.probe })); a.position.y = .03; b.position.y = .01; g.add(a, b); view.scene.add(g); return g; }); }
  put(x, z, yaw){ this.x = x; this.z = z; this.yaw = yaw; this.pitch = -.04; this.path = null; this.lookT = null; this.spd = 0; this.eye = this.eyeT = EYE; this.mode = 'free'; }
  goto(path, sp = .85){ this.path = path; this.psp = sp; return () => !this.path; }
  lookAt(x, y, z, sp = 1.5){ this.lookT = [x, y, z]; this.lsp = sp; }
  handsTo(p, r = null){ this.pose = p; this.poseR = r; }
  aimErr(){ if (!this.lookT) return 0; const [yw, pt] = this.want(); return Math.abs(wrap(yw-this.yaw)) + Math.abs(pt-this.pitch); }
  want(){ const [x, y, z] = typeof this.lookT === 'function' ? this.lookT() : this.lookT, dx = x-this.x, dz = z-this.z; return [Math.atan2(-dx, -dz), cl(Math.atan2(y-(this.gy+this.eye), Math.hypot(dx, dz)), -1.2, 1.1)]; }
  update(dt, inp){
    this.t += dt; const Y0 = this.yaw, P0 = this.pitch, N = this.nav, auto = this.mode !== 'free'; let turn = 0, go = 0, sx = inp.x, sy = inp.y;
    if (!auto){ // 左のコントローラー：前後に歩き、左右でからだの向きが変わる
      const m = Math.hypot(sx, sy); if (m > .08){ go = sy > 0 ? sy*.95 : sy*.4; if (Math.abs(sx) > .1) turn = -sx*Math.abs(sx)*1.35 - sx*.25; if (sy > -.2 && Math.abs(sx) > .5) go = Math.max(go, .28); this.idle = 0; } else this.idle = (this.idle || 0) + dt; turn += Math.sin(this.t*.9)*.06*Math.min(1, this.spd*2)*this.sway; // まっすぐ歩けない
      this.yaw += inp.lx; this.pitch = cl(this.pitch + inp.ly, -1.2, 1.0); if (inp.lx || inp.ly) this.lookHold = 1.2; this.lookHold = Math.max(0, (this.lookHold || 0)-dt); if (!this.lookHold && m > .2) this.pitch = lerp(this.pitch, -.05, ex(.9, dt)); }
    this.yv = lerp(this.yv, turn, ex(6, dt)); this.yaw += this.yv*dt; let mvx = 0, mvz = 0;
    if (this.path && this.path.length){ const [px, pz] = this.path[0], dx = px-this.x, dz = pz-this.z, d = Math.hypot(dx, dz); if (d < (this.path.length > 1 ? .12 : .05)){ this.path.shift(); if (!this.path.length) this.path = null; } else { this.spd = lerp(this.spd, Math.min(this.psp, d*2.6+.12), ex(5, dt)); const s = Math.min(d, this.spd*dt); mvx = dx/d*s; mvz = dz/d*s; if (!this.lookT || this.lookMove){ const w = wrap(Math.atan2(-dx, -dz)-this.yaw); this.yaw += cl(w, -1.6*dt, 1.6*dt); } } }
    else { this.spd = lerp(this.spd, go, ex(go ? 4 : 8, dt)); if (Math.abs(this.spd) > .004){ mvx = -Math.sin(this.yaw)*this.spd*dt; mvz = -Math.cos(this.yaw)*this.spd*dt; } }
    const ox = this.x, oz = this.z; this.x += mvx; this.z += mvz; if (N && !this.ghost){ if (!this.path) this.bump = N.slide(this); } const mv = Math.hypot(this.x-ox, this.z-oz); if (!this.path && dt > 0) this.spd = Math.min(Math.abs(this.spd), mv/dt + .25)*Math.sign(this.spd || 1); this.dist += mv;
    if (this.lookT){ const [yw, pt] = this.want(), f = this.lsp; this.lv = lerp(this.lv || 0, 1, ex(3, dt)); const ey = wrap(yw-this.yaw), ep = pt-this.pitch; this.yaw += cl(ey*3.2, -f, f)*dt*this.lv; this.pitch += cl(ep*3.2, -f*.8, f*.8)*dt*this.lv; } else this.lv = 0;
    // 酔いにくくする：勝手に向きが変わるときの速さと、動きだし・止まりぎわをゆるやかに
    if (auto && dt > 0){ const L = this.sway ? 1.55 : 1.2, lim = (v, o, m) => cl(cl(v, o - 7*dt, o + 7*dt), -m, m); this.ay = lim((this.yaw-Y0)/dt, this.ay || 0, L); this.ap = lim((this.pitch-P0)/dt, this.ap || 0, L*.8); this.yaw = Y0 + this.ay*dt; this.pitch = P0 + this.ap*dt; } else this.ay = this.ap = 0;
    // 歩みとゆれ
    const v = Math.abs(this.spd), old = this.ph; this.ph += v*dt/.3*Math.PI; if (v > .08 && mv > 0 && Math.floor(old/Math.PI) !== Math.floor(this.ph/Math.PI)) this.s.play('pat', { v: .55, hard: this.hardFloor });
    const w = Math.min(1, v/.5), K = this.sway, s = Math.sin(this.ph), c = Math.cos(this.ph*2), low = N ? N.lowAt(this.x, this.z) : 0; this.eye = lerp(this.eye, low && this.mode === 'free' ? Math.min(low, this.eyeT) : this.eyeT, ex(this.eyeK || 3.6, dt)); this.gy = lerp(this.gy, this.ground ? this.ground(this.x, this.z) : 0, ex(9, dt)); this.roll = lerp(this.roll, (this.rollT || 0) + s*.011*w*K, ex(9, dt));
    const cam = this.v.cam, side = s*.012*w*K, up = -c*.006*w*K + Math.sin(this.t*1.6)*.0015*K; this.cam.set(this.x + Math.cos(this.yaw)*side, this.gy + this.eye + up, this.z - Math.sin(this.yaw)*side); if (!this.adult){ cam.position.copy(this.cam); cam.rotation.set(this.pitch, this.yaw, this.roll); }
    // 手。歩くときは両手を上げてバランスをとる
    for (const [h, m] of [[this.hr, 1], [this.hl, -1]]){ const R = m > 0 && this.poseR, q = HP[this.adult ? 'off' : R || this.pose] || HP.walk, asp = Math.min(1, cam.aspect/1.35), px = Math.max(.42, asp), off = m > 0 ? this.offR : [0, 0, 0], wk = !R && this.pose === 'walk', wb = this.wob; const t = [q[0]*px*m + (wk ? s*.007*w : 0) + off[0], q[1] - (wk ? (1-w)*.045 : 0) + (wk ? Math.sin(this.ph+(m > 0 ? 0 : Math.PI))*.009*w + wb*.08 : 0) + off[1], q[2]*(1+(1-asp)*.42) + off[2], q[3] + (wk ? s*m*.05*w + wb*.3 : 0), q[4]*m, -q[5]*m - (wk ? wb*.5*m : 0), q[6]]; const f = ex(this.handK || 8, dt); for (let i = 0; i < 7; i++) h.cur[i] = lerp(h.cur[i], t[i], f); h.root.position.set(h.cur[0], h.cur[1], h.cur[2]); h.root.rotation.set(h.cur[3], h.cur[4], h.cur[5]); h.grip(h.cur[6]); h.root.visible = !this.adult; }
    this.shoe.forEach((g, i) => { const m = i ? 1 : -1, st = Math.sin(this.ph + (i ? 0 : Math.PI))*.07*w, cy = Math.cos(this.yaw), sy2 = Math.sin(this.yaw), f = st + .015 + (this.eye < .45 ? .13 : 0); g.position.set(this.x + cy*m*.05 - sy2*f, this.gy + Math.max(0, Math.cos(this.ph + (i ? 0 : Math.PI)))*.025*w, this.z - sy2*m*.05 - cy*f); g.rotation.set(0, this.yaw + Math.PI - m*.22, 0); g.visible = !this.adult && !this.carried && this.eye > .27; });
    { const k = this.v.sunAt?.(this.x, this.gy+this.eye-.1, this.z) ?? 0; this.sunK = lerp(this.sunK ?? k, k, ex(6, dt)); this.hr.mat.userData.u.uDir.value = this.hl.mat.userData.u.uDir.value = this.sunK*.7; }
    this.v.probeAt?.(this.x, this.z, this.hr.mat.userData.probe.value);
    // ふらつき：全力で歩きつづける・急に曲がると、よろける
    if (this.mode === 'free'){ this.fallCd -= dt; const risk = (v > .7 ? (this.first ? .5 : .24) : -.3) + (v > .5 ? Math.abs(this.yv)*.24 : 0); this.wob = cl(this.wob + (this.fallCd < 0 ? risk : -.4)*dt, 0, 1); } else this.wob = Math.max(0, this.wob-dt*2);
  }
}
