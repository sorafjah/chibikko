// 物づくりの道具：形、動かない物をまとめる Static、なめらかな形 sdf
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {mat,SIZE} from './gfx.js?v=20261229b';
const C=new T.Color(),v3=(x,y,z)=>new T.Vector3(x,y,z);

// 色と、メートルに合わせた模様の場所を つける
function finish(g,color,uv){
  if(g.index===null){}const n=g.attributes.position.count;
  if(!g.attributes.color){const c=new Float32Array(n*3);C.set(color??'#fff');for(let i=0;i<n;i++)c.set([C.r,C.g,C.b],i*3);g.setAttribute('color',new T.BufferAttribute(c,3))}
  if(uv){const p=g.attributes.position,q=g.attributes.normal,u=new Float32Array(n*2),s=1/uv;for(let i=0;i<n;i++){const a=Math.abs(q.getX(i)),b=Math.abs(q.getY(i)),c=Math.abs(q.getZ(i));let U,V;if(b>=a&&b>=c){U=p.getX(i);V=p.getZ(i)}else if(a>=c){U=p.getZ(i);V=p.getY(i)}else{U=p.getX(i);V=p.getY(i)}u[i*2]=U*s;u[i*2+1]=V*s}g.setAttribute('uv',new T.BufferAttribute(u,2))}
  for(const k in g.attributes)if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);
  if(!g.index){const ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;g.setIndex(new T.BufferAttribute(ix,1))}
  return g}
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler();
export function xf(o={}){E.set(o.rx||0,o.ry||0,o.rz||0,o.order||'YXZ');Q.setFromEuler(E);const s=o.s||1;return M.compose(v3(o.x||0,o.y||0,o.z||0),Q,Array.isArray(s)?v3(...s):v3(s,s,s))}
// 同じ頂点を まとめて 軽くする（角丸の箱と 押し出し形は もとが ばらばらなので 数分の1になる）
const weld=g=>{g.attributes.uv.array.fill(0);return mergeVertices(g,1e-5)};
export const F={
  box(w,h,d,r=0,cell=9){return r?weld(new RoundedBoxGeometry(w,h,d,r<.025?1:2,Math.min(r,w/2.01,h/2.01,d/2.01))):new T.BoxGeometry(w,h,d,Math.ceil(w/cell-.01)||1,Math.ceil(h/cell-.01)||1,Math.ceil(d/cell-.01)||1)},
  cyl(a,b,h,n=20,open=false){return new T.CylinderGeometry(a,b,h,n,1,open)},
  sph(r,n=18){return new T.SphereGeometry(r,n,Math.ceil(n*.66))},
  cap(r,l,n=12){return new T.CapsuleGeometry(r,l,6,n)},
  lathe(p,n=28){return new T.LatheGeometry(p.map(a=>new T.Vector2(a[0],a[1])),n)},
  tor(r,t,n=32,a=6.2832){return new T.TorusGeometry(r,t,10,n,a)},
  tube(pts,r,n=24,k=8){return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v3(...p))),n,r,k)},
  ext(pts,depth,bev=0,holes){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));if(holes)holes.forEach(h=>s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p)))));const g=new T.ExtrudeGeometry(s,{depth:depth-2*bev,bevelEnabled:!!bev,bevelSize:bev,bevelThickness:bev,bevelSegments:bev<.012?1:3,curveSegments:10});g.translate(0,0,-depth/2+bev);return weld(g)},
  plane(w,h,cell=9){return new T.PlaneGeometry(w,h,Math.ceil(w/cell-.01)||1,Math.ceil(h/cell-.01)||1)},
};
// 動かない物を 材料ごとに 1つにまとめる
export class Static{
  constructor(cell=.3){this.b={};this.col=[];this.cell=cell;this.pics=new T.Group();this.lights=[]}
  geo(m,g,o={},color){finish(g,color,SIZE(m));g.applyMatrix4(xf(o));(this.b[m]||(this.b[m]=[])).push(g);if(o.solid)this.solidOf(g,o);return this}
  solidOf(g,o){g.computeBoundingBox();const b=g.boundingBox;this.solid(b.min.x,b.max.x,b.min.z,b.max.z,b.min.y,b.max.y,o)}
  solid(x0,x1,z0,z1,y0=0,y1=2){this.col.push({x0,x1,z0,z1,y0,y1})}
  box(m,w,h,d,x,y,z,color,o={}){return this.geo(m,F.box(w,h,d,o.r||0,o.cell||this.cell),{x,y:y+h/2,z,...o},color)}   // y は 底
  cyl(m,a,b,h,x,y,z,color,o={}){return this.geo(m,F.cyl(a,b,h,o.n||20),{x,y:y+h/2,z,...o},color)}
  pic(material,w,h,x,y,z,o={}){const p=new T.Mesh(new T.PlaneGeometry(w,h),material);p.position.set(x,y,z);p.rotation.set(o.rx||0,o.ry||0,o.rz||0,'YXZ');this.pics.add(p);return p}
  build(name,bake){const g=new T.Group();g.name=name;let off=0;this.meshes=[];
    for(const k in this.b){const q=mergeGeometries(this.b[k]);const n=q.attributes.position.count,B=new Uint8Array(n*3).fill(128);
      if(bake&&bake.length>=(off+n)*3)B.set(bake.subarray(off*3,(off+n)*3));q.setAttribute('bake',new T.BufferAttribute(B,3,true));
      const m=new T.Mesh(q,mat(k,true));m.name=k;m.receiveShadow=k!=='glow'&&k!=='glass';m.castShadow=k!=='glow'&&k!=='glass';if(k==='glass')m.renderOrder=3;m.userData.off=off;off+=n;g.add(m);this.meshes.push(m)}
    this.count=off;this.bakeOK=!!bake&&bake.length===off*3;g.add(this.pics);this.b=null;g.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix()});return g}
}
// 動く物用：いくつかの形を材料ごとに まとめて 1つのグループにする  parts=[[材料,形,場所,色],...]
export function solid(parts,o={}){const by={},g=new T.Group();for(const[m,q,p,c]of parts){finish(q,c,SIZE(m));q.applyMatrix4(xf(p||{}));(by[m]||(by[m]=[])).push(q)}
  for(const k in by){const m=new T.Mesh(mergeGeometries(by[k]),mat(k));m.castShadow=o.shadow!==false&&k!=='glow'&&k!=='glass';m.receiveShadow=k!=='glow'&&k!=='glass';if(k==='glass')m.renderOrder=3;g.add(m)}return g}

// ---- なめらかな形：f(x,y,z)=表面までの きょり。色は col(x,y,z)
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export const ell=(x,y,z,cx,cy,cz,a,b,c)=>{const X=(x-cx)/a,Y=(y-cy)/b,Z=(z-cz)/c,k=Math.hypot(X,Y,Z);return(k-1)*Math.min(a,b,c)};
export const capd=(x,y,z,a,b,r,r2=r)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];let t=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz||1);t=t<0?0:t>1?1:t;return Math.hypot(px-bx*t,py-by*t,pz-bz*t)-(r+(r2-r)*t)};
export function sdf(f,[x0,y0,z0,x1,y1,z1],h,col){
  const nx=Math.ceil((x1-x0)/h)+1,ny=Math.ceil((y1-y0)/h)+1,nz=Math.ceil((z1-z0)/h)+1,V=new Float32Array(nx*ny*nz),I=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[I(i,j,k)]=f(x0+i*h,y0+j*h,z0+k*h);
  const id=new Int32Array(nx*ny*nz).fill(-1),P=[],ix=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,a=0,b=0,c=0,s=0;const v=[];for(let q=0;q<8;q++){const w=V[I(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(w);if(w<0)s++}if(!s||s===8)continue;
    for(const[p,q]of ED){if(v[p]<0!==v[q]<0){const t=v[p]/(v[p]-v[q]);a+=(p&1)+((q&1)-(p&1))*t;b+=(p>>1&1)+((q>>1&1)-(p>>1&1))*t;c+=(p>>2)+((q>>2)-(p>>2))*t;n++}}
    id[I(i,j,k)]=P.length/3;P.push(x0+(i+a/n)*h,y0+(j+b/n)*h,z0+(k+c/n)*h)}
  const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?ix.push(a,c,b,a,d,c):ix.push(a,b,c,a,c,d)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=V[I(i,j,k)]<0;
    if(s!==V[I(i+1,j,k)]<0)quad(id[I(i,j-1,k-1)],id[I(i,j,k-1)],id[I(i,j,k)],id[I(i,j-1,k)],!s);
    if(s!==V[I(i,j+1,k)]<0)quad(id[I(i-1,j,k-1)],id[I(i-1,j,k)],id[I(i,j,k)],id[I(i,j,k-1)],!s);
    if(s!==V[I(i,j,k+1)]<0)quad(id[I(i-1,j-1,k)],id[I(i,j-1,k)],id[I(i,j,k)],id[I(i-1,j,k)],!s)}
  const g=new T.BufferGeometry(),n=P.length/3,N=new Float32Array(n*3),K=new Float32Array(n*3),e=h*.6;
  for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e);const l=Math.hypot(a,b,c)||1;N.set([a/l,b/l,c/l],i*3);C.set(col?col(x,y,z):'#fff');K.set([C.r,C.g,C.b],i*3)}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(K,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));g.setIndex(ix);return g}
const ED=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];

// ---- 道さがし（家具を よけて歩く）
export class Nav{
  constructor(col,b,top=.62,r=.17,h=.13){this.b=b;this.h=h;const W=this.W=Math.ceil((b[1]-b[0])/h),H=this.H=Math.ceil((b[3]-b[2])/h);this.g=new Uint8Array(W*H);
    for(const c of col){if(c.y0>top||c.y1<.09)continue;const a=Math.ceil((c.x0-r-b[0])/h-.5),A=Math.floor((c.x1+r-b[0])/h-.5)+1,z=Math.ceil((c.z0-r-b[2])/h-.5),Z=Math.floor((c.z1+r-b[2])/h-.5)+1;for(let j=Math.max(0,z);j<Math.min(H,Z);j++)for(let i=Math.max(0,a);i<Math.min(W,A);i++)this.g[j*W+i]=1}}
  cell(x,z){return[Math.min(this.W-1,Math.max(0,Math.floor((x-this.b[0])/this.h))),Math.min(this.H-1,Math.max(0,Math.floor((z-this.b[2])/this.h)))]}
  free(i,j){let best=null,bd=1e9;for(let r=0;r<14&&!best;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){if(Math.max(Math.abs(x),Math.abs(y))!==r)continue;const a=i+x,b=j+y;if(a<0||b<0||a>=this.W||b>=this.H||this.g[b*this.W+a])continue;const d=x*x+y*y;if(d<bd){bd=d;best=[a,b]}}return best||[i,j]}
  see(a,b){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2);for(let k=0;k<=n;k++){const t=k/n,i=Math.round(a[0]+(b[0]-a[0])*t),j=Math.round(a[1]+(b[1]-a[1])*t);if(this.g[j*this.W+i])return false}return true}
  path(x0,z0,x1,z1){const W=this.W,H=this.H,s=this.free(...this.cell(x0,z0)),e=this.free(...this.cell(x1,z1)),N=W*H,g=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),open=[[0,s[1]*W+s[0]]];g[s[1]*W+s[0]]=0;const end=e[1]*W+e[0];
    const push=(f,n)=>{let i=open.length;open.push([f,n]);while(i){const p=i-1>>1;if(open[p][0]<=f)break;open[i]=open[p];i=p}open[i]=[f,n]},pop=()=>{const t=open[0],l=open.pop();if(open.length){let i=0;for(;;){let c=i*2+1;if(c>=open.length)break;if(c+1<open.length&&open[c+1][0]<open[c][0])c++;if(open[c][0]>=l[0])break;open[i]=open[c];i=c}open[i]=l}return t};
    while(open.length){const[,n]=pop();if(n===end)break;const i=n%W,j=n/W|0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){if(!x&&!y)continue;const a=i+x,b=j+y;if(a<0||b<0||a>=W||b>=H||this.g[b*W+a]||this.g[j*W+a]||this.g[b*W+i])continue;const d=g[n]+Math.hypot(x,y),m=b*W+a;if(d<g[m]){g[m]=d;from[m]=n;push(d+Math.hypot(a-e[0],b-e[1]),m)}}}
    if(from[end]<0&&end!==s[1]*W+s[0])return[[x1,z1]];let p=[],n=end;while(n>=0){p.push([n%W,n/W|0]);n=from[n]}p.reverse();const o=[];let k=0;while(k<p.length-1){let m=p.length-1;while(m>k+1&&!this.see(p[k],p[m]))m--;o.push(p[m]);k=m}
    return o.length?o.map(q=>[this.b[0]+(q[0]+.5)*this.h,this.b[2]+(q[1]+.5)*this.h]):[[x1,z1]]}
}
