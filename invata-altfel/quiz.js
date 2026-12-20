/* Motorul întrebărilor: le desenează, le verifică, explică și programează repetarea.
   Repetarea: o întrebare greșită revine a doua zi; una corectă urcă o treaptă: 2, 7, 21, apoi 60 de zile.
   Totul se păstrează doar pe dispozitivul elevului (localStorage). */
{
const KEY = 'la7-srs', STEPS = [1, 2, 7, 21, 60];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const pad = n => String(n).padStart(2, '0');
const day = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return day(d); };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };

function record(id, ok) {
  const s = load(), r = s[id] || {b: 0};
  r.b = ok ? Math.min(r.b + 1, STEPS.length - 1) : 0;
  const days = STEPS[r.b];
  r.due = addDays(days); r.seen = day();
  s[id] = r; save(s);
  return days;
}
function due() {
  const s = load(), t = day(), out = [];
  for (const [lid, L] of Object.entries(window.BANK || {}))
    for (const q of L.q) if (s[q.id] && s[q.id].due <= t) out.push({q, lid});
  return out;
}

function html(item, k) {
  const q = item.q;
  let body = '';
  if (q.t === 'mcq' || q.t === 'tf') {
    const o = q.t === 'tf' ? ['Adevărat', 'Fals'] : q.o;
    body = '<div class="opts">' + o.map((x, j) => `<button class="o" data-j="${j}">${esc(x)}</button>`).join('') + '</div>';
  } else if (q.t === 'num') {
    body = `<div class="row"><input type="number" inputmode="numeric" aria-label="Răspuns"><button class="btn" data-num>Verifică</button></div>`;
  } else if (q.t === 'match') {
    const rights = shuffle(q.pairs.map(p => p[1]));
    body = q.pairs.map(p => `<div class="row"><span>${esc(p[0])}</span><select aria-label="${esc(p[0])}"><option value="">alege…</option>${rights.map(r => `<option>${esc(r)}</option>`).join('')}</select></div>`).join('') + `<button class="btn" data-match>Verifică</button>`;
  }
  return `<div class="q" data-k="${k}"><p class="qt">${item.n ? item.n + '. ' : ''}${esc(q.q)}</p>${body}<div class="ex"></div></div>`;
}

/* items: [{q, lid}]; opts: {score, number, external (link to the lesson page instead of #section)} */
function render(el, items, opts = {}) {
  let n = 0, good = 0;
  items.forEach((it, i) => { it.n = opts.number ? i + 1 : 0; });
  el.innerHTML = items.map(html).join('') + (opts.score ? '<p class="score" aria-live="polite"></p>' : '');
  el.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const box = b.closest('.q'); if (!box || box.classList.contains('done')) return;
    const it = items[+box.dataset.k], q = it.q;
    let ok, note = '';
    if (b.dataset.j !== undefined) {
      const right = q.t === 'tf' ? (q.a ? 0 : 1) : q.a, j = +b.dataset.j;
      box.querySelectorAll('button.o')[right].classList.add('ok');
      if (j !== right) b.classList.add('no');
      ok = j === right;
    } else if (b.hasAttribute('data-num')) {
      const v = parseFloat(box.querySelector('input').value);
      if (isNaN(v)) return;
      ok = v === q.a; if (!ok) note = `Răspunsul corect este ${q.a}.`;
    } else if (b.hasAttribute('data-match')) {
      const sel = [...box.querySelectorAll('select')];
      let g = 0;
      q.pairs.forEach((p, j) => { const okj = sel[j].value === p[1]; if (okj) g++; sel[j].style.borderColor = okj ? 'var(--good)' : 'var(--bad)'; });
      ok = g === q.pairs.length;
      if (!ok) note = `Ai ${g} din ${q.pairs.length} perechi bune. Corect: ` + q.pairs.map(p => p[0] + ' → ' + p[1]).join('; ') + '.';
    } else return;
    box.classList.add('done');
    const days = record(q.id, ok);
    const L = window.BANK[it.lid];
    const href = opts.external ? `${L.url}#${q.sec}` : `#${q.sec}`;
    box.querySelector('.ex').innerHTML = `<b style="color:var(${ok ? '--good' : '--bad'})">${ok ? 'Corect.' : 'Nu chiar.'}</b> ${esc(note)} ${esc(q.e)} <a href="${esc(href)}">Recitește paragraful</a>. <span class="nx">Revine la repetare ${days === 1 ? 'mâine' : 'peste ' + days + ' zile'}.</span>`;
    n++; if (ok) good++;
    const sc = el.querySelector('.score');
    if (sc) sc.textContent = `Ai răspuns la ${n} din ${items.length}. Corecte: ${good}.` + (n === items.length ? (good === n ? ' Excelent!' : ' Întrebările greșite revin mâine la „Exersează”.') : '');
    if (opts.score && n === items.length) document.dispatchEvent(new CustomEvent('quiz-final', {detail: {good, total: n}}));
  };
}

window.Q = {render, due, load, day, shuffle};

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
  if (f) render(f, all.filter(x => x.q.at === 'final'), {score: true, number: true});
}

/* Pe orice pagină: un banner cu întrebările de repetat azi, dacă există .due-banner */
document.querySelectorAll('.due-banner').forEach(b => {
  const d = due().length;
  if (d) { b.hidden = false; b.querySelector('b').textContent = d === 1 ? 'o întrebare' : d + ' întrebări'; }
});
}
