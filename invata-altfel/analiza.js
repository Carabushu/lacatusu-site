// Analiza gramaticală animată (română): elevul atinge un cuvânt și vede pas cu pas
// de cine depinde (săgeată + întrebarea), apoi fișa: felul, persoana, numărul, cazul, funcția.
// Mod „Provocare”: elevul atinge cuvântul de care depinde cel marcat, apoi alege funcția.
// Folosire într-un laborator (continut/<materie>-<clasa>/<slug>.<nume>.html):
//
//   <div class="lab" id="lab-x"><h3>Laborator: ...</h3></div>
//   <script type="module">
//   import { analiza } from '../analiza.js';
//   analiza(document.getElementById('lab-x'), {
//     propozitii: [{ text: 'Le-|am dat dumnealor mărțișoarele.',   // spațiu = cuvinte; „|” = despărțire fără spațiu
//       analize: [{ w: ['Le-', 'dumnealor'],     // cuvântul analizat (sau mai multe grupuri, ex. dublarea)
//                   cap: 'am dat',               // de cine depinde; listă = relație ternară; null = de nimeni
//                   tip: 'inter',                // opțional: 'inter' (subiect ↔ predicat), 'ternar' (nume predicativ)
//                   q: 'cui?',                   // întrebarea scrisă pe săgeată
//                   vezi: 'au pus',              // opțional, fără cap: cuvânt doar evidențiat (comparație)
//                   pas: 'text',                 // opțional: primul pas, scris de mână
//                   fisa: [['Felul', '...'], ['Cazul', 'dativ'], ['Funcția', 'complement indirect']],
//                   nota: 'explicație la final' }] }],
//     provocare: [ /* propoziții la fel ca mai sus; fiecare analiză are rândul 'Funcția' în fișă */ ],
//     functii: ['subiect', 'complement direct', ...],   // butoanele din provocare
//     nota: 'text mic sub laborator',
//   });
//   </script>
//
// Un cuvânt care apare de mai multe ori: 'mă#2' = a doua apariție. Grupurile de cuvinte trebuie să fie consecutive.
// Cu „mișcare redusă”, totul apare imediat.

const NS = 'http://www.w3.org/2000/svg';
const redus = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
let nr = 0;

const CSS = `
.an-s{position:relative;padding-top:36px;margin:0 0 6px}
.an-s p{font-size:17px;line-height:2.7;margin:0;background:var(--bg);border-radius:8px;padding:2px 12px}
.an-s svg.an-arc{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.lab .an-s button.aw{font:inherit;font-size:17px;min-height:0;line-height:1.45;padding:0 1px;margin:0;border:0;border-radius:4px;background:transparent;color:var(--ink);cursor:pointer;outline-offset:1px}
.lab .an-s button.aw.tinta{outline:2px dashed var(--acc)}
.lab .an-s button.aw.dep{background:#ffd166;color:#10131a;outline:2px solid #e0a800}
.lab .an-s button.aw.cap{outline:2px solid var(--acc2);outline-offset:2px}
.lab .an-s button.aw.ok{outline:2px solid var(--good)}
.lab .an-s button.aw:focus-visible{outline:3px solid var(--acc2)}
.an-arc path.l{fill:none;stroke:var(--acc);stroke-width:2.5;stroke-linecap:round}
.an-arc .q rect{fill:var(--acc)}.an-arc .q text{fill:#fff;font:italic 600 13px system-ui,sans-serif}
.an-arc .q{opacity:0;transition:opacity .3s}.an-arc .q.on{opacity:1}
.an-f{display:grid;grid-template-columns:max-content 1fr;gap:4px 12px;margin:8px 0 0;font-size:15px}
.an-f>*{opacity:0;transform:translateY(4px);transition:opacity .35s,transform .35s}
.an-f>.on{opacity:1;transform:none}
.an-f dt{color:var(--mute)}.an-f dd{margin:0;font-weight:600}
.an-f dd.fn{color:var(--acc)}
.an-c{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.an-leg{font-size:14px;color:var(--mute);margin:6px 0 0}
.an-leg span{display:inline-block;padding:0 5px;border-radius:5px;margin:0 2px}
@media(prefers-reduced-motion:reduce){.an-f>*,.an-arc .q{transition:none}}
`;

// „Le-|am dat” → [{pre, core, post, sep}]
function cuvinte(text) {
  const out = [];
  text.split(' ').forEach((bucata, bi, toate) => {
    const parti = bucata.split('|');
    parti.forEach((p, pi) => {
      const m = p.match(/^([„"(«—–-]*)(.*?)([,.;:!?”"»)…]*)$/u);
      const sep = pi < parti.length - 1 ? '' : (bi < toate.length - 1 ? ' ' : '');
      out.push({ pre: m[1], core: m[2], post: m[3], sep });
    });
  });
  return out;
}

// 'am dat' / 'mă#2' → [indici]
function gaseste(tok, ref) {
  let [fraza, a] = ref.split('#');
  const de = +(a || 1), w = fraza.split(' ');
  let gasit = 0;
  for (let i = 0; i + w.length <= tok.length; i++) {
    if (w.every((x, j) => tok[i + j].core === x) && ++gasit === de) return w.map((x, j) => i + j);
  }
  console.error('analiza.js: nu găsesc „' + ref + '”');
  return [];
}
const grupuri = (tok, r) => r == null ? [] : (Array.isArray(r) ? r : [r]).map(x => gaseste(tok, x));

export function analiza(lab, cfg) {
  const id = 'an' + (++nr);
  if (!document.getElementById('an-css')) {
    const st = document.createElement('style'); st.id = 'an-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const box = document.createElement('div');
  box.innerHTML = `
<div class="tabs"><button data-m="ex" aria-pressed="true">Explorează</button>${cfg.provocare ? '<button data-m="pr" aria-pressed="false">Provocare: analizează tu</button>' : ''}</div>
<div class="an-t"></div>
<p class="an-leg"><span style="background:#ffd166;color:#10131a">galben</span> = cuvântul analizat · <span style="border:2px solid var(--acc2)">chenar</span> = cuvântul de care depinde · săgeata poartă întrebarea</p>
<div class="out" aria-live="polite"></div>
<div class="an-c"></div>
${cfg.nota ? `<p style="font-size:14px;color:var(--mute);margin:8px 0 0">${cfg.nota}</p>` : ''}`;
  lab.appendChild(box);
  const zona = box.querySelector('.an-t'), out = box.querySelector('.out'), ctl = box.querySelector('.an-c');

  // construiește propozițiile unui set
  function construieste(lista) {
    zona.innerHTML = '';
    return lista.map((P, pi) => {
      const tok = cuvinte(P.text), d = document.createElement('div');
      d.className = 'an-s';
      d.innerHTML = `<svg class="an-arc" aria-hidden="true"><defs><marker id="${id}-m${pi}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--acc)"/></marker></defs><g></g></svg><p>` +
        tok.map((t, i) => `${t.pre}<button class="aw" data-i="${i}">${t.core}</button>${t.post}${t.sep}`).join('') + '</p>';
      zona.appendChild(d);
      const bt = [...d.querySelectorAll('button.aw')];
      const an = (P.analize || []).map(A => ({ ...A, W: grupuri(tok, A.w), C: grupuri(tok, A.cap), V: grupuri(tok, A.vezi) }));
      return { d, tok, bt, an, g: d.querySelector('svg g'), m: `${id}-m${pi}` };
    });
  }

  const text = (S, gr) => gr.map(ix => ix.map(i => S.tok[i].core).join(' ').replace(/- /g, '-')).join(' … ');
  let timere = [], deseneaza = null;
  const opreste = () => { timere.forEach(clearTimeout); timere = []; };
  const dupa = (ms, f) => { if (redus() || ms === 0) f(); else timere.push(setTimeout(f, ms)); };

  function ancora(S, ix) {
    const b0 = S.d.getBoundingClientRect(), r = ix.map(i => S.bt[i].getBoundingClientRect());
    const top = Math.min(...r.map(x => x.top));
    const rand = r.filter(x => Math.abs(x.top - top) < 6);
    return { x: (Math.min(...rand.map(x => x.left)) + Math.max(...rand.map(x => x.right))) / 2 - b0.left, y: top - b0.top - 2 };
  }

  // săgeată de la cap (c) spre cuvânt (w); dublu = vârf la ambele capete
  function arc(S, c, w, q, dublu, anim) {
    const a = ancora(S, c), b = ancora(S, w);
    const dist = Math.hypot(b.x - a.x, b.y - a.y), h = Math.max(24, Math.min(34, 14 + dist * 0.1));
    const sus = Math.min(a.y, b.y) - h;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', 'l');
    p.setAttribute('d', `M${a.x} ${a.y}C${a.x} ${sus},${b.x} ${sus},${b.x} ${b.y}`);
    S.g.appendChild(p);
    const L = p.getTotalLength(), mij = p.getPointAtLength(L / 2);
    const fin = () => { p.setAttribute('marker-end', `url(#${S.m})`); if (dublu) p.setAttribute('marker-start', `url(#${S.m})`); };
    if (anim && !redus()) {
      p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      p.getBoundingClientRect();
      p.style.transition = 'stroke-dashoffset .6s ease-out'; p.style.strokeDashoffset = 0;
      timere.push(setTimeout(() => { p.style.strokeDasharray = ''; fin(); }, 620));
    } else fin();
    if (q) {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'q');
      const r = document.createElementNS(NS, 'rect'), t = document.createElementNS(NS, 'text');
      t.textContent = q; g.append(r, t); S.g.appendChild(g);
      const lw = t.getComputedTextLength ? t.getComputedTextLength() : q.length * 7;
      let x = mij.x - lw / 2 - 6;
      x = Math.max(0, Math.min(x, S.d.clientWidth - lw - 12));
      r.setAttribute('x', x); r.setAttribute('y', mij.y - 17); r.setAttribute('width', lw + 12); r.setAttribute('height', 19); r.setAttribute('rx', 9);
      t.setAttribute('x', x + 6); t.setAttribute('y', mij.y - 3);
      dupa(anim ? 450 : 0, () => g.classList.add('on'));
    }
  }

  function sageti(S, A, anim) {
    S.g.innerHTML = '';
    if (!A.C.length) return;
    const ultimul = A.W[A.W.length - 1];
    A.C.forEach((c, ci) => A.W.forEach(w => arc(S, c, w, ci === 0 && w === ultimul ? A.q : '', A.tip === 'inter', anim)));
  }

  function marcheaza(S, A) {
    S.bt.forEach(b => b.classList.remove('dep', 'cap'));
    A.W.flat().forEach(i => S.bt[i].classList.add('dep'));
    A.C.concat(A.V).flat().forEach(i => S.bt[i].classList.add('cap'));
  }

  function primulPas(S, A) {
    if (A.pas) return A.pas;
    const w = text(S, A.W), c = text(S, A.C);
    if (!A.C.length) return `<b>${w}</b> nu depinde de alt cuvânt prin nicio întrebare.`;
    if (A.tip === 'inter') return `<b>${w}</b> și <b>${c}</b> se cer unul pe altul (interdependență): ${A.q ? `<i>${A.q}</i> → ` : ''}<b>${w}</b>.`;
    if (A.tip === 'ternar') return `<b>${w}</b> depinde și de verbul copulativ, și de subiect (relație ternară): <i>${A.q || ''}</i>`;
    return `De la <b>${c}</b> întrebi <i>${A.q}</i> → <b>${w}</b>.`;
  }

  function fisa(S, A, anim) {
    const dl = document.createElement('dl'); dl.className = 'an-f';
    out.innerHTML = `<div>${primulPas(S, A)}</div>`;
    out.appendChild(dl);
    let t = anim ? 700 : 0;
    (A.fisa || []).forEach(([k, v]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k; dd.innerHTML = v; if (k === 'Funcția') dd.className = 'fn';
      dl.append(dt, dd);
      dupa(t, () => { dt.classList.add('on'); dd.classList.add('on'); });
      if (anim) t += 550;
    });
    if (A.nota) {
      const n = document.createElement('p'); n.style.cssText = 'margin:8px 0 0;font-size:14px;opacity:0;transition:opacity .35s';
      n.innerHTML = A.nota; out.appendChild(n);
      dupa(t, () => n.style.opacity = 1);
    }
  }

  // ---------- Explorează ----------
  let mod = 'ex', SET = [];
  function explorează() {
    mod = 'ex'; opreste(); deseneaza = null; ctl.innerHTML = '';
    SET = construieste(cfg.propozitii);
    SET.forEach(S => {
      S.an.forEach(A => A.W.flat().forEach(i => S.bt[i].classList.add('tinta')));
      S.bt.forEach((b, i) => b.addEventListener('click', () => {
        const A = S.an.find(A => A.W.flat().includes(i));
        if (!A) { out.innerHTML = 'Cuvântul acesta nu e de analizat aici. Atinge un cuvânt încadrat cu linie întreruptă.'; return; }
        opreste(); SET.forEach(X => { X.g.innerHTML = ''; X.bt.forEach(x => x.classList.remove('dep', 'cap')); });
        marcheaza(S, A);
        fisa(S, A, true);
        dupa(300, () => sageti(S, A, true));
        deseneaza = () => sageti(S, A, false);
      }));
    });
    out.innerHTML = 'Atinge un cuvânt încadrat cu linie întreruptă: vezi de cine depinde, ce întrebare pui și fișa lui de analiză, pas cu pas.';
  }

  // ---------- Provocare ----------
  function provocare() {
    mod = 'pr'; opreste(); deseneaza = null;
    SET = construieste(cfg.provocare);
    const lista = [];
    SET.forEach(S => S.an.forEach(A => lista.push({ S, A })));
    let k = 0, scor = 0, gresit = false, etapa = 'cap';
    const functia = A => ((A.fisa || []).find(x => x[0] === 'Funcția') || [])[1];

    function arata() {
      if (k >= lista.length) {
        ctl.innerHTML = '';
        out.innerHTML = `<b>Gata: ${scor} din ${lista.length} analize fără nicio greșeală.</b> Apasă din nou „Provocare” ca să reiei.`;
        return;
      }
      const { S, A } = lista[k];
      SET.forEach(X => { X.g.innerHTML = ''; X.bt.forEach(b => b.classList.remove('dep', 'cap')); });
      A.W.flat().forEach(i => S.bt[i].classList.add('dep'));
      S.bt[A.W[0][0]].scrollIntoView({ block: 'nearest' });
      gresit = false; deseneaza = null;
      if (A.C.length) { etapa = 'cap'; ctl.innerHTML = ''; out.innerHTML = `${k + 1}/${lista.length}. Cuvântul galben: <b>${text(S, A.W)}</b>. <b>Pasul 1:</b> atinge cuvântul de care depinde.`; }
      else alegeFunctia(`${k + 1}/${lista.length}. Cuvântul galben: <b>${text(S, A.W)}</b>. Depinde de vreun cuvânt? `);
    }
    function alegeFunctia(pre) {
      const { S, A } = lista[k];
      etapa = 'fn';
      out.innerHTML = (pre || '') + '<b>Pasul 2:</b> ce funcție sintactică are?';
      ctl.innerHTML = cfg.functii.map(f => `<button>${f}</button>`).join('');
      ctl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        if (etapa !== 'fn') return;
        if (b.textContent === functia(A)) {
          etapa = 'gata'; if (!gresit) scor++;
          A.W.flat().forEach(i => S.bt[i].classList.add('ok'));
          ctl.innerHTML = '<button data-urm>Următorul →</button>';
          fisa(S, A, true);
          out.firstChild.insertAdjacentHTML('afterbegin', '<span style="color:var(--good)">✔ Corect.</span> ');
          ctl.querySelector('[data-urm]').addEventListener('click', () => { opreste(); k++; arata(); });
        } else {
          gresit = true;
          out.innerHTML = `<span style="color:var(--bad)">✘ Nu încă.</span> <b>${text(S, A.W)}</b> nu este „${b.textContent}”. ${A.C.length ? `Pune întrebarea de la <b>${text(S, A.C)}</b>.` : ''} Mai încearcă.`;
        }
      }));
    }
    SET.forEach(S => S.bt.forEach((b, i) => b.addEventListener('click', () => {
      if (etapa !== 'cap' || k >= lista.length || lista[k].S !== S) return;
      const { A } = lista[k];
      if (A.W.flat().includes(i)) { out.innerHTML = 'Acesta e chiar cuvântul analizat (galben). Atinge cuvântul <b>de care depinde</b>.'; return; }
      if (A.C.flat().includes(i)) {
        A.C.concat(A.V).flat().forEach(j => S.bt[j].classList.add('cap'));
        sageti(S, A, true); deseneaza = () => sageti(S, A, false);
        alegeFunctia(`<span style="color:var(--good)">✔ Da.</span> ${primulPas(S, A)}<br>`);
      } else {
        gresit = true;
        out.innerHTML = `<span style="color:var(--bad)">✘ Nu de <b>${S.tok[i].core}</b> depinde.</span> Caută verbul (sau substantivul) de la care pui întrebarea la care răspunde <b>${text(S, A.W)}</b>.`;
      }
    })));
    arata();
  }

  box.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => {
    box.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x === b));
    b.dataset.m === 'pr' ? provocare() : explorează();
  }));
  if ('ResizeObserver' in window) {
    let w0 = 0;
    new ResizeObserver(() => { const w = zona.clientWidth; if (w !== w0) { w0 = w; if (deseneaza) deseneaza(); } }).observe(zona);
  }
  explorează();
}
