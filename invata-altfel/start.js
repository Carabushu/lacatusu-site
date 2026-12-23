/* Pagina „Învață altfel” (scris de mână): misiunea de azi și alegerea clasei. Pagina o generează build.py; aici e doar partea care depinde de elev.

   Misiunea = o singură hotărâre pe zi, cam 10 minute:
   - dacă are un plan „Am test” activ: sarcinile de azi din plan (plan.js);
   - altfel: cel mult 10 întrebări de repetat (exerseaza.html?azi) + un pas din lecția începută sau din lecția următoare;
   - la prima vizită: „alege o materie”.
   Ce a făcut azi: localStorage 'la7-azi' = {zi, rep: 1 după repetare, pas: slug-ul lecției în care a terminat azi un pas} (scris de exerseaza.html și pagina.js).
   Clasa aleasă: 'la7-clasa' (doar când site-ul are mai multe clase). */
{
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const U = window.UNITATI || [], REP = 10;

/* Toate lecțiile unei materii, în ordine: [{s, t, m, p: [[titlu, minute], ...]}] */
const lectii = M => M.u.flatMap(u => u.l.map(([s, t, p]) => ({s, t, p: p || [], m: M.m})));
const materiaLui = s => U.find(M => M.u.some(u => u.l.some(l => l[0] === s)));

/* Lecția de continuat: ultima deschisă, dacă nu e terminată; altfel următoarea neterminată din aceeași materie */
function deContinuat() {
  const P = get('la7-prog', {}), ultima = (P.u || {})['*'], M = ultima && materiaLui(ultima);
  if (!M) return null;
  const L = lectii(M), i = L.findIndex(l => l.s === ultima), gata = l => !!((P.l || {})[l.s] || {}).q;
  const l = !gata(L[i]) ? L[i] : [...L.slice(i + 1), ...L.slice(0, i)].find(x => !gata(x));
  if (!l) return null;
  const k = Math.min(l.p.length || 1, get('la7-pasi', {})[l.s] || 1);
  return {...l, k, M};
}
const linkLectie = l => `${l.m}/${l.s}.html`;

function sarcini(azi) {
  const st = window.Plan ? Plan.laZi() : null;
  if (st && st.D === 0) return {plan: st, s: [{t: 'Uită-te peste „Pe scurt”', sub: 'nimic nou azi', min: 5, url: 'plan.html'}]};
  if (st && st.D > 0) {
    const p = st.p;
    if (!p.proba) return {plan: st, s: [{t: 'Proba: ce știi deja?', min: 6, url: 'plan.html'}]};
    return {plan: st, s: st.azi.s.map(s => { const t = Plan.nume(p, s); return {t: t[0].toUpperCase() + t.slice(1), min: s.min, f: s.f, url: 'plan.html'}; })};
  }
  const s = [], n = Math.min(REP, Q.due().length), c = deContinuat();
  if (azi.rep || n) s.push({t: azi.rep ? 'Repetarea de azi' : n === 1 ? 'O întrebare de repetat' : `${n} întrebări de repetat`, min: Math.max(1, Math.round(n / 2)), f: azi.rep, url: 'exerseaza.html?azi'});
  if (azi.pas) { const M = materiaLui(azi.pas), l = M && lectii(M).find(x => x.s === azi.pas); s.push({t: l ? l.t : 'Un pas din lecție', sub: 'un pas făcut', min: 0, f: 1}); }
  else if (c) s.push({t: c.t, sub: c.p.length ? `pasul ${c.k} din ${c.p.length}: ${c.p[c.k - 1][0]}` : '', min: c.p.length ? c.p[c.k - 1][1] : 10, url: linkLectie(c), l: c.s});
  return {s, c};
}

function deseneaza() {
  const el = document.getElementById('misiune'), zi = Q.day(), a = get('la7-azi', {}), azi = a.zi === zi ? a : {};
  const {plan, s, c} = sarcini(azi), leg = [];
  if (s.length) {
    const ram = s.filter(x => !x.f), min = ram.reduce((x, y) => x + y.min, 0);
    el.innerHTML = `<p class="ms-sus">${plan ? esc(`Testul la ${plan.p.n.toLowerCase()} ${Plan.cand(plan.D)}`) : 'Misiunea de azi'}${ram.length ? ` · cam ${Plan.minute(min)}` : ''}</p>
      <p class="ms-t">${ram.length ? (plan ? (plan.D === 0 ? 'Succes!' : 'Ce ai de făcut azi') : ram.length < s.length ? 'Mai ai puțin' : 'Atât, și ești gata pe azi') : 'Gata pe azi!'}</p>
      <ul>${s.map(x => `<li${x.f ? ' class="f"' : ''}><span class="bf" aria-hidden="true">${x.f ? '✓' : ''}</span><span><b>${esc(x.t)}</b>${x.f ? '<span class="sr"> (făcut)</span>' : ''}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></li>`).join('')}</ul>
      ${ram.length ? `<a class="ms-btn" href="${esc(ram[0].url)}">${ram.length < s.length ? 'Continuă' : 'Începe'} ▸</a>` : '<p class="ms-j">Revino mâine: o pauză te ajută să ții minte.</p>'}`;
    const cc = plan ? deContinuat() : c;
    if (cc && (plan ? plan.D > 0 : azi.pas)) leg.push([linkLectie(cc), `${ram.length ? 'Continuă' : 'Vrei mai mult? Continuă'}: ${cc.t}${cc.p.length ? `, pasul ${cc.k}` : ''}`]);
  }
  if (!plan) leg.push(['plan.html', 'Ai un test în curând? Fă-ți un plan']);
  document.getElementById('legaturi').innerHTML = leg.map(([h, t]) => `<a href="${esc(h)}">${esc(t)}</a>`).join('');
}
deseneaza();
addEventListener('pageshow', e => { if (e.persisted) deseneaza(); });

/* Mai multe clase: butoane sus, se vede doar clasa aleasă (ultima aleasă, altfel clasa ultimei lecții deschise) */
const sec = [...document.querySelectorAll('.clasa[data-clasa]')];
if (sec.length > 1) {
  const ult = materiaLui((get('la7-prog', {}).u || {})['*']);
  let cl = String(get('la7-clasa', ult ? ult.c : sec[0].dataset.clasa));
  if (!sec.some(x => x.dataset.clasa === cl)) cl = sec[0].dataset.clasa;
  const bar = document.createElement('div'); bar.className = 'clase'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Alege clasa');
  bar.innerHTML = sec.map(x => `<button type="button" data-c="${esc(x.dataset.clasa)}">${esc(x.querySelector('h2').textContent)}</button>`).join('');
  sec[0].before(bar);
  const arata = () => {
    sec.forEach(x => { x.hidden = x.dataset.clasa !== cl; });
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === cl));
  };
  bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; cl = b.dataset.c; try { localStorage.setItem('la7-clasa', JSON.stringify(cl)); } catch (x) {} arata(); };
  sec.forEach(x => x.querySelector('h2').classList.add('sr'));
  arata();
}
}
