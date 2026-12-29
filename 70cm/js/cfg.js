// ちびっこ目線：調整する数字は ここに まとめる
export const VERSION='2026-12-29b';
// 年齢ごとの 体。baby=1歳半ごろ、kid=6〜7歳
export const AGE={
  baby:{id:'baby',name:'1{歳半|さいはん}',height:.80,eye:.70,radius:.15,reach:.47,hand:1,up:.98,  // up=背のびして手がとどく高さ
        speed:.95,run:0,back:.4,accel:3.2,turn:1.25,drift:.16,step:.24,climb:.52,climbT:1.7,
        fall:{first:9,min:26,max:44,need:.62},fov:62},
  kid:{id:'kid',name:'6〜7{歳|さい}',height:1.20,eye:1.08,radius:.17,reach:.66,hand:1.24,up:1.48,
        speed:1.35,run:2.9,back:.8,accel:6.5,turn:1.75,drift:.03,step:.42,climb:.85,climbT:.8,
        fall:{first:30,min:24,max:50,need:2.3},fov:64}};
export const CFG={
  age:AGE.baby,child:{height:.80,eye:.70,eyeAdult:1.55,radius:.15},   // 身長・目の高さ（m）。年齢で入れかわる
  walk:{speed:.95,run:0,back:.4,accel:3.2,turn:1.25,turnAccel:5,drift:.16,step:.24}, // m/秒、ラジアン/秒、ふらつき、歩はば
  fall:{first:9,min:26,max:44,need:.62,down:.5,stay:.9,up:1.5}, // ころぶ間隔（歩いた秒）
  heart:{turn:.95,speed:.82,resist:.16,cool:6.5,idle:9,look:1.25}, // 心が動いて かってに歩くとき
  bob:{y:.007,roll:.004,calm:0},                                 // 画面のゆれ（酔わないように ごく小さく）
  view:{fov:62,vig:.55},
  gfx:{maxPR:2,shadow:2048},
};
export function setAge(k){const a=CFG.age=AGE[k];Object.assign(CFG.child,{height:a.height,eye:a.eye,radius:a.radius});Object.assign(CFG.walk,{speed:a.speed,run:a.run,back:a.back,accel:a.accel,turn:a.turn,drift:a.drift,step:a.step});Object.assign(CFG.fall,a.fall);CFG.view.fov=a.fov;CFG.heart.speed=a.run?1.3:.82;CFG.heart.turn=a.run?1.02:.95;return a}
export const kid=()=>CFG.age.id==='kid';
export const rnd=(s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296});
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const angd=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
