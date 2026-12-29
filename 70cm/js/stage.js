// 3つの場所で共通に使う物：空、日ざし、犬、カーテン、植木など
import * as T from 'three';
import {patch,mat,blob,glowTex} from './gfx.js?v=20261229b';
import {F,solid,sdf,smin,ell,capd} from './kit.js?v=20261229b';
import {makeDog} from './dog/index.js?v=20261229b';
import {CFG,clamp,damp,angd} from './cfg.js?v=20261229b';
export function sky(top='#4f8fd6',hor='#cfe4f3',sunDir=[.3,.6,.7],cloud=.6){
  const m=patch(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:new T.Color(top)},b:{value:new T.Color(hor)},s:{value:new T.Vector3(...sunDir).normalize()},k:{value:cloud}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 a,b,s;uniform float k;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(b,a,pow(clamp(y*1.25,0.,1.),.62));vec2 p=v.xz/(y+.16)*1.5;float q=0.,w=.5;for(int i=0;i<5;i++){q+=w*n(p);p=p*2.1+3.7;w*=.5;}
    float cl=smoothstep(.50,.78,q)*k*smoothstep(.02,.22,v.y);c=mix(c,vec3(1.,.985,.96),cl*.85);float e=max(dot(v,s),0.);c+=vec3(1.,.82,.55)*(pow(e,8.)*.16+pow(e,400.)*2.5);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`}));
  const o=new T.Mesh(new T.SphereGeometry(60,24,16),m);o.frustumCulled=false;o.renderOrder=-10;return o}
export function sunLight(sc,dir,color,power,half,o={}){const l=new T.DirectionalLight(color,power);const d=new T.Vector3(...dir).normalize();l.userData.d=d;l.castShadow=true;l.shadow.mapSize.set(o.map||CFG.gfx.shadow,o.map||CFG.gfx.shadow);const c=l.shadow.camera;c.left=-half;c.right=half;c.top=half;c.bottom=-half;c.near=.5;c.far=o.far||34;l.shadow.bias=-.0005;l.shadow.normalBias=o.nb??.025;l.shadow.radius=o.radius||3;const D=o.dist||16;
  l.aim=(x,y,z)=>{const s=half*2/(o.map||CFG.gfx.shadow)*8;x=Math.round(x/s)*s;z=Math.round(z/s)*s;l.target.position.set(x,y,z);l.position.copy(d).multiplyScalar(D).add(l.target.position);l.target.updateMatrixWorld()};l.aim(0,0,0);sc.add(l,l.target);return l}
// 犬モコ
export class Dog{
  constructor(size=1.4,shells=7){this.g=makeDog({size,shells,act:'nap'});this.t=0;this.yaw=0;this.path=null;this.v=0;this.size=size;this.sp=.42*size;this.act='nap';const b=blob(.8*size*.75,.95*size*.75,.6);b.position.y=.01;this.g.add(b);this.ready=this.g.userData.ready.then(()=>{this.g.traverse(o=>{if(o.isMesh)o.frustumCulled=false;const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m&&patch(m))})})}
  at(x,z,yaw){this.g.position.set(x,0,z);this.yaw=yaw;return this}
  do(a){this.act=a;if(!this.path)this.g.userData.act(a);return this}
  walk(pts,then='stand',act='sneak',sp){this.path=pts.map(p=>[...p]);this.then=then;this.now=sp||this.sp;this.g.userData.act(act)}
  get x(){return this.g.position.x}get z(){return this.g.position.z}
  head(v){return this.g.userData.head?this.g.userData.head(v):v.copy(this.g.position)}
  update(dt){this.t+=dt;if(this.path){const p=this.path[0],dx=p[0]-this.x,dz=p[1]-this.z,L=Math.hypot(dx,dz);if(L<.06){this.path.shift();if(!this.path.length){this.path=null;this.do(this.then)}}else{const a=angd(this.yaw,Math.atan2(dx,dz));this.yaw+=clamp(a,-2.4*dt,2.4*dt);const s=this.now*Math.max(.15,Math.cos(a))*dt;this.g.position.x+=dx/L*s;this.g.position.z+=dz/L*s}}
    else if(this.yawTo!=null){const a=angd(this.yaw,this.yawTo);this.yaw+=clamp(a,-3*dt,3*dt);if(Math.abs(a)<.03)this.yawTo=null}
    const k=this.rear||0;this.g.rotation.set(-k*.62,this.yaw,0,'YXZ');this.g.position.y=k*.20*this.size;this.g.userData.update(this.t)}
}
// ひだのある布
export function drape(w,h,folds,depth,o={}){const n=folds*8,g=new T.PlaneGeometry(w,h,n,o.seg||6),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/w+.5,y=p.getY(i)/h+.5;const k=o.even?1:.7+.3*(1-y);p.setZ(i,Math.sin(u*folds*6.283+Math.sin(u*9)*.5)*depth*k+Math.sin(u*31+y*3)*depth*.12)}g.computeVertexNormals();return g}
// 木・しげみ（こまかな葉の かたまり）
export function bush(rx,ry,rz,h=.12,seed=1){const s=seed*7.3;return sdf((x,y,z)=>ell(x,y,z,0,0,0,rx,ry,rz)+(Math.sin(x*9+s)*Math.sin(y*8+s*2)*Math.sin(z*9+s*3))*Math.min(.09,rx*.14)+Math.sin(x*23+s)*Math.sin(y*21)*Math.sin(z*22)*Math.min(.035,rx*.09),[-rx*1.3-.16,-ry*1.3-.16,-rz*1.3-.16,rx*1.3+.16,ry*1.3+.16,rz*1.3+.16],h,(x,y,z)=>new T.Color().setHSL(.27+Math.sin(x*5+s)*.02,.34,.42+.16*clamp(y/ry)+Math.sin(x*17+z*13)*.04))}
// ひかりの つぶ
export function motes(n,box,size=.02,color='#ffe9b8'){const g=new T.BufferGeometry(),p=new Float32Array(n*3),s=[];for(let i=0;i<n;i++){p.set([box[0]+Math.random()*(box[3]-box[0]),box[1]+Math.random()*(box[4]-box[1]),box[2]+Math.random()*(box[5]-box[2])],i*3);s.push([Math.random()*6.3,.4+Math.random(),p[i*3],p[i*3+1],p[i*3+2]])}
  g.setAttribute('position',new T.BufferAttribute(p,3));const m=patch(new T.PointsMaterial({map:glowTex(),size,color,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}));const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=5;let t=0;o.tick=(dt,push)=>{t+=dt;for(let i=0;i<n;i++){const q=s[i];let x=q[2]+Math.sin(t*.23*q[1]+q[0])*.12,y=q[3]+Math.sin(t*.31*q[1]+q[0]*2)*.1,z=q[4]+Math.cos(t*.27*q[1]+q[0])*.12;if(push){const dx=x-push.x,dy=y-push.y,dz=z-push.z,d=Math.hypot(dx,dy,dz)||1,k=.05/(d*d+.12);x+=dx/d*k;y+=dy/d*k;z+=dz/d*k}p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z}g.attributes.position.needsUpdate=true};return o}
export const hide=o=>{o.visible=false;return o};
