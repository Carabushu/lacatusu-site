/* Motorul întrebărilor: le desenează, le verifică, explică și programează repetarea.
   Repetarea: o întrebare greșită revine a doua zi; una corectă urcă o treaptă: 2, 7, 21, apoi 60 de zile.
   Totul se păstrează doar pe dispozitivul elevului (localStorage). */
{
const KEY = 'la7-srs', STEPS = [1, 2, 7, 21, 60];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Markdown scurt în întrebări: **îngroșat**, *italic*
const rt = s => esc(s).replace(/\*\*(.+?)\*\*(?!\*)/g, '<b>$1</b>').replace(/\*((?:[-…'’]|&#39;)?\p{L}[^*]*)\*/gu, '<em>$1</em>');
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const pad = n => String(n).padStart(2, '0');
const day = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return day(d); };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };

/* devreme (planul „Am test”, plan.html): o întrebare știută, repetată înainte de data ei, nu urcă treapta, ca să nu dispară luni întregi după test */
function record(id, ok, devreme) {
  const s = load(), r = s[id] || {b: 0};
  if (devreme && ok && r.due > day()) {
    r.seen = day(); s[id] = r; save(s);
    return Math.max(1, Math.round((new Date(r.due + 'T12:00') - new Date(day() + 'T12:00')) / 864e5));
  }
  r.b = ok ? Math.min(r.b + 1, STEPS.length - 1) : 0;
  const days = STEPS[r.b];
  r.due = addDays(days); r.seen = day();
  s[id] = r; save(s);
  return days;
}
/* Toate întrebările care intră la repetare: cele din lecție (q) și „Rândul tău” (r, tipul „scris”: elevul scrie răspunsul) */
const toate = L => L.r ? [...L.q, ...L.r] : L.q;
function due() {
  const s = load(), t = day(), out = [];
  for (const [lid, L] of Object.entries(window.BANK || {}))
    for (const q of toate(L)) if (s[q.id] && s[q.id].due <= t) out.push({q, lid});
  return out;
}

/* Răspunsul scris („Rândul tău”, aici și în pagina.js). q = {tip: 'num' | 'text', a, tol}; întoarce {bine, aproape: diferă doar literele mari
   dintr-o formulă, diacritice: forma cu diacritice, dacă lipseau, invalid: nu e număr}. Text: „a / b” = mai multe răspunsuri bune. */
const norm = s => s.normalize('NFKC').replace(/\s+/g, '');
// cuvinte: fără majuscule, semne de punctuație și spații în plus; ş/ţ cu sedilă = ș/ț; ’ = '
const cuvant = s => s.normalize('NFC').toLowerCase().replace(/[ş]/g, 'ș').replace(/[ţ]/g, 'ț').replace(/[’`´]/g, "'")
  .replace(/[.,;:!?„”"«»()]/g, ' ').replace(/\s+/g, ' ').trim();
const faraDiacritice = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const eFormula = a => !/\s/.test(a) && (/\d/.test(a) || /\p{Lu}.*\p{Lu}/u.test(a));  // Na2S, NaCl: literele mari contează
const numar = s => {
  let t = s.trim().replace(/\s+/g, '').replace('−', '-');
  if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');  // 5.000 = cinci mii
  t = t.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(t) ? +t : NaN;
};
function scris(q, val) {
  if (q.tip === 'num') {
    const v = numar(val);
    return isNaN(v) ? {invalid: true} : {bine: Math.abs(v - numar(q.a)) <= (q.tol || 1e-9)};
  }
  let aproape = false;
  for (const a of q.a.split(' / ')) {
    if (eFormula(a)) {
      if (norm(val) === norm(a)) return {bine: true};
      if (norm(val).toLowerCase() === norm(a).toLowerCase()) aproape = true;
    } else {
      if (cuvant(val) === cuvant(a)) return {bine: true};
      if (faraDiacritice(cuvant(val)) === faraDiacritice(cuvant(a))) return {bine: true, diacritice: a};
    }
  }
  return {bine: false, aproape};
}
/* La repetare, titlul problemei și lecția dau contextul; se ascund dacă ar conține chiar răspunsul */
function antetScris(q, L) {
  const sp = s => ' ' + faraDiacritice(cuvant(String(s).replace(/<[^>]+>/g, ''))) + ' ';
  const spune = s => q.tip === 'text' && q.a.split(' / ').some(a => sp(s).includes(sp(a)));
  return `✍️ Scrie răspunsul${q.titlu && !spune(q.titlu) ? ': ' + q.titlu : ''}${L && !spune(L.title) ? ` <span class="nx">(lecția „${esc(L.title)}”)</span>` : ''}`;
}

function html(item, k) {
  const q = item.q;
  let body = '';
  if (q.t === 'mcq' || q.t === 'tf') {
    const o = q.t === 'tf' ? ['Adevărat', 'Fals'] : q.o;
    body = '<div class="opts">' + o.map((x, j) => `<button class="o" data-j="${j}">${esc(x)}</button>`).join('') + '</div>';
  } else if (q.t === 'num') {
    body = `<div class="row"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Răspuns"><button class="btn" data-num>Verifică</button></div>`;
  } else if (q.t === 'match') {
    const rights = shuffle(q.pairs.map(p => p[1]));
    body = q.pairs.map(p => `<div class="row"><span>${rt(p[0])}</span><select aria-label="${esc(p[0].replace(/\*/g, ''))}"><option value="">alege…</option>${rights.map(r => `<option>${esc(r)}</option>`).join('')}</select></div>`).join('') + `<button class="btn" data-match>Verifică</button>`;
  }
  if (q.t === 'scris') return `<div class="q scris" data-k="${k}"><div class="qt"><p class="scr-t">${item.n ? item.n + '. ' : ''}${antetScris(q, (window.BANK || {})[item.lid])}</p>${q.q}</div>
    <div class="row"><input type="text" inputmode="${q.tip === 'num' ? 'decimal' : 'text'}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Răspunsul tău">${q.u ? `<b>${esc(q.u)}</b>` : ''}<button class="btn" data-scris>Verifică</button></div><div class="ex"></div></div>`;
  let text = rt(q.q);
  if (q.t === 'fill') {
    const opts = shuffle(q.o);
    const sel = `<select aria-label="spațiu liber"><option value="">…</option>${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`;
    text = text.split('___').join(sel);
    body = '<div class="row"><button class="btn" data-fill>Verifică</button></div>';
  }
  return `<div class="q" data-k="${k}"><p class="qt">${item.n ? item.n + '. ' : ''}${text}</p>${body}<div class="ex"></div></div>`;
}

/* Numărul scris de elev, cu virgulă, punct sau spații: „1 800”, „62,5”. „1.800” poate fi 1800 sau 1,8, deci întoarce ambele. */
function numere(s) {
  s = s.replace(/[\s\u00a0]/g, '').replace('−', '-');
  const v = [];
  if (/^-?\d*[.,]?\d+$|^-?\d+[.,]$/.test(s)) v.push(parseFloat(s.replace(',', '.')));
  if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) v.push(+s.replace(/\./g, ''));
  return v;
}
const ro = x => String(x).replace('.', ',').replace(/\B(?=(\d{3})+$)/g, x >= 1e4 ? '\u00a0' : '');

/* Explicația pe greșeală (cheia `g` a întrebării, opțională): ce a greșit elevul, nu doar regula.
   mcq: {indexul variantei: mesaj}; tf: mesajul la răspunsul greșit; num: {rezultatul greșit: mesaj}.
   La num, prima greșeală recunoscută mai dă o încercare: mesajul apare fără răspunsul corect (reia).
   Întrebarea intră oricum la repetarea de mâine. În proba planului (opts.proba) nu e a doua încercare. */
function reia(box, mesaj) {
  box.dataset.reia = '1';
  box.classList.add('reia');
  box.querySelector('.ex').innerHTML = `<b>Nu încă.</b> ${mesaj} <span class="nx">Mai încearcă o dată.</span><br><button type="button" class="arata" data-arata>Arată-mi rezolvarea</button>`;
  const i = box.querySelector('input');
  i.dataset.vechi = i.value; i.focus({preventScroll: true}); i.select();
}

/* Verifică răspunsul dat prin butonul b în caseta box; întoarce {ok, note, g, prima} sau null (nimic de verificat încă).
   prima = corect din prima încercare (de asta depind repetarea și nivelul din plan). */
function grade(box, it, b, proba) {
  const r = verifica(box, it, b, proba);
  if (r) { r.prima = r.ok && !box.dataset.reia; r.doua = !!box.dataset.reia; box.classList.remove('reia'); }
  return r;
}
const raspScris = q => `Răspunsul corect: ${q.a.split(' / ')[0]}${q.u ? ' ' + q.u : ''}.`;
function verifica(box, it, b, proba) {
  const q = it.q;
  let ok, note = '', g = '';
  if (b.dataset.j !== undefined) {
    const right = q.t === 'tf' ? (q.a ? 0 : 1) : q.a, j = +b.dataset.j;
    box.querySelectorAll('button.o')[right].classList.add('ok');
    if (j !== right) b.classList.add('no');
    ok = j === right;
    if (!ok && q.g) g = q.t === 'tf' ? q.g : q.g[j] || '';
  } else if (b.hasAttribute('data-num')) {
    const inp = box.querySelector('input'), v = numere(inp.value);
    if (!v.length || (box.dataset.reia && inp.value === inp.dataset.vechi)) { inp.focus(); return null; }
    ok = v.includes(q.a);
    if (!ok) {
      if (q.g) g = v.map(x => q.g[x]).find(Boolean) || '';
      if (g && !proba && !box.dataset.reia) { reia(box, rt(g)); return null; }
      note = `Răspunsul corect este ${ro(q.a)}.`;
    }
  } else if (b.hasAttribute('data-scris')) {
    const inp = box.querySelector('input'), ex = box.querySelector('.ex');
    if (!inp.value.trim() || (box.dataset.reia && inp.value === inp.dataset.vechi)) { inp.focus(); return null; }
    const r = scris(q, inp.value);
    if (r.invalid || r.aproape) {  // nu e o greșeală: scrie altfel
      const m = r.invalid ? 'Scrie doar numărul, fără unitate.' : 'Aproape: atenție la literele mari și mici.';
      let s = ex.querySelector('.scr-n'); if (!s) { ex.insertAdjacentHTML('afterbegin', '<span class="scr-n"></span>'); s = ex.firstChild; }
      s.textContent = m + ' '; inp.focus(); return null;
    }
    ok = r.bine;
    if (!ok && q.ind && !proba && !box.dataset.reia) { reia(box, q.ind); return null; }  // prima greșeală: indiciul și încă o încercare
    note = ok ? (r.diacritice ? `Cu diacritice se scrie: ${r.diacritice}.` : '') : raspScris(q);
    inp.readOnly = true;
  } else if (b.hasAttribute('data-arata')) {
    ok = false; note = q.t === 'scris' ? raspScris(q) : `Răspunsul corect este ${ro(q.a)}.`;
  } else if (b.hasAttribute('data-fill')) {
    const sel = [...box.querySelectorAll('.qt select')];
    if (sel.some(x => !x.value)) return null;
    let n = 0;
    q.a.forEach((a, j) => { const okj = sel[j].value === a; if (okj) n++; sel[j].style.borderColor = okj ? 'var(--good)' : 'var(--bad)'; });
    ok = n === q.a.length;
    if (!ok) note = `Corect: ${q.a.join(', ')}.`;
  } else if (b.hasAttribute('data-match')) {
    const sel = [...box.querySelectorAll('select')];
    let n = 0;
    q.pairs.forEach((p, j) => { const okj = sel[j].value === p[1]; if (okj) n++; sel[j].style.borderColor = okj ? 'var(--good)' : 'var(--bad)'; });
    ok = n === q.pairs.length;
    if (!ok) note = `Ai ${n} din ${q.pairs.length} perechi bune. Corect: ` + q.pairs.map(p => p[0] + ' → ' + p[1]).join('; ') + '.';
  } else return null;
  return {ok, note, g};
}
function explain(box, it, r, href, devreme) {
  const days = record(it.q.id, r.prima, devreme);
  box.classList.add('done');
  box.querySelector('.ex').innerHTML = `<b style="color:var(${r.ok ? '--good' : '--bad'})">${r.ok ? (r.doua ? 'Corect, din a doua încercare.' : 'Corect.') : 'Nu chiar.'}</b> ${r.g ? `<span class="gres">${rt(r.g)}</span> ` : ''}${esc(r.note)} ${it.q.t === 'scris' ? it.q.e : rt(it.q.e)} <a href="${esc(href)}">Recitește paragraful</a>. <span class="nx">Revine la repetare ${days === 1 ? 'mâine' : 'peste ' + days + ' zile'}.</span>`;
}

/* Variantele de la alegere multiplă se amestecă la fiecare afișare, ca răspunsul corect să nu stea mereu pe același loc.
   Rămân la coadă variantele finale de tipul „toate” / „niciunul” / „nu se poate ști”; un șir de numerale romane (I, II, III) își păstrează ordinea.
   Întoarce o copie a întrebării (id-ul rămâne același); aceeași regulă e în teste.js. */
const COADA = /^(toate( acestea)?|niciun(ul|a)( în plus)?|nici un(ul|a)|ambele( identic)?|amândou[ăa]( la fel)?|oricare( dintre acestea)?|both|nobody|nu se (poate|știe)( .*)?|nu este pârghie)$/i;
const ROMAN = /^[IVX]+$/;
function mcqMix(q) {
  if (q.t !== 'mcq') return q;
  let n = q.o.length;
  while (n > 0 && COADA.test(q.o[n - 1])) n--;
  const cap = q.o.map((_, i) => i).slice(0, n);
  if (cap.every(i => ROMAN.test(q.o[i]))) return q;
  const order = [...shuffle(cap), ...q.o.map((_, i) => i).slice(n)];
  const m = {...q, o: order.map(i => q.o[i]), a: order.indexOf(q.a)};
  if (q.g) m.g = order.map(i => q.g[i] || '');
  return m;
}

/* items: [{q, lid}]; opts: {score, number, external (link to the lesson page instead of #section), devreme (vezi record), proba (fără a doua încercare)}.
   Cu score, la final trimite „quiz-final” cu {good, total, rasp: [{lid, id, ok}]}. */
function render(el, items, opts = {}) {
  let n = 0, good = 0;
  const rasp = [];
  items = items.map((it, i) => ({...it, q: mcqMix(it.q), n: opts.number ? i + 1 : 0}));
  el.innerHTML = items.map(html).join('') + (opts.score ? '<p class="score" aria-live="polite"></p>' : '');
  el.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const box = b.closest('.q'); if (!box || box.classList.contains('done')) return;
    const it = items[+box.dataset.k], q = it.q;
    const r = grade(box, it, b, opts.proba); if (!r) return;
    const L = window.BANK[it.lid];
    explain(box, it, r, opts.external ? `${L.url}#${q.sec}` : `#${q.sec}`, opts.devreme);
    const ok = r.ok;
    rasp.push({lid: it.lid, id: q.id, ok: r.prima});
    n++; if (ok) good++;
    const sc = el.querySelector('.score');
    if (sc) sc.textContent = `Ai răspuns la ${n} din ${items.length}. Corecte: ${good}.` + (n === items.length ? (good === n ? ' Excelent!' : ' Întrebările greșite revin mâine la „Exersează”.') : '');
    if (opts.score && n === items.length) document.dispatchEvent(new CustomEvent('quiz-final', {detail: {good, total: n, rasp}}));
  };
}


/* Misiunea „Verifică-te”: întrebările finale sunt lăcate ale unui seif. Răspuns corect = lăcat deschis; greșit = lăcatul rămâne
   stins (explicația se vede, iar întrebarea revine la repetare). Seiful se deschide la cel puțin 3/4 din lăcate, iar la toate apare sărbătoarea.
   „Altă rundă”: întrebări noi din aceeași lecție (cele de la „Verifică rapid”), apoi din alte lecții ale aceleiași unități, apoi, dacă nu mai sunt,
   cele văzute deja; niciodată aceeași întrebare de două ori într-o rundă. Cel mai bun scor: localStorage 'la7-misiune' = {slug: {b: [corecte, total], r: runde, u: [corecte, total] la ultima rundă, s: 1 dacă a avut seiful complet}}. */
const MKEY = 'la7-misiune';
const mload = () => { try { return JSON.parse(localStorage.getItem(MKEY) || '{}'); } catch (e) { return {}; } };
const msave = s => { try { localStorage.setItem(MKEY, JSON.stringify(s)); } catch (e) {} };
const lacat = '<svg viewBox="0 0 24 28" width="30" height="34" aria-hidden="true" focusable="false"><path class="sh" d="M7 12V8a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="3.5" y="12" width="17" height="13" rx="3" fill="currentColor"/><circle cx="12" cy="18" r="1.8" fill="var(--bg)"/></svg>';
const seifSvg = '<svg class="seif-svg" viewBox="0 0 160 130" role="img" aria-label="Seiful misiunii"><rect x="8" y="8" width="144" height="114" rx="14" fill="var(--soft)" stroke="currentColor" stroke-width="4"/><g class="comoara"><circle cx="80" cy="72" r="26" fill="#f4b400"/><path d="M80 52l6 13 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2z" fill="#fff6c9"/></g><g class="usa"><rect x="16" y="16" width="128" height="98" rx="10" fill="var(--acc)"/><circle cx="80" cy="65" r="30" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/><g class="roata"><path d="M80 41v48M56 65h48M63 48l34 34M97 48L63 82" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="80" cy="65" r="7" fill="#fff"/></g></g></svg>';
function mission(el, lid) {
  const L0 = window.BANK[lid];
  const finals = L0.q.filter(q => q.at === 'final');
  if (!finals.length) return;
  const size = finals.length;
  const unit = L0.unit;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = new Set();
  let round = 0, items = [], idx = 0, res = [];
  const slug = lid;
  const best = () => (mload()[slug] || {}).b;

  function pick() {
    round++;
    let out;
    if (round === 1) out = finals.map(q => ({q, lid}));
    else {
      const own = L0.q.filter(q => !seen.has(q.id)).map(q => ({q, lid}));
      const same = [];
      if (unit) for (const [id, L] of Object.entries(window.BANK)) if (id !== lid && L.unit === unit) for (const q of L.q) if (!seen.has(q.id)) same.push({q, lid: id});
      const old = L0.q.filter(q => seen.has(q.id)).map(q => ({q, lid}));
      // întâi întrebările lecției (nevăzute), apoi ale unității, apoi cele deja văzute
      out = [...shuffle(own), ...shuffle(same), ...shuffle(old)].slice(0, size);
      out = shuffle(out);
    }
    out.forEach(it => seen.add(it.q.id));
    return out.map(it => ({...it, q: mcqMix(it.q)}));
  }
  function lock(i) { return `<li class="lc" data-i="${i}"><span class="lc-i">${lacat}</span><span class="sr"> lăcatul ${i + 1}</span></li>`; }

  function start() {
    items = pick(); idx = 0; res = [];
    items.forEach((it, i) => { it.n = i + 1; });
    const b = best();
    el.className = 'mis';
    el.innerHTML = `<div class="mis-top"><div class="seif">${seifSvg}</div><div class="mis-info"><p class="mis-h">${round > 1 ? 'Altă rundă' : 'Misiune'}: deschide seiful</p><p class="mis-s">Fiecare răspuns corect deschide un lăcat. Deschide cel puțin ${Math.ceil(size * 0.75)} din ${size} și seiful se deschide.${b ? ` Cel mai bun scor al tău: <b>${b[0]}/${b[1]}</b>.` : ''}</p></div></div>
      <ol class="lacate" aria-label="Lăcatele misiunii">${items.map((_, i) => lock(i)).join('')}</ol>
      <p class="mis-st" aria-live="polite"></p><div class="mis-q"></div><div class="mis-act"></div>`;
    show();
  }
  function lcs() { return el.querySelectorAll('.lc'); }
  function show() {
    lcs().forEach((l, i) => l.classList.toggle('cur', i === idx));
    el.querySelector('.mis-st').textContent = `Lăcatul ${idx + 1} din ${items.length}`;
    const mq = el.querySelector('.mis-q');
    mq.innerHTML = html(items[idx], idx);
    el.querySelector('.mis-act').innerHTML = '';
    mq.querySelector('.q').onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      const box = b.closest('.q'); if (box.classList.contains('done')) return;
      const it = items[idx], r = grade(box, it, b); if (!r) return;
      const L = window.BANK[it.lid];
      explain(box, it, r, it.lid === lid ? `#${it.q.sec}` : `../${L.url}#${it.q.sec}`);
      if (it.lid !== lid) box.querySelector('.ex').insertAdjacentHTML('beforeend', ` <span class="nx">(Întrebare din lecția „${esc(L.title)}”.)</span>`);
      res[idx] = r.ok;
      const l = lcs()[idx]; l.classList.remove('cur'); l.classList.add(r.ok ? 'on' : 'miss');
      l.querySelector('.sr').textContent = ` lăcatul ${idx + 1}: ${r.ok ? 'deschis' : 'ratat'}`;
      const last = idx === items.length - 1;
      const act = el.querySelector('.mis-act');
      act.innerHTML = `<button class="btn mis-next" type="button">${last ? 'Vezi rezultatul ▸' : 'Următorul lăcat ▸'}</button>`;
      const nb = act.firstChild; nb.focus({preventScroll: true});
      nb.onclick = () => { if (last) fin(); else { idx++; show(); mq.scrollIntoView({block: 'nearest', behavior: reduce ? 'auto' : 'smooth'}); } };
    };
  }
  function fin() {
    const good = res.filter(Boolean).length, n = items.length;
    const opened = good >= Math.ceil(n * 0.75), full = good === n;
    const s = mload(), r = s[slug] = s[slug] || {};
    const b = r.b || [-1, 1];
    const wasBest = good / n > b[0] / b[1];
    if (wasBest) r.b = [good, n];
    r.r = (r.r || 0) + 1; r.u = [good, n]; if (full) r.s = 1;
    msave(s);
    const mq = el.querySelector('.mis-q');
    mq.innerHTML = '';
    el.querySelector('.mis-st').textContent = '';
    el.querySelector('.mis-top').classList.toggle('deschis', opened);
    const msg = full ? 'Seiful e deschis complet! Toate lăcatele sunt deschise. Excelent!'
      : opened ? `Seiful s-a deschis! Ai deschis ${good} din ${n} lăcate.`
      : `Ai deschis ${good} din ${n} lăcate. Mai încearcă: seiful se deschide la cel puțin ${Math.ceil(n * 0.75)}.`;
    const miss = n - good;
    mq.innerHTML = `<p class="score mis-fin">${msg}<span class="nx"> ${wasBest ? 'Scor nou, cel mai bun până acum' : 'Cel mai bun scor'}: ${r.b[0]}/${r.b[1]}.</span></p>${miss ? '<p class="nx">Întrebările greșite revin mâine la „Exersează”; poți și să recitești lecția.</p>' : ''}`;
    el.querySelector('.mis-act').innerHTML = '<button class="btn mis-again" type="button">Altă rundă, cu alte întrebări ↻</button>';
    const ab = el.querySelector('.mis-again');
    ab.onclick = () => { start(); el.scrollIntoView({block: 'start', behavior: reduce ? 'auto' : 'smooth'}); };
    ab.focus({preventScroll: true});
    if (full && !reduce) confetti();
    document.dispatchEvent(new CustomEvent('quiz-final', {detail: {good, total: n}}));
  }
  function confetti() {
    const c = document.createElement('div'); c.className = 'conf'; c.setAttribute('aria-hidden', 'true');
    const cols = ['#f4b400', '#c1121f', '#0b4f8a', '#1d7a3a', '#7a4410'];
    for (let i = 0; i < 26; i++) {
      const p = document.createElement('i');
      p.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${(Math.random() * .5).toFixed(2)}s;--dx:${Math.round(Math.random() * 80 - 40)}px`;
      c.appendChild(p);
    }
    el.querySelector('.mis-top').appendChild(c);
    setTimeout(() => c.remove(), 3200);
  }
  start();
}

window.Q = {render, mission, due, load, day, shuffle, toate, scris, record};

/* Pe o pagină de lecție: <body data-lesson="...">, mini-întrebări în .mini[data-at], testul final în #quiz */
const lid = document.body.dataset.lesson;
if (lid && window.BANK && window.BANK[lid]) {
  const all = window.BANK[lid].q.map(q => ({q, lid}));
  document.querySelectorAll('.mini[data-at]').forEach(m => {
    const list = all.filter(x => x.q.at === m.dataset.at);
    m.innerHTML = '<p class="mini-h">Verifică rapid</p><div></div>';
    render(m.lastChild, list);
  });
  const f = document.getElementById('quiz');
  if (f) { if (all.some(x => x.q.at === 'final')) mission(f, lid); }
}

/* Pe orice pagină: un banner cu întrebările de repetat azi, dacă există .due-banner */
document.querySelectorAll('.due-banner').forEach(b => {
  const d = due().length;
  if (d) { b.hidden = false; b.querySelector('b').textContent = d === 1 ? 'o întrebare' : d + ' întrebări'; }
});
}
