/* Motorul testelor recapitulative (pagina teste-u<N>.html, generată de tools/build.py).
   Elevul răspunde la tot, apoi predă testul: primește punctajul pe părți, nota (9 p + 1 p din oficiu,
   rotunjită ca la școală) și explicația fiecărei întrebări. Cea mai bună notă rămâne doar pe acest
   dispozitiv (localStorage 'la7-teste'). Scris generic: nu-l modifica pentru o unitate anume. */
{
const D = window.TESTE_UNITATE, KEY = 'la7-teste', OFICIU = 1;
const grid = document.getElementById('tgrid'), box = document.getElementById('teste');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Markdown scurt în întrebări: **îngroșat**, *italic*
const rt = s => esc(s).replace(/\*\*(.+?)\*\*(?!\*)/g, '<b>$1</b>').replace(/\*((?:[-…'’]|&#39;)?\p{L}[^*]*)\*/gu, '<em>$1</em>');
const r2 = x => Math.round(x * 100 + 1e-9) / 100;
const fmt = x => String(r2(x)).replace('.', ',');
const grade = total => Math.max(1, Math.min(10, Math.floor(r2(total) + 0.5)));
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
const id = n => D.key + '-t' + n;
const LET = 'abcdefgh';

const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
/* Variantele de la alegere multiplă se amestecă la fiecare deschidere a testului (aceeași regulă ca în quiz.js) */
const COADA = /^(toate( acestea)?|niciun(ul|a)( în plus)?|nici un(ul|a)|ambele( identic)?|amândou[ăa]( la fel)?|oricare( dintre acestea)?|both|nobody|nu se (poate|știe)( .*)?|nu este pârghie)$/i;
const ROMAN = /^[IVX]+$/;
function mcqMix(q) {
  if (q.t !== 'mcq') return q;
  let n = q.o.length;
  while (n > 0 && COADA.test(q.o[n - 1])) n--;
  const cap = q.o.map((_, i) => i).slice(0, n);
  if (cap.every(i => ROMAN.test(q.o[i]))) return q;
  const order = [...shuffle(cap), ...q.o.map((_, i) => i).slice(n)];
  return {...q, o: order.map(i => q.o[i]), a: order.indexOf(q.a)};
}

function drawGrid() {
  const s = load();
  grid.innerHTML = D.tests.map((t, i) => {
    const r = s[id(i + 1)];
    return `<button data-n="${i + 1}"><b>Test ${i + 1}</b><small>${r ? 'cea mai bună notă: ' + r.best : 'nerezolvat'}</small></button>`;
  }).join('');
}

function qHtml(q, k) {
  let body = '';
  if (q.t === 'mcq') body = '<div class="opts">' + q.o.map((x, j) => `<button class="o" data-j="${j}" aria-pressed="false">${LET[j]}. ${esc(x)}</button>`).join('') + '</div>';
  else if (q.t === 'tf') body = '<div class="opts tf"><button class="o" data-j="0" aria-pressed="false">A (adevărat)</button><button class="o" data-j="1" aria-pressed="false">F (fals)</button></div>';
  else if (q.t === 'num') body = `<div class="row"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Răspuns">${q.u ? `<span class="u">${esc(q.u)}</span>` : ''}</div>`;
  else if (q.t === 'match') body = `<div class="mt"><div class="mh"><span>${esc(q.ha)}</span><span>${esc(q.hb)}</span></div>` + q.left.map((l, j) => `<div class="row"><span>${j + 1}. ${rt(l)}</span><select aria-label="${esc(l.replace(/\*/g, ''))}"><option value="">alege…</option>${q.right.map(r => `<option>${esc(r)}</option>`).join('')}</select></div>`).join('') + '</div>';
  let text = rt(q.q);
  if (q.t === 'fill') {
    const sel = `<select aria-label="spațiu liber"><option value="">…</option>${q.o.map(o => `<option>${esc(o)}</option>`).join('')}</select>`;
    text = text.split('___').join(sel);
  }
  return `<div class="q" data-k="${k}"><p class="qt"><span class="nr">${k + 1}.</span> ${text}</p>${body}<div class="ex"></div></div>`;
}

let cur = null;
const dinPlan = () => { try { const p = JSON.parse(localStorage.getItem('la7-plan')); return !!p && p.u.includes(D.key); } catch (e) { return false; } };

function open(n, scroll) {
  const t = D.tests[n - 1]; if (!t) return;
  cur = {n, items: [], start: Date.now(), done: false, warned: false};
  let h = `<div class="tpaper"><div class="thead"><h2 id="test">Test ${n}</h2><p>Unitatea ${D.unit} · ${esc(D.unitTitle)} · timp recomandat: ${D.time} de minute · se acordă 1 punct din oficiu</p></div><div class="res" hidden></div>`;
  let k = 0;
  for (const p of t) {
    const tot = r2(p.pts * p.qs.length);
    h += `<h3 class="part">${p.r}. ${esc(p.title)} <span>${p.qs.length > 1 ? p.qs.length + ' × ' + fmt(p.pts) + ' p = ' : ''}${fmt(tot)} p</span></h3>`;
    for (const qid of p.qs) { const q = mcqMix(D.q[qid]); cur.items.push({q, pts: p.pts}); h += qHtml(q, k++); }
  }
  h += '<p class="warn" hidden></p><div class="tbtns fin"><button class="btn" data-act="finish">Termină testul</button></div></div>';
  box.innerHTML = h;
  [...grid.children].forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n));
  history.replaceState(null, '', '#t' + n);
  if (scroll) box.scrollIntoView({behavior: 'smooth', block: 'start'});
}

function answered(el, q) {
  if (q.t === 'mcq' || q.t === 'tf') return !!el.querySelector('button.o[aria-pressed=true]');
  if (q.t === 'num') return el.querySelector('input').value.trim() !== '';
  return [...el.querySelectorAll('select')].some(s => s.value);
}

function score(el, q) {
  if (q.t === 'mcq' || q.t === 'tf') {
    const b = el.querySelector('button.o[aria-pressed=true]'), right = q.t === 'tf' ? (q.a ? 0 : 1) : q.a;
    el.querySelectorAll('button.o')[right].classList.add('ok');
    if (b && +b.dataset.j !== right) b.classList.add('no');
    return {f: b && +b.dataset.j === right ? 1 : 0, note: q.t === 'tf' ? `Afirmația este ${q.a ? 'adevărată' : 'falsă'}.` : `Răspuns corect: ${LET[q.a]}.`};
  }
  if (q.t === 'num') {
    const v = parseFloat(el.querySelector('input').value.replace(',', '.').replace(/\s/g, ''));
    const ok = !isNaN(v) && Math.abs(v - q.a) <= (q.tol || 1e-9);
    el.querySelector('input').style.borderColor = ok ? 'var(--good)' : 'var(--bad)';
    return {f: ok ? 1 : 0, note: `Răspuns corect: ${String(q.a).replace('.', ',')}${q.u ? ' ' + q.u : ''}.`};
  }
  const sel = [...el.querySelectorAll('select')];
  let g = 0;
  q.a.forEach((a, j) => { const ok = sel[j].value === a; if (ok) g++; sel[j].style.borderColor = ok ? 'var(--good)' : 'var(--bad)'; });
  const note = q.t === 'fill' ? 'Corect: ' + q.a.join(', ') + '.' : 'Corect: ' + q.left.map((l, j) => `${j + 1}. ${l} → ${q.a[j]}`).join('; ') + '.';
  return {f: g / q.a.length, note: `Ai ${g} din ${q.a.length} bune. ${note}`};
}

function finish() {
  const els = [...box.querySelectorAll('.q')];
  const empty = cur.items.filter((it, k) => !answered(els[k], it.q)).length;
  const warn = box.querySelector('.warn');
  if (empty && !cur.warned) {
    cur.warned = true; warn.hidden = false;
    warn.textContent = `Mai ai ${empty === 1 ? 'o întrebare' : empty + ' întrebări'} fără răspuns. Apasă din nou „Termină testul” ca să predai oricum.`;
    return;
  }
  warn.hidden = true; cur.done = true;
  let pts = 0;
  const reread = new Map();
  cur.items.forEach((it, k) => {
    const el = els[k], q = it.q, r = score(el, q), got = r2(r.f * it.pts);
    pts += got;
    el.classList.add('done');
    el.querySelectorAll('button, select, input').forEach(x => x.disabled = true);
    const L = D.lessons[q.lectie];
    if (r.f < 1 && L) reread.set(q.lectie, L);
    const tag = r.f === 1 ? ['--good', 'Corect'] : r.f > 0 ? ['--acc', 'Parțial'] : ['--bad', 'Greșit'];
    el.querySelector('.ex').innerHTML = `<b style="color:var(${tag[0]})">${tag[1]} · ${fmt(got)} din ${fmt(it.pts)} p.</b> ${r.f < 1 ? esc(r.note) + ' ' : ''}${rt(q.e)}${L ? ` <a href="${esc(L.url)}#${esc(q.sec)}">Recitește: ${esc(L.title)}</a>.` : ''}`;
  });
  pts = r2(pts);
  const total = r2(pts + OFICIU), nota = grade(total), min = Math.max(1, Math.round((Date.now() - cur.start) / 60000));
  const s = load(), key = id(cur.n), prev = s[key];
  s[key] = {best: Math.max(nota, prev ? prev.best : 0), last: nota, date: new Date().toISOString().slice(0, 10), g: [...reread.keys()]};  // g = lecțiile cu greșeli, pentru planul „Am test”
  save(s); drawGrid();
  [...grid.children].forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === cur.n));
  const msg = nota >= 9 ? 'Foarte bine! Știi unitatea.' : nota >= 7 ? 'Bine. Recitește ce ai greșit și încearcă un alt test.' : nota >= 5 ? 'Ai trecut, dar mai e de lucru: recitește lecțiile de mai jos.' : 'Încă nu. Recitește lecțiile de mai jos, apoi reia testul.';
  const res = box.querySelector('.res');
  res.hidden = false;
  res.innerHTML = `<div class="nota"><span>Nota</span><b>${nota}</b></div><div><p><b>${esc(msg)}</b></p><p>Punctaj: ${fmt(pts)} p din 9 + 1 p din oficiu = <b>${fmt(total)}</b>. Ai lucrat cam ${min} ${min === 1 ? 'minut' : 'minute'}.${prev ? ` Nota ta cea mai bună la acest test: ${s[key].best}.` : ''}</p>` +
    (reread.size ? `<p>De recitit: ${[...reread.values()].map(L => `<a href="${esc(L.url)}">${esc(L.title)}</a>`).join(', ')}.</p>` : '') +
    `<p class="tbtns"><button class="btn" data-act="again">Reia testul</button>${cur.n < D.tests.length ? `<button class="btn alt" data-act="next">Testul ${cur.n + 1}</button>` : ''}${dinPlan() ? '<a class="btn alt" href="../plan.html">Înapoi la planul tău</a>' : ''}</p></div>`;
  box.querySelector('.fin').hidden = true;
  res.scrollIntoView({behavior: 'smooth', block: 'start'});
}

grid.onclick = e => { const b = e.target.closest('button'); if (b) open(+b.dataset.n, true); };
box.onclick = e => {
  const b = e.target.closest('button'); if (!b || !cur) return;
  if (b.dataset.act === 'finish') return finish();
  if (b.dataset.act === 'again') return open(cur.n, true);
  if (b.dataset.act === 'next') return open(cur.n + 1, true);
  if (b.classList.contains('o') && !cur.done) {
    b.parentNode.querySelectorAll('button.o').forEach(x => x.setAttribute('aria-pressed', x === b));
  }
};

drawGrid();
const fromHash = () => { const m = location.hash.match(/^#t(\d+)$/); if (m && D.tests[+m[1] - 1]) open(+m[1], true); };
window.addEventListener('hashchange', fromHash);
fromHash();
}
