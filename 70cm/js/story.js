// 出来事の進行：近くの物に 心が動く → かってに歩く → 出来事 → ふり返り
import * as T from 'three';
import {CFG,kid,clamp,damp,ease,lerp,angd} from './cfg.js?v=20261229b';
import {G} from './gfx.js?v=20261229b';
import {A} from './audio.js?v=20261229b';
import {TX} from './texts.js?v=20261229b';
const v=new T.Vector3(),w=new T.Vector3();
export class Story{
  // S: 場所（home/street/mall が返す物）
  constructor(S,child,ui,cam,shoot){Object.assign(this,{S,c:child,ui,cam,shoot});this.done=[];this.co=null;this.cool=0;this.idle=0;this.heartK=0;this.heart=null;this.tick=[];this.t=0;this.photos={};this.first=true;this.sat=1;this.satTo=1;this.vig=CFG.view.vig;this.vigTo=this.vig;this.tin=[1,.8,.5,0];this.tinTo=0;this.busy=false;this.over=false;this.resist=0;this.fell=0;
    child.onDrop=h=>{this.dropped=1};child.onFall=k=>{if(this.co&&!this.dropped)return;this.fell++;S.onFall&&S.onFall(this,k);this.ui.think(this.dropped?'おちた！':['いたっ…？','あれ…？','ころん！'][(this.fell-1)%3],1.9);this.dropped=0;if(this.fell===1&&!kid())this.later(1.1,()=>this.ui.note('{歩|ある}きはじめの{子|こ}は、よくころびます。{泣|な}く{前|まえ}に、{大人|おとな}の{顔|かお}を{見|み}ることもあります。',6))}}
  later(s,f){this.tick.push({s,f})}
  every(f){this.tick.push({f,e:1});return()=>{const i=this.tick.findIndex(x=>x.f===f);if(i>=0)this.tick.splice(i,1)}}
  // 「さわる」ボタンを 台本の中で まつ。おさなくても、しばらくすると 体が先に動く
  *press(label,max=4.5){this.want=1;this.ui.act(label,1);let t=0;while(this.want&&t<max){yield;t+=this.dt}const hit=!this.want;this.want=0;this.ui.act('さわる',0);return hit}
  // だれも 助けに来ない時間：色がうすれ、心ぞうの音と なき声だけ
  *alone(s,words=[],o={}){this.scare(o.k??.9);this.c.gaze=o.gaze||null;A.absorb(.5);let hb=0,i=0,t=0;while(t<s){if(words[i]&&t>i*(s/words.length))this.think(words[i++],s/words.length);hb-=this.dt;if(hb<0){hb=.85;A.heart(.8)}if(o.cry&&!this._cr){this._cr=1;A.cry()}yield;t+=this.dt}this._cr=0;A.absorb(0)}
  flash(c,k=.8,down=0){const u=G.uTin.value;u.x=c[0];u.y=c[1];u.z=c[2];u.w=k;this.tinTo=down}
  // 画面を 暗くして、ことばだけを 出す（けがの場面は 見せない）
  *black(text,s=3.4,fast=22){let k=G.uDim.value;while(k>.01){k=damp(k,0,fast,this.dt);G.uDim.value=k;yield}G.uDim.value=0;this.ui.black(text);yield* this.wait(s);this.ui.black(null)}
  *light(s=1){let t=0;while(t<s){t+=this.dt;G.uDim.value=ease(t/s);yield}G.uDim.value=1}
  // 自由に歩いているとき、いま ボタンで できること
  scan(){const c=this.c;this.near=null;if(this.co||this.over||c.mode!=='free')return;let b=null,bd=9;const f=(x,z,r,ang)=>{const dx=x-c.pos.x,dz=z-c.pos.z,d=Math.hypot(dx,dz);return d<r&&(d<.25||Math.abs(angd(c.dir,Math.atan2(-dx,-dz)))<ang)?d:9};
    for(const e of this.S.events)if(e.act&&!e.used&&!(e.when&&!e.when(this))){const p=e.at(w),d=f(p.x,p.z,e.ar||1.1,1)-.3;if(d<8&&d<bd){bd=d;b={label:e.act,ev:e}}}
    for(const e of this.S.acts||[]){if(e.off||e.if&&!e.if(this))continue;const p=typeof e.at==='function'?e.at(w):e.at,d=f(p.x,p.z,e.r||.75,.9);if(d<bd){bd=d;b={label:e.label,act:e}}}
    if(!b)for(const p of c.plat){if(p.off||p===c.on)continue;const h=p.y-c.y;if(h<.09||h>CFG.age.climb)continue;const x=clamp(c.pos.x,p.x0,p.x1),z=clamp(c.pos.z,p.z0,p.z1),d=f(x,z,.42,1);if(d<bd){bd=d;b={label:'のぼる',plat:p}}}
    this.near=b}
  touch(){const c=this.c;if(this.want){this.want=0;return}if(this.co||c.mode!=='free'||c.fall||this.th>0)return;const n=this.near;this.th=.9;
    if(n?.ev){n.ev.used=true;this.idle=0;this.co=n.ev.run(this);return}if(n?.plat){c.climb(n.plat);this.think('よいしょ…',1.6);A.nz({f:700,q:.6,d:.4,a:.1,v:.1});return}
    if(n?.act){const e=n.act,p=(typeof e.at==='function'?e.at(new T.Vector3()):e.at).clone();c.grab.R=p;this.later(.75,()=>{if(!this.co)c.grab.R=null});this.later(.22,()=>{const q=e.run(this);if(q&&q.next&&!this.co)this.co=q});return}
    this.feel()}
  // なんでも さわってみる：手のとどく所の 材料を しらべて、手ざわりを ことばにする
  feel(){const c=this.c,cam=this.cam,R=this.ray||(this.ray=new T.Raycaster()),o=cam.position,reach=CFG.age.reach+.12;
    for(const p of this.S.people||[]){if(!p.root.visible)continue;const dx=p.x-c.pos.x,dz=p.z-c.pos.z,d=Math.hypot(dx,dz);if(d<.72&&Math.abs(angd(c.dir,Math.atan2(-dx,-dz)))<.9){const q=new T.Vector3(p.x-dx/d*.12,Math.min(o.y-.1,.85),p.z-dz/d*.12);c.grab.R=q;this.later(1,()=>c.grab.R=null);this.think(kid()?'ねえねえ':'ぎゅっ');A.feel('fabric');p.look=()=>cam.position;this.later(2.5,()=>{if(!this.co)p.look=null});return}}
    let best=null;const base=c.lp;for(const dp of[0,-.35,-.7,.45,.85]){const a=c.dir,b=clamp(base+dp,-1.3,1.3);v.set(-Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b));R.set(o,v);R.near=0;R.far=reach*(b<-.3?1.25:1);const h=R.intersectObjects([...this.S.S.meshes,...(this.S.solids||[])],true)[0];if(h&&(!best||h.distance<best.distance-.1))best=h}
    if(!best){v.set(-Math.sin(c.dir),.25,-Math.cos(c.dir)).multiplyScalar(.6).add(o);c.grab.R=v.clone();this.later(.7,()=>c.grab.R=null);this.think('…とどかない',1.2);return}
    const m=best.object.material.name;c.grab.R=best.point.clone();this.later(.95,()=>c.grab.R=null);A.feel(m);this.think(TX.feel[m]||'なんだろう',1.6);this.touched=(this.touched||0)+1}
  // ---- 台本で使う ことば
  *wait(s){let t=0;while(t<s){yield;t+=this.dt}}
  *until(f,max=12){let t=0;while(!f()&&t<max){yield;t+=this.dt}}
  *ramp(s,f){let t=0;while(t<s){yield;t+=this.dt;f(ease(t/s))}f(1)}
  say(id,p,o){A.say(id,p,o);const c=TX.voice[id];const t=c&&(kid()&&c[2]||c[1]);if(t)this.ui.cap(c[0],t,o?.s)}
  think(t,s=2.6){this.ui.think(t,s)}
  // 心が動く：まわりが うすれ、ひとつの物だけが見える
  *notice(at,text,o={}){const c=this.c;this.heart={at,r:o.r||.26};A.notice();A.absorb(.75);this.ui.heart(o.icon||'heart',o.label||'きになる！');this.think(text,3.2);c.mode='hold';c.gaze=at;c.hands(o.hand||'reach');
    if(this.first){this.first=false;this.ui.note(kid()?'{故障|こしょう}ではありません。6〜7{歳|さい}でも、{夢中|むちゅう}になると、{考|かんが}えるより{先|さき}に{体|からだ}が{動|うご}きます。':'{故障|こしょう}ではありません。{思|おも}いどおりに{動|うご}けないのは、{子|こ}どもの{心|こころ}がこれでいっぱいだからです。',6.5)}
    yield* this.wait(o.pause??1.0)}
  *go(at,stop=.45,o={}){const c=this.c,p=typeof at==='function'?at():at;c.rush=o.rush||1;c.goTo(this.S.nav,p.x,p.z,stop);c.gaze=o.gaze||at;yield* this.until(()=>c.mode!=='path',o.max||14);c.mode='hold';c.rush=1}
  // 大人の声などで はっと われに返る
  wake(){this.heart=null;A.absorb(0);this.ui.heart(null)}
  // たのしい！ まわりが明るくなる
  joy(){this.heart=null;{const u=G.uTin.value;u.x=1;u.y=.8;u.z=.5}this.satTo=1.16;this.vigTo=.25;this.tinTo=.10;this.ui.heart('joy','たのしい！')}
  // こわくて あとずさり
  back(p,d=.45,s=.8){const c=this.c,x=c.pos.x-p.x,z=c.pos.z-p.z,l=Math.hypot(x,z)||1;c.slide=[x/l*d/s,z/l*d/s,s]}
  calm(){this.heart=null;A.absorb(0);this.ui.heart(null);this.c.gaze=null;this.c.hands('idle');this.satTo=1;this.tinTo=0;this.vigTo=CFG.view.vig}
  free(){this.calm();const c=this.c;c.mode='free';c.squat=1;c.alt=null;c.shake=0;c.ghost=0;c.quick=1;c.lean=0;G.uDim.value=1;this.ui.black(null)}
  scare(k=1){this.satTo=1-.75*k;this.vigTo=.55+.42*k;this.ui.heart('fear','こわい！');A.absorb(0);this.heart=null}
  snap(id,ad){this.photos[id]=this.shoot(ad)}
  *reflect(id){this.done.push(id);this.ui.count(this.done.length,this.S.events.length);yield* this.wait(.5);let ok=false;this.busy=true;this.ui.card(id,this.photos[id],()=>{ok=true;this.busy=false});while(!ok)yield;this.free();this.cool=0;this.idle=0}
  // ---- 毎回
  update(dt,inp){this.dt=dt;this.t+=dt;const c=this.c;this.th=Math.max(0,(this.th||0)-dt);for(const x of[...this.tick]){const i=this.tick.indexOf(x);if(i<0)continue;if(x.e)x.f(dt,this.t);else if((x.s-=dt)<0){this.tick.splice(i,1);x.f()}}
    this.scan();if(!this.want)this.ui.act(this.near?.label||'さわる',this.near?1:0);if(this.co){const m=Math.hypot(inp.x,inp.y);if(this.heart&&m>.35){this.resist+=dt;if(this.resist>.7){this.resist=-2.2;this.ui.resist(this.heart&&'まって！ いま これ みてるの')}}
      if(this.co.next().done){this.co=null}}
    else if(!this.over&&c.mode==='free'&&!c.fall&&!c.on){this.cool+=dt;if(this.done.length>=this.S.events.length){this.over=true;this.co=this.end()}else if(this.cool>CFG.heart.cool&&(c.used>(this.done.length?1.2:3.5)||this.cool>12)){this.idle+=dt;const e=this.pick();if(e){this.co=e.run(this);e.used=true;this.idle=0}}}
    // 画面の調子
    this.heartK=damp(this.heartK,this.heart?1:0,3,dt);if(this.heart){const p=typeof this.heart.at==='function'?this.heart.at():this.heart.at;v.copy(p).project(this.cam);if(v.z<1){const f=G.uFoc.value,k=1-Math.exp(-7*dt);f.x+=(clamp(v.x*.5+.5,.1,.9)-f.x)*k;f.y+=(clamp(v.y*.5+.5,.15,.85)-f.y)*k;f.z+=(this.heart.r-f.z)*k}}
    G.uFocK.value=this.heartK;this.sat=damp(this.sat,this.satTo,3,dt);G.uSat.value=this.sat;this.vig=damp(this.vig,this.vigTo,3,dt);G.uVig.value=this.vig;G.uTin.value.w=damp(G.uTin.value.w,this.tinTo,4,dt)}
  pick(){const c=this.c;let b=null,bd=1e9;const far=this.idle>CFG.heart.idle;for(const e of this.S.events){if(e.used||e.wait||e.when&&!e.when(this))continue;const p=e.at(w),dx=p.x-c.pos.x,dz=p.z-c.pos.z,d=Math.hypot(dx,dz);if(!far){if(d>(e.r||2.4))continue;if(!e.any&&Math.abs(angd(c.dir,Math.atan2(-dx,-dz)))>(e.ang||1.0))continue}const s=d+(e.last?50:0);if(s<bd){bd=s;b=e}}if(b?.last&&this.S.events.some(e=>!e.used&&!e.last)&&this.idle<40)return null;return b}
  *end(){yield* this.wait(1.2);if(this.S.finish)yield* this.S.finish(this);this.c.mode='hold';yield* this.wait(.4);this.busy=true;this.ui.summary(this.S.id,this.done,this.photos,this.c.falls);while(true)yield}
}
