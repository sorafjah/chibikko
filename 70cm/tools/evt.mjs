// node evt.mjs home out.jpg step id...   出来事を1つずつ動かして 連続写真にする
import {open} from './lib.mjs';import {execFileSync} from 'child_process';import fs from 'fs';const[pl,out,step,...ids]=process.argv.slice(2);const{p,close}=await open({w:667,h:311});
await p.evaluate(async([id,age])=>{__game.api.age(age);await __game.api.start(id);__game.api.tick(230);__game.child.canFall=false},[pl,process.env.AGE||'baby']);const fsn=[];
for(const id of ids){const pre=process.env.PRE;await p.evaluate(([id,pre])=>{const g=__game,s=g.story;for(const e of s.S.events)e.used=e.id!==id;const e=s.S.events.find(e=>e.id===id);const c=g.child;const N=({hato:[-.3,-6.6,0],chari:[-.3,-3.5,0],bus:[-.3,5.5,0],dakko:[-.2,-14,0],esca:[-4.6,-7.2,0],maigo:[-4.9,-6.6,0],ball:[-.3,-7,0],ushiro:[-.3,4.8,0],dekita:[-.2,-15,0],hitogomi:[-5.2,-5,0],erev:[-4.8,-13.5,0],okaeri:[.4,.2,0],door:[1.0,-.4,0]})[id];if(N){c.pos.x=N[0];c.pos.z=N[1];c.yaw=N[2];s.S.parent=0;g.api.tick(1)}s.co=e.run(s)},[id,pre]);
 for(let i=0;i<60;i++){const r=await p.evaluate(n=>{const g=__game;let k=0;while(k<n&&!g.story.busy){g.api.tick(1,1/30);k++}g.api.render();const c=g.child;return{busy:g.story.busy,x:+c.pos.x.toFixed(2),z:+c.pos.z.toFixed(2),m:c.mode}},Math.round(step*30));const f=`/tmp/e_${process.pid}_${id}_${i}.jpg`;await p.screenshot({path:f,type:'jpeg',quality:80});fsn.push(f);if(r.busy){console.log(id,'終',i,JSON.stringify(r));await p.evaluate(()=>{document.querySelector('#card .go').click();__game.api.tick(40,1/30)});break}if(i===59)console.log(id,'おわらない',JSON.stringify(r))}}
await close();execFileSync('python3',['-c',`
from PIL import Image,ImageDraw;import sys
f=sys.argv[2:];c=4;W,H=667,311
o=Image.new('RGB',(W*c,H*((len(f)+c-1)//c)))
for i,x in enumerate(f):o.paste(Image.open(x),((i%c)*W,i//c*H))
o=o.resize((o.width*3//4,o.height*3//4));o.save(sys.argv[1],quality=82)`,out,...fsn]);
