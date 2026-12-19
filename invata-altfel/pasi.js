/* Animații pas cu pas („Pasi”), comune tuturor materiilor. Script clasic, fără biblioteci: window.Pasi.
   Un desen SVG se construiește în pași; elevul merge cu ◀ ▶, sare direct la un pas sau apasă „Redă tot”.
   Fiecare pas are un titlu scurt și o explicație (citită și de cititoarele de ecran).

   Folosire, într-un laborator continut/<materie>-<clasa>/<slug>.<nume>.html:
     <div class="lab pasi" id="anim-x">
       <h3>Animație: …</h3>
       <svg viewBox="0 0 400 300" role="img" aria-label="…">
         <text data-p="al" …>Al</text>  <g data-p="sageti">…</g>  …
       </svg>
       <p class="src">Notă / sursă (opțional)</p>
     </div>
     <script src="../pasi.js"></script>
     <script>
     Pasi.porneste(document.getElementById('anim-x'), {
       start: { sageti: {o: 0}, ind: {o: 0} },          // starea de dinainte de pasul 1
       pasi: [
         { titlu: 'Simbolurile', text: 'Scrii simbolurile…' },  // fără schimbări: doar textul
         { titlu: 'În cruce', text: '…', fa: { sageti: {o: 1}, ind: {o: 1, x: -105, y: 88} } },
       ]
     });
     </script>
   Cheile din start/fa sunt valorile data-p din SVG (același data-p pe mai multe elemente = toate odată).
   Proprietăți: o (opacitate 0–1), x, y (deplasare în unitățile desenului), s (mărire, 1 = normal),
   f (fill), st (stroke), w (stroke-width), t (textul elementului), d (întârziere în ms, pentru „pe rând”).
   Stările se adună: pasul 3 = start + pasul 1 + pasul 2 + pasul 3. Înapoi și sărituri merg corect oricând.
   La „mișcare redusă” schimbările se fac pe loc, fără animație. Fără JavaScript se vede desenul final
   doar dacă autorul îl lasă vizibil în SVG; de aceea pune explicația pașilor și în textul lecției. */
(function () {
  if (window.Pasi) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CSS = `
.lab.pasi svg{width:100%;height:auto;display:block;max-height:440px}
.lab.pasi [data-p]{transition:opacity .6s ease,transform .7s cubic-bezier(.3,.9,.3,1),fill .5s,stroke .5s,stroke-width .5s;transform-box:fill-box;transform-origin:center}
.pasi-txt{background:var(--bg);border-radius:8px;padding:12px 14px;min-height:72px;font-size:15px;margin:10px 0}
.pasi-txt b{color:var(--acc)}
.pasi-nav{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.pasi-nav .nr{min-width:44px;padding:8px 10px}
.pasi-nav .sp{flex:1 1 0}
.pasi-nav button[disabled]{opacity:.4;cursor:default}
@media (prefers-reduced-motion:reduce){.lab.pasi [data-p]{transition:none!important}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  function aplica(el, s) {
    el.style.transitionDelay = s.d ? s.d + 'ms' : '';
    el.style.opacity = s.o == null ? '' : s.o;
    const tr = [];
    if (s.x || s.y) tr.push(`translate(${s.x || 0}px,${s.y || 0}px)`);
    if (s.s != null && s.s !== 1) tr.push(`scale(${s.s})`);
    el.style.transform = tr.join(' ');
    el.style.fill = s.f || '';
    el.style.stroke = s.st || '';
    el.style.strokeWidth = s.w == null ? '' : s.w;
    if (s.t != null && el.textContent !== String(s.t)) el.textContent = s.t;
  }

  function porneste(lab, cfg) {
    const pasi = cfg.pasi, n = pasi.length, svg = lab.querySelector('svg');
    const txt = document.createElement('p'); txt.className = 'pasi-txt'; txt.setAttribute('aria-live', 'polite');
    const nav = document.createElement('div'); nav.className = 'pasi-nav'; nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Pașii animației');
    nav.innerHTML = '<button type="button" data-a="-1" aria-label="Pasul anterior">◀</button>' +
      pasi.map((p, i) => `<button type="button" class="nr" data-i="${i}" aria-label="Pasul ${i + 1}: ${p.titlu.replace(/"/g, '&quot;')}">${i + 1}</button>`).join('') +
      '<button type="button" data-a="1" aria-label="Pasul următor">▶</button><span class="sp"></span><button type="button" data-play>▶ Redă tot</button>';
    svg.after(txt, nav);
    // valorile inițiale ale textelor schimbate de pași, ca să se poată reveni
    const orig = {};
    const chei = new Set([...Object.keys(cfg.start || {}), ...pasi.flatMap(p => Object.keys(p.fa || {}))]);
    chei.forEach(k => svg.querySelectorAll(`[data-p="${k}"]`).forEach((el, j) => { orig[k + '#' + j] = el.textContent; }));
    let cur = -1, ceas = 0;
    const play = nav.querySelector('[data-play]');
    function stare(k) {
      const s = {};
      const pune = m => Object.entries(m || {}).forEach(([c, v]) => { s[c] = Object.assign(s[c] || {}, v); });
      pune(cfg.start);
      for (let i = 0; i <= k; i++) pune(pasi[i].fa);
      return s;
    }
    function mergi(k, anim = true) {
      k = Math.max(0, Math.min(n - 1, k));
      const s = stare(k);
      chei.forEach(c => svg.querySelectorAll(`[data-p="${c}"]`).forEach((el, j) => {
        const v = Object.assign({ t: orig[c + '#' + j] }, s[c] || {});
        if (!anim || reduce) v.d = 0;
        aplica(el, v);
      }));
      cur = k;
      txt.innerHTML = `<b>Pasul ${k + 1} din ${n}: ${pasi[k].titlu}.</b> ${pasi[k].text}`;
      nav.querySelectorAll('.nr').forEach((b, i) => b.setAttribute('aria-pressed', i === k));
      nav.querySelector('[data-a="-1"]').disabled = k === 0;
      nav.querySelector('[data-a="1"]').disabled = k === n - 1;
    }
    function opreste() { clearInterval(ceas); ceas = 0; play.textContent = '▶ Redă tot'; play.setAttribute('aria-pressed', 'false'); }
    nav.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-play')) {
        if (ceas) return opreste();
        mergi(0); play.textContent = '⏸ Oprește'; play.setAttribute('aria-pressed', 'true');
        ceas = setInterval(() => { if (cur >= n - 1) opreste(); else mergi(cur + 1); }, cfg.ritm || 2800);
        return;
      }
      opreste();
      if (b.dataset.i != null) mergi(+b.dataset.i); else mergi(cur + +b.dataset.a);
    });
    // fără tranziții la prima afișare: desenul pornește direct din pasul 1
    lab.querySelectorAll('[data-p]').forEach(el => { el.style.transition = 'none'; });
    mergi(0, false);
    requestAnimationFrame(() => requestAnimationFrame(() => lab.querySelectorAll('[data-p]').forEach(el => { el.style.transition = ''; })));
    return { mergi, get pas() { return cur; } };
  }
  window.Pasi = { porneste };
})();
