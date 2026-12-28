// node shot.mjs home out x,z,yaw,pitch,eye ...
import {open} from './lib.mjs';import {execFileSync} from 'child_process';const[id,out,...v]=process.argv.slice(2);const{p,close}=await open({w:760,h:356});
await p.evaluate(async id=>{await __game.api.start(id);__game.api.tick(230);document.getElementById('hud').hidden=true;document.getElementById('corner').hidden=true},id);const fs=[];
for(const[i,s]of v.entries()){const[x,z,yaw,pit,eye]=s.split(',').map(Number);await p.evaluate(([x,z,yaw,pit,eye])=>{const g=__game,c=g.cam;g.child.H.L.g.visible=g.child.H.R.g.visible=!(eye>.8);c.position.set(x,(g.L.ground(x,z)||0)+(eye||.7),z);c.rotation.set(pit||0,yaw,0,'YXZ');if(g.L.sunFollow)g.L.sun.aim(x,0,z);g.L.at&&g.L.at(x,z);g.G.uVig.value=.3;c.updateMatrixWorld(true);g.api.render()},[x,z,yaw,pit,eye]);const f=`/tmp/v${i}.jpg`;await p.screenshot({path:f,type:'jpeg',quality:88});fs.push(f)}
console.log(await p.evaluate(()=>JSON.stringify(__game.R.info.render)));await close();
const n=fs.length,c=n>1?2:1;execFileSync('python3',['-c',`
from PIL import Image;import sys
f=sys.argv[2:];c=${c};W,H=760,356
o=Image.new('RGB',(W*c,H*((len(f)+c-1)//c)))
for i,x in enumerate(f):o.paste(Image.open(x),((i%c)*W,i//c*H))
o.save(sys.argv[1],quality=88)`,out,...fs]);
