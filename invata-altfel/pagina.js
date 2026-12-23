/* Ajutoare comune pentru paginile de lecție (scris de mână, inclus de generator în fiecare lecție):
   1. bara de progres a citirii (sus, în culoarea materiei);
   2. secțiunea curentă luminată în bara de secțiuni (.toc);
   3. „Tu ce crezi?” cu butoane: alegi, vezi dacă ai ghicit, apoi explicația (fără JS rămâne „Vezi răspunsul”);
   4. pe ecrane înguste, textul din desenele SVG se mărește spre 12 px (cel mult +25%; dacă etichetele s-ar suprapune, mai puțin sau deloc);
   5. termenii din glosarul lecției („Cuvinte de știut”) devin atingibili în text: prima apariție din fiecare secțiune
      arată definiția la atingere (pe calculator și la hover). Recunoaște și formele cu articol sau de plural (doar terminațiile obișnuite)
      (atom → atomul, atomii; glandă → glandele). Nu atinge titlurile, laboratoarele, întrebările, linkurile și sursele.
      La franceză nu se aplică: acolo atingerea textului în italic îl citește cu voce.
   6. indicii care „cheamă” copilul: un „Tu ce crezi?”, o „Verifică rapid” sau un laborator care stă pe ecran
      neatins aproape 2 secunde primește o etichetă („👆 Alege un răspuns”, „↔ Trage cursorul” …) și pulsează de câteva ori.
      Prima atingere în grup îl oprește de tot. La „mișcare redusă” eticheta apare fără pulsare.
   7. exemplele rezolvate pas cu pas (.rez, din :::rezolvat): pașii apar pe rând, la apăsare, sau toți cu „Arată tot”;
      „Rândul tău” (.randul, din :::randul): elevul scrie răspunsul (număr cu virgulă sau text, ex. Na2S = Na₂S;
      la cuvinte nu contează literele mari, punctuația și, cu o notă, diacriticele; mai multe răspunsuri bune: „a / b”)
      și îl verifică pe loc; după o greșeală e îndemnat spre indiciu, după două poate vedea rezolvarea.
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
  const sv = ts.length && ts[0].ownerSVGElement && ts[0].ownerSVGElement.getBoundingClientRect();
  if (sv) r.forEach(b => { if (b.left < sv.left - 1 || b.right > sv.right + 1 || b.top < sv.top - 1 || b.bottom > sv.bottom + 1) n++; }); // text tăiat de marginea desenului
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
// 5. Explicații la atingere: termenii din glosar (în text) și părțile desenului din hero (.parte, puse de build.py din desen_note)
{
const dl = document.querySelector('aside dl.gl'), art = document.querySelector('article.txt');
if (dl && art && !document.body.classList.contains('fra') && !document.body.classList.contains('eng')) {
  const termeni = [], FINAL = '(?:a|ă|e|i|ii|ei|ea|ia|ie|iei|ua|aua|ul|ului|uri|urile|urilor|ele|elor|elui|le|lor|ile|ilor)?';
  dl.querySelectorAll('dt').forEach(dt => {
    const dd = dt.nextElementSibling;
    if (!dd || dd.tagName !== 'DD') return;
    const nume = dt.textContent.trim();
    const forme = [nume.replace(/\s*\(.*?\)\s*/g, ' ').trim()];
    (nume.match(/\((.*?)\)/g) || []).forEach(x => forme.push(x.slice(1, -1).trim()));
    forme.flatMap(f => f.split(/\s*[\/;]\s*/)).filter(f => f.replace(/[^\p{L}]/gu, '').length >= 3).forEach(f => {
      // fiecare cuvânt poate primi o terminație de articol sau de plural (atomul, glandele, receptorilor); vocala finală cade
      const cuv = f.split(/\s+/).map(w => {
        const e = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return /\p{L}$/u.test(w) ? (w.length >= 5 && /[aăeiuo]$/i.test(w) ? e.slice(0, -1) : e) + FINAL : e;
      });
      // un termen cu majusculă (Securitatea, Holocaust) se caută doar cu majusculă
      termeni.push({ re: new RegExp('(?<!\\p{L})' + cuv.join('\\s+') + '(?!\\p{L})', /^\p{Lu}/u.test(f) ? 'u' : 'iu'), dt: nume, dd: dd.innerHTML, n: f.length });
    });
  });
  termeni.sort((a, b) => b.n - a.n);
  const SARI = 'h1,h2,h3,h4,a,button,summary,.lab,.mini,#quiz,.ghici .opts,svg,figure,.src,script,style,code,.urm,.tests-link,.term,.scena3d';
  const vazut = new Set();
  const walker = document.createTreeWalker(art, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: n => n.nodeType === 1 ? (n.matches(SARI) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT
  });
  const noduri = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) noduri.push(n);
  // secțiunea = câte titluri h2 sunt înaintea textului; termenul apare atingibil o dată pe secțiune
  const h2 = [...art.querySelectorAll('h2')];
  const secDe = nod => { let i = 0; while (i < h2.length && h2[i].compareDocumentPosition(nod) & Node.DOCUMENT_POSITION_FOLLOWING) i++; return i; };
  const coada = noduri.map(n => [n, secDe(n)]);  // în ordinea din pagină
  for (let i = 0; i < coada.length; i++) {
    const [text, sec] = coada[i];
    // cel mai devreme termen încă nefolosit în secțiune
    let best = null;
    for (const t of termeni) {
      if (vazut.has(sec + '|' + t.dt)) continue;
      const m = text.nodeValue.match(t.re);
      if (m && (!best || m.index < best.m.index)) best = { t, m };
    }
    if (!best) continue;
    vazut.add(sec + '|' + best.t.dt);
    const cuv = text.splitText(best.m.index), dupa = cuv.splitText(best.m[0].length);
    const sp = document.createElement('span');
    sp.className = 'term'; sp.tabIndex = 0; sp.setAttribute('role', 'button'); sp.setAttribute('aria-expanded', 'false');
    sp.dataset.dt = best.t.dt; sp.dataset.dd = best.t.dd; sp.textContent = cuv.nodeValue;
    cuv.replaceWith(sp);
    coada.splice(i + 1, 0, [dupa, sec]);  // restul textului poate avea alți termeni (înainte nu mai are: am luat cel mai devreme)
  }
}
if (document.querySelector('.term, .parte')) {
  const tip = document.createElement('div');
  tip.className = 'gl-tip'; tip.setAttribute('role', 'tooltip'); tip.id = 'gl-tip'; tip.hidden = true;
  document.body.append(tip);
  let activ = null, ceasTip = 0;
  const ascunde = () => { if (!activ) return; activ.setAttribute('aria-expanded', 'false'); activ.removeAttribute('aria-describedby'); activ = null; tip.hidden = true; };
  const arata = sp => {
    if (activ === sp) return;
    ascunde(); activ = sp;
    sp.setAttribute('aria-expanded', 'true'); sp.setAttribute('aria-describedby', 'gl-tip');
    tip.innerHTML = '<b></b> ' + sp.dataset.dd; tip.firstChild.textContent = sp.dataset.dt + ':';
    tip.hidden = false;
    const r = sp.getBoundingClientRect(), w = Math.min(320, innerWidth - 24);
    tip.style.width = w + 'px';
    tip.style.left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12)) + scrollX + 'px';
    const h = tip.offsetHeight, sus = r.top - h - 10 > 0 && r.bottom + h + 10 > innerHeight;
    tip.style.top = (sus ? r.top - h - 8 : r.bottom + 8) + scrollY + 'px';
  };
  const fin = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // textul din desen e mic: un dreptunghi transparent în jurul lui dă o zonă de atingere de cel puțin 44 px
  const alvo = e => { const x = e.target.closest('.term, .parte, .parte-hit'); return x && x._t ? x._t : x; };
  const zone = () => document.querySelectorAll('svg .parte').forEach(t => {
    const svg = t.ownerSVGElement, m = svg.getScreenCTM();
    if (!m || !m.a || !t.getClientRects().length) return;
    const b = t.getBBox(), sc = m.a, px = Math.max(0, (44 / sc - b.width) / 2), py = Math.max(0, (44 / sc - b.height) / 2);
    let r = t._hit;
    if (!r) { r = t._hit = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); r.setAttribute('class', 'parte-hit'); r._t = t; t.before(r); }
    const tr = t.getAttribute('transform'); if (tr) r.setAttribute('transform', tr); else r.removeAttribute('transform');
    r.setAttribute('x', b.x - px - 4); r.setAttribute('y', b.y - py - 2); r.setAttribute('width', b.width + 2 * px + 8); r.setAttribute('height', b.height + 2 * py + 4);
  });
  if (document.querySelector('svg .parte')) {
    let cz = 0; const plan = () => { clearTimeout(cz); cz = setTimeout(zone, 350); };
    if (document.readyState === 'complete') plan(); else addEventListener('load', plan);
    addEventListener('resize', plan);
  }
  document.addEventListener('click', e => { const sp = alvo(e); if (!sp) return; activ === sp && !fin ? ascunde() : arata(sp); });
  document.addEventListener('keydown', e => { const sp = alvo(e); if (sp && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); activ === sp ? ascunde() : arata(sp); } });
  if (fin) {
    document.addEventListener('mouseover', e => { const sp = alvo(e); if (sp) { clearTimeout(ceasTip); arata(sp); } });
    document.addEventListener('mouseout', e => { if (alvo(e)) ceasTip = setTimeout(ascunde, 250); });
    tip.addEventListener('mouseenter', () => clearTimeout(ceasTip));
    tip.addEventListener('mouseleave', () => { ceasTip = setTimeout(ascunde, 250); });
  }
  document.addEventListener('click', e => { if (activ && !(alvo(e) || e.target.closest('.gl-tip'))) ascunde(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') ascunde(); });
  addEventListener('resize', ascunde);
}
}
// 6. Indicii care „cheamă” copilul spre ce se poate atinge
{
const textLab = lab =>
  lab.querySelector('.scena3d') ? '↻ Trage ca să rotești' :
  lab.classList.contains('pasi') ? '▶ Apasă pașii, pe rând' :
  lab.classList.contains('sortare') ? '👆 Încearcă să sortezi' :
  lab.classList.contains('ordine') ? '👆 Pune în ordine' :
  /^lab-an-/.test(lab.id) ? '👆 Atinge un cuvânt' :
  lab.querySelector('.harta') ? '👆 Atinge harta' :
  lab.querySelector('input[type=range]') ? '↔ Trage cursorul' : '👆 Atinge și încearcă';
const grupuri = [];
document.querySelectorAll('.ghici').forEach(g => grupuri.push([g, '👆 Alege un răspuns']));
document.querySelectorAll('.mini[data-at]').forEach(g => grupuri.push([g, '👆 Răspunde aici']));
document.querySelectorAll('.rez').forEach(g => grupuri.push([g, '👇 Apasă pentru pasul următor']));
document.querySelectorAll('.randul').forEach(g => grupuri.push([g, '✍️ Scrie răspunsul tău']));
document.querySelectorAll('main .lab, article .lab').forEach(g => grupuri.push([g, textLab(g)]));
if (grupuri.length && 'IntersectionObserver' in window) {
  const ASTEAPTA = 1800;
  const io = new IntersectionObserver(es => es.forEach(e => {
    const g = e.target;
    // destul de vizibil: jumătate din grup sau, la unul înalt, jumătate din ecran
    const vede = e.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= innerHeight * 0.5);
    clearTimeout(g._ind);
    if (vede) g._ind = setTimeout(() => {
      if (g.classList.contains('ind-atins') || (g.classList.contains('ghici') && g.classList.contains('gata'))) return;
      g.classList.add('ind-on');
    }, ASTEAPTA);
    else g.classList.remove('ind-on');
  }), { threshold: [0, 0.25, 0.5, 0.75, 1] });
  grupuri.forEach(([g, text]) => {
    if (g.closest('.ind')) return;  // un laborator în alt grup primește un singur indiciu
    const et = document.createElement('span');
    et.className = 'ind-et'; et.setAttribute('aria-hidden', 'true'); et.textContent = text;
    g.classList.add('ind'); g.prepend(et);
    const atins = () => {
      g.classList.add('ind-atins'); g.classList.remove('ind-on'); clearTimeout(g._ind); io.unobserve(g);
      ['pointerdown', 'keydown', 'input'].forEach(t => g.removeEventListener(t, atins));
    };
    ['pointerdown', 'keydown', 'input'].forEach(t => g.addEventListener(t, atins));
    io.observe(g);
  });
}
}
// 7. Exemple rezolvate pas cu pas și „Rândul tău”
document.querySelectorAll('.rez').forEach(box => {
  const li = [...box.querySelectorAll('.rez-pasi > li')], fin = box.querySelector('.rez-final'), n = li.length;
  if (n < 2) return;
  box.classList.add('js');
  box.querySelector('.rez-pasi').setAttribute('aria-live', 'polite');
  const nav = document.createElement('div'); nav.className = 'rez-nav';
  const urm = document.createElement('button'), tot = document.createElement('button');
  urm.type = tot.type = 'button'; tot.className = 'rez-tot'; tot.textContent = 'Arată tot';
  nav.append(urm, tot); box.append(nav);
  const arata = k => {
    li.forEach((x, i) => x.classList.toggle('on', i <= k));
    if (k === n - 1) { if (fin) fin.classList.add('on'); nav.remove(); return; }
    urm.textContent = `Pasul următor (${k + 2} din ${n}) ▸`;
  };
  let k = 0; arata(0);
  urm.addEventListener('click', () => arata(++k));
  tot.addEventListener('click', () => { k = n - 1; arata(k); });
});
{
const norm = s => s.normalize('NFKC').replace(/\s+/g, '');
// cuvinte: fără majuscule, semne de punctuație și spații în plus; ş/ţ cu sedilă = ș/ț; ’ = '
const cuvant = s => s.normalize('NFC').toLowerCase().replace(/[ş]/g, 'ș').replace(/[ţ]/g, 'ț').replace(/[’`´]/g, "'")
  .replace(/[.,;:!?„”"«»()]/g, ' ').replace(/\s+/g, ' ').trim();
const faraDiacritice = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const eFormula = a => !/\s/.test(a) && (/\d/.test(a) || /\p{Lu}.*\p{Lu}/u.test(a));  // Na2S, NaCl: literele mari contează
const numar = s => {
  let t = s.trim().replace(/\s+/g, '');
  if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');  // 5.000 = cinci mii
  t = t.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(t) ? +t : NaN;
};
document.querySelectorAll('.randul').forEach(box => {
  const inp = box.querySelector('.r-in input'), btn = box.querySelector('.r-in button'), fb = box.querySelector('.r-fb');
  const ind = box.querySelector('.r-ind'), rez = box.querySelector('.r-rez');
  if (!inp || !btn) return;
  box.classList.add('js');
  const ok = box.dataset.ok, eNum = box.dataset.tip === 'num';
  let gresite = 0;
  const spune = (t, cls) => { fb.textContent = t; fb.className = 'r-fb ' + cls; };
  const verifica = () => {
    if (box.classList.contains('bine') || !inp.value.trim()) return;
    let bine = false, aproape = false, diacritice = '';
    if (eNum) {
      const v = numar(inp.value), a = numar(ok);
      if (isNaN(v)) { spune('Scrie doar numărul (cu virgulă, dacă e nevoie), fără unitate.', 'gresit'); return; }
      bine = Math.abs(v - a) <= (box.dataset.tol ? +box.dataset.tol : 1e-9);
    } else {
      // mai multe răspunsuri bune, despărțite de „ / ”
      for (const a of ok.split(' / ')) {
        if (eFormula(a)) {
          if (norm(inp.value) === norm(a)) { bine = true; break; }
          if (norm(inp.value).toLowerCase() === norm(a).toLowerCase()) aproape = true;
        } else {
          if (cuvant(inp.value) === cuvant(a)) { bine = true; break; }
          if (faraDiacritice(cuvant(inp.value)) === faraDiacritice(cuvant(a))) { bine = true; diacritice = a; break; }
        }
      }
      if (bine) aproape = false;
    }
    if (bine) {
      box.classList.add('bine', 'deschis'); inp.readOnly = true; btn.disabled = true;
      spune(diacritice ? `Corect! ✓ Cu diacritice se scrie: ${diacritice}.` : 'Corect! ✓ Uite și rezolvarea, ca să verifici drumul.', 'bine');
      if (rez) rez.open = true;
      if (ind) ind.classList.remove('cheama');
      return;
    }
    gresite++;
    if (aproape) spune('Aproape: atenție la literele mari și mici.', 'gresit');
    else if (gresite === 1) spune(ind ? 'Nu încă. Deschide indiciul și mai încearcă.' : 'Nu încă. Mai verifică o dată calculul.', 'gresit');
    else { box.classList.add('deschis'); spune('Nu încă. Poți încerca din nou sau poți deschide rezolvarea.', 'gresit'); }
    if (ind && gresite === 1) ind.classList.add('cheama');
  };
  btn.addEventListener('click', verifica);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verifica(); } });
  inp.addEventListener('input', () => { if (fb.classList.contains('gresit')) spune('', ''); });
  if (ind) ind.addEventListener('toggle', () => ind.classList.remove('cheama'));
});
}
}

// 8. Cartonașe „Testează-te” din „Pe scurt”: atingi cardul și se întoarce (față = termenii ascunși, spate = punctul întreg).
// Generate de build.py din punctele „Pe scurt”; fără JavaScript rămân ascunse, lista rămâne vizibilă.
{
document.querySelectorAll('.flipcards').forEach(box => {
  box.classList.add('js');
  box.querySelectorAll('.flip').forEach(c => {
    const spate = c.querySelector('.spate');
    c.addEventListener('click', () => {
      const pe = c.getAttribute('aria-pressed') !== 'true';
      c.setAttribute('aria-pressed', pe);
      spate.setAttribute('aria-hidden', !pe);
      c.querySelector('.fata').setAttribute('aria-hidden', pe);
    });
  });
});
}

// 9. Lecția în pași: se vede câte un pas (section.pas, făcuți de build.py), cu bara de pași în locul barei de secțiuni și un ecran de final
//    la fiecare. Fără JavaScript se vede lecția întreagă. Pasul la care a rămas: localStorage 'la7-pasi' = {slug: k}; se șterge la „Verifică-te”.
//    Un link spre o secțiune din alt pas (#sec, #pescurt, #test) deschide pasul ei; din întrebări apare butonul de întoarcere.
{
const pasi = [...document.querySelectorAll('article.txt > .pas')], slug = document.body.dataset.lesson, tocEl = document.querySelector('.toc');
if (pasi.length > 1 && tocEl) {
  const KEY = 'la7-pasi', N = pasi.length;
  const citeste = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const tine = k => { try { const s = citeste(); if (k > 1) s[slug] = k; else delete s[slug]; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  // un pas terminat azi, pentru misiunea de pe pagina de start (start.js)
  const azi = () => { try { const d = new Date(), z = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), a = JSON.parse(localStorage.getItem('la7-azi')) || {}; localStorage.setItem('la7-azi', JSON.stringify({...(a.zi === z ? a : {}), zi: z, pas: slug})); } catch (e) {} };
  const titlu = p => p.dataset.titlu, min = p => +p.dataset.min === 1 ? 'un minut' : p.dataset.min + ' minute';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  let k = 1, departe = 1, intoarcere = null;

  const bara = document.createElement('ol'); bara.className = 'pasi-bar'; bara.setAttribute('aria-label', 'Pașii lecției');
  bara.innerHTML = pasi.map((p, i) => `<li><button type="button"><span>${i + 1}</span><b>${esc(titlu(p))}</b></button></li>`).join('');
  const acum = document.createElement('p'); acum.className = 'pas-acum'; acum.setAttribute('aria-hidden', 'true');
  tocEl.append(bara, acum);
  const bb = [...bara.querySelectorAll('button')];
  bb.forEach((b, i) => b.addEventListener('click', () => mergi(i + 1)));

  pasi.slice(0, -1).forEach((p, i) => {
    const u = pasi[i + 1], g = document.createElement('div'); g.className = 'pas-gata';
    g.innerHTML = `<h2>Gata cu pasul ${i + 1} din ${N}</h2><p class="pg-st" aria-live="polite"></p><button type="button"><b>Pasul ${i + 2}: ${esc(titlu(u))} ▸</b><small>cam ${min(u)}</small></button><p class="pg-p"><a href="../index.html">Mă opresc aici azi</a>Lecția se redeschide la pasul ${i + 2}.</p>`;
    g.querySelector('button').addEventListener('click', () => { azi(); mergi(i + 2); });
    g.querySelector('.pg-p a').addEventListener('click', () => { azi(); tine(i + 2); });
    p.append(g);
  });
  // ce a răspuns în pasul acesta („Verifică rapid”)
  const bilant = p => {
    const st = p.querySelector('.pg-st'); if (!st) return;
    const q = [...p.querySelectorAll('.mini .q')], f = q.filter(x => x.classList.contains('done')), bune = f.filter(x => /^\s*Corect/.test(x.querySelector('.ex').textContent)).length;
    st.textContent = !q.length ? 'Ai încercat. Acum afli de ce.' : f.length < q.length ? (f.length ? `Ai răspuns la ${f.length} din ${q.length} întrebări „Verifică rapid”.` : q.length === 1 ? 'Mai ai o întrebare „Verifică rapid” mai sus.' : `Mai ai ${q.length} întrebări „Verifică rapid” mai sus.`)
      : bune === q.length ? (q.length === 1 ? 'Ai răspuns corect la întrebarea „Verifică rapid”.' : `Ai răspuns corect la toate cele ${q.length} întrebări.`) : `Ai răspuns corect la ${bune} din ${q.length}. Ce ai greșit revine mâine la „Exersează”.`;
  };
  document.addEventListener('click', e => { const p = e.target.closest('.pas'); if (p) setTimeout(() => bilant(p)); });

  const pune = n => {
    k = n; departe = Math.max(departe, n);
    pasi.forEach((p, i) => p.classList.toggle('on', i === n - 1));
    bb.forEach((b, i) => { b.classList.toggle('f', i + 1 < departe && i !== n - 1); if (i === n - 1) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    acum.innerHTML = `Pasul ${n} din ${N}: <b>${esc(titlu(pasi[n - 1]))}</b>`;
    bilant(pasi[n - 1]);
    dispatchEvent(new Event('resize'));  // desenele și laboratoarele din pasul nou își refac măsurile
  };
  const pilula = document.createElement('button'); pilula.type = 'button'; pilula.className = 'pas-inapoi'; pilula.hidden = true; pilula.textContent = '↩ Înapoi unde erai';
  document.body.append(pilula);
  const uita = () => { intoarcere = null; pilula.hidden = true; };
  pilula.addEventListener('click', () => { const x = intoarcere; uita(); if (!x) return; pune(x.k); scrollTo(0, x.y); });
  function mergi(n) {
    uita(); pune(n); tine(n);
    const r = document.querySelector('.pas-reluat'); if (r) r.remove();
    scrollTo(0, tocEl.previousElementSibling.getBoundingClientRect().bottom + scrollY);
    const h = pasi[n - 1].querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({preventScroll: true}); }
  }
  const tinta = h => { try { return h.length > 1 ? document.getElementById(decodeURIComponent(h.slice(1))) : null; } catch (e) { return null; } };
  const laTinta = t => {
    const p = t && t.closest('.pas'); if (!p) return false;
    const n = pasi.indexOf(p) + 1;
    if (n !== k) pune(n);  // un salt dintr-un link nu se ține minte ca „unde ai rămas”
    const d = t.closest('details'); if (d) d.open = true;
    t.scrollIntoView({block: 'start'});
    return true;
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = tinta(a.getAttribute('href')), p = t && t.closest('.pas');
    if (!p) return;
    e.preventDefault();
    if (a.closest('.pas')) { intoarcere = {k, y: scrollY}; pilula.hidden = false; } else uita();
    laTinta(t);
    history.replaceState(null, '', a.getAttribute('href'));
  });
  addEventListener('hashchange', () => { uita(); laTinta(tinta(location.hash)); });
  document.addEventListener('quiz-final', () => { tine(1); azi(); });

  document.documentElement.classList.add('in-pasi');
  const t0 = tinta(location.hash), salvat = Math.min(N, citeste()[slug] || 1);
  if (t0 && t0.closest('.pas')) {
    pune(pasi.indexOf(t0.closest('.pas')) + 1); laTinta(t0);
    addEventListener('load', () => { if (!intoarcere) laTinta(t0); }, {once: true});
  } else {
    pune(salvat);
    if (salvat > 1) {
      const r = document.createElement('p'); r.className = 'pas-reluat'; r.innerHTML = `Ai rămas la pasul ${salvat}. <button type="button">Ia-o de la început</button>`;
      r.querySelector('button').addEventListener('click', () => mergi(1)); tocEl.append(r);
    }
  }
}
// glosarul stă deschis doar lângă lecție (ecran lat); pe telefon se deschide la atingere
const cuv = document.querySelector('aside details.cuvinte');
if (cuv && matchMedia('(max-width:1000px)').matches) cuv.open = false;
}
