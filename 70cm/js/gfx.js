// 絵づくり：描画、材料、テクスチャ（すべてコードで描く）
import * as T from 'three';
import {CFG,rnd} from './cfg.js?v=20261229a';

// ぜんぶの材料で 共有する 画面の調子（色の うすれ、注目の輪、まわりの暗さ）
export const G={
  uRes:{value:new T.Vector2(1,1)},uSat:{value:1},uFoc:{value:new T.Vector3(.5,.5,.4)},uFocK:{value:0},
  uVig:{value:CFG.view.vig},uTin:{value:new T.Vector4(1,.8,.5,0)},uDim:{value:1},uBakeK:{value:1}};
const GPARS=`uniform vec2 uRes;uniform float uSat,uFocK,uVig,uDim,uBakeK;uniform vec3 uFoc;uniform vec4 uTin;
vec3 grade(vec3 c){vec2 q=gl_FragCoord.xy/uRes;float a=uRes.x/uRes.y,l=dot(c,vec3(.3,.59,.11));
 float d=length((q-uFoc.xy)*vec2(a,1.)),f=smoothstep(uFoc.z*.55,uFoc.z*1.5,d)*uFocK;
 c=mix(vec3(l),c,uSat*(1.-f*.45));c*=mix(1.,mix(1.07,.80,f),uFocK);
 vec2 e=(q-vec2(.5,.5))*vec2(1.,.92);float v=smoothstep(.34,.80,length(e));c*=1.-uVig*v*v;
 return mix(c,uTin.rgb,uTin.a*(.25+.75*smoothstep(.15,.62,length(e))))*uDim;}
`;
export function patch(m,o={}){
  if(m.userData.pt)return m;m.userData.pt=1;
  const tint=m.userData.tint;
  if(m.isShaderMaterial){Object.assign(m.uniforms,G);
    m.fragmentShader=m.fragmentShader.replace('void main',GPARS+'void main').replace(/}\s*$/,'gl_FragColor.rgb=grade(gl_FragColor.rgb);}');return m}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,G);if(tint)s.uniforms.uTint={value:tint};
    if(o.bake){s.vertexShader='attribute vec3 bake;varying vec3 vBk;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBk=bake;');}
    let f=s.fragmentShader;
    f=(o.bake?'varying vec3 vBk;\n':'')+(tint?'uniform vec4 uTint;\n':'')+GPARS+f;
    if(tint)f=f.replace('#include <color_fragment>','#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,uTint.rgb*clamp(l*3.2,.25,1.9),uTint.a);}');
    if(o.bake)f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      vec3 bk=vBk*vBk*4.*uBakeK;reflectedLight.indirectDiffuse=bk*material.diffuseColor;reflectedLight.indirectSpecular*=clamp(dot(bk,vec3(.4))+.05,0.,1.);`);
    f=f.replace(/}\s*$/,'gl_FragColor.rgb=grade(gl_FragColor.rgb);}');
    s.fragmentShader=f};
  m.customProgramCacheKey=()=>'cb'+(o.bake?1:0)+(tint?1:0);
  return m}

export function makeRenderer(canvas){
  const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1;
  return R}

// 映りこみ用の 小さな景色
export function envMap(R,kind){
  const s=new T.Scene(),box=(x,y,z,w,h,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  if(kind==='home'){s.background=new T.Color(.36,.31,.26);box(0,1,5,7,4,'#eaf2ff',5);box(0,4,0,8,8,'#fff3e0',.8);box(0,-3,0,9,9,'#a5744a',.45);box(3,2,-4,2,1.4,'#ffe2b8',4)}
  if(kind==='street'){s.background=new T.Color(.62,.74,.95);box(0,-4,0,30,30,'#8a8378',.5);box(8,2.4,0,18,5,'#c9b8a0',.6);box(-8,2.4,0,18,5,'#b8a894',.5);box(4,6,5,3,3,'#fff0cf',16)}
  if(kind==='mall'){s.background=new T.Color(.45,.43,.42);box(0,6,0,6,9,'#eaf3ff',4.5);for(let i=-2;i<3;i++){box(6,1,i*2.2,1.8,2.4,['#ffe6c0','#fff','#ffd0c8','#dff0ff','#fff2cc'][i+2],2.6);box(-6,1,i*2.2,1.8,2.4,['#fff','#ffdcb0','#e6f4ff','#fff','#ffe0ea'][i+2],2.6)}box(0,-4,0,12,12,'#d8d0c4',.7)}
  const p=new T.PMREMGenerator(R),t=p.fromScene(s,.03).texture;p.dispose();return t}

// ---------------- テクスチャ
const TC={};
function tex(key,px,draw,srgb=true){if(TC[key])return TC[key];const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');draw(x,px,rnd(key.length*77+key.charCodeAt(0)));
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return TC[key]=t}
const g8=v=>{v=Math.max(0,Math.min(255,v|0));return`rgb(${v},${v},${v})`};
function noise(x,p,R,base,amp,n=1){const d=x.getImageData(0,0,p,p),a=d.data;for(let i=0;i<a.length;i+=4){const v=(R()-.5)*amp;a[i]+=v;a[i+1]+=v;a[i+2]+=v}x.putImageData(d,0,0)}
function blotch(x,p,R,n,r,a,cols){for(let i=0;i<n;i++){const X=R()*p,Y=R()*p,q=r*(.4+R());for(const ox of[-p,0,p])for(const oy of[-p,0,p]){if(X+ox+q<0||X+ox-q>p||Y+oy+q<0||Y+oy-q>p)continue;const g=x.createRadialGradient(X+ox,Y+oy,0,X+ox,Y+oy,q);const c=cols[i%cols.length];g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(X+ox-q,Y+oy-q,q*2,q*2)}}}
export const TX={
  plain:()=>null,
  plaster:()=>tex('plaster',256,(x,p,R)=>{x.fillStyle='#f6f6f6';x.fillRect(0,0,p,p);blotch(x,p,R,60,40,.10,['215,212,208','255,255,255']);noise(x,p,R,0,9)}),
  fabric:()=>tex('fabric',256,(x,p,R)=>{x.fillStyle='#efefef';x.fillRect(0,0,p,p);for(let i=0;i<p;i+=4)for(let j=0;j<p;j+=4){x.fillStyle=g8(((i+j)/4%2?232:252)-R()*22);x.fillRect(i,j,3.4,3.4)}noise(x,p,R,0,16)}),
  rug:()=>tex('rugs',512,(x,p,R)=>{x.fillStyle='#e6e2da';x.fillRect(0,0,p,p);for(let i=0;i<16000;i++){const v=205+R()*50;x.strokeStyle=`rgba(${v|0},${v-3|0},${v-10|0},.55)`;x.lineWidth=1.6;const a=R()*p,b=R()*p,t=R()*6.3;x.beginPath();x.moveTo(a,b);x.lineTo(a+Math.cos(t)*8,b+Math.sin(t)*8);x.stroke()}}),
  floor:()=>tex('floorwood',1024,(x,p,R)=>{const n=8,h=p/n;for(let i=0;i<n;i++){let X=-R()*p*.6;const st=[];while(X<p){st.push(X);X+=p*(.45+R()*.3)}st.forEach((s,k)=>{const e=st[k+1]??p*1.5,l=52+R()*9,hu=27+R()*5;x.save();x.beginPath();x.rect(s,i*h,e-s,h);x.clip();x.fillStyle=`hsl(${hu},42%,${l}%)`;x.fillRect(s,i*h,e-s,h);
      for(let q=0;q<46;q++){const y=i*h+R()*h,w=R()*2.2+.3;x.strokeStyle=`hsla(${hu-4},45%,${l-(8+R()*16)}%,${.10+R()*.18})`;x.lineWidth=w;x.beginPath();x.moveTo(s,y);const a=(R()-.5)*16;x.bezierCurveTo(s+(e-s)*.3,y+a,s+(e-s)*.6,y-a,e,y+(R()-.5)*8);x.stroke()}
      if(R()<.4){const kx=s+R()*(e-s),ky=i*h+h*(.3+R()*.4);for(let q=5;q>0;q--){x.strokeStyle=`hsla(${hu-6},50%,32%,${.12})`;x.beginPath();x.ellipse(kx,ky,q*4,q*2.2,0,0,7);x.stroke()}}x.restore();x.fillStyle='rgba(50,26,10,.55)';x.fillRect(s,i*h,1.5,h)});x.fillStyle='rgba(50,26,10,.5)';x.fillRect(0,i*h,p,1.6)}noise(x,p,R,0,7)}),
  wood:()=>tex('woodg',512,(x,p,R)=>{x.fillStyle='#f0e6d8';x.fillRect(0,0,p,p);for(let i=0;i<150;i++){const y=R()*p,a=(R()-.5)*22;for(const o of[-p,0,p]){x.strokeStyle=`rgba(${120+R()*40|0},${80+R()*30|0},${45},${.05+R()*.13})`;x.lineWidth=.5+R()*3;x.beginPath();x.moveTo(0,y+o);x.bezierCurveTo(p*.3,y+a+o,p*.7,y-a+o,p,y+o);x.stroke()}}noise(x,p,R,0,8)}),
  asphalt:()=>tex('asph',512,(x,p,R)=>{x.fillStyle='#6d6d70';x.fillRect(0,0,p,p);blotch(x,p,R,40,90,.16,['60,60,64','130,128,124']);for(let i=0;i<15000;i++){const v=70+R()*110;x.fillStyle=`rgba(${v|0},${v|0},${v+3|0},.6)`;const s=1+R()*2.4;x.fillRect(R()*p,R()*p,s,s)}for(let i=0;i<3;i++){x.strokeStyle='rgba(30,30,32,.35)';x.lineWidth=1.2;let a=R()*p,b=R()*p;x.beginPath();x.moveTo(a,b);for(let k=0;k<14;k++){a+=(R()-.4)*30;b+=(R()-.5)*30;x.lineTo(a,b)}x.stroke()}}),
  paver:()=>tex('paver',512,(x,p,R)=>{x.fillStyle='#8a8178';x.fillRect(0,0,p,p);const c=8,w=p/c,h=p/(c*2);for(let j=0;j<c*2;j++)for(let i=-1;i<c;i++){const X=i*w+(j%2?w/2:0),l=62+R()*13,hu=22+R()*18;for(const o of[0,p]){x.fillStyle=`hsl(${hu},${9+R()*9}%,${l}%)`;x.fillRect(X+o+1.6,j*h+1.6,w-3,h-3);x.fillStyle='rgba(255,255,255,.13)';x.fillRect(X+o+1.6,j*h+1.6,w-3,2)}}blotch(x,p,R,24,70,.13,['80,70,60','200,195,185']);noise(x,p,R,0,20)}),
  concrete:()=>tex('concr',512,(x,p,R)=>{x.fillStyle='#cfccc6';x.fillRect(0,0,p,p);blotch(x,p,R,70,60,.12,['150,145,138','235,232,226']);for(let i=0;i<500;i++){x.fillStyle=`rgba(90,86,80,${R()*.3})`;x.beginPath();x.arc(R()*p,R()*p,R()*1.8,0,7);x.fill()}noise(x,p,R,0,14)}),
  block:()=>tex('blockw',512,(x,p,R)=>{x.fillStyle='#8f8b84';x.fillRect(0,0,p,p);const h=p/4,w=p/2;for(let j=0;j<4;j++)for(let i=-1;i<2;i++){const X=i*w+(j%2?w/2:0),v=188+R()*20;for(const o of[0,p]){x.fillStyle=`rgb(${v|0},${v-3|0},${v-9|0})`;x.fillRect(X+o+3,j*h+3,w-6,h-6)}}blotch(x,p,R,40,60,.12,['120,115,105','230,226,220']);noise(x,p,R,0,22)}),
  brick:()=>tex('brickw',512,(x,p,R)=>{x.fillStyle='#d6cdbf';x.fillRect(0,0,p,p);const r=12,c=4,w=p/c,h=p/r;for(let j=0;j<r;j++)for(let i=-1;i<c;i++){const X=i*w+(j%2?w/2:0),l=212+R()*40;for(const o of[0,p]){x.fillStyle=g8(l);x.fillRect(X+o+2,j*h+2,w-4,h-4)}}noise(x,p,R,0,22)}),
  siding:()=>tex('sidi',256,(x,p,R)=>{x.fillStyle='#f3f3f3';x.fillRect(0,0,p,p);for(let j=0;j<8;j++){const g=x.createLinearGradient(0,j*32,0,j*32+32);g.addColorStop(0,'#fff');g.addColorStop(.86,'#ececec');g.addColorStop(.9,'#9a9a9a');g.addColorStop(1,'#d8d8d8');x.fillStyle=g;x.fillRect(0,j*32,p,32)}noise(x,p,R,0,8)}),
  terrazzo:()=>tex('terra',1024,(x,p,R)=>{x.fillStyle='#e9e3da';x.fillRect(0,0,p,p);for(let i=0;i<5200;i++){const s=1.5+R()*6.5;x.fillStyle=['#c9bfb1','#b7a48f','#f7f3ec','#9a9188','#d9a98a','#cfc7bb','#a8b0ae'][R()*7|0];x.globalAlpha=.75;x.beginPath();const a=R()*p,b=R()*p,n=4+R()*3|0,t=R()*6;for(let k=0;k<n;k++){const q=t+k/n*6.28,z=s*(.6+R()*.5);x.lineTo(a+Math.cos(q)*z,b+Math.sin(q)*z)}x.fill()}x.globalAlpha=1;x.strokeStyle='rgba(110,98,84,.55)';x.lineWidth=2.5;for(let i=0;i<=2;i++){x.beginPath();x.moveTo(i*p/2,0);x.lineTo(i*p/2,p);x.moveTo(0,i*p/2);x.lineTo(p,i*p/2);x.stroke()}}),
  leaf:()=>tex('leafs',512,(x,p,R)=>{x.fillStyle='#33502c';x.fillRect(0,0,p,p);for(let i=0;i<2600;i++){const d=i/2600,l=17+d*34+R()*9;x.fillStyle=`hsl(${88+R()*30},${34+R()*20}%,${l}%)`;const a=R()*p,b=R()*p,t=R()*6.3,s=6+R()*8;for(const ox of[0,-p,p]){x.save();x.translate(a+ox,b);x.rotate(t);x.beginPath();x.ellipse(0,0,s,s*.45,0,0,7);x.fill();x.strokeStyle='rgba(255,255,230,.10)';x.beginPath();x.moveTo(-s,0);x.lineTo(s,0);x.stroke();x.restore();if(a>20&&a<p-20)break}}}),
  grass:()=>tex('grass',512,(x,p,R)=>{x.fillStyle='#5a6b34';x.fillRect(0,0,p,p);for(let i=0;i<9000;i++){x.strokeStyle=`hsla(${66+R()*34},${32+R()*20}%,${26+R()*26}%,.8)`;x.lineWidth=1.4;const a=R()*p,b=R()*p;x.beginPath();x.moveTo(a,b);x.lineTo(a+(R()-.5)*8,b-6-R()*8);x.stroke()}}),
};
// ---------------- 材料（色は 頂点カラーで つける）
const DEF={ // 名前:[模様, 模様1枚の大きさm, ざらつき, 金属, ほか]
  paint:['plain',1,.62,0],gloss:['plain',1,.22,0],plastic:['plain',1,.38,0],metal:['plain',1,.32,.85],car:['plain',1,.16,.25],
  plaster:['plaster',1.6,.95,0],fabric:['fabric',.16,.96,0],rug:['rug',.7,1,0],floor:['floor',1.5,.42,0],wood:['wood',.9,.55,0],
  asphalt:['asphalt',2.2,.95,0],paver:['paver',1.6,.9,0],concrete:['concrete',2,.92,0],block:['block',.8,.95,0],brick:['brick',.9,.85,0],siding:['siding',1.2,.8,0],
  terrazzo:['terrazzo',1.6,.24,0],leaf:['leaf',.75,.85,0],grass:['grass',1.2,1,0],
  skin:['plain',1,.5,0],glow:['plain',1,1,0,{glow:1}],glass:['plain',1,.06,0,{glass:1}]};
export const SIZE=n=>DEF[n]?.[1]??1;
const MC={};
export function mat(name,bake=false,over){
  const key=name+(bake?'B':'')+(over?JSON.stringify(over):'');if(MC[key])return MC[key];
  const d=DEF[name];if(!d)throw Error('mat '+name);const x=d[4]||{};let m;
  if(x.glow)m=new T.MeshBasicMaterial({vertexColors:true,toneMapped:true});
  else if(x.glass)m=new T.MeshStandardMaterial({vertexColors:true,roughness:d[2],metalness:0,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.6,side:T.DoubleSide});
  else m=new T.MeshStandardMaterial({vertexColors:true,map:TX[d[0]](),roughness:d[2],metalness:d[3]});
  if(over)Object.assign(m,over);m.name=name;
  return MC[key]=patch(m,{bake:bake&&!x.glow&&!x.glass})}
// 絵のついた板（看板・絵本・窓の外）
export function picMat(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const m=o.glow?new T.MeshBasicMaterial({map:t,color:new T.Color(1,1,1).multiplyScalar(o.glow)}):new T.MeshStandardMaterial({map:t,roughness:o.rough??.7});if(o.alpha){m.transparent=true;m.alphaTest=.02;m.depthWrite=false}if(o.side)m.side=2;return patch(m)}
export const blobTex=()=>TC.blob||(TC.blob=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.45,'rgba(0,0,0,.42)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})());
export function blob(w,d,a=.6){const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),patch(new T.MeshBasicMaterial({map:blobTex(),transparent:true,opacity:a,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})));m.renderOrder=1;return m}
export const glowTex=()=>TC.glow||(TC.glow=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})());
