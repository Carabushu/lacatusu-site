// Hărți animate în laboratoare (istorie): cursor pe ani, ▶, atinge o țară, provocări pe hartă.
// Hărțile stau în invata-altfel/harti/*.json și se fac cu tools/harti.py (nu le edita de mână).
// Folosire într-un laborator (continut/<materie>-<clasa>/<slug>.<nume>.html):
//
//   <div class="lab" id="lab-x"><h3>Laborator: ...</h3><div class="harta"></div><p class="src">Sursa hărții ...</p></div>
//   <script type="module">
//   import { harta } from '../harta.js';
//   harta(document.getElementById('lab-x'), {
//     date: '../harti/europa-1933-1939.json',
//     culori: { de: ['#8c2f39', 'Germania'], ... },     // cheie: [culoare, text în legendă, hașurat?]
//     cadre: [{ an: '1933', era: '1933', text: '...', c: { germania: 'de' }, nou: ['saar'], linii: [[[[lon, lat], ...], '#222', '8 6']],
//               sageti: [[lon1, lat1, lon2, lat2]], puncte: [[lon, lat, 'Stalingrad']], etichete: [[lon, lat, 'Germania']] }],
//     info: (id, cadru) => 'html' | null,                // ce afli când atingi o piesă (Explorează)
//     provocari: [{ cadru: 3, q: 'Atinge ...', ok: ['austria'], e: 'explicație' }],
//     titlu: 'Harta Africii',                            // opțional: începutul textului citit de cititoarele de ecran (implicit „Harta Europei”)
//     cursor: 'Ce arată harta',                         // opțional: eticheta cursorului de cadre (implicit „Anii”)
//   });
//   </script>
//
// Cadrele se schimbă cu cursorul sau cu ▶ (cu „mișcare redusă”, fără animații). Piesele din `nou` clipesc.

const NS = 'http://www.w3.org/2000/svg';
const NEUTRU = '#e9e4d8', MARE = '#d6e6ef';
const redus = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
let nr = 0;

function cand_vizibil(el) {
  return new Promise(res => {
    if (!('IntersectionObserver' in window)) return res();
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); res(); } }, { rootMargin: '300px' });
    io.observe(el);
  });
}

const el = (tag, at = {}, parinte) => {
  const e = document.createElementNS(NS, tag);
  for (const k in at) e.setAttribute(k, at[k]);
  if (parinte) parinte.appendChild(e);
  return e;
};

export async function harta(lab, cfg) {
  const id = 'h' + (++nr);
  const box = lab.querySelector('.harta');
  const n = cfg.cadre.length;
  box.innerHTML = `
<div class="tabs mod"><button data-m="ex" aria-pressed="true">Explorează</button>${cfg.provocari ? '<button data-m="pr" aria-pressed="false">Provocare pe hartă</button>' : ''}</div>
<div class="h-an" aria-live="polite" style="font-weight:700;font-size:20px;margin:6px 0 2px"></div>
<div class="h-svg" style="position:relative;max-width:640px;margin:0 auto"><p class="incarc" style="text-align:center;padding:60px 0;color:var(--mute)">Se încarcă harta…</p></div>
<div data-ctl style="${n > 1 ? '' : 'display:none'}">
<label style="display:block;font-size:15px">${cfg.cursor || 'Anii'}: <input type="range" min="0" max="${n - 1}" value="0" step="1" data-t style="width:100%;accent-color:var(--acc)"></label>
<p style="margin:4px 0"><button data-prev aria-label="Cadrul anterior">◀</button> <button data-play>▶ Pornește</button> <button data-next aria-label="Cadrul următor">▶|</button></p>
</div>
<div class="h-leg" style="display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;margin:6px 0"></div>
<div class="h-text" style="margin:6px 0"></div>
<div class="out" aria-live="polite"></div>`;
  const $ = s => box.querySelector(s);
  const sl = $('[data-t]'), bPlay = $('[data-play]'), out = $('.out');
  let i = 0, mode = 'ex', timer = null, pq = 0, scor = 0, gresit = false, D = null, svg = null, G = {};

  const leg = () => {
    const fol = new Set(Object.values(cfg.cadre[i].c || {}));
    $('.h-leg').innerHTML = Object.entries(cfg.culori).filter(([k]) => fol.has(k)).map(([k, [c, t, h]]) =>
      `<span style="display:inline-flex;align-items:center;gap:6px"><span aria-hidden="true" style="flex:none;display:inline-block;width:18px;height:14px;border-radius:3px;border:1px solid #0003;background:${h ? `repeating-linear-gradient(45deg,${c} 0 3px,${h === true ? NEUTRU : h} 3px 6px)` : c}"></span>${t}</span>`).join('');
  };

  const varfuri = {};
  function varf(cul) {
    if (!varfuri[cul]) {
      varfuri[cul] = `${id}-v${Object.keys(varfuri).length}`;
      const mk = el('marker', { id: varfuri[cul], viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 3.2, markerHeight: 3.2, orient: 'auto-start-reverse' }, G.defs);
      el('path', { d: 'M0 0 L10 5 L0 10 z', fill: cul }, mk);
    }
    return varfuri[cul];
  }
  // etichetele rămân lizibile și pe telefon (harta e mai mică, deci literele cresc în coordonatele hărții)
  const fs = (b) => { const w = svg && svg.clientWidth || 600; return Math.round(Math.min(b * 2, Math.max(b, b * D.w / w))); };
  const xy = (lon, lat) => [(lon - D.pr[0]) * D.pr[3] * D.pr[2], (D.pr[1] - lat) * D.pr[2]];

  function cadru(k, anim = true) {
    i = Math.max(0, Math.min(n - 1, k));
    sl.value = i;
    const C = cfg.cadre[i];
    $('.h-an').textContent = C.an;
    $('.h-text').innerHTML = C.text || '';
    leg();
    if (!svg) return;
    for (const pid in G.p) {
      const key = (C.c || {})[pid], cul = key && cfg.culori[key];
      const p = G.p[pid];
      p.setAttribute('fill', cul ? (cul[2] ? `url(#${id}-${key})` : cul[0]) : NEUTRU);
      p.setAttribute('stroke', cul && !cul[2] ? cul[0] : NEUTRU);
      p.classList.toggle('h-nou', !!(C.nou && C.nou.includes(pid)) && mode === 'ex');
    }
    for (const e in G.b) G.b[e].style.display = e === C.era ? '' : 'none';
    G.sag.innerHTML = ''; G.pct.innerHTML = ''; G.et.innerHTML = '';
    (C.sageti || []).forEach(([a, b, c, d, cul]) => {
      const [x1, y1] = xy(a, b), [x2, y2] = xy(c, d);
      const mx = (x1 + x2) / 2 - (y2 - y1) * 0.15, my = (y1 + y2) / 2 + (x2 - x1) * 0.15;
      const pth = el('path', { d: `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`, fill: 'none', stroke: cul || '#222', 'stroke-width': 4, 'stroke-linecap': 'round', 'marker-end': `url(#${varf(cul || '#222')})` }, G.sag);
      if (anim && !redus() && pth.getTotalLength) {
        const L = pth.getTotalLength();
        pth.style.strokeDasharray = L; pth.style.strokeDashoffset = L;
        pth.getBoundingClientRect();
        pth.style.transition = 'stroke-dashoffset 1.2s ease-out'; pth.style.strokeDashoffset = 0;
      }
    });
    (C.linii || []).forEach(([pts, cul, dash]) => {
      el('path', { d: 'M' + pts.map(q => xy(q[0], q[1]).join(' ')).join('L'), fill: 'none', stroke: cul || '#222', 'stroke-width': 4,
        'stroke-dasharray': dash || '', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, G.sag);
    });
    (C.puncte || []).forEach(([a, b, t]) => {
      const [x, y] = xy(a, b);
      el('circle', { cx: x, cy: y, r: 6, fill: '#ffd166', stroke: '#222', 'stroke-width': 2 }, G.pct);
      const dr = x > D.w * 0.78 || x + 9 + String(t).length * fs(15) * 0.6 > D.w; // eticheta trece pe stânga dacă ar ieși din hartă
      const tx = el('text', { x: dr ? x - 9 : x + 9, y: y + 5, 'font-size': fs(15), 'font-weight': 700, class: 'h-halo', 'text-anchor': dr ? 'end' : 'start' }, G.pct); tx.textContent = t;
    });
    (C.etichete || cfg.etichete || []).forEach(([a, b, t]) => {
      const [x, y] = xy(a, b);
      const tx = el('text', { x, y, 'font-size': fs(13), 'text-anchor': 'middle', class: 'h-halo', fill: '#333' }, G.et); tx.textContent = t;
    });
    svg.setAttribute('aria-label', `${cfg.titlu || 'Harta Europei'}, ${C.an}. ${(C.text || '').replace(/<[^>]+>/g, '')}`);
  }

  function stop() { clearInterval(timer); timer = null; bPlay.textContent = '▶ Pornește'; }
  bPlay.addEventListener('click', () => {
    if (timer) return stop();
    if (i >= n - 1) cadru(0);
    bPlay.textContent = '⏸ Oprește';
    timer = setInterval(() => { if (i >= n - 1) return stop(); cadru(i + 1); }, redus() ? 3500 : 2600);
  });
  sl.addEventListener('input', () => { stop(); cadru(+sl.value); });
  $('[data-prev]').addEventListener('click', () => { stop(); cadru(i - 1); });
  $('[data-next]').addEventListener('click', () => { stop(); cadru(i + 1); });

  const OK = s => `<span style="color:var(--good)">✔ ${s}</span>`, NO = s => `<span style="color:var(--bad)">✘ ${s}</span>`;
  function intrebare() {
    const P = cfg.provocari[pq];
    if (!P) { out.innerHTML = `<b>Gata: ${scor} din ${cfg.provocari.length} din prima încercare.</b> <button data-iar>Încă o dată</button>`;
      out.querySelector('[data-iar]').addEventListener('click', () => { pq = 0; scor = 0; intrebare(); }); return; }
    gresit = false;
    cadru(P.cadru, false);
    out.innerHTML = `<b>Întrebarea ${pq + 1} din ${cfg.provocari.length}:</b> ${P.q}`;
  }
  function atinge(pid) {
    if (mode === 'ex') {
      const h = cfg.info && cfg.info(pid, i, D.n[pid]);
      if (h === undefined || h === null) {
        const k = (cfg.cadre[i].c || {})[pid];
        out.innerHTML = `<b>${D.n[pid] || ''}</b>${k ? ': ' + cfg.culori[k][1] : ''}`;
      } else out.innerHTML = h;
      return;
    }
    const P = cfg.provocari[pq];
    if (!P) return;
    if (P.ok.includes(pid)) {
      if (!gresit) scor++;
      out.innerHTML = `${OK('Corect.')} ${P.e || D.n[pid] || ''} <button data-urm>Mai departe</button>`;
      G.p[pid].classList.add('h-nou');
      out.querySelector('[data-urm]').addEventListener('click', () => { G.p[pid].classList.remove('h-nou'); pq++; intrebare(); });
    } else {
      gresit = true;
      out.innerHTML = `${NO('Nu: ai atins ' + (D.n[pid] || 'altceva'))}. Mai încearcă. <br><b>${P.q}</b>`;
    }
  }
  box.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.m; stop();
    box.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('[data-ctl]').style.display = mode === 'ex' && n > 1 ? '' : 'none';
    if (mode === 'pr') { pq = 0; scor = 0; intrebare(); } else { out.innerHTML = cfg.start || 'Atinge o țară sau o regiune de pe hartă.'; cadru(i); }
  }));
  out.innerHTML = cfg.start || 'Atinge o țară sau o regiune de pe hartă.';
  cadru(0, false);

  await cand_vizibil(box);
  try { D = await (await fetch(new URL(cfg.date, document.baseURI))).json(); }
  catch (e) { $('.h-svg').innerHTML = '<p>Harta nu s-a putut încărca. Verifică internetul și reîncarcă pagina.</p>'; return; }
  const wrap = $('.h-svg');
  wrap.innerHTML = '';
  svg = el('svg', { viewBox: `0 0 ${D.w} ${D.h}`, role: 'img', style: 'width:100%;height:auto;display:block;border-radius:10px;touch-action:manipulation' }, wrap);
  const defs = el('defs', {}, svg);
  for (const k in cfg.culori) {
    const [c, , h] = cfg.culori[k];
    if (!h) continue;
    const pt = el('pattern', { id: `${id}-${k}`, width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    el('rect', { width: 8, height: 8, fill: h === true ? NEUTRU : h }, pt);
    el('rect', { width: 4, height: 8, fill: c }, pt);
  }
  G.defs = defs;
  el('style', {}, svg).textContent = `
.h-p{cursor:pointer;transition:fill .6s;stroke-linejoin:round}
.h-p:hover{filter:brightness(.93)}
.h-nou{animation:${id}-cl 1.1s ease-in-out 3;stroke:#ffd166!important;stroke-width:3!important}
@keyframes ${id}-cl{50%{filter:brightness(1.25)}}
.h-halo{paint-order:stroke;stroke:#fff;stroke-width:3.5px;stroke-linejoin:round;pointer-events:none}
@media (prefers-reduced-motion: reduce){.h-p{transition:none}.h-nou{animation:none}}`;
  el('rect', { width: D.w, height: D.h, fill: MARE }, svg);
  G.p = {};
  const gp = el('g', {}, svg);
  for (const pid in D.p) {
    const p = el('path', { d: D.p[pid], class: 'h-p', stroke: NEUTRU, 'stroke-width': 0.6, 'data-id': pid }, gp);
    p.addEventListener('click', () => atinge(pid));
    G.p[pid] = p;
  }
  G.b = {};
  const gb = el('g', { fill: 'none', stroke: '#4a4a4a', 'stroke-width': 1.1, 'pointer-events': 'none' }, svg);
  for (const e in D.b) G.b[e] = el('path', { d: D.b[e] }, gb);
  G.et = el('g', {}, svg);
  G.sag = el('g', { 'pointer-events': 'none' }, svg);
  G.pct = el('g', { 'pointer-events': 'none' }, svg);
  cadru(i, false);
  return { cadru: k => cadru(k) };
}
