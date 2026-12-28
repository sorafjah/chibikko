// 出来事の進行：近くの物に 心が動く → かってに歩く → 出来事 → ふり返り
import * as T from 'three';
import {CFG,clamp,damp,ease,lerp,angd} from './cfg.js?v=20261229a';
import {G} from './gfx.js?v=20261229a';
import {A} from './audio.js?v=20261229a';
import {TX} from './texts.js?v=20261229a';
const v=new T.Vector3(),w=new T.Vector3();
export class Story{
  // S: 場所（home/street/mall が返す物）
  constructor(S,child,ui,cam,shoot){Object.assign(this,{S,c:child,ui,cam,shoot});this.done=[];this.co=null;this.cool=0;this.idle=0;this.heartK=0;this.heart=null;this.tick=[];this.t=0;this.photos={};this.first=true;this.sat=1;this.satTo=1;this.vig=CFG.view.vig;this.vigTo=this.vig;this.tin=[1,.8,.5,0];this.tinTo=0;this.busy=false;this.over=false;this.resist=0;this.fell=0;
    child.onFall=k=>{this.fell++;S.onFall&&S.onFall(this,k);if(this.fell===1)setTimeout(()=>0,0);this.ui.think(['いたっ…？','あれ…？','ころん！'][(this.fell-1)%3],1.9);if(this.fell===1)this.later(1.1,()=>this.ui.note('{歩|ある}きはじめの{子|こ}は、よくころびます。{泣|な}く{前|まえ}に、{大人|おとな}の{顔|かお}を{見|み}ることもあります。',6))}}
  later(s,f){this.tick.push({s,f})}
  every(f){this.tick.push({f,e:1});return()=>{const i=this.tick.findIndex(x=>x.f===f);if(i>=0)this.tick.splice(i,1)}}
  // ---- 台本で使う ことば
  *wait(s){let t=0;while(t<s){yield;t+=this.dt}}
  *until(f,max=12){let t=0;while(!f()&&t<max){yield;t+=this.dt}}
  *ramp(s,f){let t=0;while(t<s){yield;t+=this.dt;f(ease(t/s))}f(1)}
  say(id,p,o){A.say(id,p,o);const c=TX.voice[id];if(c)this.ui.cap(c[0],c[1],o?.s)}
  think(t,s=2.6){this.ui.think(t,s)}
  // 心が動く：まわりが うすれ、ひとつの物だけが見える
  *notice(at,text,o={}){const c=this.c;this.heart={at,r:o.r||.26};A.notice();A.absorb(.75);this.ui.heart(o.icon||'heart',o.label||'きになる！');this.think(text,3.2);c.mode='hold';c.gaze=at;c.hands(o.hand||'reach');
    if(this.first){this.first=false;this.ui.note('{故障|こしょう}ではありません。{思|おも}いどおりに{動|うご}けないのは、{子|こ}どもの{心|こころ}がこれでいっぱいだからです。',6.5)}
    yield* this.wait(o.pause??1.0)}
  *go(at,stop=.45,o={}){const c=this.c,p=typeof at==='function'?at():at;c.rush=o.rush||1;c.goTo(this.S.nav,p.x,p.z,stop);c.gaze=o.gaze||at;yield* this.until(()=>c.mode!=='path',o.max||14);c.mode='hold';c.rush=1}
  // 大人の声などで はっと われに返る
  wake(){this.heart=null;A.absorb(0);this.ui.heart(null)}
  // たのしい！ まわりが明るくなる
  joy(){this.heart=null;this.satTo=1.16;this.vigTo=.25;this.tinTo=.10;this.ui.heart('joy','たのしい！')}
  // こわくて あとずさり
  back(p,d=.45,s=.8){const c=this.c,x=c.pos.x-p.x,z=c.pos.z-p.z,l=Math.hypot(x,z)||1;c.slide=[x/l*d/s,z/l*d/s,s]}
  calm(){this.heart=null;A.absorb(0);this.ui.heart(null);this.c.gaze=null;this.c.hands('idle');this.satTo=1;this.tinTo=0;this.vigTo=CFG.view.vig}
  free(){this.calm();this.c.mode='free';this.c.squat=1}
  scare(k=1){this.satTo=1-.75*k;this.vigTo=.55+.42*k;this.ui.heart('fear','こわい！');A.absorb(0);this.heart=null}
  snap(id,ad){this.photos[id]=this.shoot(ad)}
  *reflect(id){this.done.push(id);this.ui.count(this.done.length,this.S.events.length);yield* this.wait(.5);let ok=false;this.busy=true;this.ui.card(id,this.photos[id],()=>{ok=true;this.busy=false});while(!ok)yield;this.free();this.cool=0;this.idle=0}
  // ---- 毎回
  update(dt,inp){this.dt=dt;this.t+=dt;const c=this.c;for(let i=this.tick.length;i--;){const x=this.tick[i];if(x.e)x.f(dt,this.t);else if((x.s-=dt)<0){this.tick.splice(i,1);x.f()}}
    if(this.co){const m=Math.hypot(inp.x,inp.y);if(this.heart&&m>.35){this.resist+=dt;if(this.resist>.7){this.resist=-2.2;this.ui.resist(this.heart&&'まって！ いま これ みてるの')}}
      if(this.co.next().done){this.co=null}}
    else if(!this.over&&c.mode==='free'&&!c.fall){this.cool+=dt;if(this.done.length>=this.S.events.length){this.over=true;this.co=this.end()}else if(this.cool>CFG.heart.cool&&c.used>1.2){this.idle+=dt;const e=this.pick();if(e){this.co=e.run(this);e.used=true;this.idle=0}}}
    // 画面の調子
    this.heartK=damp(this.heartK,this.heart?1:0,3,dt);if(this.heart){const p=typeof this.heart.at==='function'?this.heart.at():this.heart.at;v.copy(p).project(this.cam);if(v.z<1){const f=G.uFoc.value,k=1-Math.exp(-7*dt);f.x+=(clamp(v.x*.5+.5,.1,.9)-f.x)*k;f.y+=(clamp(v.y*.5+.5,.15,.85)-f.y)*k;f.z+=(this.heart.r-f.z)*k}}
    G.uFocK.value=this.heartK;this.sat=damp(this.sat,this.satTo,3,dt);G.uSat.value=this.sat;this.vig=damp(this.vig,this.vigTo,3,dt);G.uVig.value=this.vig;G.uTin.value.w=damp(G.uTin.value.w,this.tinTo,4,dt)}
  pick(){const c=this.c;let b=null,bd=1e9;const far=this.idle>CFG.heart.idle;for(const e of this.S.events){if(e.used||e.when&&!e.when(this))continue;const p=e.at(w),dx=p.x-c.pos.x,dz=p.z-c.pos.z,d=Math.hypot(dx,dz);if(!far){if(d>(e.r||2.4))continue;if(!e.any&&Math.abs(angd(c.dir,Math.atan2(-dx,-dz)))>(e.ang||1.0))continue}const s=d+(e.last?50:0);if(s<bd){bd=s;b=e}}if(b?.last&&this.S.events.some(e=>!e.used&&!e.last)&&!far)return null;return b}
  *end(){yield* this.wait(1.2);if(this.S.finish)yield* this.S.finish(this);this.c.mode='hold';yield* this.wait(.4);this.busy=true;this.ui.summary(this.S.id,this.done,this.photos,this.c.falls);while(true)yield}
}
