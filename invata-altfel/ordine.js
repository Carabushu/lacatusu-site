/* Jocul comun „Pune în ordine”, pentru orice materie. Script clasic, fără biblioteci.
   Nu se scrie de mână: în YAML-ul lecției (cheia md) pui un bloc, cu pașii în ORDINEA CORECTĂ

     :::ordine Drumul luminii prin ochi
     intrebare: Pune în ordine drumul luminii.
     nota: Sursa sau o precizare (opțional).
     - cornee | Lumina intră prin partea transparentă din față. | (etichetă, ex. 1933: opțional)
     - cristalin | Face imaginea clară.
     :::

   „- text | explicație | etichetă (opțional)”. Dacă pașii au etichete (ani, date), ele apar ca axă a timpului
   după verificare și în Fișa. Jocul amestecă pașii; elevul îi mută cu ▲ ▼ sau atinge doi pași ca să-i schimbe între ei,
   apoi apasă „Verifică”: vede care sunt la locul lor; după două greșeli poate cere ordinea corectă. Scorul = pașii puși
   bine din prima verificare. tools/build.py face din bloc un <div class="lab ordine" data-cfg='…'> cu lista corectă în
   HTML (se vede și fără JavaScript) și adaugă scriptul în pagină.

   La pașii obișnuiți, „limba: fr” sau „limba: en” adaugă butonul 🔊 „Ascultă pașii” (franceza.js).

   MODUL „CUVINTE” (română, franceză): elevul așază cuvintele (sau grupurile de cuvinte) unei propoziții în ordinea corectă.

     :::ordine Futur simple la negativ
     mod: cuvinte
     limba: fr                      (opțional: propoziția corectă se poate asculta; textul din Fișă e italic)
     intrebare: Așază cuvintele ca să obții propoziția.
     - Je / ne / mangerai / pas / de pain. || Explicația (opțională). || Cerința, în română (opțională): „Nu voi mânca pâine.”
     - Tu / n'/ auras / pas / faim. || ...      (un rând = o propoziție; grupurile se separă cu „ / ”)
     :::

   1–5 propoziții, câte 3–9 grupuri. Cuvintele stau pe rânduri, se mută cu ◀ ▶ (sau cu săgețile de la tastatură, pe
   cuvântul în focus) ori se ating două ca să se schimbe între ele; „Verifică” colorează verde/roșu; la final apare scorul. */
(function () {
  const LB = () => window.EN || window.FR;   // engleza.js (EN) sau franceza.js (FR)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CSS = `
.lab.ordine .o-lista{list-style:none;margin:10px 0;padding:0;display:grid;gap:8px}
.lab.ordine .o-rand{display:flex;gap:6px;align-items:stretch}
.lab.ordine .o-item{flex:1;font:inherit;font-size:16px;text-align:left;min-height:48px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer;display:flex;gap:10px;align-items:center}
.lab.ordine .o-item[aria-pressed="true"]{border:2px solid var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 25%,transparent)}
.lab.ordine .o-n{flex:none;width:28px;height:28px;border-radius:50%;background:var(--acc);color:#fff;font-weight:700;font-size:14px;display:grid;place-items:center}
.lab.ordine .o-data{font-weight:700;color:var(--acc);margin-right:6px}
.lab.ordine .o-mut{flex:none;display:flex;flex-direction:column;gap:4px}
.lab.ordine .o-mut button{font:inherit;width:44px;flex:1;min-height:22px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer;padding:0}
.lab.ordine .o-mut button[disabled]{opacity:.35;cursor:default}
.lab.ordine .o-rand.bun .o-item{border-color:var(--good);background:color-mix(in srgb,var(--good) 12%,var(--bg))}
.lab.ordine .o-rand.rau .o-item{border-color:var(--bad);background:color-mix(in srgb,var(--bad) 10%,var(--bg))}
.lab.ordine .o-ex{display:block;font-size:14px;color:var(--mute);margin-top:2px}
.lab.ordine .o-q{font-weight:700;margin:12px 0 0}
.lab.ordine .o-out{min-height:48px;background:var(--bg);border-radius:8px;padding:10px 12px;margin-top:8px}
.lab.ordine .o-fisa{list-style:none;margin:10px 0;padding:0 0 0 4px}
.lab.ordine .o-fisa li{position:relative;padding:0 0 12px 22px;border-left:3px solid var(--acc);margin-left:6px}
.lab.ordine .o-fisa li:last-child{border-left-color:transparent}
.lab.ordine .o-fisa li::before{content:"";position:absolute;left:-9px;top:3px;width:15px;height:15px;border-radius:50%;background:var(--acc)}
.lab.ordine .o-fisa .o-data{display:block}
.lab.ordine .o-fisa .o-ex{font-size:15px}
.lab.ordine .o-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.lab.ordine .o-sc{font-size:14px;color:var(--mute);margin:8px 0 0}
.lab.ordine .o-cuv{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;padding:0;list-style:none}
.lab.ordine .o-w{font:inherit;font-size:17px;line-height:1.3;min-height:48px;min-width:48px;padding:8px 14px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}
.lab.ordine .o-w[aria-pressed="true"]{border:2px solid var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 25%,transparent)}
.lab.ordine .o-w.bun{border-color:var(--good);background:color-mix(in srgb,var(--good) 12%,var(--bg))}
.lab.ordine .o-w.rau{border-color:var(--bad);background:color-mix(in srgb,var(--bad) 10%,var(--bg))}
.lab.ordine .o-w[disabled]{cursor:default;opacity:1;color:var(--ink)}
.lab.ordine .o-tr{margin:6px 0 0;font-size:16px}
.lab.ordine .o-fraza{font-size:18px;font-weight:700;margin:8px 0}
.lab.ordine .o-act button[disabled]{opacity:.35;cursor:default}
@keyframes o-nu{0%,100%{transform:none}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.lab.ordine .o-nu{animation:o-nu .3s ease}
@media (prefers-reduced-motion:reduce){.lab.ordine .o-nu{animation:none}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const amesteca = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const esc = t => String(t).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const lipeste = c => c.reduce((s, w, i) => s + (i && !/['’]$/.test(c[i - 1]) ? ' ' : '') + w, '');

  // Modul „cuvinte”: propoziții de așezat în ordine (română, franceză)
  function pornesteCuvinte(lab, cfg) {
    const F = cfg.fraze, fr = !!cfg.fr, lang = fr ? ` lang="${cfg.lang || 'fr'}"` : '';
    const fisaVeche = lab.querySelector('.o-fisa');
    const qv = lab.querySelector(':scope > .o-q'); if (qv) qv.remove();
    const tabs = document.createElement('div'); tabs.className = 'tabs';
    tabs.innerHTML = '<button type="button" data-m="fisa" aria-pressed="false">Fișa</button><button type="button" data-m="joc" aria-pressed="true">Provocare: așază cuvintele</button>';
    const joc = document.createElement('div');
    const out = document.createElement('div'); out.className = 'o-out'; out.setAttribute('aria-live', 'polite');
    lab.insertBefore(tabs, fisaVeche); lab.insertBefore(joc, fisaVeche); lab.appendChild(out);

    let idx, ord, ales, incercari, gata, stare, scor, total, ultima;
    const C = () => F[idx].c, n = () => C().length;
    const amestecaFraza = () => { let o, k = 0; do { o = amesteca(C().map((_, i) => i)); k++; } while (k < 20 && o.every((v, j) => C()[v] === C()[j])); return o; };
    const start = () => { idx = 0; scor = 0; total = 0; ultima = false; fraza(); };
    const fraza = () => { ord = amestecaFraza(); ales = null; incercari = 0; gata = false; stare = null; deseneaza(); out.innerHTML = 'Atinge un cuvânt și apoi încă unul ca să le schimbi între ele, sau mută-l cu ◀ ▶. Apoi apasă „Verifică”.'; };
    const deseneaza = (focusK) => {
      const bun = lipeste(C());
      let h = (cfg.intrebare ? `<p class="o-q">${cfg.intrebare}</p>` : '<p class="o-q">Așază cuvintele în ordinea corectă.</p>') +
        (F.length > 1 ? `<p class="o-sc">Propoziția ${idx + 1} din ${F.length}</p>` : '') +
        (F[idx].t ? `<p class="o-tr">${F[idx].t}</p>` : '');
      if (ultima) {
        h += `<p class="o-q">${scor} din ${total} cuvinte au fost la locul lor din prima verificare.</p><div class="o-act"><button type="button" data-a="iar">Încă o dată</button></div>`;
        joc.innerHTML = h; return;
      }
      h += '<div class="o-cuv" role="group" aria-label="Cuvintele propoziției">' + ord.map((i, k) => {
        const cls = gata ? ' bun' : (stare ? (stare[k] ? ' bun' : ' rau') : '');
        return `<button type="button" class="o-w${cls}" data-k="${k}"${lang} aria-pressed="${ales === k}"${gata ? ' disabled' : ''} aria-label="Cuvântul de pe locul ${k + 1}: ${esc(C()[i])}${stare && !gata ? (stare[k] ? ', la locul lui' : ', nu e la locul lui') : ''}">${esc(C()[i])}</button>`;
      }).join('') + '</div>';
      if (gata) {
        h += `<p class="o-fraza${fr ? ' fr' : ''}"${lang}>${esc(bun)}</p>` + (F[idx].e ? `<p class="o-ex" style="font-size:15px">${F[idx].e}</p>` : '');
        h += '<div class="o-act">' + (fr && LB() && LB().areVoce ? '<button type="button" data-a="asculta">🔊 Ascultă</button>' : '') +
          `<button type="button" data-a="urm">${idx + 1 < F.length ? 'Propoziția următoare ›' : 'Vezi scorul'}</button></div>`;
      } else {
        h += `<div class="o-act"><button type="button" data-d="-1"${ales == null || ales === 0 ? ' disabled' : ''} aria-label="Mută cuvântul ales la stânga">◀</button><button type="button" data-d="1"${ales == null || ales === n() - 1 ? ' disabled' : ''} aria-label="Mută cuvântul ales la dreapta">▶</button><button type="button" data-a="verifica">Verifică</button>${incercari >= 2 ? '<button type="button" data-a="arata">Arată ordinea corectă</button>' : ''}</div>`;
      }
      joc.innerHTML = h;
      if (fr && LB() && LB().activeaza) LB().activeaza(joc);
      if (focusK != null) { const b = joc.querySelector(`.o-w[data-k="${focusK}"]`); if (b) b.focus({preventScroll: true}); }
    };
    const muta = (de, la) => { [ord[de], ord[la]] = [ord[la], ord[de]]; };
    const mutaIn = (k, d) => { const la = k + d; if (la < 0 || la >= n()) return false; const v = ord.splice(k, 1)[0]; ord.splice(la, 0, v); return true; };
    joc.addEventListener('click', e => {
      const act = e.target.closest('[data-a]'), d = e.target.closest('[data-d]'), w = e.target.closest('.o-w');
      if (act) {
        const a = act.dataset.a;
        if (a === 'iar') { start(); return; }
        if (a === 'asculta') { LB().spune(lipeste(C())); return; }
        if (a === 'urm') { if (idx + 1 < F.length) { idx++; fraza(); } else { ultima = true; deseneaza(); out.innerHTML = 'Gata! Poți să o iei de la capăt.'; } return; }
        if (a === 'arata') { ord = C().map((_, i) => i); gata = true; stare = null; deseneaza(); out.innerHTML = 'Aceasta e ordinea corectă. Citește explicația și încearcă următoarea.'; return; }
        // verifică
        stare = ord.map((v, k) => C()[v] === C()[k]);
        const bune = stare.filter(Boolean).length;
        incercari++;
        if (incercari === 1) { scor += bune; total += n(); }
        if (bune === n()) {
          gata = true; stare = null; deseneaza();
          out.innerHTML = `<span style="color:var(--good)">✔ Corect!</span> ${incercari === 1 ? 'Din prima încercare.' : `După ${incercari} încercări.`}`;
        } else {
          ales = null; deseneaza();
          if (!reduce) joc.querySelectorAll('.o-w.rau').forEach(r => r.classList.add('o-nu'));
          out.innerHTML = `<span style="color:var(--bad)">✘ Nu încă:</span> ${bune} din ${n()} sunt la locul lor (verzi). Mută-le pe cele roșii și verifică iar.${incercari >= 2 ? ' Poți cere și ordinea corectă.' : ''}`;
        }
        return;
      }
      if (gata) return;
      if (d) {
        if (ales == null) return;
        const la = ales + +d.dataset.d;
        if (!mutaIn(ales, +d.dataset.d)) return;
        ales = la; stare = null; deseneaza(la); out.innerHTML = `Cuvântul e acum pe locul ${la + 1}.`;
      } else if (w) {
        const k = +w.dataset.k;
        if (ales == null) { ales = k; stare = null; deseneaza(k); out.innerHTML = 'Acum atinge cuvântul cu care vrei să-l schimbi (sau mută-l cu ◀ ▶).'; }
        else if (ales === k) { ales = null; deseneaza(k); out.innerHTML = 'Alegerea a fost anulată.'; }
        else { muta(ales, k); ales = null; stare = null; deseneaza(k); out.innerHTML = 'Schimbat. Verifică dacă ordinea e bună.'; }
      }
    });
    joc.addEventListener('keydown', e => {
      const w = e.target.closest('.o-w');
      if (!w || gata || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      const k = +w.dataset.k, d = e.key === 'ArrowLeft' ? -1 : 1;
      if (!mutaIn(k, d)) return;
      ales = null; stare = null; deseneaza(k + d); out.innerHTML = `Cuvântul e acum pe locul ${k + d + 1}.`;
    });
    const mod = m => {
      tabs.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === m));
      fisaVeche.hidden = m !== 'fisa'; joc.hidden = m !== 'joc';
      if (m === 'fisa') out.innerHTML = 'Propozițiile corecte, cu explicații.'; else start();
    };
    tabs.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) mod(b.dataset.m); });
    mod('joc');
  }

  function porneste(lab) {
    const cfg = JSON.parse(lab.dataset.cfg);
    if (cfg.mod === 'cuvinte') return pornesteCuvinte(lab, cfg);
    const P = cfg.pasi, n = P.length, axa = P.some(p => p[2]);
    const fisaVeche = lab.querySelector('.o-fisa');
    const qv = lab.querySelector(':scope > .o-q'); if (qv) qv.remove();  // întrebarea se arată în joc
    const tabs = document.createElement('div'); tabs.className = 'tabs';
    tabs.innerHTML = '<button type="button" data-m="fisa" aria-pressed="false">Fișa</button><button type="button" data-m="joc" aria-pressed="true">Provocare: pune în ordine</button>';
    const joc = document.createElement('div');
    const out = document.createElement('div'); out.className = 'o-out'; out.setAttribute('aria-live', 'polite');
    lab.insertBefore(tabs, fisaVeche); lab.insertBefore(joc, fisaVeche); lab.appendChild(out);

    let ord, ales, incercari, scor, gata, stare;  // ord = indicii pașilor, în ordinea de pe ecran
    const eticheta = i => P[i][2] ? `<span class="o-data">${P[i][2]}</span>` : '';
    const start = () => {
      do { ord = amesteca(P.map((_, i) => i)); } while (n > 1 && ord.every((v, k) => v === k));
      ales = null; incercari = 0; scor = null; gata = false; stare = null;
      deseneaza();
      out.innerHTML = 'Mută pașii cu ▲ ▼ sau atinge doi pași ca să-i schimbi între ei. Apoi apasă „Verifică”.' + (axa ? ' Datele apar după verificare.' : '');
    };
    const deseneaza = () => {
      joc.innerHTML = (cfg.intrebare ? `<p class="o-q">${cfg.intrebare}</p>` : '') +
        '<ol class="o-lista">' + ord.map((i, k) => {
          const cls = stare ? (stare[k] ? ' bun' : ' rau') : '';
          return `<li class="o-rand${cls}" data-k="${k}"><button type="button" class="o-item" aria-pressed="${ales === k}" aria-label="Pasul de pe locul ${k + 1}: ${P[i][0].replace(/<[^>]+>/g, '')}${stare ? (stare[k] ? ', la locul lui' : ', nu e la locul lui') : ''}"><span class="o-n">${k + 1}</span><span>${gata ? eticheta(i) : ''}${P[i][0]}${gata && P[i][1] ? `<span class="o-ex">${P[i][1]}</span>` : ''}</span></button>` +
            (gata ? '' : `<span class="o-mut"><button type="button" data-d="-1" aria-label="Mută mai sus"${k === 0 ? ' disabled' : ''}>▲</button><button type="button" data-d="1" aria-label="Mută mai jos"${k === n - 1 ? ' disabled' : ''}>▼</button></span>`) + '</li>';
        }).join('') + '</ol>' +
        `<div class="o-act">${gata ? (cfg.fr && LB() && LB().areVoce ? '<button type="button" data-a="asculta">🔊 Ascultă pașii</button>' : '') + '<button type="button" data-a="iar">Încă o dată</button>' : '<button type="button" data-a="verifica">Verifică</button>' + (incercari >= 2 ? '<button type="button" data-a="arata">Arată ordinea corectă</button>' : '')}</div>`;
    };
    const muta = (de, la) => { [ord[de], ord[la]] = [ord[la], ord[de]]; };
    joc.addEventListener('click', e => {
      if (gata && !e.target.closest('[data-a]')) return;
      const act = e.target.closest('[data-a]');
      if (act) {
        if (act.dataset.a === 'iar') { start(); return; }
        if (act.dataset.a === 'asculta') { LB().spune(P.map(q => q[0].replace(/<[^>]+>/g, '')).join(' ')); return; }
        if (act.dataset.a === 'arata') { ord = P.map((_, i) => i); gata = true; stare = null; deseneaza(); out.innerHTML = `Aceasta e ordinea corectă. Citește explicațiile și încearcă iar.${scor != null ? ` Din prima verificare: ${scor} din ${n} la locul lor.` : ''}`; return; }
        // verifică
        stare = ord.map((v, k) => v === k);
        const bune = stare.filter(Boolean).length;
        incercari++;
        if (scor == null) scor = bune;
        if (bune === n) {
          gata = true; stare = null; deseneaza();
          out.innerHTML = `<span style="color:var(--good)">✔ Corect!</span> ${incercari === 1 ? 'Din prima încercare. ' : `După ${incercari} încercări (din prima: ${scor} din ${n} la locul lor). `}${axa ? 'Uită-te la date și citește explicațiile.' : 'Citește explicațiile.'}`;
        } else {
          ales = null; deseneaza();
          if (!reduce) joc.querySelectorAll('.o-rand.rau').forEach(r => { r.classList.add('o-nu'); });
          out.innerHTML = `<span style="color:var(--bad)">✘ Nu încă:</span> ${bune} din ${n} sunt la locul lor (verzi). Mută-i pe cei roșii și verifică iar.${incercari >= 2 ? ' Poți cere și ordinea corectă.' : ''}`;
        }
        return;
      }
      const d = e.target.closest('[data-d]'), it = e.target.closest('.o-item');
      if (d) {
        const k = +d.closest('li').dataset.k, la = k + +d.dataset.d;
        if (la < 0 || la >= n) return;
        muta(k, la); ales = null; stare = null; deseneaza();
        const nou = joc.querySelector(`li[data-k="${la}"] [data-d="${d.dataset.d}"]`) || joc.querySelector(`li[data-k="${la}"] .o-item`);
        if (nou) nou.focus({preventScroll: true});
        out.innerHTML = `Pasul e acum pe locul ${la + 1}.`;
      } else if (it) {
        const k = +it.closest('li').dataset.k;
        if (ales == null) { ales = k; stare = null; deseneaza(); joc.querySelector(`li[data-k="${k}"] .o-item`).focus({preventScroll: true}); out.innerHTML = 'Acum atinge pasul cu care vrei să-l schimbi.'; }
        else if (ales === k) { ales = null; deseneaza(); joc.querySelector(`li[data-k="${k}"] .o-item`).focus({preventScroll: true}); out.innerHTML = 'Alegerea a fost anulată.'; }
        else { muta(ales, k); ales = null; stare = null; deseneaza(); joc.querySelector(`li[data-k="${k}"] .o-item`).focus({preventScroll: true}); out.innerHTML = 'Schimbat. Verifică dacă ordinea e bună.'; }
      }
    });
    const mod = m => {
      tabs.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === m));
      fisaVeche.hidden = m !== 'fisa'; joc.hidden = m !== 'joc';
      if (m === 'fisa') out.innerHTML = 'Ordinea corectă, cu explicația fiecărui pas.'; else start();
    };
    tabs.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) mod(b.dataset.m); });
    mod('joc');
  }
  const pornire = () => document.querySelectorAll('.lab.ordine[data-cfg]').forEach(porneste);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pornire); else pornire();
})();
