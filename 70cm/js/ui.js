// 画面の上の 字・ボタン・カード
import {CFG,kid} from './cfg.js?v=20261229b';
import {TX,PLACE,ruby} from './texts.js?v=20261229b';
import {A} from './audio.js?v=20261229b';
const $=s=>document.querySelector(s);const TM={};const until=(k,s,f)=>TM[k]={s,f};
const ICON={heart:'<svg viewBox="0 0 24 24"><path d="M12 21S3 14.6 3 8.6A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.6C21 14.6 12 21 12 21z"/></svg>',joy:'<svg viewBox="0 0 24 24"><path class="s" d="M5 13c2.6 7 11.4 7 14 0z"/><circle cx="8" cy="8" r="1.9"/><circle cx="16" cy="8" r="1.9"/></svg>',fear:'<svg viewBox="0 0 24 24"><path d="M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z"/></svg>'};
const EV=id=>({...TX.ev[id],...(kid()?TX.ev6[id]:null)});let AL='';
const pip=(n,c)=>`<span class="pips ${c}" aria-label="${n}/3">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;
export const ui={
  act(t,on){const k=t+on;if(k===AL)return;AL=k;$('#act span').textContent=t;$('#act').classList.toggle('hot',!!on)},
  black(t){const e=$('#black');e.innerHTML=t?`<p>${ruby(t)}</p>`:'';e.classList.toggle('on',!!t)},
  tick(dt){for(const k in TM){const t=TM[k];if((t.s-=dt)<0){delete TM[k];t.f()}}},
  cap(who,t,s=3.6){const e=$('#cap');e.innerHTML=`<b>${ruby(who)}</b>${ruby(t)}`;e.classList.add('on');until('c',s,()=>e.classList.remove('on'))},
  think(t,s=2.6){const e=$('#think');e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');until('t',s,()=>e.classList.remove('on'))},
  note(t,s=5){const e=$('#note');e.innerHTML=ruby(t);e.classList.add('on');until('n',s,()=>e.classList.remove('on'))},
  heart(k,label){const e=$('#stick');e.classList.toggle('drawn',!!k);e.classList.toggle('fear',k==='fear');e.classList.toggle('joy',k==='joy');$('#slabel').textContent=k?label:'';$('#knob').innerHTML=k?ICON[k]:''},
  resist(t){if(!t)return;const e=$('#stick');e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');$('#slabel').textContent=t;until('r',1.9,()=>{if(e.classList.contains('drawn'))$('#slabel').textContent='きになる！'})},
  count(n,m){$('#count').innerHTML=Array.from({length:m},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('');$('#count').setAttribute('aria-label',`${n}/${m}`)},
  clear(){for(const q of['#cap','#think','#note'])$(q).classList.remove('on');this.black(null);this.heart(null)},
  card(id,ph,ok){const e=EV(id),c=$('#card');this.clear();const pips=`<dl><div><dt>${ruby('あぶない<small>{大人|おとな}</small>')}</dt><dd>${pip(e.d,'d')}</dd></div><div><dt>${ruby('こわい<small>{子|こ}</small>')}</dt><dd>${pip(e.f,'f')}</dd></div><div><dt>${ruby('たのしい<small>{子|こ}</small>')}</dt><dd>${pip(e.j,'j')}</dd></div></dl>`;c.innerHTML=`<div class="sheet ev"><div class="hd"><h2>${ruby(e.t)}</h2>${pips}</div>
    <div class="two"><section class="kid"><figure><canvas></canvas><figcaption>${ruby('{子|こ}どもの{目|め}')}<small>${CFG.child.eye*100|0}cm</small></figcaption></figure><p class="q">「${e.k}」</p><p>${ruby(e.c)}</p></section>
    <section class="adu"><figure><canvas></canvas><figcaption>${ruby('{大人|おとな}の{目|め}')}<small>155cm</small></figcaption></figure><p class="q">${ruby('{大人|おとな}から{見|み}ると')}</p><p>${ruby(e.a)}</p></section></div>
    <div class="foot"><p class="tip"><b>できること</b>${ruby(e.h)}</p><button class="go">つづける</button></div></div>`;
    const cv=c.querySelectorAll('canvas');if(ph)ph.forEach((s,i)=>{cv[i].width=s.width;cv[i].height=s.height;cv[i].getContext('2d').drawImage(s,0,0)});
    c.classList.add('on');c.querySelector('.sheet').scrollTop=0;const b=c.querySelector('.go');setTimeout(()=>b.focus({preventScroll:true}),60);b.onclick=()=>{b.onclick=null;c.classList.remove('on');A.spark();ok()}},
  // まとめ：大人の「あぶない」と 子どもの「こわい」の ずれを 地図で見る
  summary(pl,done,ph,falls){const c=$('#sum'),E=done.map(i=>[i,EV(i)]);this.clear();
    // 横＝大人のあぶない、たて＝子どものこわい。4つの へやに 分けて ならべる（重ならない）
    const cell=(t,r)=>`<div class="cell">${E.filter(([,e])=>(e.f>1)===t&&(e.d>1)===r).sort((a,b)=>b[1].f+b[1].d-a[1].f-a[1].d).map(([i,e])=>`<div class="dot" data-i="${i}"><canvas></canvas><span>${ruby(e.t)}</span></div>`).join('')}</div>`,dots=cell(true,false)+cell(true,true)+cell(false,false)+cell(false,true);
    const col=(k,t,cl)=>`<section class="${cl}"><h3>${ruby(t)}</h3><ul>${E.filter(x=>x[1][k]>=2).sort((a,b)=>b[1][k]-a[1][k]).slice(0,3).map(x=>`<li>${ruby(x[1].t)}</li>`).join('')||'<li>—</li>'}</ul></section>`;
    c.innerHTML=`<div class="sheet"><h2>${ruby('{心|こころ}の{地図|ちず}')}<small>${ruby(PLACE[pl].name.replace('ショッピング','')+'・'+CFG.age.name)}</small></h2><p class="lead">${ruby('{濃|こ}い{色|いろ}は、{大人|おとな}の「あぶない」と {子|こ}どもの「こわい」が ずれている{所|ところ}です。')}</p>
     <div class="sumg"><div><div class="ax">${ruby('↑ {子|こ}どもが こわい')}</div><div class="map">${dots}</div><div class="ax x">${ruby('{大人|おとな}が あぶないと{思|おも}う →')}</div></div>
     <div class="cols">${col('d','{大人|おとな}から{見|み}て あぶない','d')}${col('f','{子|こ}どもが こわい','f')}${col('j','{子|こ}どもが たのしい','j')}</div></div>
     <p class="fell">${ruby(kid()?'7{歳|さい}ごろは、{歩|ある}いていて{交通|こうつう}{事故|じこ}にあう{人数|にんずう}が、とくに{多|おお}い{年齢|ねんれい}です。ひとりで{動|うご}けるようになる{時期|じき}と{重|かさ}なります。':`${falls?falls+'{回|かい} ころびました。':''}{歩|ある}きはじめから1{歳|さい}7か{月|げつ}ごろの{子|こ}は、{平均|へいきん}で1{時間|じかん}に17{回|かい}ころぶという{研究|けんきゅう}があります。`)}</p>
     <div class="foot"><p class="ask">${ruby('だれかに{話|はな}すなら？ {危|あぶ}ないこと、{怖|こわ}いこと、{楽|たの}しいことを、ひとつずつ{言|い}ってみてください。')}</p><button class="sub" data-a="again">もういちど</button><button class="go" data-a="top">${ruby('ほかの{場所|ばしょ}へ')}</button></div></div>`;
    c.querySelectorAll('.dot').forEach(d=>{const s=ph[d.dataset.i]?.[0],v=d.querySelector('canvas');if(!s)return;v.width=v.height=120;const m=Math.min(s.width,s.height);v.getContext('2d').drawImage(s,(s.width-m)/2,(s.height-m)/2,m,m,0,0,120,120)});c.classList.add('on');c.querySelector('.sheet').scrollTop=0;A.chime(null,.06);
    c.querySelectorAll('button').forEach(b=>b.onclick=()=>{c.classList.remove('on');this.onSum&&this.onSum(b.dataset.a)})},
};
