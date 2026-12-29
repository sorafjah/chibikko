import {createRequire} from 'node:module';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const {chromium}=createRequire('/opt/node-tools/node_modules/')('playwright');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
export const ROOT='/home/user/chibikko/70cm';
export const serve=()=>new Promise(k=>{const s=http.createServer((q,r)=>{const u=decodeURI(q.url.split('?')[0]);const f=u.startsWith('/__')?'/home/user/w/'+u.slice(3):ROOT+u.replace(/\/$/,'/index.html');fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{...(process.env.CSP?{'content-security-policy':"default-src 'none';script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net;style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;font-src https://fonts.gstatic.com;img-src 'self' data: blob:;media-src 'self' blob: data:;connect-src 'self'"}:{}),'content-type':M[path.extname(f)]||'application/octet-stream'});r.end(e?'':b)})}).listen(0,()=>k(s))});
export async function open(o={}){const s=await serve(),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 const c=await b.newContext({viewport:{width:o.w||667,height:o.h||311},hasTouch:!!o.touch,isMobile:!!o.touch,deviceScaleFactor:o.dpr||1});const p=await c.newPage();
 await p.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',r=>{const f='/home/user/w/node_modules/three/'+r.request().url().split('three@0.169.0/')[1].split('?')[0];r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})});
 if(!o.font)await p.route('https://fonts.**',r=>r.abort());
 p.errs=[];p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|fonts|ERR_FAILED|swiftshader/i.test(m.text())){p.errs.push(m.text());console.log('  !',m.text().slice(0,600))}});p.on('pageerror',e=>{p.errs.push(e.message);console.log('  !!',e.message,(e.stack||'').split('\n').slice(1,4).join(' | '))});
 const url=`http://localhost:${s.address().port}/`;p.base=url;await p.goto(url+(o.q??'?manual&pr='+(o.pr||1)));if(!o.nowait)await p.waitForFunction(()=>window.__game&&__game.state.mode==='title',null,{timeout:120000});
 return{p,b,s,close:async()=>{await b.close();s.close()}}}
