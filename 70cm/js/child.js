// 子どもの体：歩く、ふらつく、ころぶ、心が動いて かってに歩く
import * as T from 'three';
import {CFG,clamp,lerp,ease,damp,angd} from './cfg.js?v=20261229b';
import {sdf,smin,capd,ell,solid,F} from './kit.js?v=20261229b';
import {mat,blob} from './gfx.js?v=20261229b';
import {A} from './audio.js?v=20261229b';
const PI=Math.PI,S=Math.sin,v=new T.Vector3();

// ぷくぷくの 小さな手（指は -z へ、てのひらは下）
function handGeo(side){const m=side==='L'?1:-1;const f=(x,y,z)=>{x*=m;let d=ell(x,y,z,0,0,0,.0245,.0135,.027);d=smin(d,capd(x,y,z,[0,.001,.018],[0,.002,.075],.0165,.0195),.016);
    const fg=[[-.0175,.033,-.10],[-.006,.039,-.02],[.006,.037,.05],[.017,.030,.16]];let e=9;for(const[a,l,s]of fg){const b=[a,0,-.018],c=[a+s*l*.45,-.002,-.018-l*.5],g=[a+s*l*.7,-.011,-.018-l*.92];e=Math.min(e,capd(x,y,z,b,c,.0088,.0083),capd(x,y,z,c,g,.0083,.0073))}
    d=smin(d,e,.008);const t=Math.min(capd(x,y,z,[.014,-.002,.010],[.034,-.004,-.010],.0092,.0085),capd(x,y,z,[.034,-.004,-.010],[.040,-.008,-.026],.0083,.0070));d=smin(d,t,.010);return smin(d,capd(x,y,z,[0,.001,.018],[0,.002,.034],.0168,.0150),.012)};
  return sdf(f,[-.05,-.032,-.082,.05,.032,.085],.0034,(x,y,z)=>{const tip=clamp((-.045-z)/.02),k=clamp((y+.004)/-.01);return new T.Color('#f3bfa0').lerp(new T.Color('#ea9f86'),Math.max(tip*.55,k*.35))})}
const POSE={ // [左右のひらき, 高さ, 前へ, 上むき, 内むき, かたむき]
  idle:[.215,-.205,-.36,.55,.20,.35],reach:[.085,-.115,-.44,.10,.12,.10],up:[.17,-.05,-.33,1.05,.1,.2],guard:[.13,-.07,-.27,1.15,.25,.15],ground:[.13,-.21,-.36,-.10,.1,.0],
  low:[.23,-.33,-.30,.1,.1,.2],pinch:[.045,-.105,-.36,-.25,.35,.35],mouth:[.035,-.10,-.17,.5,.6,.9],touch:[.10,-.07,-.42,1.25,.0,.05],hold:[.12,-.17,-.33,.75,.2,.9],away:[.3,-.55,-.2,0,0,0]};
// うで：肩 → ひじ → 手首を、ひとつづきの そでで つなぐ。ひじは 下と外へ まがる
const NR=22,NS=14,_a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3(),_d=new T.Vector3(),_e=new T.Vector3(),_n=new T.Vector3(),_u=new T.Vector3(),_q=new T.Quaternion();
class Arm{
  constructor(side,col,cuff){this.m=side==='L'?-1:1;const g=this.geo=new T.BufferGeometry(),n=NR*(NS+1);for(const[k,s]of[['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*s),s));const c=g.attributes.color,A_=new T.Color(col),B_=new T.Color(cuff),I=[];for(let i=0;i<NR;i++)for(let j=0;j<=NS;j++){const q=i>=NR-3?B_:A_;c.setXYZ(i*(NS+1)+j,q.r,q.g,q.b);if(i<NR-1&&j<NS){const a=i*(NS+1)+j;I.push(a,a+1,a+NS+1,a+1,a+NS+2,a+NS+1)}}g.setIndex(I);this.mesh=new T.Mesh(g,mat('fabric'));this.mesh.frustumCulled=false;this.mesh.receiveShadow=true}
  // S 肩、W 手首、k 体の大きさ（カメラの中の座標）
  set(S,W,k){const m=this.m,l=.248*k;_a.subVectors(W,S);let d=_a.length()||.01;const L=Math.max(l,d*.503);_a.divideScalar(d);const h=Math.sqrt(Math.max(0,L*L-d*d/4));_u.set(m*.62,-1,.12);_u.addScaledVector(_a,-_u.dot(_a)).normalize();const E=_b.copy(S).addScaledVector(_a,d/2).addScaledVector(_u,h);
    const P=this.geo.attributes.position,N=this.geo.attributes.normal,U=this.geo.attributes.uv;_n.set(m,0,0);let len=0;
    (this.F||(this.F=new T.Vector3())).subVectors(W,E).normalize();const at=(t,o)=>{// 角を まるめた 折れ線
      const r=.20;if(t<.5-r)return o.lerpVectors(S,E,t*2);if(t>.5+r)return o.lerpVectors(E,W,t*2-1);const u=(t-.5+r)/(2*r);_d.lerpVectors(S,E,1-2*r);_e.lerpVectors(E,W,2*r);return o.set(0,0,0).addScaledVector(_d,(1-u)*(1-u)).addScaledVector(E,2*u*(1-u)).addScaledVector(_e,u*u)};
    const p=new T.Vector3(),q=new T.Vector3(),tn=new T.Vector3(),bn=new T.Vector3();
    for(let i=0;i<NR;i++){const t=i/(NR-1);at(t,p);at(Math.min(1,t+.02),q);if(t>.98){q.copy(p);at(t-.02,p);tn.subVectors(q,p).normalize();p.copy(q)}else tn.subVectors(q,p).normalize();_n.addScaledVector(tn,-_n.dot(tn)).normalize();bn.crossVectors(tn,_n);
      const cu=i>=NR-3,el=Math.exp(-Math.pow((t-.52)/.13,2));let R=lerp(.043,.0305,Math.pow(t,.85))*k*(1+.05*el);if(cu)R=.0315*k*(i===NR-1?.95:1.03);len=t*L*2;
      for(let j=0;j<=NS;j++){const a=j/NS*2*PI,c=Math.cos(a),s=S_(a);const x=_n.x*c+bn.x*s,y=_n.y*c+bn.y*s,z=_n.z*c+bn.z*s;const inner=clamp(-(x*_u.x+y*_u.y+z*_u.z)*.5+.5);const f=cu?0:(S_(t*62+a*1.5)*.0011*(.35+el*2.2*inner)+S_(t*27-a*2)*.0009)*k,r=R+f,o=i*(NS+1)+j;P.setXYZ(o,p.x+x*r,p.y+y*r,p.z+z*r);const sl=cu?0:Math.cos(t*62+a*1.5)*.16*(.3+el*1.4*inner);N.setXYZ(o,x-tn.x*sl,y-tn.y*sl,z-tn.z*sl);U.setXY(o,a*.2,len/.16)}}
    P.needsUpdate=N.needsUpdate=U.needsUpdate=true}
}
const S_=Math.sin;
export class Child{
  constructor(cam,sleeve='#f2b63c'){
    this.cam=cam;this.sleeve=sleeve;this.pos=new T.Vector3();this.yaw=0;this.ly=0;this.lp=0;this.eye=CFG.child.eye;this.y=0;this.v=0;this.w=0;this.t=0;this.dist=0;this.mode='free';this.walked=0;this.falls=0;this.nextFall=CFG.fall.first;this.fall=null;this.lift=0;this.liftTo=0;this.gaze=null;this.cols=[];this.dyn=[];this.plat=[];this.floor='wood';this.canFall=true;this.stepN=0;this.used=0;this.alt=null;this.grab={L:null,R:null};this.shake=0;this.rush=1;this.runK=0;
    const sk=mat('skin');this.H={};for(const s of['L','R']){const g=new T.Group(),h=new T.Mesh(handGeo(s),sk);h.receiveShadow=true;g.add(h);const arm=new Arm(s,sleeve,'#d9982a');cam.add(g,arm.mesh);this.H[s]={g,arm,p:new Float32Array(POSE.low),to:POSE.idle}}
    this.bodies={};this.setAge()}
  setAge(){const k=CFG.age.id;const p=this.body?.parent;if(this.body){this.body.visible=false;p?.remove(this.body)}this.body=this.bodies[k]||(this.bodies[k]=makeBody(this.sleeve,k==='kid'));this.body.visible=false;p?.add(this.body);this.eye=CFG.child.eye;for(const s of['L','R'])this.H[s].g.scale.setScalar(CFG.age.hand)}
  hands(p,q){this.H.L.to=POSE[p];this.H.R.to=POSE[q||p];this.grab.L=this.grab.R=null}
  showHands(b){for(const s of['L','R'])this.H[s].g.visible=this.H[s].arm.mesh.visible=b}
  place(x,z,yaw){this.pos.set(x,0,z);this.yaw=yaw;this.ly=this.lp=0;this.v=this.w=0;this.alt=null;this.y=this.ground?this.ground(x,z):0;this.mode='free';this.path=null;this.gaze=null;this.fall=null;this.eye=CFG.child.eye;this.grab.L=this.grab.R=null;this.shake=0;this.on=null}
  get dir(){return this.yaw+this.ly}
  // 心が 向かう
  goTo(nav,x,z,stop=.35){this.mode='path';this.path=nav.path(this.pos.x,this.pos.z,x,z);this.goal=[x,z];this.stopD=stop;this.stuck=0;this.slip=0}
  // kind: fwd まえへ、sit しりもち、back あおむけ
  tumble(kind='fwd',extra=0){if(this.fall)return;this.fall={t:0,k:0,kind,extra};this.prev=this.mode==='fall'?'free':this.mode;this.mode='fall';this.falls++;this.fallHit=false}
  // よじのぼる。p={x0,x1,z0,z1,y}
  climb(p,to){const r=Math.min(.2,(p.x1-p.x0)/2,(p.z1-p.z0)/2);this.cl={t:0,p,x0:this.pos.x,z0:this.pos.z,y0:this.y,x1:to?to[0]:clamp(this.pos.x,p.x0+r,p.x1-r),z1:to?to[1]:clamp(this.pos.z,p.z0+r,p.z1-r)};this.mode='climb';this.v=0;this.hands('ground')}
  headPos(o=new T.Vector3()){return o.copy(this.cam.position)}
  front(d=1,o=new T.Vector3()){return o.set(this.pos.x-S(this.yaw)*d,this.y+this.eye,this.pos.z-Math.cos(this.yaw)*d)}
  update(dt,inp){this.t+=dt;const W=CFG.walk,H=CFG.heart,p=this.pos;let tv=0,tw=0,md=0;
    if(this.mode==='free'){const y=inp.y,x=inp.x;let sp=W.speed;if(W.run){this.runK=damp(this.runK,y>.86?1:0,y>.86?2.2:6,dt);sp=lerp(W.speed,W.run,this.runK*this.runK)}tv=y>0?y*sp:y*W.back;tw=-x*W.turn*(.55+.45*Math.min(1,Math.abs(y)*2+.4));if(Math.abs(y)+Math.abs(x)>.15)this.used+=dt;
      md=W.drift*(S(this.t*1.7)*.6+S(this.t*2.9+1)*.4)*clamp(this.v/.5)}
    else if(this.mode==='path'){const q=this.path[0];if(q){const dx=q[0]-p.x,dz=q[1]-p.z,L=Math.hypot(dx,dz),last=this.path.length===1,gd=Math.hypot(this.goal[0]-p.x,this.goal[1]-p.z);
        if(gd<this.stopD||(last&&L<.12+.04*this.v)){this.path=[]}else if(L<.16+.05*this.v)this.path.shift();else{const a=angd(this.yaw,Math.atan2(-dx,-dz));tw=clamp(a*2.6,-H.turn,H.turn);tv=H.speed*(this.rush||1)*clamp(1.15-Math.abs(a)*1.1,.0,1)*(last?clamp(L*2.2+.25):1);tw-=inp.x*H.resist;tv*=1+Math.min(0,inp.y)*.3;md=W.drift*.6*S(this.t*2.3)
          this.stuck=this.real<.07&&Math.abs(a)<.5?this.stuck+dt:0;if(this.stuck>1.2)this.slip=1}} // ひっかかったら 通りぬける
      if(!this.path.length){this.mode='hold';this.slip=0}}
    else if(this.mode==='hold'&&this.gaze){const g=this.gz();const a=angd(this.yaw,Math.atan2(-(g.x-p.x),-(g.z-p.z)));if(Math.abs(a)>.45){const q=this.quick||1;tw=clamp(a*1.6*q,-.8*q,.8*q)}}
    if(this.mode!=='free')this.runK=0;
    if(this.mode==='fall')this.doFall(dt);if(this.mode==='climb')this.doClimb(dt);
    this.v+=clamp(tv-this.v,-W.accel*dt*1.6,W.accel*dt);this.w=damp(this.w,tw,W.turnAccel,dt);this.yaw+=this.w*dt;
    if(this.slide){const s=this.slide;p.x+=s[0]*dt;p.z+=s[1]*dt;if((s[2]-=dt)<0)this.slide=null}
    const a=this.yaw+md,mx=-S(a)*this.v*dt,mz=-Math.cos(a)*this.v*dt,ox=p.x,oz=p.z;p.x+=mx;p.z+=mz;if(this.mode!=='climb'&&!this.ghost&&!(this.slip&&this.mode==='path'))this.collide();const mv=Math.hypot(p.x-ox,p.z-oz);this.real=mv/dt;
    if(mv>.0005&&this.mode!=='fall'&&this.mode!=='climb'){this.dist+=mv;if(this.mode==='free')this.walked+=dt;if(this.dist>W.step*(1+this.runK*.7)){this.dist=0;this.stepN++;A.step(this.on?'cloth':this.floorAt?this.floorAt(p.x,p.z):this.floor,this.v>.8)}}
    // ころびやすさ：速い・急に曲がる
    if(this.mode==='free'&&!this.on&&this.canFall&&this.walked>this.nextFall&&this.v>CFG.fall.need){this.tumble(this.v>1.6||Math.random()<.6?'fwd':'sit');this.nextFall=this.walked+lerp(CFG.fall.min,CFG.fall.max,Math.random())}
    this.look(dt,inp);this.view(dt)}
  gz(){return typeof this.gaze==='function'?this.gaze(v):this.gaze}
  look(dt,inp){const k=this.gaze;if(k){const g=this.gz(),c=this.cam.position,dx=g.x-c.x,dy=g.y-c.y,dz=g.z-c.z;const ty=clamp(angd(this.yaw,Math.atan2(-dx,-dz)),-1.1,1.1),tp=clamp(Math.atan2(dy,Math.hypot(dx,dz)),-1.15,1.05),L=CFG.heart.look*(CFG.bob.calm?.7:1)*(this.quick||1),m=L*dt,my=Math.max(.25,L-Math.abs(this.w))*dt;this.ly+=clamp((ty-this.ly)*3.4*dt,-my,my);this.lp+=clamp((tp-this.lp)*3.4*dt,-m,m)}
    else{this.ly=clamp(this.ly+inp.lx,-1.35,1.35);this.lp=clamp(this.lp+inp.ly,-1.15,1.08);if(!inp.looking){const b=this.mode==='free'&&Math.abs(this.v)<.1?.0:1.1;this.ly=damp(this.ly,0,b,dt);this.lp=damp(this.lp,0,b*.8,dt)}}inp.lx=inp.ly=0}
  collide(){const p=this.pos,r=CFG.child.radius;let ceil=9;for(const c of this.cols){if(c.off||p.x<c.x0-r||p.x>c.x1+r||p.z<c.z0-r||p.z>c.z1+r)continue;const y=this.y;if(c.y1<y+.09)continue;if(c.y0>y+.42){if(CFG.child.height<1||c.y0>y+CFG.child.height*.72){if(c.y0<y+1.4)ceil=Math.min(ceil,c.y0-y);continue}}
      const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1);let dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-5){p.x=nx+dx/d*r;p.z=nz+dz/d*r}else{const o=[[p.x-c.x0+r,-1,0],[c.x1-p.x+r,1,0],[p.z-c.z0+r,0,-1],[c.z1-p.z+r,0,1]].sort((a,b)=>a[0]-b[0])[0];p.x+=o[1]*o[0];p.z+=o[2]*o[0]}}
    for(const c of this.dyn){const o=typeof c.p==='function'?c.p():c.p;if(!o)continue;const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz),R=r+c.r;if(d<R&&d>1e-4){p.x+=dx/d*(R-d);p.z+=dz/d*(R-d)}}
    this.ceil=ceil}
  doClimb(dt){const q=this.cl,T_=CFG.age.climbT;q.t+=dt/T_;const t=clamp(q.t),a=ease(clamp(t/.72)),b=ease(clamp((t-.38)/.62));this.pos.x=lerp(q.x0,q.x1,b);this.pos.z=lerp(q.z0,q.z1,b);const w=CFG.age.id==='kid'?0:S(t*PI*2)*.02;this.alt=lerp(q.y0,q.p.y,a)-w;this.squat=1-.38*S(t*PI);
    if(q.t>=1){this.on=q.p;this.alt=null;this.y=q.p.y;this.squat=1;this.mode=q.then||'free';this.hands('idle');A.step('cloth',1)}}
  // 台の上にいるか。ふみはずすと おちる
  base(){const p=this.pos,g=this.ground?this.ground(p.x,p.z):0;if(this.on){const o=this.on;if(p.x>o.x0-.03&&p.x<o.x1+.03&&p.z>o.z0-.03&&p.z<o.z1+.03)return o.y;const n=this.plat.find(q=>q!==o&&!q.off&&Math.abs(q.y-o.y)<.12&&p.x>q.x0&&p.x<q.x1&&p.z>q.z0&&p.z<q.z1);if(n){this.on=n;return n.y}this.on=null;const h=o.y-g;this.drop=h;this.y-=.01;if(h>(CFG.age.id==='kid'?.6:.22)&&!this.fall){this.tumble('fwd',.5);this.fell=h;this.onDrop&&this.onDrop(h)}}return g}
  doFall(dt){const f=this.fall,c=CFG.fall;f.t+=dt;const t=f.t;this.v*=Math.exp(-dt*6);this.w*=Math.exp(-dt*6);
    if(t>c.down*.85&&!this.fallHit){this.fallHit=true;A.hit();this.onFall&&this.onFall(f.kind)}
    f.k=t<c.down?Math.pow(t/c.down,1.8):t<c.down+c.stay+(f.extra||0)?1:1-ease((t-c.down-c.stay-(f.extra||0))/c.up);
    if(!f.free)this.hands(f.kind==='fwd'?'ground':f.kind==='back'?'guard':'low');
    if(t>c.down+c.stay+(f.extra||0)+c.up){this.fall=null;this.mode=this.prev;this.hands('idle')}}
  view(dt){const C=this.cam,B=CFG.bob,g=this.base(),K=CFG.child.eye/.7,hs=CFG.age.hand;if(this.alt!=null)this.y=this.alt;else this.y=damp(this.y,g,this.y>g+.1?9:14,dt);
    const cr=this.squat??1;let e=Math.min(CFG.child.eye*cr,Math.max(.2,this.ceil-.09));let pit=0,rol=0,k=0;
    if(this.fall){const f=this.fall;k=f.k;const cm=B.calm;e=lerp(e,f.kind==='fwd'?.27:f.kind==='back'?.19:.40*Math.sqrt(K),k);pit=(f.kind==='fwd'?-.42:f.kind==='back'?.62:.16)*k*(cm?.35:1);rol=.05*k*S(this.falls*2.1)*(cm?0:1);this.eye=damp(this.eye,e,f.t<CFG.fall.down?26:9,dt)}else this.eye=damp(this.eye,e,5,dt);
    this.lift=damp(this.lift,this.liftTo,4.2,dt);const ph=(this.stepN+this.dist/CFG.walk.step)*PI,am=clamp(this.real/.6)*(B.calm||this.mode==='climb'?0:1)*(1+this.runK*1.3);
    const sk=B.calm?0:this.shake;C.position.set(this.pos.x+S(this.t*47)*.006*sk,this.y+lerp(this.eye,CFG.child.eyeAdult,this.lift)+Math.abs(S(ph))*B.y*am+S(this.t*53)*.007*sk,this.pos.z);if(this.lean){C.position.x-=S(this.yaw)*this.lean;C.position.z-=Math.cos(this.yaw)*this.lean}C.rotation.set(this.lp+pit,this.yaw+this.ly,rol+S(ph)*B.roll*am,'YXZ');C.updateMatrixWorld();
    // 手：歩くときは 両手を上げて バランスをとる。肩は 体についているので、下を見ると 腕がのびて見える
    const sw=S(ph)*.014*clamp(this.real/.5)*(1+this.runK),wb=S(this.t*1.9)*.004,tl=this.lp+pit;
    for(const s of['L','R']){const h=this.H[s],m=s==='L'?-1:1,Sh=h.S||(h.S=new T.Vector3());Sh.set(m*.115*hs,-.185*hs,.035*hs);{const c=Math.cos(-tl*.75),n=S(-tl*.75),y=Sh.y,z=Sh.z;Sh.y=y*c-z*n;Sh.z=y*n+z*c}
      const G=this.grab[s];let to=h.to,sc=hs;if(G){const w=_c.copy(typeof G==='function'?G(_c):G);C.worldToLocal(w);w.sub(Sh);const d=w.length();w.divideScalar(d);const r=Math.min(d,CFG.age.reach)-.055*hs;to=h.g2||(h.g2=[0,0,0,0,0,0]);to[0]=m*(Sh.x+w.x*r);to[1]=Sh.y+w.y*r;to[2]=Sh.z+w.z*r;{const F=h.arm.F||w;to[3]=clamp(Math.asin(clamp(F.y,-1,1))*.8,-1.1,1.1);to[4]=m*clamp(Math.atan2(-F.x,-F.z),-1,1)*.85}to[5]=.12;sc=1}
      for(let i=0;i<6;i++)h.p[i]=damp(h.p[i],to[i]*(i<3?sc:1),G?11:7,dt);const q=h.p,hide=this.lift*.5,al=G?.15:1;h.g.position.set(m*q[0],q[1]+(sw*m*(this.runK>.3?2:1)+wb)*al-hide+(G?0:this.lp*-.03),q[2]+(this.runK>.3?sw*m*3:0));{const F=h.arm.F,k=G||!F?0:.6,fx=F?clamp(Math.asin(clamp(F.y,-1,1)),-1,1.1):0,fy=F?clamp(Math.atan2(-F.x,-F.z),-1,1):0;h.g.rotation.set(lerp(q[3],fx,k)+sw*2*al,lerp(m*q[4],fy,k*.7),-m*q[5],'YXZ')} // 手首が 折れすぎないように、前うでの向きへ よせる
     
      if(h.g.visible){Sh.y-=hide;h.arm.set(Sh,_d.set(0,.002,.036).applyEuler(h.g.rotation).multiplyScalar(hs).add(h.g.position).clone(),hs)}}}
  showBody(on,carry){const b=this.body;b.visible=on;if(on){const f=this.fall?.k>.4,K=CFG.child.eye/.7;b.position.set(this.pos.x,this.y+(carry?.85:0),this.pos.z);b.rotation.set(f?(this.fall.kind==='back'?1.25:this.fall.kind==='sit'?.35:-1.1):0,this.yaw,0,'YXZ');if(f)b.position.y+=.07*K;b.userData.arm(this.grab.R||this.H.R.to===POSE.reach||this.H.R.to===POSE.touch?1:0);b.scale.y=f?1:clamp(this.eye/CFG.child.eye,.62,1)}this.showHands(!on)}
}
// おとなの目から見た 子どもの すがた（ふり返りの写真に写る）。前は -z
function makeBody(top,big){const g=new T.Group(),Hd=new T.Group(),Bd=new T.Group();g.add(Hd,Bd);if(big){Bd.scale.set(1.34,1.62,1.34);Hd.scale.setScalar(1.2);Hd.position.y=.241}const hair='#3a2a22',skin='#f3c3a4';
  const head=sdf((x,y,z)=>{let d=ell(x,y,z,0,.685,0,.083,.092,.09);d=smin(d,ell(x,y,z,0,.655,-.030,.072,.055,.06),.04);const e=Math.min(ell(x,y,z,.083,.672,.005,.012,.02,.015),ell(x,y,z,-.083,.672,.005,.012,.02,.015));d=smin(d,e,.012);d=smin(d,ell(x,y,z,0,.665,-.094,.009,.008,.009),.01);const n=S(x*90)*S(z*90)*.0016,h=ell(x,y,z,0,.705,.010,.092,.088,.096)+n;const cut=Math.max(h,-(z+.040+(y-.70)*-.55));return Math.min(d,cut)},[-.115,.56,-.125,.115,.81,.125],.0085,(x,y,z)=>{const h=ell(x,y,z,0,.705,.010,.092,.088,.096);const hz=z+.040+(y-.70)*-.55;return h<.006&&hz>-.004?hair:(Math.abs(Math.abs(x)-.045)<.02&&y<.665&&z<-.05?'#f0a58c':skin)});
  Hd.add(new T.Mesh(head,mat('skin')));
  const bod=sdf((x,y,z)=>{let d=ell(x,y,z,0,.40,0,.098,.17,.085);d=smin(d,ell(x,y,z,0,.29,.012,.105,.09,.10),.05);for(const s of[-1,1])d=smin(d,capd(x,y,z,[s*.05,.24,0],[s*.055,.07,0],.05,.038),.03);return d},[-.15,.03,-.14,.15,.59,.14],.011,(x,y,z)=>y>.275?top:'#4f6f9c');Bd.add(new T.Mesh(bod,mat('fabric')));
  Bd.add(solid([['fabric',F.sph(.045,12),{x:.056,y:.038,z:-.018,s:[.85,.75,1.35]},'#d8533f'],['fabric',F.sph(.045,12),{x:-.056,y:.038,z:-.018,s:[.85,.75,1.35]},'#d8533f']]));Hd.add(solid([['gloss',F.sph(.0105,10),{x:.032,y:.682,z:-.084},'#241a18'],['gloss',F.sph(.0105,10),{x:-.032,y:.682,z:-.084},'#241a18']]));
  const ar=[];for(const s of[-1,1]){const a=new T.Group();a.position.set(s*.088,.50,0);a.add(solid([['fabric',F.cap(.030,.11,10),{y:-.065},top],['skin',F.sph(.026,10),{y:-.145},skin]]));Bd.add(a);ar.push([a,s])}
  g.userData.arm=k=>{for(const[a,s]of ar)a.rotation.set(k?1.5:.9,0,s*(k?-.15:.85))};g.userData.arm(0);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});const b=blob(.42,.4,.5);b.position.y=.012;g.add(b);return g}
