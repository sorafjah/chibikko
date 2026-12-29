// テーブルクロス：点と 点を ひもで つないで 動かす布。つかんだ所が 手に ついてくる
import * as T from 'three';
import {patch,mat} from './gfx.js?v=20261229b';
export class Cloth{
  // 机の上の面 y=top、x0..x1、z0..z1。over だけ まわりに たれる
  constructor(b,over=.24,n=.062){this.b=b;const W=b.x1-b.x0+over*2,D=b.z1-b.z0+over*2,nx=this.nx=Math.round(W/n)+1,nz=this.nz=Math.round(D/n)+1,N=nx*nz;this.n=N;this.p=new Float32Array(N*3);this.o=new Float32Array(N*3);this.w=new Float32Array(N).fill(1);
    const g=this.g=new T.PlaneGeometry(1,1,nx-1,nz-1),c=new Float32Array(N*3),uv=g.attributes.uv,A=new T.Color('#f4efe6'),B=new T.Color('#c9563c'),dx=W/(nx-1),dz=D/(nz-1);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,X=i*dx-over,Z=j*dz-over,bw=b.x1-b.x0,bd=b.z1-b.z0;const ox=X<0?-X:X>bw?X-bw:0,oz=Z<0?-Z:Z>bd?Z-bd:0,dn=Math.max(ox,oz);const x=b.x0+Math.min(bw,Math.max(0,X))+Math.sign(X-bw/2)*(ox?.012+(oz?.05:0):0),z=b.z0+Math.min(bd,Math.max(0,Z))+Math.sign(Z-bd/2)*(oz?.012+(ox?.05:0)+Math.sin(X*22)*.012*dn/over:0);
      this.p.set([x,b.top+.004-dn,z],k*3);const e=Math.min(X+over,W-over-X,Z+over,D-over-Z);const q=e<.03||e>.075?A:B;c.set([q.r,q.g,q.b],k*3);uv.setXY(k,X/.16,Z/.16)}
    this.o.set(this.p);g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('position',new T.BufferAttribute(this.p,3));
    // むすび：たて・よこ・ななめ・1つとばし
    const C=[];const add=(a,b,l,s)=>C.push([a,b,l,s]);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(i<nx-1)add(k,k+1,dx,1);if(j<nz-1)add(k,k+nx,dz,1);if(i<nx-1&&j<nz-1){const d=Math.hypot(dx,dz);add(k,k+nx+1,d,.35);add(k+1,k+nx,d,.35)}if(i<nx-2)add(k,k+2,dx*2,.12);if(j<nz-2)add(k,k+nx*2,dz*2,.12)}this.C=C;
    const m=mat('fabric').clone();m.side=T.DoubleSide;m.shadowSide=T.DoubleSide;m.userData.pt=0;patch(m);this.mesh=new T.Mesh(g,m);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.grip=null;this.floor=.012;this.acc=0;
    for(let i=0;i<50;i++)this.step(1/60);this.o.set(this.p);this.draw()}
  // いちばん近い所を つかむ（まわりの点も いっしょに にぎる）
  hold(v){let b=0,bd=9;for(let k=0;k<this.n;k++){const d=Math.hypot(this.p[k*3]-v.x,this.p[k*3+1]-v.y,this.p[k*3+2]-v.z);if(d<bd){bd=d;b=k}}const G=[];for(let k=0;k<this.n;k++){const x=this.p[k*3]-this.p[b*3],y=this.p[k*3+1]-this.p[b*3+1],z=this.p[k*3+2]-this.p[b*3+2],d=Math.hypot(x,y,z);if(d<.10)G.push([k,x*.35,y*.35,z*.35])}this.grip={G,to:v.clone(),at:new T.Vector3(this.p[b*3],this.p[b*3+1],this.p[b*3+2])};this.live=true;return this.grip.at.clone()}
  drop(){this.grip=null}
  near(x,z){let b=0,bd=9;for(let k=0;k<this.n;k++){const y=this.p[k*3+1];if(y<this.b.top-.03)continue;const d=Math.hypot(this.p[k*3]-x,this.p[k*3+2]-z);if(d<bd){bd=d;b=k}}return b}
  update(dt){if(!this.live)return;this.acc=Math.min(this.acc+dt,1/20);while(this.acc>=1/60){this.acc-=1/60;this.step(1/60)}this.draw()}
  step(h){const p=this.p,o=this.o,b=this.b,n=this.n,gr=this.grip;
    for(let k=0;k<n;k++){const i=k*3,on=this.tb(p[i],p[i+1],p[i+2]);const f=on?.55:p[i+1]<=this.floor+.002?.4:.975;const vx=(p[i]-o[i])*f,vy=(p[i+1]-o[i+1])*.975,vz=(p[i+2]-o[i+2])*f;o[i]=p[i];o[i+1]=p[i+1];o[i+2]=p[i+2];const L=.07;p[i]+=Math.max(-L,Math.min(L,vx));p[i+1]+=Math.max(-L,Math.min(L,vy))-9.8*h*h;p[i+2]+=Math.max(-L,Math.min(L,vz))}
    if(gr)gr.at.lerp(gr.to,.35);
    for(let it=0;it<9;it++){for(const[a,c,l,s]of this.C){const i=a*3,j=c*3,x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6;if(s<.2&&d>l)continue;const q=(d-l)/d*.5*s;p[i]+=x*q;p[i+1]+=y*q;p[i+2]+=z*q;p[j]-=x*q;p[j+1]-=y*q;p[j+2]-=z*q}
      if(gr)for(const[k,x,y,z]of gr.G){const i=k*3;p[i]=gr.at.x+x;p[i+1]=gr.at.y+y;p[i+2]=gr.at.z+z}
      this.hit(it===8)}}
  tb(x,y,z){const b=this.b;return x>b.x0-.004&&x<b.x1+.004&&z>b.z0-.004&&z<b.z1+.004&&y>b.top-.02&&y<b.top+.012}
  hit(){const p=this.p,b=this.b,e=.005;for(let k=0;k<this.n;k++){const i=k*3,x=p[i],y=p[i+1],z=p[i+2];if(y<this.floor)p[i+1]=this.floor;if(this.body){const q=this.body,dx=x-q.x,dy=(y-q.y)*q.k,dz=z-q.z,d=Math.hypot(dx,dy,dz);if(d<q.r&&d>1e-4){p[i]=q.x+dx/d*q.r;p[i+2]=q.z+dz/d*q.r}}
      if(x>b.x0-e&&x<b.x1+e&&z>b.z0-e&&z<b.z1+e&&y<b.top+.004&&y>b.top-.12){const a=x-b.x0+e,c=b.x1+e-x,d=z-b.z0+e,f=b.z1+e-z,t=b.top+.004-y,m=Math.min(a,c,d,f,t);if(t<=m||this.o[i+1]>=b.top-.002)p[i+1]=b.top+.004;else if(m===a)p[i]=b.x0-e;else if(m===c)p[i]=b.x1+e;else if(m===d)p[i+2]=b.z0-e;else p[i+2]=b.z1+e}}}
  draw(){this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals()}
}
// 落ちる物：はねて ころがる
export class Drop{constructor(o,r=.04,b=.35){this.o=o;this.r=r;this.b=b;this.v=new T.Vector3();this.on=false;this.w=new T.Vector3()}
  go(x,y,z){this.v.set(x,y,z);this.w.set((Math.random()-.5)*9,(Math.random()-.5)*4,(Math.random()-.5)*9);this.on=true;return this}
  update(dt){if(!this.on)return;const p=this.o.position;this.v.y-=9.8*dt;p.addScaledVector(this.v,dt);this.o.rotation.x+=this.w.x*dt;this.o.rotation.z+=this.w.z*dt;if(p.y<this.r&&this.v.y<0){p.y=this.r;if(this.hit&&!this.hd){this.hd=1;this.hit(this)}this.v.y*=-this.b;this.v.x*=.6;this.v.z*=.6;this.w.multiplyScalar(.6);if(Math.abs(this.v.y)<.35){this.v.y=0;if(Math.hypot(this.v.x,this.v.z)<.04)this.on=false}}}}
