/* Test de randare: deschide toate lecțiile în Chromium headless (playwright), răspunde la fiecare „Verifică rapid” și la toată misiunea „Verifică-te” și raportează întrebările fără câmp/buton și erorile din consolă.
   Rulează: python3 -m http.server 8123 (din rădăcina repo-ului), apoi NODE_PATH=$(npm root -g) node tools/test_intrebari.js  (~2 min). Țintă: „FĂRĂ PROBLEME”. */
const {chromium}=require('playwright');const fs=require('fs');
const pages=fs.readdirSync('invata-altfel').filter(d=>/-\d+$/.test(d)).flatMap(d=>fs.readdirSync('invata-altfel/'+d).filter(f=>f.endsWith('.html')&&f!='index.html'&&!f.startsWith('teste-')).map(f=>d+'/'+f));
const bad=[];let done=0;
async function answer(q){ // returns false if no way to answer
  const o=await q.$('button.o');
  if(o){await o.click();return true}
  const bn=await q.$('button[data-num]');
  if(bn){await q.$eval('input',i=>{i.value='1'});await bn.click();return true}
  const bm=await q.$('button[data-match],button[data-fill]');
  if(bm){const ss=await q.$$('select');if(!ss.length)return false;for(const s of ss){const v=await s.$$eval('option',o=>o.map(x=>x.value||x.textContent).filter(x=>x&&x!='…'&&x!='alege…'));await s.selectOption(v[0])}await bm.click();return true}
  return false}
async function run(b,list){const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 for(const pg of list){errs.length=0;
  try{await p.goto('http://localhost:8123/invata-altfel/'+pg,{waitUntil:'load'});
   await p.waitForTimeout(150);
   // mini
   const minis=await p.$$('.mini .q');
   for(const q of minis){ if(!await answer(q)) bad.push(pg+' mini-neraspunsabil: '+(await q.$eval('.qt',e=>e.textContent.slice(0,50)))); }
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
 await Promise.all(parts.map(l=>run(b,l)));console.log(pages.length,'pagini');console.log(bad.join('\n')||'FĂRĂ PROBLEME');await b.close()})();
