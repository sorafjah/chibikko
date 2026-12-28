// 人：読みこみ、色ちがい、歩く・見る・しゃがむ・手をのばす
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {patch,blob} from './gfx.js?v=20261229a';
import {clamp,damp,angd} from './cfg.js?v=20261229a';
const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
// 絵は <img> で読む（fetch(blob:) を止めているページでも 服や顔の絵が出るように）
L.register(p=>{p.textureLoader=new T.TextureLoader(p.options.manager);return{name:'img'}});
const cache={};
export const loadPerson=n=>cache[n]||(cache[n]=L.loadAsync(`model/${n}.glb?v=20261229a`).then(f=>{f.scene.traverse(o=>{if(o.isMesh){const m=o.material;if(!m.userData.fix){m.userData.fix=1;if(m.userData.gain)m.color.multiplyScalar(m.userData.gain);if(/hair|lash/.test(m.name))m.side=T.DoubleSide;m.metalness=0;if(m.name==='skin')m.color.setRGB(1.16,1.0,.90)}}});return f}));
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),e=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),ID=new T.Quaternion(),UP=new T.Vector3(0,1,0);
export class Person{
  // look: {top, bottom, hair, skin, s(大きさ)} 色は指定した所だけ かえる
  constructor(f,look={}){
    this.root=new T.Group();const s=this.body=clone(f.scene);this.root.add(s);this.root.scale.setScalar(look.s||1);this.B={};this.face=[];const mats=new Map();
    s.traverse(o=>{if(o.isBone||/^(hips|spine)$/.test(o.name))this.B[o.name]=o;if(o.isMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;if(o.morphTargetInfluences?.length)this.face.push(o);
      let m=mats.get(o.material);if(!m){m=o.material.clone();const n=m.name,t=/knit|rib/.test(n)?look.top:/denim/.test(n)?look.bottom:/hair/.test(n)?look.hair:null;if(t){const k=new T.Color(t);m.userData.tint=new T.Vector4(k.r,k.g,k.b,1)}m.userData.pt=0;patch(m);mats.set(o.material,m)}o.material=m}});
    this.mix=new T.AnimationMixer(s);this.act={};for(const k of f.animations)this.act[k.name]=this.mix.clipAction(k);for(const k of['Wave','Bow']){this.act[k].setLoop(T.LoopOnce,1);this.act[k].clampWhenFinished=true}
    this.cur=null;this.play('Idle',0);this.mix.update(Math.random()*6);
    this.t=Math.random()*9;this.squat=0;this.squatTo=0;this.smile=.55;this.look=null;this.lookK=0;this.hand={L:null,R:null};this.hk={L:0,R:0};this.hp={L:new T.Vector3(),R:new T.Vector3()};this.yaw=0;this.yawTo=null;this.v=0;this.path=null;this.speed=1;this.lean=0;this.hq=new T.Quaternion();
    this.sh=blob(.75,.6,.55);this.sh.position.y=.012;this.root.add(this.sh);this.lb=new T.Vector3();
    this.H=this.B.hips.position.y;this.bones=Object.values(this.B);this.sv=[];this.save();
  }
  play(n,f=.3){const x=this.act[n];if(this.cur===x&&n!=='Wave'&&n!=='Bow')return;x.reset().play();if(this.cur&&this.cur!==x)x.crossFadeFrom(this.cur,f,false);this.cur=x;this.name=n}
  at(x,z,yaw,y=0){this.root.position.set(x,y,z);if(yaw!==undefined)this.yaw=yaw;this.root.rotation.y=this.yaw;return this}
  walk(pts,speed=1){this.path=pts.map(p=>[...p]);this.speed=speed;return this}
  get walking(){return!!this.path}
  get x(){return this.root.position.x}get z(){return this.root.position.z}
  headPos(v=new T.Vector3()){this.B.head.getWorldPosition(v);v.y+=.09*this.root.scale.y*(1-this.squat*.0);return v}
  faceTo(x,z){this.yawTo=Math.atan2(x-this.x,z-this.z)}
  update(dt){this.t+=dt;const R=this.root;
    if(this.path){const[p]=this.path,dx=p[0]-this.x,dz=p[1]-this.z,L=Math.hypot(dx,dz);if(L<.08+this.v*dt){this.path.shift();if(!this.path.length){this.path=null}}else{this.yaw+=clamp(angd(this.yaw,Math.atan2(dx,dz)),-3.2*dt,3.2*dt);const al=Math.max(0,Math.cos(angd(this.yaw,Math.atan2(dx,dz))));this.v=damp(this.v,this.speed*(.25+.75*al),5,dt);R.position.x+=dx/L*this.v*dt;R.position.z+=dz/L*this.v*dt}}
    if(!this.path){this.v=damp(this.v,0,9,dt);if(this.yawTo!==null){const y=angd(this.yaw,this.yawTo);this.yaw+=clamp(y,-2.6*dt,2.6*dt);if(Math.abs(y)<.02)this.yawTo=null}}
    R.rotation.y=this.yaw;
    if(this.path&&this.name!=='Walk')this.play('Walk',.25);else if(!this.path&&this.name==='Walk')this.play('Idle',.35);
    if((this.name==='Wave'||this.name==='Bow')&&this.cur.paused)this.play('Idle',.4);
    this.act.Walk.timeScale=Math.max(.5,this.v/(1.28*R.scale.y));this.restore();this.mix.update(dt);this.save();
    this.squat=damp(this.squat,this.squatTo,3.6,dt);R.updateMatrixWorld(true);
    if(this.squat>.004)this.crouch(this.squat);
    this.lookK=damp(this.lookK,this.look?1:0,4,dt);if(this.lookK>.01)this.gaze();
    for(const k of['L','R']){this.hk[k]=damp(this.hk[k],this.hand[k]?1:0,5,dt);if(this.hand[k])this.hp[k].lerp(typeof this.hand[k]==='function'?this.hand[k](d):this.hand[k],this.hk[k]<.05?1:1-Math.exp(-9*dt));if(this.hk[k]>.01)this.reach(k,this.hp[k],this.hk[k])}
    const x=(this.t%3.7)/.17,bl=x<1?Math.sin(Math.PI*x):0;for(const m of this.face){const i=m.morphTargetInfluences;i[0]=Math.max(bl,this.shut||0);i[1]=this.smile;if(i.length>2)i[2]=this.brow||0}
    this.sh.scale.set(1+this.squat*.35,1,1+this.squat*.6)}
  // 動きデータの姿勢を おぼえておき、毎回そこから 足す
  save(){let i=0;for(const b of this.bones){const s=this.sv[i++]||(this.sv[i-1]=[new T.Quaternion(),new T.Vector3()]);s[0].copy(b.quaternion);s[1].copy(b.position)}}
  restore(){for(let i=0;i<this.sv.length;i++){this.bones[i].quaternion.copy(this.sv[i][0]);this.bones[i].position.copy(this.sv[i][1])}}
  // 世界の向きで 骨を まわす
  turnW(bn,w){const p=bn.parent;p.getWorldQuaternion(q2);bn.getWorldQuaternion(q3);q3.premultiply(w);bn.quaternion.copy(q2.invert().multiply(q3));bn.updateMatrixWorld(true)}
  aim(bn,child,to){bn.getWorldPosition(a);child.getWorldPosition(b);b.sub(a).normalize();c.copy(to).sub(a).normalize();q.setFromUnitVectors(b,c);this.turnW(bn,q)}
  two(A,Bn,Cn,target,pole){A.getWorldPosition(a);Bn.getWorldPosition(b);Cn.getWorldPosition(c);const l1=a.distanceTo(b),l2=b.distanceTo(c);const t=e.copy(target).sub(a),D=clamp(t.length(),.05,(l1+l2)*.999);t.normalize();const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x));const n=pole.clone().addScaledVector(t,-pole.dot(t)).normalize();const kn=a.clone().addScaledVector(t,x).addScaledVector(n,h),en=a.clone().addScaledVector(t,D);this.aim(A,Bn,kn);this.aim(Bn,Cn,en)}
  crouch(k){const B=this.B,sc=this.root.scale.y,yw=this.yaw,f=new T.Vector3(Math.sin(yw),0,Math.cos(yw)),r=new T.Vector3(Math.cos(yw),0,-Math.sin(yw));
    const ft={},fq={};for(const s of['L','R']){ft[s]=B['foot'+s].getWorldPosition(new T.Vector3());fq[s]=B['foot'+s].getWorldQuaternion(new T.Quaternion());ft[s].addScaledVector(r,(s==='L'?.05:-.05)*k*sc).addScaledVector(f,(s==='L'?.17:-.06)*k*sc)}
    B.hips.position.y=this.H-(this.H-.36)*k;B.hips.position.z=B.hips.position.z*(1-k)-.05*k;B.hips.updateMatrixWorld(true);
    q.setFromAxisAngle(r,.30*k+this.lean);this.turnW(B.spine,q);q.setFromAxisAngle(r,.14*k+this.lean*.6);this.turnW(B.chest,q);
    for(const s of['L','R']){ft[s].y+=(s==='R'?.05:.0)*k*sc;this.two(B['thigh'+s],B['shin'+s],B['foot'+s],ft[s],f.clone().addScaledVector(r,s==='L'?.25:-.25).add(new T.Vector3(0,.35,0)));const w=B['foot'+s].getWorldQuaternion(new T.Quaternion()).invert().premultiply(fq[s]);if(s==='R')w.premultiply(new T.Quaternion().setFromAxisAngle(r,.45*k));this.turnW(B['foot'+s],w)}
    // 手は ひざの上へ
    for(const s of['L','R'])if(!this.hand[s]&&this.hk[s]<.05){B['shin'+s].getWorldPosition(d);d.addScaledVector(f,.02).y+=.09*sc;this.reach(s,d.clone(),k)}
  }
  gaze(){const h=this.B.head,n=this.B.neck,k=this.lookK;if(this.look)this.lb.copy(typeof this.look==='function'?this.look(d):this.look);h.getWorldPosition(a);a.y+=.075*this.root.scale.y;h.getWorldQuaternion(q);b.set(0,0,1).applyQuaternion(q);c.copy(this.lb).sub(a);
    const y0=Math.atan2(b.x,b.z),p0=Math.asin(clamp(b.y,-1,1)),y1=Math.atan2(c.x,c.z),p1=Math.atan2(c.y,Math.hypot(c.x,c.z));
    const dy=clamp(angd(y0,y1),-1.15,1.15)*k,dp=clamp(p1-p0,-.95,.7)*k;const r=new T.Vector3(Math.cos(y0+dy),0,-Math.sin(y0+dy));
    for(const[bn,w]of[[this.B.chest,.12],[n,.36],[h,.52]]){q.setFromAxisAngle(UP,dy*w);this.turnW(bn,q);q.setFromAxisAngle(r,-dp*w);this.turnW(bn,q)}}
  reach(s,to,k){const B=this.B,A=B['arm'+s],Fo=B['fore'+s],H=B['hand'+s];const k0=[A,Fo,H].map(x=>x.quaternion.clone());const f=new T.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw)),r=new T.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    this.two(A,Fo,H,to,new T.Vector3(0,-1,0).addScaledVector(r,s==='L'?.55:-.55).addScaledVector(f,-.35));[A,Fo,H].forEach((x,i)=>{x.quaternion.slerpQuaternions(k0[i],x.quaternion.clone(),k)});A.updateMatrixWorld(true)}
  handPos(s='R',v=new T.Vector3()){return this.B['hand'+s].getWorldPosition(v)}
}
