/* Ajutoare comune pentru paginile de lecție (scris de mână, inclus de generator în fiecare lecție):
   1. bara de progres a citirii (sus, în culoarea materiei);
   2. secțiunea curentă luminată în bara de secțiuni (.toc);
   3. „Tu ce crezi?” cu butoane: alegi, vezi dacă ai ghicit, apoi explicația (fără JS rămâne „Vezi răspunsul”);
   4. pe ecrane înguste, textul din desenele SVG se mărește spre 12 px (cel mult +25%; dacă etichetele s-ar suprapune, mai puțin sau deloc).
   Funcționează și cu desenele redesenate de laboratoare (le urmărește cu MutationObserver). */
{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const doc = document.documentElement;

// 1 + 2. Progresul citirii și secțiunea curentă
const bar = document.createElement('div');
bar.className = 'citire'; bar.setAttribute('aria-hidden', 'true');
document.body.prepend(bar);
const toc = document.querySelector('.toc .scroll');
const legaturi = toc ? [...toc.querySelectorAll('a[href^="#"]')]
  .map(a => [a, document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter(x => x[1]) : [];
let curent = null, cadru = 0;
function actualizeaza() {
  cadru = 0;
  const max = doc.scrollHeight - doc.clientHeight;
  bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0})`;
  let a = null;
  for (const [l, t] of legaturi) { if (t.getBoundingClientRect().top < innerHeight * 0.35) a = l; else break; }
  if (a === curent) return;
  if (curent) { curent.classList.remove('on'); curent.removeAttribute('aria-current'); }
  curent = a;
  if (!a) return;
  a.classList.add('on'); a.setAttribute('aria-current', 'location');
  toc.scrollTo({ left: a.offsetLeft - toc.clientWidth / 2 + a.clientWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
}
const cere = () => { if (!cadru) cadru = requestAnimationFrame(actualizeaza); };
addEventListener('scroll', cere, { passive: true });
addEventListener('resize', cere);
actualizeaza();

// 3. „Tu ce crezi?”
document.querySelectorAll('.ghici').forEach(g => {
  const bs = [...g.querySelectorAll('button[data-k]')], fb = g.querySelector('.ghici-fb'), d = g.querySelector('details');
  g.classList.add('js');
  bs.forEach(b => b.addEventListener('click', () => {
    if (g.classList.contains('gata')) return;
    g.classList.add('gata');
    const bine = b.dataset.k === g.dataset.ok;
    bs.forEach(x => {
      x.setAttribute('aria-disabled', 'true');
      if (x.dataset.k === g.dataset.ok) x.classList.add('ok'); else if (x === b) x.classList.add('no');
    });
    b.setAttribute('aria-pressed', 'true');
    fb.textContent = bine ? 'Ai ghicit! Uite de ce:' : `Nu chiar: răspunsul bun e ${g.dataset.ok}). Uite de ce:`;
    fb.className = 'ghici-fb ' + (bine ? 'bine' : 'gresit');
    if (d) d.open = true;
  }));
});

// 4. Textul din desene, lizibil pe telefon. Dacă mărirea face etichete să se suprapună, încearcă o mărire mai mică,
//    iar dacă tot se suprapun, lasă desenul cum era.
const MIN = 12, MARIRI = [1.25, 1.12], ingust = matchMedia('(max-width: 760px)');
function suprapuneri(ts) {
  const r = ts.map(t => t.getBoundingClientRect()).filter(b => b.width && b.height);
  let n = 0;
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++)
    if (r[i].left < r[j].right - 1 && r[j].left < r[i].right - 1 && r[i].top < r[j].bottom - 1 && r[j].top < r[i].bottom - 1) n++;
  return n;
}
function mareste(svg) {
  const m = svg.getScreenCTM && svg.getScreenCTM();
  if (!m || !svg.getClientRects().length) return;
  const k = Math.hypot(m.a, m.b);
  if (!k) return;
  const ts = [...svg.querySelectorAll('text')];
  ts.forEach(t => { if (!t.dataset.fs0) { t.style.fontSize = ''; const f = parseFloat(getComputedStyle(t).fontSize); if (f) t.dataset.fs0 = f; } });
  const mici = ingust.matches ? ts.filter(t => t.dataset.fs0 * k < MIN) : [];
  const pune = f => ts.forEach(t => { const b = +t.dataset.fs0; t.style.fontSize = f && mici.includes(t) ? (Math.ceil(Math.min(MIN / k, b * f) * 100) / 100) + 'px' : ''; });
  pune(0);
  if (!mici.length) return;
  const inainte = suprapuneri(ts);
  for (const f of MARIRI) { pune(f); if (suprapuneri(ts) <= inainte) return; }
  pune(0);
}
const toate = () => document.querySelectorAll('main svg, .hero svg').forEach(mareste);
let asteapta = new Set(), cadruSvg = 0;
const programeaza = s => { asteapta.add(s); if (!cadruSvg) cadruSvg = requestAnimationFrame(() => { cadruSvg = 0; const x = asteapta; asteapta = new Set(); x.forEach(mareste); }); };
new MutationObserver(ms => {
  for (const mu of ms) {
    const el = mu.target.nodeType === 1 ? mu.target : mu.target.parentElement;
    if (!el || (mu.type === 'attributes' && el.tagName === 'text')) continue;
    const sus = el.closest && el.closest('svg');
    if (sus) programeaza(sus);
    else if (el.querySelectorAll) el.querySelectorAll('svg').forEach(programeaza);
  }
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
let ceas = 0;
addEventListener('resize', () => { clearTimeout(ceas); ceas = setTimeout(toate, 150); });
if (document.readyState === 'complete') toate(); else addEventListener('load', toate);
}
