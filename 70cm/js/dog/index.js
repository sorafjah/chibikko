import * as T from 'three';
import {loadDog,Dog} from './dog.js';
import {DogAct} from './dogact.js';
const S=Math.sin;
const ACTS=[['sit','すわる'],['stand','立つ'],['sneak','しのびあし'],['run','はしる'],['toboke','とぼける'],['paw','おて'],['hengao','へんがお'],['belly','ぽんぽこ'],['eat','もぐもぐ'],['lick','ぺろり'],['shifty','しらんぷり'],['hide','かくれる'],['nap','ねる']];
const V0={sneak:3,run:10.5};
// しぐさ：t=始まってからの秒
const DO={
  sit(A,t){A.pose='sit';A.happy=.3;A.f={open:.95,pupil:.55}},
  stand(A,t){A.pose='stand';A.happy=.55;A.f={open:.95,pupil:.55,tongue:.5,jaw:9}},
  sneak(A,t){A.pose='crouch';A.v=V0.sneak;A.happy=.1;A.f={open:1,pupil:.4,ef:14,brow:.4}},
  run(A,t){A.pose='stand';A.v=V0.run;A.run=Math.min(1,A.run+.05);A.happy=.4;A.f={open:.95,tongue:.9,jaw:15,ef:26,pupil:.5}},
  toboke(A,t,dt){A.pose='sit';A.free=1;const s=S(t*1.7)>=0?1:-1,b=S(t*9);A.ts=(A.ts||0)+(s-(A.ts||0))*Math.min(1,dt*7);A.tilt=13*A.ts;A.nod=-18;A.gazeX=.55*s;A.gazeY=.42;A.happy=.35;A.f={open:1,pupil:.6,brow:.7+.4*b,chL:.7+.5*b,chR:.7+.5*b,jaw:5+3*b,eL:b*7,eR:-b*7}},
  paw(A,t){A.pose='paw';A.nod=S(t*9)*3;const w=S(t*2.2)>-.2;A.tilt=w?-10:4;A.happy=.8;A.f={open:w?0:.95,happy:w?1:0,pupil:.7,tongue:.9,jaw:15,brow:.5}},
  hengao(A,t){A.pose='sit';const s=S(t*5);A.tilt=s*9;A.nod=2;A.gazeX=0;A.gazeY=-.12;A.happy=.5;A.f={open:1,pupil:.45,cross:1,tongue:1,jaw:15,chL:1.5+.3*s,chR:1.5-.3*s,brow:.8,browD:S(t*2.5)>0?1:-1,eL:s*22,eR:s*22,noBlink:1}},
  belly(A,t,dt){A.pose='belly';A.rate=6;A.free=1;A.tilt=S(t*5.5)*8;A.happy=.8;const h=t>.8;A.f={open:h?0:.8,happy:h?1:0,pupil:.6,tongue:.9,jaw:14};if(h&&((t*1.75|0)!==((t-dt)*1.75|0)))A.jv+=2.3},
  eat(A,t){A.pose='eat';A.eatT=1;A.free=1;A.happy=.9;A.mess=Math.min(1,.2+t*.2);A.f={open:.55,happy:.75};if(t>(A.nb||0)){A.nb=t+.56;A.bite()}},
  lick(A,t){A.pose='sit';A.happy=.4;A.mess=Math.max(0,A.mess-.004);A.lickN=.1;A.f={open:.9,pupil:.7}},
  shifty(A,t){A.pose='sit';A.free=1;A.gazeX=S(t*.9)>0?.38:-.38;A.gazeY=.05;A.happy=.05;A.f={open:1,pupil:.7,ef:18,sad:.3,brow:.4+.3*S(t*5),chL:1.1,chR:1.1}},
  // ちびっこ目線で足した しぐさ
  bark(A,t){A.pose='stand';const q=t%.62,p=q<.2;A.happy=.15;A.nod=p?-16:2;if(q<.03&&!A._b){A.jv+=1.6;A._b=1}if(q>.1)A._b=0;A.f={open:1,pupil:.35,jaw:p?30:3,ef:-4,tongue:p?.3:0,noBlink:1}},
  wake(A,t){A.pose='stand';A.happy=.1;A.f={open:1,pupil:.4,ef:4,noBlink:1}},
  kiss(A,t){A.pose='stand';A.happy=.95;A.lickN=.1;A.nod=-4;A.f={open:.7,happy:.5,pupil:.75}},
  hide(A,t){A.pose='hide';A.free=1;A.happy=.05;const p=t%4>2.6;A.f={open:p?1:0,ef:40,sad:.7,pupil:.8}},
  nap(A,t){A.pose='lie';A.free=1;A.happy=.02;A.nod=6;A.f={open:0,ef:16}}};
let data=null;
export const makeDog=(o={})=>{const g=new T.Group(),inner=new T.Group(),u=g.userData;g.add(inner);inner.scale.setScalar(.14*(o.size||1));
  let dog=null,A=null,last=null,cam=[0,4,14],act=o.act||'sit',at=0,target=null;const look=new T.Vector3(),inv=new T.Matrix4();
  const toL=v=>{look.copy(v).applyMatrix4(inv.copy(inner.matrixWorld).invert());return[look.x,look.y,look.z]};
  u.actions=ACTS;u.view={dist:1.7,target:[0,.46,0],dir:[.42,.24,1]};
  u.act=k=>{if(DO[k]){act=k;at=0;if(A)A.nb=0}};
  // 見る相手（THREE.Vector3、世界の座標）。null ならカメラを見る
  u.lookAt=v=>{target=v||null};
  // 光の向きと色を、ゲームの場面に合わせる
  u.light=l=>{if(!dog)return void u.ready.then(()=>u.light(l)).catch(()=>{});const U=dog.lightU,C=(k,a)=>a&&U[k].value.set(a[0],a[1],a[2]);C('uSunC',l.color);C('uSky',l.sky);C('uGnd',l.ground);C('uAmb',l.sky);C('uBackC',l.back);if(l.dir)U.uSun.value.set(...l.dir).normalize()};
  u.update=t=>{const dt=last===null?1/60:Math.min(1/30,Math.max(0,t-last));last=t;if(!A||dt<=0)return;if(target){inner.updateWorldMatrix(true,false);cam=toL(target)}
    at+=dt;A.v=0;A.air=0;A.tilt=A.nod=A.shake=A.sniff=0;A.free=0;A.rate=9;A.gazeX=A.gazeY=undefined;if(act!=='run')A.run*=Math.exp(-dt*8);const m=A.mess;DO[act](A,at,dt);if(act!=='eat'&&act!=='lick')A.mess=Math.max(0,m-dt*.3);A.f.mess=A.mess;A.look=A.free?null:cam;A.lookMax=act==='run'||act==='sneak'?25:62;A.tick(dt)};
  data=data||loadDog(o.base||'model/dog/');
  u.ready=data.then(D=>{dog=new Dog(D,'akashiba',{shells:o.shells||16});inner.add(dog.root);u.dog=dog;const U=dog.lightU;U.uSun.value.set(.42,.72,.56).normalize();U.uSunC.value.set(1.05,.97,.86);U.uSky.value.set(.52,.56,.62);U.uGnd.value.set(.34,.31,.28);U.uAmb.value.set(.55,.56,.58);U.uBack.value.set(-.5,.45,-.8).normalize();U.uBackC.value.set(.5,.5,.48);
    dog.base.onBeforeRender=(r,s,c)=>{if(!target)cam=toL(look.setFromMatrixPosition(c.matrixWorld))};
    A=new DogAct(dog);A.mess=0;u.mind=A;A.tick(1/60);u.head=v=>(v||new T.Vector3()).set(...A.head()).applyMatrix4(inner.matrixWorld);return g});
  u.ready.catch(e=>{data=null;console.error('柴犬を読みこめませんでした',e)});
  u.dispose=()=>{if(dog){dog.root.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material)m.material.dispose()});dog.sh.uMor.value&&dog.sh.uMor.value.dispose()}};
  return g};
