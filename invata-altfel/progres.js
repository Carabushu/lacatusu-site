/* Progresul elevului și căutarea (scris de mână). Totul rămâne doar pe dispozitiv (localStorage 'la7-prog'), fără cont și fără cookie-uri.
   1. Pe o pagină de lecție (<body data-lesson="slug">): reține lecția deschisă ultima oară, marchează lecția „citită”
      când elevul ajunge la secțiunea „Pe scurt” (#pescurt) și reține cel mai bun scor de la „Verifică-te” (evenimentul „quiz-final” din quiz.js).
   2. Pe o pagină cu [data-indice] (cuprinsul unei materii: data-indice="biologie-7"; pagina Învață altfel: data-indice="toate"):
      „Continuă de unde ai rămas”, ✓ la lecțiile citite, „3 din 5 lecții citite” pe fiecare unitate, cea mai bună notă la teste,
      „x din y lecții citite” pe materie (.prg[data-m]) și căutarea în titluri, întrebările „Tu ce crezi?” și glosar (cautare.js, generat de build.py).
   Format: {l: {slug: {c: 1 (citită), q: [corecte, total]}}, u: {materie: slug, '*': slug}} */
{
const KEY = 'la7-prog';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
const norm = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const slug = document.body.dataset.lesson;
if (slug) {
  const mat = location.pathname.split('/').slice(-2, -1)[0];
  const s = load(); s.l = s.l || {}; s.u = s.u || {};
  s.u[mat] = s.u['*'] = slug; s.l[slug] = s.l[slug] || {};
  save(s);
  const citita = () => { const x = load(); x.l = x.l || {}; const r = x.l[slug] = x.l[slug] || {}; if (!r.c) { r.c = 1; save(x); } };
  const t = document.getElementById('pescurt');
  if (t && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting && e.intersectionRect.height > 0)) { citita(); io.disconnect(); } });
    io.observe(t);
  } else citita();
  document.addEventListener('quiz-final', e => {
    const x = load(); x.l = x.l || {}; const r = x.l[slug] = x.l[slug] || {};
    const [g, n] = r.q || [-1, 1];
    if (e.detail.good / e.detail.total > g / n) r.q = [e.detail.good, e.detail.total];
    r.c = 1; save(x);
    // lecția e în planul „Am test”: linkul înapoi, o singură dată
    let pl = null; try { pl = JSON.parse(localStorage.getItem('la7-plan')); } catch (err) {}
    const quiz = document.getElementById('quiz');
    if (pl && quiz && pl.l.some(l => l.s === slug) && !document.querySelector('.inapoi-plan'))
      quiz.insertAdjacentHTML('afterend', '<p class="tests-link inapoi-plan">Lecția e în planul tău pentru test. <a href="../plan.html">Înapoi la plan</a></p>');
  });
}

const root = document.querySelector('[data-indice]');
if (root && window.INDEX) {
  const I = window.INDEX, baza = root.dataset.baza || '', mat = root.dataset.indice, toate = mat === 'toate';
  const P = load(), L = P.l || {};
  const lectii = I.lectii.filter(l => toate || l.m === mat);
  const clase = new Set(I.lectii.map(l => l.m.split('-').pop())).size;
  const bySlug = Object.fromEntries(I.lectii.map(l => [l.s, l]));
  const href = l => baza + l.m + '/' + l.s + '.html';

  // Continuă de unde ai rămas
  const last = bySlug[(P.u || {})[toate ? '*' : mat]];
  const cont = root.querySelector('.continua');
  if (cont && last) {
    cont.hidden = false;
    cont.innerHTML = `<a href="${esc(href(last))}"><small>Continuă de unde ai rămas</small><b>${esc(last.t)} →</b></a>`;
  }

  // Progres pe unități (pagina unei materii)
  const teste = (() => { try { return JSON.parse(localStorage.getItem('la7-teste') || '{}'); } catch (e) { return {}; } })();
  document.querySelectorAll('.unit[data-u]').forEach(u => {
    const li = [...u.querySelectorAll('li[data-slug]')];
    let c = 0;
    li.forEach(x => {
      const r = L[x.dataset.slug] || {};
      if (r.c) { c++; x.classList.add('citita'); }
      const b = x.querySelector('a b');
      if (b && (r.c || r.q)) b.insertAdjacentHTML('afterend', `<span class="stare">${r.c ? '<span class="ck" title="citită">✓</span>' : ''}${r.q ? `<span class="sc" title="Verifică-te: răspunsuri corecte">${r.q[0]}/${r.q[1]}</span>` : ''}</span>`);
    });
    const p = u.querySelector('.u-prg');
    if (p && li.length) p.innerHTML = `<div class="bara"><i style="width:${Math.round(100 * c / li.length)}%"></i></div><span>${c} din ${li.length} ${li.length === 1 ? 'lecție citită' : 'lecții citite'}</span>`;
    const tl = u.querySelector('li.tl[data-test]');
    if (tl) {
      const pre = tl.dataset.test + '-t';
      const best = Object.entries(teste).filter(([k]) => k.startsWith(pre)).reduce((m, [, v]) => Math.max(m, v.best || 0), 0);
      if (best) tl.querySelector('.tn').innerHTML = `Cea mai bună notă: <b>${best}</b> · `;
    }
  });

  // „x din y lecții citite” pe materie (pagina Învață altfel)
  document.querySelectorAll('.prg[data-m]').forEach(e => {
    const ls = I.lectii.filter(l => l.m === e.dataset.m), c = ls.filter(l => (L[l.s] || {}).c).length;
    e.textContent = `${c} din ${ls.length} lecții citite`;
  });

  // Căutare
  const inp = root.querySelector('.cauta input'), out = root.querySelector('.cauta .rez');
  if (inp && out) {
    const camp = l => l.k || (l.k = { t: norm(l.t + ' ' + l.i), g: l.g.map(norm), c: norm(l.c) });
    const cauta = q => {
      const tok = norm(q).split(/\s+/).filter(x => x.length > 1);
      if (!tok.length) return [];
      const rez = [];
      for (const l of lectii) {
        const k = camp(l); let sc = 0, hint = '';
        for (const t of tok) {
          if (k.t.includes(t)) sc += 3;
          else { const j = k.g.findIndex(g => g.includes(t)); if (j >= 0) { sc += 2; hint = hint || 'termen: ' + l.g[j]; } else if (k.c.includes(t)) { sc += 1; hint = hint || 'în întrebarea „Tu ce crezi?”'; } else { sc = 0; break; } }
        }
        if (sc) rez.push({ l, sc, hint });
      }
      return rez.sort((a, b) => b.sc - a.sc).slice(0, 12);
    };
    const arata = () => {
      const q = inp.value.trim();
      if (q.length < 2) { out.hidden = true; out.innerHTML = ''; return; }
      const r = cauta(q);
      out.hidden = false;
      out.innerHTML = r.length ? r.map(({ l, hint }) => `<li><a href="${esc(href(l))}"><b>${esc(l.t)}</b><small>${esc(l.n)}${clase > 1 ? ', clasa ' + l.m.split('-').pop() : ''}${l.u ? ' · unitatea ' + l.u : ''}${hint ? ' · ' + esc(hint) : ''}</small></a></li>`).join('')
        : '<li class="nimic">Nu am găsit nimic. Încearcă un cuvânt mai scurt (de ex. „izotop”, „veto”).</li>';
    };
    inp.addEventListener('input', arata);
    inp.form && inp.form.addEventListener('submit', e => e.preventDefault());
  }
}
}
