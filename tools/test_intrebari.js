/* Test de randare: deschide toate lecțiile în Chromium headless (playwright), trece prin pașii lecției, răspunde la fiecare „Verifică rapid” și la toată misiunea „Verifică-te” și raportează întrebările fără câmp/buton și erorile din consolă.
   Rulează: python3 -m http.server 8123 (din rădăcina repo-ului), apoi NODE_PATH=$(npm root -g) node tools/test_intrebari.js  (~2 min). Țintă: „FĂRĂ PROBLEME”. */
const {chromium}=require('playwright');const fs=require('fs');
const pages=fs.readdirSync('invata-altfel').filter(d=>/-\d+$/.test(d)).flatMap(d=>fs.readdirSync('invata-altfel/'+d).filter(f=>f.endsWith('.html')&&f!='index.html'&&!f.startsWith('teste-')).map(f=>d+'/'+f));
const bad=[],masuri=[];let done=0;
async function answer(q){ // returns false if no way to answer
  const o=await q.$('button.o');
  if(o){await o.click();return true}
  const bn=await q.$('button[data-num]');
  if(bn){await q.$eval('input',i=>{i.value='1'});await bn.click();const ar=await q.$('button[data-arata]');if(ar)await ar.click();return true}
  const bm=await q.$('button[data-match],button[data-fill]');
  if(bm){const ss=await q.$$('select');if(!ss.length)return false;for(const s of ss){const v=await s.$$eval('option',o=>o.map(x=>x.value||x.textContent).filter(x=>x&&x!='…'&&x!='alege…'));await s.selectOption(v[0])}await bm.click();return true}
  return false}
async function run(b,list){const p=await b.newPage({viewport:{width:390,height:800}});await p.route(u=>!u.href.startsWith('http://localhost'),x=>x.abort());const errs=[];p.on('pageerror',e=>errs.push(e.message));
 for(const pg of list){errs.length=0;
  try{await p.evaluate(()=>{try{localStorage.clear()}catch(e){}});await p.goto('http://localhost:8123/invata-altfel/'+pg,{waitUntil:'load'});
   await p.waitForTimeout(150);
   // pașii lecției, ca un elev: întrebările din pasul vizibil, apoi butonul de la ecranul de final
   const N=await p.$$eval('.pas',x=>x.length);if(N&&N<3)bad.push(pg+' doar '+N+' pași');
   for(let k=1;k<=N;k++){
    const v=await p.$$eval('.pas',x=>x.map((e,i)=>e.getBoundingClientRect().height>0?i+1:0).filter(Boolean));
    if(v.join()!=String(k)){bad.push(pg+' pas vizibil '+v+' în loc de '+k);break}
    const over=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(over>0)bad.push(pg+' pas '+k+' depășire laterală '+over);
    masuri.push([await p.$eval('.pas.on',e=>e.getBoundingClientRect().height),pg,k]);
    for(const q of await p.$$('.pas.on .mini .q')){ if(!await answer(q)) bad.push(pg+' mini-neraspunsabil: '+(await q.$eval('.qt',e=>e.textContent.slice(0,50)))); }
    const nx=await p.$('.pas.on .pas-gata button');
    if(k<N){if(!nx){bad.push(pg+' fără buton la pasul '+k);break}await nx.click()}
   }
   // mission
   for(let i=0;i<30;i++){
    const q=await p.$('#quiz .q:not(.done)'); if(!q)break;
    if(!await answer(q)){bad.push(pg+' final-neraspunsabil: '+(await q.$eval('.qt',e=>e.textContent.slice(0,50))));break}
    const nx=await p.$('#quiz button.next, #quiz button:has-text("Următorul")'); if(nx&&await nx.isVisible())await nx.click();
   }
   if(errs.length)bad.push(pg+' ERR '+errs[0]);
  }catch(e){bad.push(pg+' EXC '+e.message.slice(0,80))}
  done++}
 await p.close()}
(async()=>{const b=await chromium.launch();const N=6;const parts=[...Array(N)].map((_,i)=>pages.filter((_,j)=>j%N==i));
 await Promise.all(parts.map(l=>run(b,l)));console.log(pages.length,'pagini');const m=masuri.map(x=>x[0]/800).sort((a,b)=>a-b);console.log('ecrane de telefon pe pas: mediana',m[m.length>>1].toFixed(1),'· 90%',m[Math.floor(m.length*.9)].toFixed(1),'· cele mai lungi',masuri.sort((a,b)=>b[0]-a[0]).slice(0,6).map(x=>x[1]+' p'+x[2]+' '+(x[0]/800).toFixed(1)).join(', '));console.log(bad.join('\n')||'FĂRĂ PROBLEME');await b.close()})();
