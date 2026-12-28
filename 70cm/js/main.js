// ちびっこ目線：入り口。場所の切りかえ、操作、毎回の描画
import * as T from 'three';
import {CFG,VERSION,clamp,lerp,damp,ease} from './cfg.js?v=20261229a';
import {G,makeRenderer} from './gfx.js?v=20261229a';
import {Child} from './child.js?v=20261229a';
import {Story} from './story.js?v=20261229a';
import {A} from './audio.js?v=20261229a';
import {ui} from './ui.js?v=20261229a';
import {PLACE,TX,ruby} from './texts.js?v=20261229a';
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),V='?v=20261229a';
const R=makeRenderer($('#c')),cam=new T.PerspectiveCamera(CFG.view.fov,2,.03,140),cam2=new T.PerspectiveCamera(56,2,.05,140);
cam.rotation.order='YXZ';const child=new Child(cam);
const st={mode:'load',place:null,paused:false,t:0,frames:0,done:{},manual:Q.has('manual')};
const inp={x:0,y:0,lx:0,ly:0,looking:false};let L=null,story=null,amb=null,pr=1,W=1,H=1;
const EXP={};
// ---- 場所を読みこむ
const mods={home:()=>import('./home.js?v=20261229a'),street:()=>import('./street.js?v=20261229a'),mall:()=>import('./mall.js?v=20261229a')},cache={};
const bar=k=>$('#load b').style.width=k*100+'%';
async function loadPlace(id){if(cache[id])return cache[id];const m=await mods[id]();bar(.25);let bk=null;try{const r=await fetch(`bake/${id}.bin${V}`);if(r.ok)bk=new Uint8Array(await r.arrayBuffer())}catch(e){}bar(.45);const o=await m.make(R,bk);if(!o.S.bakeOK)console.warn('bake なし',id,o.S.count,bk?.length/3);bar(.8);o.scene.add(cam);o.scene.add(child.body);o.scene.traverse(x=>{if(x.isMesh&&!x.material.userData.pt&&!x.material.isShaderMaterial)console.warn('patch なし',x.name)});return cache[id]=o}
function enter(o){if(L&&L!==o){L.sun.shadow.map?.dispose();L.sun.shadow.map=null}L=o;o.scene.add(cam);o.scene.add(child.body);R.toneMappingExposure=o.exposure||1;G.uBakeK.value=o.bakeK||1;child.cols=o.col;child.dyn=o.dyn||[];child.ground=o.ground;child.floor=o.floor;child.floorAt=o.floorAt;A.room(o.verb||.1)}
async function boot(){show('load');bar(.1);size();try{const o=await loadPlace('home');enter(o);bar(1)}catch(e){console.error(e);$('#load p').textContent='よみこめませんでした。もういちど ひらいてください';return}title()}
function show(m){st.mode=m;$('#load').classList.toggle('on',m==='load');$('#title').classList.toggle('on',m==='title');$('#hud').hidden=m!=='play'}
// ---- はじめの画面：目の高さを くらべる
const IMG={home:'img/home.jpg',street:'img/street.jpg',mall:'img/mall.jpg'};
function title(){const o=cache.home;enter(o);amb?.stop();amb=null;ui.clear();story=null;child.place(o.title.pos[0],o.title.pos[1],o.title.yaw);child.lp=o.title.pitch;child.mode='hold';child.H.L.g.visible=child.H.R.g.visible=false;child.lift=1;tk=0;tv=0;G.uSat.value=1;G.uFocK.value=0;G.uVig.value=.1;G.uTin.value.w=0;
  $('#places').innerHTML=Object.keys(PLACE).map(k=>`<button data-p="${k}" class="${st.done[k]?'done':''}" style="background-image:url(${IMG[k]}${V})"><span>${ruby(PLACE[k].name)}<small>${ruby(PLACE[k].sub)}</small></span></button>`).join('');$('#places').querySelectorAll('button').forEach(b=>b.onclick=()=>how(b.dataset.p));show('title');tAuto=0;setEye(0)}
let tk=0,tv=0,tAuto=0;function setEye(k){tk=k;$('#eyer').value=k*100;const c=Math.round(lerp(155,70,k));$('#eyen').textContent=c;$('#eyet').innerHTML=ruby(k>.6?'1{歳半|さいはん}の{目|め}':'{大人|おとな}の{目|め}')}
$('#eyer').oninput=e=>{tAuto=-1;setEye(e.target.value/100)};$('#eyeb').onclick=()=>{tAuto=-1;tGoal=tk>.5?0:1};let tGoal=null;
// ---- 遊び方
const SV={walk:`<svg viewBox="0 0 200 110"><rect x="18" y="12" width="164" height="86" rx="12" fill="#5a4636"/><rect x="26" y="18" width="148" height="74" rx="6" fill="#bfe0ea"/><path d="M26 70h148v16a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6z" fill="#d9a878"/><circle cx="58" cy="68" r="19" fill="#ffffff66" stroke="#fff" stroke-width="3"/><circle cx="58" cy="58" r="9" fill="#cf4a35"/><path d="M58 38l8 9H50z" fill="#cf4a35"/><path d="M60 104c-4-14-8-24-6-38 1-6 9-6 10 0l2 14 14 5c6 2 7 6 6 12l-1 9z" fill="#f3c3a4" stroke="#8a5a40" stroke-width="2"/><path d="M118 50c10-12 28-12 38 0m0 0l2-10m-2 10l-10-1M118 50l-2-10m2 10l10-1" stroke="#2f6f8c" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
 heart:`<svg viewBox="0 0 200 110"><circle cx="48" cy="60" r="30" fill="#ffffff88" stroke="#fff" stroke-width="3"/><path d="M48 60L82 42" stroke="#cf4a35" stroke-width="6" stroke-linecap="round"/><circle cx="84" cy="41" r="14" fill="#cf4a35"/><path d="M84 49s-8-5-8-10a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 5-8 10-8 10z" fill="#fff"/><path d="M104 40q10-6 20-5" stroke="#cf4a35" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" fill="none"/><path d="M134 78c-6-22 4-38 24-38s28 14 24 36z" fill="#d49a58"/><path d="M136 48l-4-20 17 12zM178 46l6-20-18 12z" fill="#b97a3c"/><ellipse cx="158" cy="68" rx="13" ry="10" fill="#fff3e0"/><circle cx="148" cy="56" r="3.4" fill="#2b1c12"/><circle cx="168" cy="56" r="3.4" fill="#2b1c12"/><ellipse cx="158" cy="63" rx="4.5" ry="3.2" fill="#2b1c12"/></svg>`,
 tall:`<svg viewBox="0 0 200 110"><path d="M10 100h180" stroke="#8a5a40" stroke-width="3"/><circle cx="58" cy="66" r="12" fill="#f3c3a4"/><path d="M46 64a12 12 0 0 1 24 0q-12-6-24 0z" fill="#3a2a22"/><rect x="48" y="77" width="20" height="23" rx="8" fill="#f2b63c"/><circle cx="136" cy="22" r="11" fill="#f3c3a4"/><path d="M125 20a11 11 0 0 1 22 0q-11-5-22 0z" fill="#3a2a22"/><rect x="122" y="33" width="28" height="36" rx="9" fill="#d9866a"/><rect x="125" y="64" width="10" height="36" rx="4" fill="#4f6f9c"/><rect x="138" y="64" width="10" height="36" rx="4" fill="#4f6f9c"/><path d="M70 66h20M70 66l20 14" stroke="#cf4a35" stroke-width="2.5" stroke-dasharray="4 4"/><path d="M124 23H98M124 23L98 42" stroke="#2f6f8c" stroke-width="2.5" stroke-dasharray="4 4"/><text x="40" y="48" font-size="13" font-weight="700" fill="#cf4a35">70cm</text><text x="152" y="26" font-size="13" font-weight="700" fill="#2f6f8c">155cm</text></svg>`};
const SRC=[['{歩|ある}きはじめの{歩数|ほすう}と{転|ころ}ぶ{回数|かいすう}：Adolph ほか（2012）','https://pmc.ncbi.nlm.nih.gov/articles/PMC3591461'],['{子|こ}どもの{視野|しや}は{大人|おとな}の6{割|わり}ほど（4〜6{歳|さい}ごろの{目安|めやす}）：Safe Kids Japan の{記事|きじ}','https://hugkum.sho.jp/121769'],['ボタン{電池|でんち}と{誤飲|ごいん}：{政府|せいふ}{広報|こうほう}オンライン','https://www.gov-online.go.jp/article/202408/entry-6450.html'],['エスカレーターの{事故|じこ}：{東京|とうきょう}{消防庁|しょうぼうちょう}','https://www.tfd.metro.tokyo.lg.jp/lfe/topics/children/escalator.html'],['{大|おお}きな{音|おと}や{仮面|かめん}をこわがること：Canadian Paediatric Society','https://caringforkids.cps.ca/handouts/mentalhealth/children_and_fears']];
function how(p){const inPlay=!p,e=$('#how');if(p)A.start();st.paused=true;
  e.innerHTML=`<div class="sheet"><h2>${ruby('{遊|あそ}び{方|かた}')}</h2><div class="how3"><div><figure>${SV.walk}</figure><p><b>${ruby('{左|ひだり}で {歩|ある}く')}</b>${ruby('{左|ひだり}に{指|ゆび}をおいて、{進|すす}みたいほうへ。{右|みぎ}をなぞると、まわりを{見|み}ます。')}</p></div><div><figure>${SV.heart}</figure><p><b>${ruby('{勝手|かって}に{歩|ある}きだします')}</b>${ruby('{気|き}になるものを{見|み}つけると、{手|て}をふりほどいて{向|む}かいます。{故障|こしょう}ではなく、{子|こ}どもの{気持|きも}ちです。')}</p></div><div><figure>${SV.tall}</figure><p><b>${ruby('{大人|おとな}の{高|たか}さ')}</b>${ruby('おしているあいだだけ、{大人|おとな}の{目|め}になります。「よぶ」は、おうちの{人|ひと}をよぶ{声|こえ}です。')}</p></div></div>
   <p class="small pc">${ruby('パソコンでは：{矢印|やじるし}キーで{歩|ある}く、ドラッグで{見|み}る、スペースで よぶ、E で{大人|おとな}の{高|たか}さ。')}</p>
   ${inPlay?`<details><summary>${ruby('もとにした{資料|しりょう}と クレジット')}</summary><ul>${SRC.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${ruby(s[0])}</a></li>`).join('')}<li>${ruby('{声|こえ}：')}chibi-tts / chibi-yomi / chibi-runtime © 2026 Sakasegawa（simulacra-inc）Apache License 2.0。${ruby('{追加|ついか}の{声|こえ}「おねえさん」も{同|おな}じ。{実在|じつざい}の{人|ひと}の{声|こえ}ではありません。')}</li><li>three.js（MIT License）</li></ul><p class="small">${ruby('{出来事|できごと}は{作|つく}り{話|ばなし}です。{感|かん}じ{方|かた}には{個人差|こじんさ}があります。')}</p></details>`:''}
   <div class="foot"><label class="sw"><input type="checkbox" id="calm" ${CFG.bob.calm?'checked':''}><span>${ruby('{画面|がめん}のゆれを{止|と}める（{酔|よ}いやすい{人|ひと}）')}</span></label>${inPlay?`<button class="sub" id="quit">${ruby('{場所|ばしょ}を{選|えら}ぶ')}</button>`:''}<button class="go">${inPlay?'つづける':'はじめる'}</button></div></div>`;
  e.classList.add('on');e.querySelector('.sheet').scrollTop=0;$('#calm').onchange=x=>CFG.bob.calm=x.target.checked?1:0;const close=()=>{e.classList.remove('on');st.paused=false;A.start()};e.querySelector('.go').onclick=()=>{close();if(p)start(p)};if($('#quit'))$('#quit').onclick=()=>{close();$('#card').classList.remove('on');$('#sum').classList.remove('on');if(st.mode==='play')title()}}
$('#help').onclick=()=>{if($('#how').classList.contains('on')||st.mode==='load')return;how()};$('#mute').onclick=()=>{A.start();A.mute(A.on);$('#mute').classList.toggle('off',!A.on)};
// ---- はじめる：大人の高さから すとんと おりる
async function start(id){delete cache[id+'_'];show('load');bar(.1);
  if(st.done[id]||cache[id]?.used){dispose(id)}const o=await loadPlace(id);o.used=true;enter(o);child.place(...o.start);child.hands('idle');child.carry=undefined;child.slide=null;child.lift=1;child.liftTo=1;child.falls=0;child.walked=0;child.used=0;child.nextFall=CFG.fall.first;child.squat=1;child.stepN=0;child.showBody(false);inp.x=inp.y=0;
  story=new Story(o,child,ui,cam,shoot);ui.count(0,o.events.length);ui.clear();child.mode='hold';o.update(1/60,story);child.update(1/60,inp);bar(.92);try{await R.compileAsync(o.scene,cam)}catch(e){}render();bar(1);show('play');amb?.stop();amb=AMBstart(o);
  st.intro=0;$('#stick').classList.add('teach');$('#hint').textContent='';o.intro&&o.intro(story)}
const AMBstart=o=>o.amb&&A.ctx()?o.amb():null;
function dispose(id){const o=cache[id];if(!o)return;delete cache[id];o.scene.remove(cam,child.body);for(const x of[...cam.children])if(x!==child.H.L.g&&x!==child.H.R.g)cam.remove(x);o.sun.shadow.map?.dispose();o.scene.traverse(x=>{if(x.isMesh)x.geometry.dispose()});o.scene.environment?.dispose()}
ui.onSum=a=>{const id=L.id;st.done[id]=true;if(a==='again')start(id);else if(id==='home'){show('load');bar(.4);dispose('home');loadPlace('home').then(title)}else title()};
// ---- ふり返りの写真：子どもの目と 大人の目
function crop(){const c=document.createElement('canvas');c.width=560;c.height=294;const s=R.domElement,a=s.width/s.height,b=c.width/c.height;let w=s.width,h=s.height;if(a>b)w=h*b;else h=w/b;c.getContext('2d').drawImage(s,(s.width-w)/2,(s.height-h)/2,w,h,0,0,c.width,c.height);return c}
function shoot(ad){R.render(L.scene,cam);const a=crop();const k=[G.uSat.value,G.uFocK.value,G.uVig.value,G.uTin.value.w];G.uSat.value=1;G.uFocK.value=0;G.uVig.value=.12;G.uTin.value.w=0;child.showBody(true,ad.carry);cam2.position.set(...ad.from);cam2.lookAt(...ad.at);cam2.fov=ad.fov||58;cam2.aspect=W/H;cam2.updateProjectionMatrix();const hid=(ad.hide||[]).filter(o=>o.visible);hid.forEach(o=>o.visible=false);R.render(L.scene,cam2);const b=crop();hid.forEach(o=>o.visible=true);child.showBody(false);[G.uSat.value,G.uFocK.value,G.uVig.value]=k;G.uTin.value.w=k[3];return[a,b]}
// ---- 操作
const S=$('#stick'),K=$('#knob'),LN=$('#line');let sid=null,sx=0,sy=0,lid=null,px=0,py=0,kx=0,ky=0,home=null;const keys={};
const play=()=>st.mode==='play'&&!st.paused&&!story?.busy;
const rad=()=>S.offsetWidth*.42;
$('#c').addEventListener('pointerdown',e=>{A.start();if(st.mode!=='play')return;if(e.pointerType==='mouse'&&e.button)return;const left=e.clientX<innerWidth*.46;
  if(left&&sid===null&&(e.pointerType!=='mouse'||near(e))){sid=e.pointerId;const r=S.getBoundingClientRect(),w=r.width;home=null;S.style.transform='';const b=S.getBoundingClientRect();sx=clamp(e.clientX,w*.55,innerWidth*.46);sy=clamp(e.clientY,w*.55,innerHeight-w*.52);S.style.transform=`translate(${sx-b.left-w/2}px,${sy-b.top-w/2}px)`;mv(e)}
  else if(lid===null){lid=e.pointerId;px=e.clientX;py=e.clientY;inp.looking=true}try{$('#c').setPointerCapture(e.pointerId)}catch(_){}});
const near=e=>{const r=S.getBoundingClientRect();return Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<r.width*.8};
const mv=e=>{const r=rad();let x=(e.clientX-sx)/r,y=-(e.clientY-sy)/r;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}const d=.12,q=v=>Math.abs(v)<d?0:(v-Math.sign(v)*d)/(1-d);inp.x=q(x);inp.y=q(y);kx=x;ky=y};
addEventListener('pointermove',e=>{if(e.pointerId===sid)mv(e);else if(e.pointerId===lid){const k=2.6/innerHeight;inp.lx-=(px-e.clientX)*k*-1*-1*-1;inp.ly-=(e.clientY-py)*k*-1*-1;px=e.clientX;py=e.clientY}});
const up=e=>{if(e.pointerId===sid){sid=null;inp.x=inp.y=0;kx=ky=0;S.style.transform=''}if(e.pointerId===lid){lid=null;inp.looking=false}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
function call(){if(!play()||st.call>0)return;st.call=2.2;A.call();ui.think(L.id==='street'?'ぱぱー！':'ままー！',1.3);if(story.onCall)story.onCall();else if(!story.co)L.call&&L.call(story)}
$('#call').onclick=call;let tall=false;const T1=$('#tall'),setTall=b=>{if(b&&(!play()||story.co))return;tall=b;T1.classList.toggle('on',b)};
T1.addEventListener('pointerdown',e=>{e.preventDefault();setTall(true);try{T1.setPointerCapture(e.pointerId)}catch(_){}});for(const n of['pointerup','pointercancel','lostpointercapture'])T1.addEventListener(n,()=>setTall(false));
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SUMMARY')return;keys[e.code]=1;if(st.mode==='play'&&!$('.over.on')){if(e.code==='Space'){e.preventDefault();call()}if(e.code==='KeyE'&&!e.repeat)setTall(true);if(e.code.startsWith('Arrow'))e.preventDefault()}});addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='KeyE')setTall(false)});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;setTall(false)});
const kb=()=>{if(sid!==null)return;const x=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),y=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);if(!st.test){inp.x=x;inp.y=y;kx=x*.8;ky=y*.8}};
// 拡大・スクロールを ふせぐ
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('contextmenu',e=>e.preventDefault());let lt=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lt<300&&!e.target.closest('button,input,a,summary,label'))e.preventDefault();lt=n},{passive:false});
document.addEventListener('touchmove',e=>{if(!e.target.closest('.sheet,input'))e.preventDefault()},{passive:false});
// ---- 画面の大きさ
let slow=0,level=0;const maxPR=()=>Math.min(devicePixelRatio||1,CFG.gfx.maxPR)*[1,.82,.66,.52][level];
function size(){W=innerWidth;H=$('#c').clientHeight||innerHeight;pr=Q.has('pr')?+Q.get('pr'):maxPR();R.setPixelRatio(pr);R.setSize(W,H,false);cam.aspect=W/H;cam.fov=W/H<1.5?lerp(CFG.view.fov,72,clamp((1.5-W/H)*1.6)):CFG.view.fov;cam.updateProjectionMatrix();G.uRes.value.set(R.domElement.width,R.domElement.height)}
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,200));
// ---- 毎回
function tick(dt){st.t+=dt;if(!L)return;
  if(st.mode==='title'){tAuto+=tAuto>=0?dt:0;if(tAuto>1.4&&tAuto<4.4)setEye(ease((tAuto-1.4)/3));if(tGoal!==null){const n=tk+clamp(tGoal-tk,-dt*.8,dt*.8);setEye(n);if(n===tGoal)tGoal=null}child.liftTo=child.lift=1-tk;child.yaw=L.title.yaw+Math.sin(st.t*.12)*.05;child.update(dt,{x:0,y:0,lx:0,ly:0});L.update(dt,{c:child,done:[],cam,think(){},say(){}});return}
  if(st.mode!=='play'||st.paused||!story)return;kb();const real={...inp};
  if(!story.busy){
    if(st.intro!==null){st.intro+=dt;inp.x=inp.y=0;if(st.intro>1.5)child.liftTo=0;if(st.intro>1.5&&child.lift<.03){st.intro=null;child.mode='free';$('#hint').innerHTML=ruby(PLACE[L.id].goal)}}
    else child.liftTo=child.carry??(tall?1:0);
    if(st.intro===null&&!story.co&&child.used>.8&&S.classList.contains('teach')){S.classList.remove('teach');story.later(2.5,()=>$('#hint').textContent='')}if(story.co&&!st.teachOff){S.classList.remove('teach');$('#hint').textContent=''}
    if(st.intro===null)story.update(dt,{x:sid!==null||real.x||real.y?kx:0,y:sid!==null||real.x||real.y?ky:0});
    child.update(dt,inp);st.call=Math.max(0,(st.call||0)-dt);amb?.tick(dt)}
  L.update(dt,story);ui.tick(dt);A.ear(cam);
  const cm=Math.round((cam.position.y-child.y)*100),ru=$('#ruler'),on=child.lift>.04;ru.classList.toggle('on',on);if(on)ru.firstChild.textContent=lerp(70,155,child.lift).toFixed(0);$('#hud').classList.toggle('quiet',!!story.co);
  // スティックの まるい所：心が動いているときは 見ている物のほうへ引っぱられる
  let x=kx,y=ky;const h=story.heart;if(h){const p=typeof h.at==='function'?h.at():h.at,a=Math.atan2(-(p.x-child.pos.x),-(p.z-child.pos.z))-child.dir;x=Math.sin(-a)*.82+kx*.13;y=Math.cos(a)*.82+ky*.13}const r=rad();st.kx=damp(st.kx||0,x,14,dt);st.ky=damp(st.ky||0,y,14,dt);K.style.transform=`translate(${st.kx*r}px,${-st.ky*r}px)`;if(h){const l=Math.hypot(st.kx,st.ky)*r;LN.style.width=l+'px';LN.style.transform=`translateY(-50%) rotate(${Math.atan2(-st.ky,st.kx)}rad)`}
}
function render(){if(!L)return;R.info.reset();R.render(L.scene,cam);st.frames++}
R.info.autoReset=false;let last=0,ft=0,fn=0;
function loop(n){requestAnimationFrame(loop);const raw=(n-last)/1000;last=n;if(st.manual||document.hidden)return;const dt=Math.min(raw,1/30);tick(dt);if(st.mode==='title'||st.mode==='play')if(!(story?.busy&&st.frames%3&&++st.frames))render();
  // 重いときは 細かさを 1段ずつ下げる
  if(st.mode==='play'&&!story?.busy&&raw<.3){ft+=raw;if(++fn===50){const a=ft/fn;fn=ft=0;slow=a>1/42?slow+1:0;if(slow>=2&&level<3&&!Q.has('pr')){level++;slow=0;size();if(level===2&&L){L.sun.shadow.mapSize.set(1024,1024);L.sun.shadow.map?.dispose();L.sun.shadow.map=null}}}}}
document.addEventListener('visibilitychange',()=>{const c=A.ctx();if(c)document.hidden?c.suspend():c.resume()});
window.__game={state:st,child,cam,R,G,get L(){return L},get story(){return story},get frames(){return st.frames},cache,entities:()=>L?.events,
  api:{tick(n=1,dt=1/60){for(let i=0;i<n;i++)tick(dt)},render,start,title,shoot,input(x,y){st.test=true;inp.x=x;inp.y=y;kx=x;ky=y},look(x,y){inp.lx+=x;inp.ly+=y},call,tall:setTall,level:()=>level,size}};
requestAnimationFrame(loop);boot();
