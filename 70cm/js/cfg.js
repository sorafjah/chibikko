// ちびっこ目線：調整する数字は ここに まとめる
export const VERSION='2026-12-29a';
export const CFG={
  child:{height:.80,eye:.70,eyeAdult:1.55,radius:.15},          // 身長80cm・目の高さ70cm（1歳半ごろ）／おとな155cm
  walk:{speed:.95,back:.4,accel:3.2,turn:1.25,turnAccel:5,      // m/秒、ラジアン/秒
        drift:.16,                                               // まっすぐ歩けない ふらつき
        step:.24},                                               // 歩はば
  fall:{first:9,min:26,max:44,need:.62,down:.5,stay:.9,up:1.5}, // ころぶ間隔（歩いた秒）
  heart:{turn:.95,speed:.82,resist:.16,cool:4.5,idle:9,look:1.25}, // 心が動いて かってに歩くとき
  bob:{y:.007,roll:.004,calm:0},                                 // 画面のゆれ（酔わないように ごく小さく）
  view:{fov:62,vig:.55},
  gfx:{maxPR:2,shadow:2048},
};
export const rnd=(s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296});
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const angd=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
