/* Jocul comun de sortare („Sortare”), pentru orice materie. Script clasic, fără biblioteci.
   Nu se scrie de mână: în YAML-ul lecției (cheia md) pui un bloc

     :::sortare Democrație sau totalitarism?
     nota: În realitate au existat și regimuri autoritare „la mijloc”.
     cutii: Regim democratic | Regim totalitar
     - alegeri libere între mai multe partide | 1 | Cetățenii aleg între mai multe partide.
     - partid unic | 2 | Un singur partid conduce.
     :::

   „- text | numărul cutiei (de la 1) | explicație (opțional)”. Pentru mai multe seturi în același joc
   (ex. recapitularea unei unități), fiecare set începe cu „## Întrebarea setului” și are rândul lui „cutii:”;
   „runda: 12” alege la întâmplare 12 cărți din toate seturile pentru Provocare.
   tools/build.py face din bloc un <div class="lab sortare" data-cfg='…'> cu fișa în HTML (se vede și fără
   JavaScript) și adaugă scriptul acesta în pagină. Aici: modul „Fișa” (cutiile cu tot ce intră în ele;
   atingi un termen și vezi explicația) și „Provocare” (atingi o carte, apoi cutia; scor din prima încercare). */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CSS = `
.lab.sortare .s-cutii{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0}
.lab.sortare .s-cutie{font:inherit;text-align:left;border:2px dashed var(--acc);border-radius:12px;background:var(--bg);color:var(--ink);padding:10px 12px;min-height:84px;cursor:pointer;display:flex;flex-direction:column;gap:6px}
.lab.sortare .s-cutie[disabled]{cursor:default}
.lab.sortare .s-cutie > b{color:var(--acc);font-size:16px}
.lab.sortare .s-cutie.gata{border-style:solid}
.lab.sortare .s-pus{display:flex;flex-wrap:wrap;gap:4px}
.lab.sortare .s-pus span{font-size:15px;color:var(--ink);background:color-mix(in srgb,var(--good) 14%,transparent);border-radius:6px;padding:2px 7px}
.lab.sortare .s-carti{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.lab.sortare .s-carte{font:inherit;font-size:16px;min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer;text-align:left}
.lab.sortare .s-carte[aria-pressed="true"]{border:2px solid var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 25%,transparent)}
.lab.sortare .s-carte.gresit{border-color:var(--bad)}
.lab.sortare .s-q{font-weight:700;margin:12px 0 0}
.lab.sortare .s-out{min-height:48px;background:var(--bg);border-radius:8px;padding:10px 12px;margin-top:8px}
.lab.sortare .s-fisa .t{font:inherit;font-size:inherit;color:inherit;background:none;border:0;border-bottom:1px dotted var(--mute);border-radius:0;padding:0;min-height:0;display:inline;cursor:pointer;text-align:left;margin:3px 0}
.lab.sortare .s-fisa .cards{gap:8px;margin:6px 0 12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.lab.sortare .s-fisa .cards>div{background:var(--bg);padding:10px 12px;line-height:1.5}
.lab.sortare .s-fisa .cards>div>b:first-child{color:var(--acc);font-size:16px;display:block}
.lab.sortare .s-nou{animation:s-in .45s ease}
@keyframes s-in{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes s-nu{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.lab.sortare .s-nu{animation:s-nu .3s ease}
@media (prefers-reduced-motion:reduce){.lab.sortare .s-nou,.lab.sortare .s-nu{animation:none}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const amesteca = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const curat = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };

  function porneste(lab) {
    const cfg = JSON.parse(lab.dataset.cfg), seturi = cfg.seturi, multe = seturi.length > 1;
    const total = seturi.reduce((s, x) => s + x.carti.length, 0), runda = Math.min(cfg.runda || total, total);
    const fisaVeche = lab.querySelector('.s-fisa');
    const tabs = document.createElement('div'); tabs.className = 'tabs';
    tabs.innerHTML = `<button type="button" data-m="fisa" aria-pressed="false">Fișa</button><button type="button" data-m="joc" aria-pressed="true">Provocare: sortează${runda < total ? ` ${runda} cărți` : ''}</button>`;
    const joc = document.createElement('div');
    const out = document.createElement('div'); out.className = 's-out'; out.setAttribute('aria-live', 'polite');
    lab.insertBefore(tabs, fisaVeche); lab.insertBefore(joc, fisaVeche); lab.appendChild(out);
    // fișa: atingi un termen și vezi explicația
    fisaVeche.querySelectorAll('[data-e]').forEach(t => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 't'; b.innerHTML = t.innerHTML; b.dataset.e = t.dataset.e; t.replaceWith(b);
      const cut = b.closest('div').querySelector('b').innerHTML;
      b.addEventListener('click', () => { out.innerHTML = `<b>${b.innerHTML}</b> → ${cut}.${b.dataset.e ? ' ' + b.dataset.e : ''}`; });
    });

    let runde = [], r = 0, scor = 0, puse = 0, ales = null, gresit = new Set();
    const pregateste = () => {
      const toate = [];
      seturi.forEach((s, si) => s.carti.forEach((c, ci) => toate.push([si, ci])));
      const alese = amesteca(toate).slice(0, runda);
      runde = seturi.map((s, si) => ({si, carti: alese.filter(x => x[0] === si).map(x => x[1])})).filter(x => x.carti.length);
      runde = multe ? amesteca(runde) : runde;
      r = 0; scor = 0; puse = 0; gresit = new Set(); deseneaza();
    };
    const deseneaza = () => {
      ales = null;
      if (r >= runde.length) {
        joc.innerHTML = `<p class="s-q">Gata: ${scor} din ${runda} din prima încercare. ${scor === runda ? 'Perfect!' : scor >= runda * .8 ? 'Foarte bine!' : 'Mai citește o dată fișa și încearcă iar.'}</p><button type="button" class="s-iar">Încă o dată</button>`;
        joc.querySelector('.s-iar').addEventListener('click', pregateste); return;
      }
      const R = runde[r], S = seturi[R.si];
      joc.innerHTML = (multe ? `<p class="s-q">${S.titlu}</p>` : '') +
        `<div class="s-carti" role="group" aria-label="Cărțile de sortat">${amesteca(R.carti).map(ci => `<button type="button" class="s-carte" data-c="${ci}" aria-pressed="false">${S.carti[ci][0]}</button>`).join('')}</div>` +
        `<div class="s-cutii">${S.cutii.map((c, k) => `<button type="button" class="s-cutie" data-k="${k}" aria-label="Pune în: ${curat(c)}"><b>${c}</b><span class="s-pus"></span></button>`).join('')}</div>`;
      out.innerHTML = multe ? `Runda ${r + 1} din ${runde.length}. Atinge o carte, apoi cutia în care se potrivește.` : 'Atinge o carte, apoi cutia în care se potrivește.';
    };
    joc.addEventListener('click', e => {
      const carte = e.target.closest('.s-carte'), cutie = e.target.closest('.s-cutie');
      if (carte) { ales = +carte.dataset.c; joc.querySelectorAll('.s-carte').forEach(b => b.setAttribute('aria-pressed', b === carte)); out.innerHTML = `Ai ales <b>${carte.innerHTML}</b>. Acum atinge cutia.`; return; }
      if (!cutie) return;
      const R = runde[r], S = seturi[R.si], k = +cutie.dataset.k;
      if (ales == null) { out.innerHTML = 'Alege întâi o carte de sus, apoi cutia.'; return; }
      const [txt, ok, ex] = S.carti[ales], b = joc.querySelector(`.s-carte[data-c="${ales}"]`), cheie = R.si + '-' + ales;
      if (ok === k) {
        if (!gresit.has(cheie)) scor++;
        puse++; b.remove();
        const chip = document.createElement('span'); chip.innerHTML = txt; chip.className = 's-nou'; cutie.querySelector('.s-pus').appendChild(chip);
        out.innerHTML = `<span style="color:var(--good)">✔ Corect:</span> <b>${txt}</b> → ${S.cutii[k]}.${ex ? ' ' + ex : ''}`;
        ales = null;
        if (!joc.querySelector('.s-carte')) {
          joc.querySelectorAll('.s-cutie').forEach(c => { c.classList.add('gata'); c.disabled = true; });
          r++;
          const urm = document.createElement('button'); urm.type = 'button'; urm.textContent = r >= runde.length ? 'Vezi scorul' : 'Mai departe ▶';
          urm.addEventListener('click', deseneaza); joc.appendChild(urm); urm.focus({preventScroll: true});
        }
      } else {
        gresit.add(cheie); b.classList.add('gresit');
        if (!reduce) { b.classList.remove('s-nu'); void b.offsetWidth; b.classList.add('s-nu'); }
        out.innerHTML = `<span style="color:var(--bad)">✘ Nu încă:</span> <b>${txt}</b> nu merge la „${S.cutii[k]}”. Mai încearcă.`;
      }
    });
    const mod = m => {
      tabs.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === m));
      fisaVeche.hidden = m !== 'fisa'; joc.hidden = m !== 'joc';
      if (m === 'fisa') out.innerHTML = 'Atinge un termen ca să vezi de ce intră acolo.'; else pregateste();
    };
    tabs.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) mod(b.dataset.m); });
    mod('joc');
  }
  const start = () => document.querySelectorAll('.lab.sortare[data-cfg]').forEach(porneste);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
