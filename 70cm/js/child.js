// 子どもの体：歩く、ふらつく、ころぶ、心が動いて かってに歩く
import * as T from 'three';
import {CFG,clamp,lerp,ease,damp,angd} from './cfg.js?v=20261229a';
import {sdf,smin,capd,ell,solid,F} from './kit.js?v=20261229a';
import {mat,blob} from './gfx.js?v=20261229a';
import {A} from './audio.js?v=20261229a';
const PI=Math.PI,S=Math.sin,v=new T.Vector3();

// ぷくぷくの 小さな手（指は -z へ、てのひらは下）
function handGeo(side){const m=side==='L'?1:-1;const f=(x,y,z)=>{x*=m;let d=ell(x,y,z,0,0,0,.0245,.0135,.027);d=smin(d,capd(x,y,z,[0,.001,.018],[0,.002,.075],.0165,.0195),.016);
    const fg=[[-.0175,.033,-.10],[-.006,.039,-.02],[.006,.037,.05],[.017,.030,.16]];let e=9;for(const[a,l,s]of fg){const b=[a,0,-.018],c=[a+s*l*.45,-.002,-.018-l*.5],g=[a+s*l*.7,-.011,-.018-l*.92];e=Math.min(e,capd(x,y,z,b,c,.0088,.0083),capd(x,y,z,c,g,.0083,.0073))}
    d=smin(d,e,.008);const t=Math.min(capd(x,y,z,[.014,-.002,.010],[.034,-.004,-.010],.0092,.0085),capd(x,y,z,[.034,-.004,-.010],[.040,-.008,-.026],.0083,.0070));return smin(d,t,.010)};
  return sdf(f,[-.05,-.032,-.082,.05,.032,.085],.0034,(x,y,z)=>{const tip=clamp((-.045-z)/.02),k=clamp((y+.004)/-.01);return new T.Color('#f3bfa0').lerp(new T.Color('#ea9f86'),Math.max(tip*.55,k*.35))})}
const POSE={ // [左右のひらき, 高さ, 前へ, 上むき, 内むき, かたむき]
  idle:[.215,-.205,-.36,.55,.20,.35],reach:[.085,-.115,-.44,.10,.12,.10],up:[.20,-.03,-.40,1.05,.1,.2],ground:[.13,-.21,-.36,-.10,.1,.0],
  low:[.23,-.33,-.30,.1,.1,.2],pinch:[.045,-.105,-.36,-.25,.35,.35],mouth:[.035,-.10,-.17,.5,.6,.9],touch:[.10,-.07,-.42,1.25,.0,.05],hold:[.12,-.17,-.33,.75,.2,.9],away:[.3,-.55,-.2,0,0,0]};
export class Child{
  constructor(cam,sleeve='#f2b63c'){
    this.cam=cam;this.pos=new T.Vector3();this.yaw=0;this.ly=0;this.lp=0;this.eye=CFG.child.eye;this.y=0;this.v=0;this.w=0;this.t=0;this.dist=0;this.mode='free';this.walked=0;this.falls=0;this.nextFall=CFG.fall.first;this.fall=null;this.lift=0;this.liftTo=0;this.gaze=null;this.cols=[];this.dyn=[];this.floor='wood';this.canFall=true;this.stepN=0;this.wob=0;this.used=0;
    const sk=mat('skin');this.H={};for(const s of['L','R']){const g=new T.Group(),h=new T.Mesh(handGeo(s),sk);h.castShadow=false;h.receiveShadow=true;g.add(h);
      const sl=solid([['fabric',F.lathe([[.0215,.0],[.0275,.004],[.029,.012],[.0265,.018],[.0285,.03],[.032,.09],[.036,.36]],20),{rx:PI/2,z:.058},sleeve],['fabric',F.tor(.0268,.0035,22),{z:.066},'#d9982a']],{shadow:false});g.add(sl);
      cam.add(g);this.H[s]={g,p:new Float32Array(POSE.low),to:POSE.idle}}
    this.body=makeBody(sleeve);this.body.visible=false;
  }
  hands(p,q){this.H.L.to=POSE[p];this.H.R.to=POSE[q||p]}
  place(x,z,yaw){this.pos.set(x,0,z);this.yaw=yaw;this.ly=this.lp=0;this.v=this.w=0;this.y=this.ground?this.ground(x,z):0;this.mode='free';this.path=null;this.gaze=null;this.fall=null;this.eye=CFG.child.eye}
  get dir(){return this.yaw+this.ly}
  // 心が 向かう
  goTo(nav,x,z,stop=.35){this.mode='path';this.path=nav.path(this.pos.x,this.pos.z,x,z);this.goal=[x,z];this.stopD=stop;this.stuck=0}
  tumble(kind='fwd'){if(this.fall)return;this.fall={t:0,k:0,kind};this.prev=this.mode==='fall'?'free':this.mode;this.mode='fall';this.falls++;this.fallHit=false}
  headPos(o=new T.Vector3()){return o.copy(this.cam.position)}
  front(d=1,o=new T.Vector3()){return o.set(this.pos.x-S(this.yaw)*d,this.y+this.eye,this.pos.z-Math.cos(this.yaw)*d)}
  update(dt,inp){this.t+=dt;const W=CFG.walk,H=CFG.heart,p=this.pos;let tv=0,tw=0,md=0;
    if(this.mode==='free'){const y=inp.y,x=inp.x;tv=y>0?Math.max(y,Math.abs(x)*.0)*W.speed:y*W.back;tw=-x*W.turn*(.55+.45*Math.min(1,Math.abs(y)*2+.4));if(Math.abs(y)+Math.abs(x)>.15)this.used+=dt;
      md=W.drift*(S(this.t*1.7)*.6+S(this.t*2.9+1)*.4)*clamp(this.v/.5)}
    else if(this.mode==='path'){const q=this.path[0];if(q){const dx=q[0]-p.x,dz=q[1]-p.z,L=Math.hypot(dx,dz),last=this.path.length===1,gd=Math.hypot(this.goal[0]-p.x,this.goal[1]-p.z);
        if(gd<this.stopD||(last&&L<.12)){this.path=[]}else if(L<.16)this.path.shift();else{const a=angd(this.yaw,Math.atan2(-dx,-dz));tw=clamp(a*2.6,-H.turn,H.turn);tv=H.speed*(this.rush||1)*clamp(1.15-Math.abs(a)*1.1,.0,1);tw-=inp.x*H.resist;tv*=1+Math.min(0,inp.y)*.3;md=W.drift*.6*S(this.t*2.3)
          this.stuck=this.v<.08&&Math.abs(a)<.5?this.stuck+dt:0;if(this.stuck>2.5)this.path=[]}}
      if(!this.path.length)this.mode='hold'}
    else if(this.mode==='hold'&&this.gaze){const g=this.gz();const a=angd(this.yaw,Math.atan2(-(g.x-p.x),-(g.z-p.z)));if(Math.abs(a)>.45)tw=clamp(a*1.6,-.8,.8)}
    if(this.mode==='fall')this.doFall(dt);
    this.v+=clamp(tv-this.v,-W.accel*dt*1.6,W.accel*dt);this.w=damp(this.w,tw,W.turnAccel,dt);this.yaw+=this.w*dt;
    if(this.slide){const s=this.slide;p.x+=s[0]*dt;p.z+=s[1]*dt;if((s[2]-=dt)<0)this.slide=null}
    const a=this.yaw+md,mx=-S(a)*this.v*dt,mz=-Math.cos(a)*this.v*dt,ox=p.x,oz=p.z;p.x+=mx;p.z+=mz;this.collide();const mv=Math.hypot(p.x-ox,p.z-oz);this.real=mv/dt;
    if(mv>.0005&&this.mode!=='fall'){this.dist+=mv;if(this.mode==='free')this.walked+=dt;if(this.dist>W.step){this.dist=0;this.stepN++;A.step(this.floorAt?this.floorAt(p.x,p.z):this.floor,this.v>.8)}}
    // ころびやすさ：速い・急に曲がる
    if(this.mode==='free'&&this.canFall&&this.walked>this.nextFall&&this.v>CFG.fall.need){this.tumble(Math.random()<.6?'fwd':'sit');this.nextFall=this.walked+lerp(CFG.fall.min,CFG.fall.max,Math.random())}
    this.look(dt,inp);this.view(dt)}
  gz(){return typeof this.gaze==='function'?this.gaze(v):this.gaze}
  look(dt,inp){const k=this.gaze;if(k){const g=this.gz(),c=this.cam.position,dx=g.x-c.x,dy=g.y-c.y,dz=g.z-c.z;const ty=clamp(angd(this.yaw,Math.atan2(-dx,-dz)),-1.1,1.1),tp=clamp(Math.atan2(dy,Math.hypot(dx,dz)),-1.15,1.05),L=CFG.heart.look*(CFG.bob.calm?.7:1),m=L*dt,my=Math.max(.25,L-Math.abs(this.w))*dt;this.ly+=clamp((ty-this.ly)*3.4*dt,-my,my);this.lp+=clamp((tp-this.lp)*3.4*dt,-m,m)}
    else{this.ly=clamp(this.ly+inp.lx,-1.35,1.35);this.lp=clamp(this.lp+inp.ly,-1.15,1.08);if(!inp.looking){const b=this.mode==='free'&&Math.abs(this.v)<.1?.0:1.1;this.ly=damp(this.ly,0,b,dt);this.lp=damp(this.lp,0,b*.8,dt)}}inp.lx=inp.ly=0}
  collide(){const p=this.pos,r=CFG.child.radius;let ceil=9;for(const c of this.cols){if(p.x<c.x0-r||p.x>c.x1+r||p.z<c.z0-r||p.z>c.z1+r)continue;const y=this.y;if(c.y1<y+.09)continue;if(c.y0>y+.42){if(c.y0<y+1.1)ceil=Math.min(ceil,c.y0-y);continue}
      const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1);let dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-5){p.x=nx+dx/d*r;p.z=nz+dz/d*r}else{const o=[[p.x-c.x0+r,-1,0],[c.x1-p.x+r,1,0],[p.z-c.z0+r,0,-1],[c.z1-p.z+r,0,1]].sort((a,b)=>a[0]-b[0])[0];p.x+=o[1]*o[0];p.z+=o[2]*o[0]}}
    for(const c of this.dyn){const o=typeof c.p==='function'?c.p():c.p;if(!o)continue;const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz),R=r+c.r;if(d<R&&d>1e-4){p.x+=dx/d*(R-d);p.z+=dz/d*(R-d)}}
    this.ceil=ceil}
  doFall(dt){const f=this.fall,c=CFG.fall;f.t+=dt;const t=f.t;this.v*=Math.exp(-dt*6);this.w*=Math.exp(-dt*6);
    if(t>c.down*.85&&!this.fallHit){this.fallHit=true;A.hit();this.onFall&&this.onFall(f.kind)}
    f.k=t<c.down?Math.pow(t/c.down,1.8):t<c.down+c.stay+(f.extra||0)?1:1-ease((t-c.down-c.stay-(f.extra||0))/c.up);
    this.hands(f.kind==='fwd'?'ground':'low');
    if(t>c.down+c.stay+(f.extra||0)+c.up){this.fall=null;this.mode=this.prev;this.hands('idle')}}
  view(dt){const C=this.cam,B=CFG.bob,g=this.ground?this.ground(this.pos.x,this.pos.z):0;this.y=damp(this.y,g,14,dt);
    const cr=this.squat??1;let e=Math.min(CFG.child.eye*cr,this.ceil-.09);let pit=0,rol=0,k=0;
    if(this.fall){k=this.fall.k;const cm=B.calm;e=lerp(e,this.fall.kind==='fwd'?.27:.40,k);pit=(this.fall.kind==='fwd'?-.42:.16)*k*(cm?.35:1);rol=.05*k*S(this.falls*2.1)*(cm?0:1);this.eye=damp(this.eye,e,this.fall.t<CFG.fall.down?26:9,dt)}else this.eye=damp(this.eye,e,5,dt);
    this.lift=damp(this.lift,this.liftTo,4.2,dt);const ph=(this.stepN+this.dist/CFG.walk.step)*PI,am=clamp(this.real/.6)*(B.calm?0:1);
    C.position.set(this.pos.x,this.y+lerp(this.eye,CFG.child.eyeAdult,this.lift)+Math.abs(S(ph))*B.y*am,this.pos.z);C.rotation.set(this.lp+pit,this.yaw+this.ly,rol+S(ph)*B.roll*am,'YXZ');C.updateMatrixWorld();
    // 手：歩くときは 両手を上げて バランスをとる
    const sw=S(ph)*.014*clamp(this.real/.5),wb=S(this.t*1.9)*.004;for(const s of['L','R']){const h=this.H[s],m=s==='L'?-1:1;for(let i=0;i<6;i++)h.p[i]=damp(h.p[i],h.to[i],7,dt);const q=h.p,hide=this.lift*.5;h.g.position.set(m*q[0],q[1]+sw*m+wb-hide+this.lp*-.03,q[2]);h.g.rotation.set(q[3]+sw*2,-m*-q[4],m*-q[5],'YXZ')}}
  showBody(on,carry){const b=this.body;b.visible=on;if(on){b.position.set(this.pos.x,this.y+(carry?.85:0),this.pos.z);b.rotation.y=this.yaw;const f=this.fall?.k>.4;b.rotation.x=f?-1.0:0;b.userData.arm(this.H.R.to===POSE.reach||this.H.R.to===POSE.touch?1:0);b.scale.y=f?1:clamp(this.eye/CFG.child.eye,.62,1)}this.H.L.g.visible=this.H.R.g.visible=!on}
}
// おとなの目から見た 子どもの すがた（ふり返りの写真に写る）。前は -z
function makeBody(top){const g=new T.Group();const hair='#3a2a22',skin='#f3c3a4';
  const head=sdf((x,y,z)=>{let d=ell(x,y,z,0,.685,0,.083,.092,.09);d=smin(d,ell(x,y,z,0,.655,-.030,.072,.055,.06),.04);const e=Math.min(ell(x,y,z,.083,.672,.005,.012,.02,.015),ell(x,y,z,-.083,.672,.005,.012,.02,.015));d=smin(d,e,.012);d=smin(d,ell(x,y,z,0,.665,-.094,.009,.008,.009),.01);const n=S(x*90)*S(z*90)*.0016,h=ell(x,y,z,0,.705,.010,.092,.088,.096)+n;const cut=Math.max(h,-(z+.040+(y-.70)*-.55));return Math.min(d,cut)},[-.115,.56,-.125,.115,.81,.125],.0085,(x,y,z)=>{const h=ell(x,y,z,0,.705,.010,.092,.088,.096);const hz=z+.040+(y-.70)*-.55;return h<.006&&hz>-.004?hair:(Math.abs(Math.abs(x)-.045)<.02&&y<.665&&z<-.05?'#f0a58c':skin)});
  g.add(new T.Mesh(head,mat('skin')));
  const bod=sdf((x,y,z)=>{let d=ell(x,y,z,0,.40,0,.098,.17,.085);d=smin(d,ell(x,y,z,0,.29,.012,.105,.09,.10),.05);for(const s of[-1,1])d=smin(d,capd(x,y,z,[s*.05,.24,0],[s*.055,.07,0],.05,.038),.03);return d},[-.15,.03,-.14,.15,.59,.14],.011,(x,y,z)=>y>.275?top:'#4f6f9c');g.add(new T.Mesh(bod,mat('fabric')));
  g.add(solid([['fabric',F.sph(.045,12),{x:.056,y:.038,z:-.018,s:[.85,.75,1.35]},'#d8533f'],['fabric',F.sph(.045,12),{x:-.056,y:.038,z:-.018,s:[.85,.75,1.35]},'#d8533f'],['gloss',F.sph(.0105,10),{x:.032,y:.682,z:-.084},'#241a18'],['gloss',F.sph(.0105,10),{x:-.032,y:.682,z:-.084},'#241a18']]));
  const ar=[];for(const s of[-1,1]){const a=new T.Group();a.position.set(s*.088,.50,0);a.add(solid([['fabric',F.cap(.030,.11,10),{y:-.065},top],['skin',F.sph(.026,10),{y:-.145},skin]]));g.add(a);ar.push([a,s])}
  g.userData.arm=k=>{for(const[a,s]of ar)a.rotation.set(k?1.5:.9,0,s*(k?-.15:.85))};g.userData.arm(0);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});const b=blob(.42,.4,.5);b.position.y=.012;g.add(b);return g}
