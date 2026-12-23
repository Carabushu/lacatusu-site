/* Simulează planul „Am test” (invata-altfel/plan.js) pentru toate unitățile: 1–40 de zile, 10/20/30 de minute, unitate întreagă sau parțială,
   cu și fără zile sărite. Rulare: node tools/test_plan.js (fără browser). Verifică: nicio zi goală, nicio lecție pierdută sau pusă de două ori,
   timpul pe zi nedepășit, sarcinile se bifează, ziua de azi nu se schimbă la reîncărcare. */
const fs=require('fs');const R=require('path').join(__dirname,'..','invata-altfel')+'/';
let now='2026-12-28';const RD=Date;
class FD extends RD{constructor(...a){a.length?super(...a):super(now+'T17:00:00')}static now(){return +new FD()}}
const mem={};const localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>delete mem[k]};
const window={};const document={querySelectorAll:()=>[],querySelector:()=>null};
for(const f of ['intrebari.js','unitati.js','plan.js'])new Function('window','document','localStorage','Date','addEventListener',fs.readFileSync(R+f,'utf8'))(window,document,localStorage,FD,()=>{});
const P=window.Plan;let runs=0,over={},bad=[],restN=0;const say=m=>{if(bad.length<15)bad.push(m)};
const clear=()=>Object.keys(mem).forEach(k=>delete mem[k]);
const J=(k,d)=>JSON.parse(mem[k]||d);
const ans=(lid,id,ok)=>{const s=J('la7-srs','{}');s[id]={b:ok?1:0,due:P.plus(now,1),seen:now};mem['la7-srs']=JSON.stringify(s)};
function doTask(p,s,skill){ // skill=prob corect
 if(s.t==='lectie'){const m=J('la7-misiune','{}'),r=m[s.s]=m[s.s]||{};r.r=(r.r||0)+1;const g=Math.random()<skill?7:4;r.u=[g,8];if(!r.b||g>r.b[0])r.b=[g,8];mem['la7-misiune']=JSON.stringify(m)}
 else if(s.t==='test'){const T=J('la7-teste','{}');const L=p.l[Math.floor(Math.random()*p.l.length)].s;T[s.k]={best:8,last:8,date:now,g:Math.random()<.5?[L]:[]};mem['la7-teste']=JSON.stringify(T)}
 else{const it=s.t==='simulare'?P.simulare(p,s.n):P.alege(p,s.n);if(it.length!==s.n)say(`intrebari ${it.length}/${s.n} ${p.u}`);if(new Set(it.map(x=>x.q.id)).size!==it.length)say('dubluri');it.forEach(x=>ans(x.lid,x.q.id,Math.random()<skill));s.f=1;P.scrie(p)}}
const start='2026-12-28';
for(const M of window.UNITATI)for(const U of M.u)for(const part of [0,1])for(const D of [1,2,3,4,5,7,14,40])for(const B of [10,20,30])for(const skip of [0,.35]){
 clear();now=start;const sl=U.l.map(x=>x[0]).slice(0,part?Math.max(1,U.l.length>>1):99);
 const p0=P.nou(M,sl,P.plus(start,D),B);P.scrie(p0);
 const pr=P.proba(p0);if(pr.length<10)say('proba '+pr.length+' '+U.k);
 P.dupaProba(p0,pr.map(x=>({lid:x.lid,ok:Math.random()<.5})));P.scrie(p0);runs++;
 const vaz=new Set();
 for(let i=0;i<D;i++){now=P.plus(start,i);if(i&&Math.random()<skip)continue;
  let st=P.laZi();if(st.zile.length!==D-i)say('zile '+U.k);
  st.zile.forEach((z,j)=>{const m=z.s.reduce((a,s)=>a+s.min,0),first=z.zi===start;if(m>B-(0))over[`B${B} D${D} prima:${first} x${z.x}`]=Math.max(over[`B${B} D${D} prima:${first} x${z.x}`]||0,m);if(!z.s.length)say(`zi goala ${U.k} D${D} B${B} x${z.x} rest${st.rest.length}`)});
  const pl=[...st.zile.flatMap(z=>z.s.filter(s=>s.t==='lectie'&&!s.f).map(s=>s.s)),...st.rest.map(l=>l.s)];
  const need=st.p.l.filter(l=>!l.ok&&l.niv<2).map(l=>l.s);const mis=need.filter(s=>!pl.includes(s));if(mis.length)say(`lipsa ${mis} ${U.k} D${D} B${B}`);
  if(new Set(pl).size!==pl.length)say('lectie de doua ori '+U.k);
  if(i===0)restN+=st.rest.length?1:0;
  // a doua citire în aceeași zi nu schimbă azi
  const a1=JSON.stringify(st.azi);if(JSON.stringify(P.laZi().azi)!==a1)say('azi instabil');
  const p=P.citeste();p.azi.s.forEach((s,k)=>{if(Math.random()<skip/2)return;const q=P.citeste();doTask(q,q.azi.s[k],.75)});
  st=P.laZi();if(!skip&&st.azi.s.some(s=>!s.f))say('sarcina nebifata '+JSON.stringify(st.azi.s.find(s=>!s.f)));
  if(Math.random()<.1){const q=P.citeste();q.min=[10,20,30][i%3];const f=q.azi.s.filter(s=>s.f).length;P.schimba(q);if(P.citeste().azi.s.filter(s=>s.f).length<f)say('schimba pierde');q.min=B;P.scrie(q)}
 }
 now=P.plus(start,D);if(P.laZi().D!==0)say('D0');now=P.plus(now,1);if(P.laZi().D!==-1)say('trecut');
}
console.log('planuri',runs,'cu lecții care nu încap',restN);const n=bad.length+Object.keys(over).length;console.log('probleme:',n,...bad,n&&Object.keys(over).length?over:'');process.exit(n?1:0);
