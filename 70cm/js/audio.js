// 音：ぜんぶ その場で合成する。声だけは chibi-tts で先に作った物
import * as T from 'three';
let C=null,out,world,voice,lpW,lpV,duck,noiseB,verb,verbIn;const V={},want=new Set();
export const A={on:true,
  start(){if(C){C.resume();return}const K=window.AudioContext||window.webkitAudioContext;if(!K)return;C=new K();C.resume();
    out=C.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;const m=C.createGain();m.gain.value=.9;out.connect(m).connect(C.destination);A.master=m;
    lpW=C.createBiquadFilter();lpW.type='lowpass';lpW.frequency.value=18000;lpV=C.createBiquadFilter();lpV.type='lowpass';lpV.frequency.value=18000;duck=C.createGain();
    world=C.createGain();world.connect(lpW).connect(duck).connect(out);voice=C.createGain();voice.gain.value=1.5;voice.connect(lpV).connect(out);
    noiseB=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=noiseB.getChannelData(0);let b=0;for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const L=C.sampleRate*2.2|0,ir=C.createBuffer(2,L,C.sampleRate);for(let c=0;c<2;c++){const x=ir.getChannelData(c);for(let i=0;i<L;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)}verb=C.createConvolver();verb.buffer=ir;verbIn=C.createGain();verbIn.gain.value=.25;verbIn.connect(verb).connect(lpW);
    for(const n of want)A.voice(n);want.clear()},
  ctx:()=>C,mute(b){A.on=!b;if(A.master)A.master.gain.setTargetAtTime(b?0:.9,C.currentTime,.05)},
  // 0=ふだん 1=夢中（まわりの音が 遠くなる）
  absorb(k){if(!C)return;const t=C.currentTime;lpW.frequency.setTargetAtTime(18000*Math.pow(.028,k),t,.25);lpV.frequency.setTargetAtTime(18000*Math.pow(.035,k),t,.25);duck.gain.setTargetAtTime(1-.55*k,t,.25);voice.gain.setTargetAtTime(1.5-.85*k,t,.25)},
  room(k){if(verbIn)verbIn.gain.setTargetAtTime(k,C.currentTime,.1)},
  ear(cam){if(!C)return;const l=C.listener,p=cam.position,f=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion);if(l.positionX){const t=C.currentTime;l.positionX.setTargetAtTime(p.x,t,.03);l.positionY.setTargetAtTime(p.y,t,.03);l.positionZ.setTargetAtTime(p.z,t,.03);l.forwardX.setTargetAtTime(f.x,t,.03);l.forwardY.setTargetAtTime(f.y,t,.03);l.forwardZ.setTargetAtTime(f.z,t,.03);l.upY.value=1;l.upX.value=l.upZ.value=0}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,0,1,0)}},
  pan(p,ref=1.2,to=world){const n=C.createPanner();n.panningModel='HRTF';n.distanceModel='inverse';n.refDistance=ref;n.rolloffFactor=1.1;A.move(n,p,1);n.connect(to);if(to===world&&verbIn)n.connect(verbIn);return n},
  move(n,p,now){if(!n||!n.positionX&&!n.setPosition)return;if(n.positionX){const t=C.currentTime;if(now){n.positionX.value=p.x;n.positionY.value=p.y;n.positionZ.value=p.z}else{n.positionX.setTargetAtTime(p.x,t,.04);n.positionY.setTargetAtTime(p.y,t,.04);n.positionZ.setTargetAtTime(p.z,t,.04)}}else n.setPosition(p.x,p.y,p.z)},
  dst(p,ref){return p?A.pan(p,ref):world},
  nz(o={},dst=world){if(!C)return;const t=C.currentTime+(o.at||0),s=C.createBufferSource();s.buffer=noiseB;s.loop=true;const f=C.createBiquadFilter();f.type=o.type||'bandpass';f.Q.value=o.q??1;f.frequency.setValueAtTime(o.f||800,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+o.d);const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v??.2,t+(o.a??.005));g.gain.exponentialRampToValueAtTime(.0001,t+o.d);s.connect(f).connect(g).connect(dst);s.start(t,Math.random());s.stop(t+o.d+.05)},
  tn(o={},dst=world){if(!C)return;const t=C.currentTime+(o.at||0),s=C.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+(o.fd||o.d));const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v??.2,t+(o.a??.008));g.gain.exponentialRampToValueAtTime(.0001,t+o.d);s.connect(g).connect(dst);s.start(t);s.stop(t+o.d+.05)},
  // つづく音。{gain,rate,stop,pan}
  loop(o,p,ref){if(!C)return{set(){},stop(){},move(){}};const g=C.createGain();g.gain.value=0;const n=p?A.pan(p,ref):world;g.connect(n);const src=[];for(const l of o){let s;const f=C.createBiquadFilter();f.type=l.type||'lowpass';f.frequency.value=l.f||400;f.Q.value=l.q??.7;const v=C.createGain();v.gain.value=l.v??.3;if(l.osc){s=C.createOscillator();s.type=l.osc;s.frequency.value=l.hz}else{s=C.createBufferSource();s.buffer=noiseB;s.loop=true}if(l.lfo){const a=C.createOscillator(),b=C.createGain();a.frequency.value=l.lfo;b.gain.value=(l.v??.3)*(l.depth??.6);a.connect(b).connect(v.gain);a.start();src.push(a)}s.connect(f).connect(v).connect(g);s.start();s._b=l.hz;src.push(s)}
    return{set(v,r=1){const t=C.currentTime;g.gain.setTargetAtTime(v,t,.08);for(const s of src)if(s._b)s.frequency.setTargetAtTime(s._b*r,t,.08)},move(q){if(p)A.move(n,q)},stop(d=.4){const t=C.currentTime;g.gain.setTargetAtTime(0,t,d/3);setTimeout(()=>{for(const s of src)try{s.stop()}catch(e){}g.disconnect()},d*1500+100)}}},
  voice(n){if(V[n])return V[n];if(!C){want.add(n);return}return V[n]=fetch(`voice/${n}.mp3?v=20261229b`).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>new Promise((k,j)=>C.decodeAudioData(b,k,j))).catch(e=>null)},
  async say(n,p,o={}){if(!C)return;const b=await A.voice(n);if(!b)return;const s=C.createBufferSource();s.buffer=b;s.playbackRate.value=o.rate||1;const g=C.createGain();g.gain.value=o.v??1;s.connect(g);if(p){const q=A.pan(p,o.ref||1.8,voice);g.connect(q);if(o.verb)g.connect(verbIn)}else g.connect(o.verb?verbIn:voice);s.start()},
  // ---- こまかい音
  step(kind,run,p){const v=(run?.16:.10);if(kind==='wood'){A.nz({f:260,q:1.2,d:.09,v:v*1.6});A.tn({f:118,f2:70,d:.09,v:v})}else if(kind==='tile'){A.nz({f:1500,q:.8,d:.05,v:v*.9});A.tn({f:210,f2:130,d:.05,v:v*.5})}else{A.nz({f:900,q:.5,d:.08,v:v*1.2})}},
  // 手ざわりの音
  feel(m){const S={fabric:[900,.12,.16],rug:[600,.16,.2],leaf:[3200,.22,.16],grass:[2600,.2,.16],glass:[2200,.05,.1],gloss:[1900,.05,.12],metal:[2600,.05,.12],car:[500,.1,.2],asphalt:[1400,.18,.2],concrete:[1500,.16,.18],brick:[1300,.16,.18],block:[1300,.16,.18]}[m]||[420,.07,.25];A.nz({f:S[0],q:1,d:S[1],a:.01,v:S[2]*1.6});if(/glass|metal|gloss/.test(m))A.tn({f:m==='metal'?1250:1750,d:.25,v:.05});if(/wood|floor|plastic|paint/.test(m))A.tn({f:230,f2:150,d:.08,v:.2,at:.02})},
  // なき声「うえーん」
  cry(n=3){if(!C)return;for(let i=0;i<n;i++){const t=C.currentTime+.15+i*1.25,o=C.createOscillator(),g=C.createGain(),f1=C.createBiquadFilter(),f2=C.createBiquadFilter(),l=C.createOscillator(),lg=C.createGain();o.type='sawtooth';o.frequency.setValueAtTime(420,t);o.frequency.linearRampToValueAtTime(610-i*30,t+.25);o.frequency.linearRampToValueAtTime(400,t+1.0);l.frequency.value=6.5;lg.gain.value=14;l.connect(lg).connect(o.frequency);f1.type=f2.type='bandpass';f1.Q.value=5;f2.Q.value=8;f1.frequency.setValueAtTime(480,t);f1.frequency.linearRampToValueAtTime(900,t+.2);f2.frequency.setValueAtTime(1900,t);f2.frequency.linearRampToValueAtTime(1500,t+.2);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.55-i*.1,t+.15);g.gain.setValueAtTime(.45-i*.1,t+.7);g.gain.linearRampToValueAtTime(0,t+1.05);o.connect(f1).connect(g);o.connect(f2).connect(g);g.connect(voice);o.start(t);l.start(t);o.stop(t+1.1);l.stop(t+1.1)}},
  thud(p,k=1){const d=C&&p?A.pan(p,1.5):world;A.nz({f:240,type:'lowpass',d:.22,v:1*k},d);A.tn({f:120,f2:55,d:.22,v:.6*k},d);A.nz({f:1300,q:.7,d:.06,v:.3*k},d)},
  ding(p,down){const d=C&&p?A.pan(p,2.5):world;A.tn({f:down?784:988,d:1.1,v:.2},d);A.tn({f:down?622:1319,d:1.3,v:.16,at:.28},d)},
  creak(p){const d=C&&p?A.pan(p,1.5):world;for(let i=0;i<9;i++)A.nz({f:500+i*45+Math.random()*60,q:14,d:.09,v:1.1,at:i*.075},d)},
  buzz(p){const d=C&&p?A.pan(p,2.5):world;for(let i=0;i<5;i++)A.tn({type:'square',f:740,d:.3,v:.09,at:i*.42},d)},
  whoosh(p,k=1){const d=C&&p?A.pan(p,3):world;A.nz({f:420,f2:180,q:.5,d:1.1,a:.3,v:1*k},d);A.nz({f:1500,f2:600,q:.5,d:.8,a:.25,v:.35*k},d)},
  hit(p){A.nz({f:180,type:'lowpass',d:.25,v:.9});A.tn({f:95,f2:48,d:.28,v:.6})},
  heart(k=1){A.tn({f:62,f2:44,d:.16,v:.55*k});A.tn({f:56,f2:40,d:.2,v:.42*k,at:.19})},
  notice(){A.tn({f:880,f2:1320,fd:.08,d:.5,v:.10,type:'triangle'});A.tn({f:1760,d:.7,v:.06,at:.09})},
  spark(){for(let i=0;i<5;i++)A.tn({f:[1319,1568,1976,2349,2637][i],d:.7,v:.045,at:i*.07})},
  bark(p,big=1){const d=A.dst&&C&&A.pan(p,1.5);if(!C)return;A.nz({f:700,f2:380,q:1.2,d:.2,v:1.1*big},d);A.tn({type:'sawtooth',f:330,f2:150,fd:.14,d:.19,v:.55*big},d);A.tn({type:'square',f:190,f2:95,d:.17,v:.35*big},d)},
  pant(p){if(!C)return;const d=A.pan(p,.8);for(let i=0;i<4;i++){A.nz({f:1700,q:.7,d:.13,a:.04,v:.10,at:i*.26},d);A.nz({f:1100,q:.7,d:.11,a:.03,v:.07,at:i*.26+.13},d)}},
  splash(){for(let i=0;i<9;i++)A.nz({f:700+Math.random()*2600,q:3,d:.08+Math.random()*.22,v:.32,at:Math.random()*.16});A.nz({f:500,type:'lowpass',d:.35,v:.6})},
  flap(p){if(!C)return;const d=A.pan(p,1.6);for(let i=0;i<16;i++)A.nz({f:900,f2:420,q:.8,d:.07,v:.5*(1-i/20),at:i*.062+Math.random()*.02},d)},
  coo(p){if(!C)return;const d=A.pan(p,1);[0,.28,.52].forEach((t,i)=>A.tn({f:[330,410,350][i],f2:[380,350,300][i],d:.24,a:.05,v:.09,at:t},d))},
  horn(p){if(!C)return;const d=A.pan(p,3);for(const f of[392,494])A.tn({type:'sawtooth',f,d:.95,a:.02,v:.32},d)},
  skid(p){if(!C)return;const d=A.pan(p,3);A.nz({f:2100,f2:1300,q:9,d:.9,a:.04,v:1.5},d);A.nz({f:900,q:2,d:.7,v:.6},d)},
  bell(p){if(!C)return;const d=A.pan(p,2.4);for(let i=0;i<6;i++){A.tn({f:2650,d:.35,v:.16,at:i*.075},d);A.tn({f:3980,d:.25,v:.08,at:i*.075},d)}},
  clink(p){const d=C&&A.pan(p,1.2);if(!C)return;for(let i=0;i<8;i++)A.tn({f:1800+Math.random()*3400,d:.12+Math.random()*.3,v:.16,at:Math.random()*.22},d);A.nz({f:3800,q:.6,d:.18,v:.4},d)},
  gacha(p){if(!C)return;const d=A.pan(p,1);for(let i=0;i<7;i++)A.nz({f:1900,q:3,d:.04,v:.6,at:i*.11},d);A.tn({f:240,f2:120,d:.14,v:.5,at:.95},d);A.nz({f:900,q:1,d:.12,v:.5,at:.95},d)},
  chime(p,v=.12){const d=C&&p?A.pan(p,4):world;[784,659,523,784].forEach((f,i)=>{A.tn({f,d:1.4,v,at:i*.42},d);A.tn({f:f*2,d:.9,v:v*.3,at:i*.42},d);if(C&&verbIn)A.tn({f,d:1,v:v*.6,at:i*.42},verbIn)})},
  call(){// 子どもの よぶ声「まー！」
    if(!C)return;const t=C.currentTime,o=C.createOscillator(),g=C.createGain(),f1=C.createBiquadFilter(),f2=C.createBiquadFilter(),m=C.createGain();o.type='sawtooth';o.frequency.setValueAtTime(400,t);o.frequency.linearRampToValueAtTime(560,t+.18);o.frequency.linearRampToValueAtTime(500,t+.5);o.frequency.linearRampToValueAtTime(380,t+.75);
    f1.type=f2.type='bandpass';f1.Q.value=6;f2.Q.value=9;f1.frequency.setValueAtTime(380,t);f1.frequency.linearRampToValueAtTime(1050,t+.14);f2.frequency.setValueAtTime(1200,t);f2.frequency.linearRampToValueAtTime(1750,t+.14);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25,t+.05);g.gain.linearRampToValueAtTime(.9,t+.17);g.gain.setValueAtTime(.8,t+.5);g.gain.linearRampToValueAtTime(0,t+.8);o.connect(f1).connect(m);o.connect(f2).connect(m);m.connect(g).connect(world);g.connect(verbIn);o.start(t);o.stop(t+.85)},
};
// 場所ごとの まわりの音
export const AMB={
  home(){const a=A.loop([{f:320,v:.05},{type:'bandpass',f:120,q:4,v:.05,osc:'sine',hz:100}]);a.set(1);let t=2;return{tick(dt){t-=dt;if(t<0){t=1;A.tn({f:2100,d:.03,v:.012})}},stop(){a.stop()}}},
  street(){const a=A.loop([{f:380,v:.13,lfo:.13,depth:.35},{type:'highpass',f:3500,v:.010,lfo:.31}]);a.set(1);let t=3;return{tick(dt){t-=dt;if(t<0){t=2.5+Math.random()*6;const b=2600+Math.random()*1500,n=2+Math.random()*4|0;for(let i=0;i<n;i++)A.tn({f:b*(1+Math.random()*.15),f2:b*.82,d:.09,v:.022,at:i*.13})}},stop(){a.stop()}}},
  mall(){const a=A.loop([{type:'bandpass',f:480,q:.5,v:.20,lfo:.4,depth:.25},{type:'bandpass',f:1250,q:.8,v:.055,lfo:.9,depth:.4},{f:150,v:.10}]);a.set(1);let i=0,t=1;const S=[0,4,7,11,7,4,2,5,9,12,9,5,0,4,7,9,7,4,-1,2,7,11,7,2];return{tick(dt){t-=dt;if(t<0){t=.42;const f=392*Math.pow(2,S[i%S.length]/12);A.tn({f,type:'triangle',d:.9,v:.017});if(C)A.tn({f,d:.9,v:.03},verbIn);i++}},stop(){a.stop()}}},
};
