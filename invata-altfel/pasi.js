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
   sx, sy (mărire doar pe orizontală / verticală: bare care cresc, coloane de lichid, fire care se scurtează;
   cu data-o la capătul fix; pune vector-effect="non-scaling-stroke" pe linii ca să nu se îngroașe),
   r (rotire în grade, sens orar; în jurul centrului elementului sau, dacă elementul are data-o="x y",
   în jurul punctului (x, y) din desen: ex. o pârghie care se rotește în jurul sprijinului),
   f (fill), st (stroke), w (stroke-width), t (textul elementului), d (întârziere în ms, pentru „pe rând”).
   Stările se adună: pasul 3 = start + pasul 1 + pasul 2 + pasul 3. Înapoi și sărituri merg corect oricând.
   Unelte pentru desen (opțional): const u = Pasi.unelte(g) pentru un <g> din SVG; apoi
     u.el(tag, atribute, text)  creează un element SVG în g;
     u.atom({x, y, simbol, straturi: [2, 8, 1], p: 'na'})  atom cu nucleu și straturi (cercuri);
        numele: p (tot atomul), p-n (nucleul), p-s0… (straturile), p-e0-0… (electronii, strat-index);
        opțional r0 (raza lui K), dr (distanța dintre straturi), nucleu (culoare), text (sub simbol);
     u.puncte({x, y, n: 7, p: 'cl'})  electronii de valență ca puncte în jurul unui simbol (scris Lewis):
        câte unul pe fiecare latură (dreapta, sus, stânga, jos), apoi perechi; numele p-d0…p-d7;
        start: 1…3 rotește ordinea laturilor (ex. start: 3 pune electronul singur al clorului în stânga).
     u.sageata(x1, y1, x2, y2, {c: '#c1121f', p: 'G', w: 4, o: 'x y'})  săgeată (forță, viteză), ca <g>.
     u.unghi(V, A, B, {r, c, p, text})  arcul unghiului AVB, cu text (ex. '60°'); u.drept(V, A, B, {p})  unghi drept.
   Pentru desene în grupuri: Pasi.unelte(alt <g>) desenează în acel grup (ex. un grup care se rotește).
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
    if (s.r) tr.push(`rotate(${s.r}deg)`);
    if (s.s != null && s.s !== 1) tr.push(`scale(${s.s})`);
    if (s.sx != null || s.sy != null) tr.push(`scale(${s.sx == null ? 1 : s.sx},${s.sy == null ? 1 : s.sy})`);
    el.style.transform = tr.join(' ');
    el.style.fill = s.f || '';
    el.style.stroke = s.st || '';
    el.style.strokeWidth = s.w == null ? '' : s.w;
    if (s.t != null && !el.childElementCount && el.textContent !== String(s.t)) el.textContent = s.t; // doar pe elemente fără copii (un <g> nu-și pierde desenul)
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
    // pivotul rotirii: data-o="x y" în unitățile desenului
    svg.querySelectorAll('[data-o]').forEach(el => {
      const [ox, oy] = el.dataset.o.trim().split(/[\s,]+/);
      el.style.transformBox = 'view-box'; el.style.transformOrigin = `${ox}px ${oy}px`;
    });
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
  function unelte(g) {
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, at = {}, txt) => {
      const e = document.createElementNS(NS, tag);
      for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]);
      if (txt != null) e.textContent = txt;
      g.appendChild(e); return e;
    };
    const ELECTRON = { fill: '#ffd23f', stroke: '#8a6d00', 'stroke-width': 1.5 };
    function atom(o) {
      const r0 = o.r0 || 30, dr = o.dr || 20, er = o.er || 5.5, p = o.p;
      const a = el('g', { 'data-p': p });
      const sub = (tag, at, txt) => { const e = el(tag, at, txt); a.appendChild(e); return e; };
      o.straturi.forEach((n, i) => {
        const r = r0 + i * dr;
        sub('circle', { cx: o.x, cy: o.y, r, fill: 'none', stroke: 'var(--line)', 'stroke-width': 2, 'data-p': `${p}-s${i}` });
      });
      const nr = o.rn || Math.max(14, r0 - 12);
      sub('circle', { cx: o.x, cy: o.y, r: nr, fill: o.nucleu || '#c1121f', 'data-p': `${p}-n` });
      sub('text', { x: o.x, y: o.y + (o.text ? -2 : 6), 'text-anchor': 'middle', 'font-size': o.fs || 17, 'font-weight': 700, fill: '#fff' }, o.simbol);
      if (o.text) sub('text', { x: o.x, y: o.y + 15, 'text-anchor': 'middle', 'font-size': o.fst || 15, fill: '#fff' }, o.text);
      o.straturi.forEach((n, i) => {
        const r = r0 + i * dr;
        for (let j = 0; j < n; j++) {
          const u = -Math.PI / 2 + (j + 0.5) * 2 * Math.PI / n + (o.rot || 0);
          sub('circle', Object.assign({ cx: (o.x + r * Math.cos(u)).toFixed(1), cy: (o.y + r * Math.sin(u)).toFixed(1), r: er, 'data-p': `${p}-e${i}-${j}` }, ELECTRON));
        }
      });
      return a;
    }
    function puncte(o) {
      const d = o.dist || 24, off = o.off || 6, r = o.r || 3.6, out = [];
      const laturi = [[1, 0], [0, -1], [-1, 0], [0, 1]];
      for (let k = 0; k < o.n; k++) {
        const [dx, dy] = laturi[(k + (o.start || 0)) % 4], pereche = o.n > 4 + (k % 4) || k >= 4;
        const sh = pereche ? (k < 4 ? -off : off) : 0;
        out.push(el('circle', Object.assign({ cx: o.x + dx * d + (dy ? sh : 0), cy: o.y + dy * d + (dx ? sh : 0), r, 'data-p': `${o.p}-d${k}` }, ELECTRON)));
      }
      return out;
    }
    // săgeată (forță, viteză): u.sageata(x1, y1, x2, y2, {c: culoare, p: 'nume', w: grosime, o: 'x y'}) → <g>
    function sageata(x1, y1, x2, y2, o = {}) {
      const c = o.c || 'currentColor', w = o.w || 4, h = 3 * w + 2, lat = 1.8 * w;
      const a = el('g', { 'data-p': o.p, 'data-o': o.o });
      const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      const bx = x2 - ux * h, by = y2 - uy * h, f = n => n.toFixed(1);
      const sub = (tag, at) => { const e = el(tag, at); a.appendChild(e); return e; };
      sub('line', { x1, y1, x2: f(bx), y2: f(by), stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' });
      sub('polygon', { points: `${x2},${y2} ${f(bx - uy * lat)},${f(by + ux * lat)} ${f(bx + uy * lat)},${f(by - ux * lat)}`, fill: c });
      return a;
    }
    // geometrie: punctele sunt [x, y]
    // u.unghi(V, A, B, {r, c, p, text, dt})  arcul unghiului AVB (cel mai mic), umplut ușor, cu text opțional pe bisectoare
    function unghi(V, A, B, o = {}) {
      const r = o.r || 22, c = o.c || 'var(--acc)';
      const a1 = Math.atan2(A[1] - V[1], A[0] - V[0]);
      let d = Math.atan2(B[1] - V[1], B[0] - V[0]) - a1;
      while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
      const f = n => n.toFixed(1), pt = (u, R) => [V[0] + R * Math.cos(u), V[1] + R * Math.sin(u)];
      const p1 = pt(a1, r), p2 = pt(a1 + d, r);
      const g = el('g', { 'data-p': o.p });
      const sub = (tag, at, t) => { const e = el(tag, at, t); g.appendChild(e); return e; };
      sub('path', { d: `M${V[0]},${V[1]} L${f(p1[0])},${f(p1[1])} A${r},${r} 0 0 ${d > 0 ? 1 : 0} ${f(p2[0])},${f(p2[1])} Z`, fill: c, 'fill-opacity': .22, stroke: c, 'stroke-width': 2 });
      if (o.text) { const q = pt(a1 + d / 2, r + (o.dt || 15)); sub('text', { x: f(q[0]), y: f(q[1] + 5), 'text-anchor': 'middle', 'font-size': o.fs || 14, 'font-weight': 700, fill: c }, o.text); }
      return g;
    }
    // u.drept(V, A, B, {l, c, p})  semnul de unghi drept în V, între VA și VB
    function drept(V, A, B, o = {}) {
      const l = o.l || 11, u1 = [A[0] - V[0], A[1] - V[1]], u2 = [B[0] - V[0], B[1] - V[1]];
      const n1 = Math.hypot(...u1), n2 = Math.hypot(...u2), a = [u1[0] / n1 * l, u1[1] / n1 * l], b = [u2[0] / n2 * l, u2[1] / n2 * l], f = n => n.toFixed(1);
      return el('path', { d: `M${f(V[0] + a[0])},${f(V[1] + a[1])} l${f(b[0])},${f(b[1])} l${f(-a[0])},${f(-a[1])}`, fill: 'none', stroke: o.c || 'currentColor', 'stroke-width': 1.8, 'data-p': o.p });
    }
    return { el, atom, puncte, sageata, unghi, drept };
  }
  window.Pasi = { porneste, unelte };
})();
