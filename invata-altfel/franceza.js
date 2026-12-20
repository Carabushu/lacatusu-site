// Ajutorul comun pentru lecțiile de limba franceză (Învață altfel).
// 1. Pronunția: orice text în italic (*une robe*) din lecție și orice element cu clasa „fr” se poate
//    atinge ca să-l auzi în franceză. Vocea e cea a dispozitivului (Web Speech API): gratuit, fără server.
//    Dacă dispozitivul nu are voce franceză, textul rămâne doar de citit.
// 2. Ajutoare pentru laboratoare (script clasic, nu modul):
//
//   <script src="../franceza.js"></script>
//   <script>{
//     const lab = document.getElementById('lab-x');
//     FR.spune('une robe');                         // citește cu voce tare
//     FR.moduri(lab, {ex: () => {...}, joc: () => {...}});   // butoanele .tabs [data-m] (Explorează / Provocare)
//     FR.galerie(cutie, iteme, {laAtingere(it){...}}); // grilă de desene atingibile: {fr, ro, g:'m'|'f'|'pl', svg, nota}
//     FR.gaseste(cutie, iteme, out);                // provocare: „Atinge: une jupe” (se și aude)
//     FR.provocare(cutie, intrebari, {amesteca:true});   // întrebări cu variante: {q, o:[...], a, e, spune}
//   }</script>
//
// Butoanele au minimum 44 px; totul merge și fără voce.
if (!window.FR) {
const FR = window.FR = {};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
FR.esc = esc;
FR.amesteca = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const areVoce = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
FR.areVoce = areVoce;
let voce = null;
const alegeVoce = () => {
  const v = speechSynthesis.getVoices();
  voce = v.find(x => /^fr[-_]FR/i.test(x.lang) && /google|natural|premium|enhanced/i.test(x.name)) || v.find(x => /^fr[-_]FR/i.test(x.lang)) || v.find(x => /^fr/i.test(x.lang)) || null;
};
if (areVoce) { alegeVoce(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', alegeVoce); }
FR.spune = (text, rata) => {
  if (!areVoce || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[«»*_]/g, '').replace(/\s*\/\s*/g, ', '));
    u.lang = 'fr-FR'; if (voce) u.voice = voce; u.rate = rata || 0.9;
    speechSynthesis.speak(u);
  } catch (e) {}
};

const CSS = `
em.say,dt.say,.fr.say{cursor:pointer;font-style:italic;text-decoration:underline dotted var(--acc);text-underline-offset:3px;border-radius:3px}
em.say:hover,dt.say:hover,.fr.say:hover,em.say:focus,dt.say:focus,.fr.say:focus{background:color-mix(in srgb,var(--acc) 14%,transparent);outline:none}
em.say::after,dt.say::after,.fr.say::after{content:" 🔊";font-size:.72em;font-style:normal;opacity:.75}
.lab .fr-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin:0 0 10px}
.lab .fr-gal button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;min-height:96px;line-height:1.2;font-size:14px}
.lab .fr-gal button svg{width:58px;height:58px}
.lab .fr-gal button.ok{border:2px solid var(--good)}
.lab .fr-gal button.no{border:2px solid var(--bad)}
.lab .fr-gal button.sel{border:2px solid var(--acc);background:color-mix(in srgb,var(--acc) 10%,var(--bg))}
.lab .fr-gal.ascuns span{visibility:hidden}
.lab .fr-q{font-size:18px;margin:4px 0 10px}
.lab .fr-q svg,.lab .fr-mic svg{width:70px;height:70px;display:inline-block;vertical-align:middle}
.lab .fr-o{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:0 0 10px}
.lab .fr-o button.ok{background:var(--good);border-color:var(--good);color:#fff}
.lab .fr-o button.no{border:2px solid var(--bad)}
.lab .fr-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.lab .fr-sc{font-size:14px;color:var(--mute)}
.lab .gm{display:inline-block;font:600 12px/1 system-ui,sans-serif;padding:3px 6px;border-radius:10px;color:#fff;vertical-align:middle}
.lab .gm.m{background:#0b4f8a}.lab .gm.f{background:#a4134d}.lab .gm.pl{background:#555c6b}
.fr-nota{font-size:14px;color:var(--mute);margin:8px 0 0}`;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

const fac = el => {
  if (el.classList.contains('say') || el.closest('#quiz, .mini, .opts, button, a, .tpaper, summary')) return;
  el.classList.add('say'); el.tabIndex = 0; el.setAttribute('role', 'button');
  el.title = 'Atinge ca să auzi în franceză';
  const go = () => FR.spune(el.dataset.fr || el.textContent);
  el.addEventListener('click', go);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
};
FR.activeaza = (root = document) => { if (areVoce) root.querySelectorAll('article.txt em, .hero em, aside em, dl.gl dt, .fr').forEach(fac); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => FR.activeaza()); else setTimeout(() => FR.activeaza(), 0);

FR.gen = g => `<span class="gm ${g}">${{m: 'masculin', f: 'feminin', pl: 'plural'}[g] || g}</span>`;

FR.moduri = (lab, fns) => {
  const bs = [...lab.querySelectorAll('.tabs [data-m]')];
  const pune = (m, init) => { bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); lab.querySelectorAll('[data-mod]').forEach(d => d.hidden = d.dataset.mod !== m); fns[m] && fns[m](!!init); };
  bs.forEach(b => b.addEventListener('click', () => pune(b.dataset.m)));
  pune(bs.length ? bs[0].dataset.m : 'ex', true);
  return pune;
};

FR.galerie = (cutie, iteme, opt = {}) => {
  cutie.classList.add('fr-gal');
  cutie.innerHTML = iteme.map((it, k) => `<button data-k="${k}" aria-label="${esc(it.fr)}"><svg viewBox="0 0 100 100" aria-hidden="true">${it.svg}</svg><span>${esc(it.fr)}</span></button>`).join('');
  const bs = [...cutie.children];
  bs.forEach((b, k) => b.addEventListener('click', () => opt.laAtingere && opt.laAtingere(iteme[k], b, k)));
  return bs;
};

FR.gaseste = (cutie, iteme, out, opt = {}) => {
  // provocare pe o galerie: se cere un cuvânt, elevul atinge desenul
  const ord = FR.amesteca(iteme.map((x, k) => k)).slice(0, opt.n || Math.min(10, iteme.length));
  let i = 0, scor = 0, gresit = false;
  cutie.classList.add('ascuns');
  const bs = FR.galerie(cutie, iteme, {laAtingere(it, b, k) {
    if (i >= ord.length) return;
    const t = iteme[ord[i]];
    if (k === ord[i]) {
      if (!gresit) scor++; gresit = false; b.classList.add('ok'); FR.spune(t.fr); i++;
      out.innerHTML = `<span style="color:var(--good)">✔ Corect:</span> <b>${esc(t.fr)}</b> = ${esc(t.ro)}.` + (i < ord.length ? `<br>Acum atinge: <b class="fr">${esc(iteme[ord[i]].fr)}</b> <button class="rep">🔊 Ascultă</button>` : `<br><b>Gata: ${scor} din ${ord.length} din prima încercare.</b> <button class="rep2">Încă o dată</button>`);
      leaga();
    } else {
      gresit = true; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 700);
      out.innerHTML = `<span style="color:var(--bad)">✘ Acesta e <b>${esc(it.fr)}</b> (${esc(it.ro)}).</span> Caută: <b>${esc(t.fr)}</b> <button class="rep">🔊 Ascultă</button>`; leaga();
    }
  }});
  const leaga = () => {
    const r = out.querySelector('.rep'); if (r) r.onclick = () => FR.spune(iteme[ord[i]].fr);
    const r2 = out.querySelector('.rep2'); if (r2) r2.onclick = () => FR.gaseste(cutie, iteme, out, opt);
  };
  out.innerHTML = `Ascultă și atinge desenul potrivit (numele sunt ascunse): <b>${esc(iteme[ord[0]].fr)}</b> <button class="rep">🔊 Ascultă</button>`;
  leaga(); FR.spune(iteme[ord[0]].fr);
  return bs;
};

FR.provocare = (cutie, intrebari, opt = {}) => {
  const lista = opt.amesteca === false ? intrebari.slice() : FR.amesteca(intrebari);
  const n = Math.min(opt.n || lista.length, lista.length);
  let i = 0, scor = 0, gresit = false;
  const arata = () => {
    if (i >= n) {
      cutie.innerHTML = `<p class="fr-q"><b>Gata: ${scor} din ${n} din prima încercare.</b> ${scor === n ? 'Excelent!' : scor >= n * 0.7 ? 'Foarte bine!' : 'Mai încearcă o dată: întrebările vin în altă ordine.'}</p><div class="fr-bar"><button class="din-nou">Încă o dată</button></div>`;
      cutie.querySelector('.din-nou').onclick = () => FR.provocare(cutie, intrebari, opt); return;
    }
    const q = lista[i], ord = opt.fixe || q.fix ? q.o.map((x, k) => k) : FR.amesteca(q.o.map((x, k) => k));
    cutie.innerHTML = `<p class="fr-sc">Întrebarea ${i + 1} din ${n} · corecte din prima: ${scor}</p><p class="fr-q">${q.q}${q.spune ? ' <button class="asc" aria-label="Ascultă">🔊</button>' : ''}</p><div class="fr-o">${ord.map(k => `<button data-k="${k}">${esc(q.o[k])}</button>`).join('')}</div><div class="out" aria-live="polite">Alege răspunsul.</div>`;
    const out = cutie.querySelector('.out'), asc = cutie.querySelector('.asc');
    if (asc) asc.onclick = () => FR.spune(q.spune);
    cutie.querySelectorAll('.fr-o button').forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (k === q.a) {
        if (!gresit) scor++; gresit = false; b.classList.add('ok');
        cutie.querySelectorAll('.fr-o button').forEach(x => x.disabled = true);
        if (q.dupa) FR.spune(q.dupa);
        out.innerHTML = `<span style="color:var(--good)">✔ Corect.</span> ${q.e || ''}<div class="fr-bar"><button class="urm">${i + 1 < n ? 'Următoarea →' : 'Vezi scorul'}</button></div>`;
        out.querySelector('.urm').onclick = () => { i++; arata(); };
      } else {
        gresit = true; b.classList.add('no'); b.disabled = true;
        out.innerHTML = `<span style="color:var(--bad)">✘ Nu încă.</span> ${q.indiciu || 'Mai încearcă.'}`;
      }
    });
  };
  arata();
};
}

// Desenele comune (viewBox 0 0 100 100), folosite în laboratoarele despre haine și accesorii.
if (!window.FR.desene) window.FR.desene = {
  robe: '<path d="M40 8h20v14l-3 8 21 62H22l21-62-3-8z" fill="#e05297"/><path d="M40 30h20" stroke="#a3326a" stroke-width="4"/>',
  jupe: '<rect x="30" y="18" width="40" height="8" fill="#2a4f9e"/><path d="M30 26h40l16 58H14z" fill="#3b6fd8"/><path d="M42 26l-8 58M58 26l8 58M50 26v58" stroke="#2a4f9e" stroke-width="2"/>',
  pantalon: '<path d="M28 8h44l6 86H56L50 36 44 94H22z" fill="#8a6d4b"/><rect x="28" y="8" width="44" height="7" fill="#6b5235"/>',
  jean: '<path d="M28 8h44l6 86H56L50 36 44 94H22z" fill="#2f5fa7"/><rect x="28" y="8" width="44" height="7" fill="#1f467f"/><path d="M50 15v20M34 18q6 8 12 2M66 18q-6 8-12 2" stroke="#9cc3ff" stroke-width="2" fill="none"/>',
  short: '<path d="M22 22h56l6 46H56l-6-22-6 22H16z" fill="#e0a030"/><rect x="22" y="22" width="56" height="7" fill="#b07a17"/>',
  tshirt: '<path d="M34 14l-22 12 8 16 10-5v50h40V37l10 5 8-16-22-12c-2 6-8 10-16 10s-14-4-16-10z" fill="#2fa36b"/>',
  chemise: '<path d="M34 12L14 22 8 80h12l6-44v58h48V36l6 44h12l-6-58-20-10-16 10z" fill="#9cc7ee"/><path d="M34 12l16 12 16-12-4 14-12-4-12 4z" fill="#fff" stroke="#6a9cc8"/><g fill="#456"><circle cx="50" cy="38" r="2.5"/><circle cx="50" cy="52" r="2.5"/><circle cx="50" cy="66" r="2.5"/><circle cx="50" cy="80" r="2.5"/></g>',
  pull: '<path d="M36 12L14 22 6 84h14l8-46v52h44V38l8 46h14l-8-62-22-10c-2 6-7 9-14 9s-12-3-14-9z" fill="#c0392b"/><rect x="28" y="84" width="44" height="6" fill="#922b21"/><rect x="6" y="80" width="14" height="6" fill="#922b21"/><rect x="80" y="80" width="14" height="6" fill="#922b21"/>',
  gilet: '<path d="M36 12L14 22 6 84h14l8-46v52h44V38l8 46h14l-8-62-22-10-14 30z" fill="#4c9a6a"/><path d="M50 42v48" stroke="#2e6b45" stroke-width="3"/><g fill="#f4e6c8"><circle cx="45" cy="52" r="2.5"/><circle cx="45" cy="66" r="2.5"/><circle cx="45" cy="80" r="2.5"/></g>',
  veste: '<path d="M34 10L12 20 6 86h14l8-48v54h44V38l8 48h14l-6-66-22-10-16 40z" fill="#2c3e6b"/><path d="M34 10l16 40-10-8-12-24zM66 10L50 50l10-8 12-24z" fill="#3f5591"/><circle cx="50" cy="62" r="3" fill="#c9a227"/><circle cx="50" cy="76" r="3" fill="#c9a227"/>',
  blouson: '<path d="M34 12L12 22 6 76h14l8-36v40h44V40l8 36h14l-6-54-22-10c-2 6-8 9-16 9s-14-3-16-9z" fill="#6d4c41"/><rect x="28" y="74" width="44" height="8" fill="#4e342e"/><path d="M50 22v52" stroke="#c9c9c9" stroke-width="2.5"/>',
  manteau: '<path d="M34 8L14 18 8 70h12l6-30v58h48V40l6 30h12l-6-52-20-10-16 26z" fill="#b5874f"/><path d="M50 34v64" stroke="#8a6233" stroke-width="2"/><g fill="#5a3d1c"><circle cx="44" cy="46" r="3"/><circle cx="44" cy="62" r="3"/><circle cx="44" cy="78" r="3"/></g><rect x="26" y="56" width="48" height="5" fill="#8a6233"/>',
  anorak: '<path d="M32 26L12 34 6 84h14l8-38v46h44V46l8 38h14l-6-50-20-8z" fill="#ef7d22"/><path d="M32 30q0-24 18-24t18 24q-8-6-18-6t-18 6z" fill="#c75f0e"/><path d="M50 28v64" stroke="#7a3a06" stroke-width="2.5"/>',
  debardeur: '<path d="M36 8h7q7 14 14 0h7l2 18 8 6v62H26V32l8-6z" fill="#f2c94c"/>',
  maillot: '<path d="M34 8h6l10 20 10-20h6l-2 30 8 40-14 10H40L26 78l8-40z" fill="#1aa3b5"/>',
  salopette: '<path d="M30 8h6v18h28V8h6v20l6 66H56l-6-40-6 40H24l6-66z" fill="#4a78c2"/><rect x="36" y="26" width="28" height="16" fill="#5d8bd6"/><circle cx="33" cy="12" r="2.5" fill="#ffd166"/><circle cx="67" cy="12" r="2.5" fill="#ffd166"/>',
  jogging: '<path d="M28 8h44l6 86H56L50 36 44 94H22z" fill="#7d8796"/><path d="M28 16l-4 76M72 16l4 76" stroke="#cfd8e3" stroke-width="3"/><rect x="28" y="8" width="44" height="7" fill="#5b6472"/>',
  costume: '<path d="M34 10L12 20 6 86h14l8-48v54h44V38l8 48h14l-6-66-22-10-16 40z" fill="#263238"/><path d="M42 10h16l-8 40z" fill="#fff"/><path d="M48 16h4l3 24-5 8-5-8z" fill="#c0392b"/>',
  pyjama: '<path d="M34 10L14 20 8 60h12l6-26v30h48V34l6 26h12l-6-40-20-10c-2 5-8 8-16 8s-14-3-16-8z" fill="#a9c6f5"/><path d="M28 66h44l4 28H56l-6-18-6 18H24z" fill="#7fa6e8"/><g fill="#fff"><circle cx="40" cy="34" r="3"/><circle cx="60" cy="46" r="3"/><circle cx="38" cy="54" r="3"/><circle cx="62" cy="26" r="3"/></g>',
  chapeau: '<ellipse cx="50" cy="66" rx="44" ry="12" fill="#7b5e3b"/><path d="M28 64V38q0-14 22-14t22 14v26z" fill="#8d6e48"/><rect x="28" y="52" width="44" height="7" fill="#c0392b"/>',
  bonnet: '<path d="M20 70q0-44 30-44t30 44z" fill="#8e44ad"/><rect x="18" y="66" width="64" height="14" rx="4" fill="#6c3483"/><circle cx="50" cy="22" r="9" fill="#f1c40f"/>',
  casquette: '<path d="M22 62q0-36 28-36t28 36z" fill="#d35400"/><path d="M68 60q24 0 28 8-14 4-30 2z" fill="#a04000"/><circle cx="50" cy="27" r="3" fill="#a04000"/>',
  lunettes: '<circle cx="30" cy="52" r="16" fill="#cfe8ff" stroke="#222" stroke-width="4"/><circle cx="70" cy="52" r="16" fill="#cfe8ff" stroke="#222" stroke-width="4"/><path d="M46 50q4-5 8 0M14 50L4 42M86 50l10-8" stroke="#222" stroke-width="4" fill="none"/>',
  echarpe: '<path d="M26 24q24 14 48 0l2 14q-26 16-52 0z" fill="#c0392b"/><path d="M58 36l6 52h-14l-4-46z" fill="#e74c3c"/><path d="M50 88h14M51 92h14" stroke="#922b21" stroke-width="2"/>',
  foulard: '<path d="M14 26h72L50 84z" fill="#f39c12"/><path d="M30 34h40L50 66z" fill="#e67e22"/><circle cx="50" cy="44" r="5" fill="#fff"/>',
  gants: '<path d="M22 90V54l-8-12 6-4 8 8V22q0-4 4-4t4 4v20-28q0-4 4-4t4 4v28-24q0-4 4-4t4 4v26-18q0-4 4-4t4 4v42l-6 16z" fill="#16a085"/><rect x="22" y="82" width="36" height="10" fill="#117a65"/>',
  ceinture: '<rect x="4" y="42" width="92" height="16" rx="3" fill="#5d4037"/><rect x="38" y="36" width="24" height="28" rx="3" fill="none" stroke="#c9a227" stroke-width="5"/><path d="M50 42v16" stroke="#c9a227" stroke-width="4"/>',
  sac: '<path d="M30 40q0-24 20-24t20 24" stroke="#6d2f1e" stroke-width="5" fill="none"/><path d="M16 40h68l-6 48H22z" fill="#a0522d"/><rect x="44" y="48" width="12" height="8" rx="2" fill="#c9a227"/>',
  sacados: '<rect x="22" y="22" width="56" height="70" rx="14" fill="#2e86c1"/><path d="M36 22q0-12 14-12t14 12" stroke="#1b4f72" stroke-width="5" fill="none"/><rect x="32" y="56" width="36" height="24" rx="6" fill="#1b4f72"/>',
  montre: '<rect x="40" y="6" width="20" height="88" rx="5" fill="#34495e"/><circle cx="50" cy="50" r="20" fill="#ecf0f1" stroke="#7f8c8d" stroke-width="5"/><path d="M50 50V38M50 50l9 5" stroke="#222" stroke-width="3" stroke-linecap="round"/>',
  bracelet: '<ellipse cx="50" cy="54" rx="34" ry="22" fill="none" stroke="#d4ac0d" stroke-width="8"/><g fill="#e74c3c"><circle cx="16" cy="54" r="5"/><circle cx="84" cy="54" r="5"/><circle cx="50" cy="76" r="5"/></g>',
  collier: '<path d="M18 18q32 74 64 0" fill="none" stroke="#bbb" stroke-width="3"/><g fill="#f5f5f5" stroke="#999"><circle cx="24" cy="34" r="5"/><circle cx="32" cy="48" r="5"/><circle cx="42" cy="58" r="5"/><circle cx="58" cy="58" r="5"/><circle cx="68" cy="48" r="5"/><circle cx="76" cy="34" r="5"/></g><path d="M50 60l-8 12 8 14 8-14z" fill="#3498db"/>',
  bague: '<circle cx="50" cy="62" r="24" fill="none" stroke="#d4ac0d" stroke-width="8"/><path d="M38 34l12-18 12 18-12 8z" fill="#5dade2" stroke="#2e86c1" stroke-width="2"/>',
  boucles: '<g fill="none" stroke="#d4ac0d" stroke-width="4"><path d="M28 14v16"/><path d="M72 14v16"/></g><path d="M28 30q-12 20 0 40 12-20 0-40z" fill="#af7ac5"/><path d="M72 30q-12 20 0 40 12-20 0-40z" fill="#af7ac5"/>',
  cravate: '<path d="M42 6h16l-3 12H45z" fill="#922b21"/><path d="M45 18h10l10 60-15 16-15-16z" fill="#c0392b"/><path d="M47 34l12 10M44 54l16 12" stroke="#f5b7b1" stroke-width="3"/>',
  souliers: '<path d="M8 62q10-4 22-4l14-10q10 0 16 10l30 6q6 2 6 10v6H8z" fill="#3e2723"/><rect x="8" y="78" width="88" height="6" fill="#1b0f0b"/>',
  bottes: '<path d="M30 8h28v54l30 12q6 4 6 12v6H22V62z" fill="#6d4c41"/><rect x="22" y="88" width="72" height="6" fill="#3e2723"/>',
  baskets: '<path d="M8 66q4-18 20-20l12 2q10 10 22 12l26 6q8 2 8 10v4H8z" fill="#ecf0f1" stroke="#555" stroke-width="2"/><rect x="8" y="78" width="88" height="8" rx="2" fill="#e74c3c"/><path d="M34 52l10 6M30 58l10 6" stroke="#555" stroke-width="2.5"/>',
  sandales: '<path d="M8 76q6-8 30-8h44q10 0 12 8z" fill="#c68642"/><rect x="8" y="76" width="86" height="7" rx="3" fill="#8d5a2b"/><path d="M40 68q8-24 22-24M58 68q-2-16 6-24M70 68q6-12 0-20" stroke="#8d5a2b" stroke-width="5" fill="none"/>',
  chaussettes: '<path d="M30 8h22v50l24 14q8 6 2 16t-18 2L30 72z" fill="#9b59b6"/><rect x="30" y="8" width="22" height="10" fill="#6c3483"/><path d="M30 30h22M30 42h22" stroke="#fff" stroke-width="4"/>',
  ballerines: '<path d="M8 72q4-12 24-14h40q20 2 22 14v6H8z" fill="#e74c3c"/><path d="M30 60q20 8 40 0" stroke="#922b21" stroke-width="3" fill="none"/><circle cx="50" cy="64" r="4" fill="#fff"/>',
};

// Desenele de tehnologie și emoticoanele (viewBox 0 0 100 100), folosite în unitatea 5 „Accro à mon portable”.
if (!window.FR.tech) window.FR.tech = {
"ecran": "<rect x=\"8\" y=\"12\" width=\"84\" height=\"56\" rx=\"5\" fill=\"#2c3e50\"/><rect x=\"14\" y=\"18\" width=\"72\" height=\"44\" fill=\"#5dade2\"/><path d=\"M14 52l18-16 14 12 12-10 28 20v4H14z\" fill=\"#27ae60\"/><circle cx=\"70\" cy=\"28\" r=\"5\" fill=\"#f4d03f\"/><rect x=\"44\" y=\"68\" width=\"12\" height=\"12\" fill=\"#7f8c8d\"/><rect x=\"30\" y=\"80\" width=\"40\" height=\"6\" rx=\"3\" fill=\"#566573\"/>",
"clavier": "<rect x=\"4\" y=\"30\" width=\"92\" height=\"40\" rx=\"6\" fill=\"#566573\"/><g fill=\"#ecf0f1\"><rect x=\"10\" y=\"36\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"23\" y=\"36\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"36\" y=\"36\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"49\" y=\"36\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"62\" y=\"36\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"75\" y=\"36\" width=\"15\" height=\"8\" rx=\"1.5\"/><rect x=\"14\" y=\"47\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"27\" y=\"47\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"40\" y=\"47\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"53\" y=\"47\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"66\" y=\"47\" width=\"10\" height=\"8\" rx=\"1.5\"/><rect x=\"79\" y=\"47\" width=\"11\" height=\"8\" rx=\"1.5\"/><rect x=\"24\" y=\"58\" width=\"52\" height=\"7\" rx=\"1.5\"/></g>",
"souris": "<path d=\"M50 8v18\" stroke=\"#7f8c8d\" stroke-width=\"3\" fill=\"none\"/><rect x=\"28\" y=\"24\" width=\"44\" height=\"66\" rx=\"22\" fill=\"#d5d8dc\" stroke=\"#566573\" stroke-width=\"3\"/><path d=\"M50 24v24M28 48h44\" stroke=\"#566573\" stroke-width=\"3\"/><rect x=\"46\" y=\"32\" width=\"8\" height=\"12\" rx=\"4\" fill=\"#566573\"/>",
"webcam": "<circle cx=\"50\" cy=\"42\" r=\"30\" fill=\"#34495e\"/><circle cx=\"50\" cy=\"42\" r=\"17\" fill=\"#1b2631\"/><circle cx=\"50\" cy=\"42\" r=\"9\" fill=\"#2e86c1\"/><circle cx=\"46\" cy=\"38\" r=\"3\" fill=\"#fff\"/><circle cx=\"72\" cy=\"22\" r=\"3\" fill=\"#e74c3c\"/><path d=\"M40 72h20l8 16H32z\" fill=\"#566573\"/>",
"imprimante": "<rect x=\"26\" y=\"8\" width=\"48\" height=\"26\" fill=\"#fff\" stroke=\"#999\" stroke-width=\"2\"/><rect x=\"8\" y=\"30\" width=\"84\" height=\"38\" rx=\"6\" fill=\"#7f8c8d\"/><circle cx=\"80\" cy=\"40\" r=\"3.5\" fill=\"#2ecc71\"/><rect x=\"24\" y=\"58\" width=\"52\" height=\"34\" fill=\"#fff\" stroke=\"#999\" stroke-width=\"2\"/><path d=\"M32 68h36M32 76h36M32 84h24\" stroke=\"#5dade2\" stroke-width=\"3\"/>",
"cle": "<rect x=\"18\" y=\"30\" width=\"54\" height=\"40\" rx=\"6\" fill=\"#2e86c1\"/><rect x=\"72\" y=\"38\" width=\"20\" height=\"24\" fill=\"#bdc3c7\" stroke=\"#7f8c8d\" stroke-width=\"2\"/><rect x=\"78\" y=\"44\" width=\"5\" height=\"5\" fill=\"#555\"/><rect x=\"78\" y=\"52\" width=\"5\" height=\"5\" fill=\"#555\"/><rect x=\"26\" y=\"42\" width=\"28\" height=\"16\" rx=\"3\" fill=\"#5dade2\"/>",
"ordinateur": "<rect x=\"16\" y=\"16\" width=\"68\" height=\"46\" rx=\"4\" fill=\"#2c3e50\"/><rect x=\"21\" y=\"21\" width=\"58\" height=\"36\" fill=\"#85c1e9\"/><path d=\"M6 66h88l-6 14H12z\" fill=\"#aab7b8\"/><rect x=\"40\" y=\"68\" width=\"20\" height=\"4\" rx=\"2\" fill=\"#7f8c8d\"/>",
"manette": "<path d=\"M22 34h56q16 0 18 26 2 22-12 22-8 0-14-12H30q-6 12-14 12-14 0-12-22 2-26 18-26z\" fill=\"#5b2c6f\"/><path d=\"M26 48h14M33 41v14\" stroke=\"#fff\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"66\" cy=\"44\" r=\"4\" fill=\"#f4d03f\"/><circle cx=\"74\" cy=\"52\" r=\"4\" fill=\"#e74c3c\"/><circle cx=\"58\" cy=\"52\" r=\"4\" fill=\"#2ecc71\"/><circle cx=\"66\" cy=\"60\" r=\"4\" fill=\"#3498db\"/>",
"touches": "<g fill=\"#ecf0f1\" stroke=\"#566573\" stroke-width=\"3\"><rect x=\"8\" y=\"22\" width=\"26\" height=\"26\" rx=\"4\"/><rect x=\"38\" y=\"22\" width=\"26\" height=\"26\" rx=\"4\"/><rect x=\"68\" y=\"22\" width=\"26\" height=\"26\" rx=\"4\"/><rect x=\"8\" y=\"54\" width=\"56\" height=\"26\" rx=\"4\"/><rect x=\"68\" y=\"54\" width=\"26\" height=\"26\" rx=\"4\"/></g><g font-family=\"sans-serif\" font-size=\"21\" font-weight=\"700\" fill=\"#2c3e50\" text-anchor=\"middle\"><text x=\"21\" y=\"43\">A</text><text x=\"51\" y=\"43\">Z</text><text x=\"81\" y=\"43\">E</text><text x=\"81\" y=\"75\">↵</text></g>",
"portable": "<rect x=\"28\" y=\"6\" width=\"44\" height=\"88\" rx=\"8\" fill=\"#1c2833\"/><rect x=\"32\" y=\"14\" width=\"36\" height=\"66\" rx=\"2\" fill=\"#a9cce3\"/><g fill=\"#fff\"><rect x=\"36\" y=\"20\" width=\"12\" height=\"12\" rx=\"3\"/><rect x=\"52\" y=\"20\" width=\"12\" height=\"12\" rx=\"3\"/><rect x=\"36\" y=\"36\" width=\"12\" height=\"12\" rx=\"3\"/><rect x=\"52\" y=\"36\" width=\"12\" height=\"12\" rx=\"3\"/></g><circle cx=\"50\" cy=\"87\" r=\"3.5\" fill=\"#566573\"/>",
"tablette": "<rect x=\"10\" y=\"14\" width=\"80\" height=\"72\" rx=\"8\" fill=\"#1c2833\"/><rect x=\"16\" y=\"20\" width=\"68\" height=\"60\" rx=\"2\" fill=\"#f5cba7\"/><circle cx=\"50\" cy=\"50\" r=\"14\" fill=\"#e67e22\"/><path d=\"M46 43v14l12-7z\" fill=\"#fff\"/>",
"appel": "<circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"#27ae60\"/><path d=\"M34 28q-6 2-6 10 2 18 16 32t32 16q8 0 10-6l-2-8-12-4-6 6q-12-6-18-18l6-6-4-12z\" fill=\"#fff\"/>",
"raccrocher": "<circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"#e74c3c\"/><path d=\"M18 54q0-14 32-14t32 14l-2 8-12-2-2-8q-16-4-32 0l-2 8-12 2z\" fill=\"#fff\"/>",
"texto": "<path d=\"M10 16h80q6 0 6 6v42q0 6-6 6H38l-18 16v-16H10q-6 0-6-6V22q0-6 6-6z\" fill=\"#3498db\"/><g fill=\"#fff\"><circle cx=\"30\" cy=\"43\" r=\"6\"/><circle cx=\"50\" cy=\"43\" r=\"6\"/><circle cx=\"70\" cy=\"43\" r=\"6\"/></g>",
"batterie": "<rect x=\"10\" y=\"30\" width=\"72\" height=\"40\" rx=\"6\" fill=\"none\" stroke=\"#2c3e50\" stroke-width=\"6\"/><rect x=\"82\" y=\"42\" width=\"8\" height=\"16\" rx=\"2\" fill=\"#2c3e50\"/><rect x=\"18\" y=\"38\" width=\"16\" height=\"24\" fill=\"#e74c3c\"/><path d=\"M52 36l-10 16h10l-6 14 16-20H52l6-10z\" fill=\"#f1c40f\"/>",
"wifi": "<g fill=\"none\" stroke=\"#2e86c1\" stroke-width=\"8\" stroke-linecap=\"round\"><path d=\"M12 42q38-34 76 0\"/><path d=\"M26 56q24-22 48 0\"/><path d=\"M40 70q10-9 20 0\"/></g><circle cx=\"50\" cy=\"82\" r=\"6\" fill=\"#2e86c1\"/>",
"photo": "<rect x=\"8\" y=\"28\" width=\"84\" height=\"56\" rx=\"8\" fill=\"#34495e\"/><rect x=\"34\" y=\"18\" width=\"30\" height=\"14\" rx=\"3\" fill=\"#34495e\"/><circle cx=\"50\" cy=\"56\" r=\"20\" fill=\"#d6eaf8\" stroke=\"#1b2631\" stroke-width=\"5\"/><circle cx=\"50\" cy=\"56\" r=\"9\" fill=\"#2e86c1\"/><circle cx=\"80\" cy=\"38\" r=\"4\" fill=\"#f4d03f\"/>",
"selfie": "<rect x=\"26\" y=\"6\" width=\"48\" height=\"88\" rx=\"8\" fill=\"#1c2833\"/><rect x=\"30\" y=\"16\" width=\"40\" height=\"64\" fill=\"#fde2c4\"/><circle cx=\"50\" cy=\"40\" r=\"11\" fill=\"#f0b27a\"/><path d=\"M34 80q0-24 16-24t16 24z\" fill=\"#8e44ad\"/><circle cx=\"50\" cy=\"11\" r=\"2.5\" fill=\"#85c1e9\"/>",
"reglages": "<circle cx=\"50\" cy=\"50\" r=\"30\" fill=\"#7f8c8d\"/><g fill=\"#7f8c8d\"><rect x=\"43\" y=\"6\" width=\"14\" height=\"18\" rx=\"3\"/><rect x=\"43\" y=\"76\" width=\"14\" height=\"18\" rx=\"3\"/><rect x=\"6\" y=\"43\" width=\"18\" height=\"14\" rx=\"3\"/><rect x=\"76\" y=\"43\" width=\"18\" height=\"14\" rx=\"3\"/><rect x=\"43\" y=\"6\" width=\"14\" height=\"18\" rx=\"3\" transform=\"rotate(45 50 50)\"/><rect x=\"43\" y=\"76\" width=\"14\" height=\"18\" rx=\"3\" transform=\"rotate(45 50 50)\"/><rect x=\"6\" y=\"43\" width=\"18\" height=\"14\" rx=\"3\" transform=\"rotate(45 50 50)\"/><rect x=\"76\" y=\"43\" width=\"18\" height=\"14\" rx=\"3\" transform=\"rotate(45 50 50)\"/></g><circle cx=\"50\" cy=\"50\" r=\"12\" fill=\"#fff\"/>",
"video": "<rect x=\"6\" y=\"18\" width=\"88\" height=\"64\" rx=\"16\" fill=\"#e74c3c\"/><path d=\"M40 34v32l28-16z\" fill=\"#fff\"/>",
"partager": "<g stroke=\"#16a085\" stroke-width=\"6\"><path d=\"M28 50L72 24M28 50l44 26\"/></g><g fill=\"#16a085\"><circle cx=\"28\" cy=\"50\" r=\"13\"/><circle cx=\"72\" cy=\"24\" r=\"13\"/><circle cx=\"72\" cy=\"76\" r=\"13\"/></g>",
"mail": "<rect x=\"6\" y=\"20\" width=\"88\" height=\"60\" rx=\"6\" fill=\"#f5b041\"/><path d=\"M6 26l44 30 44-30\" stroke=\"#fff\" stroke-width=\"6\" fill=\"none\"/>",
"virus": "<g stroke=\"#27ae60\" stroke-width=\"6\" stroke-linecap=\"round\"><path d=\"M50 8v16M50 76v16M8 50h16M76 50h16M20 20l11 11M69 69l11 11M80 20L69 31M31 69L20 80\"/></g><circle cx=\"50\" cy=\"50\" r=\"24\" fill=\"#2ecc71\"/><circle cx=\"42\" cy=\"44\" r=\"5\" fill=\"#145a32\"/><circle cx=\"58\" cy=\"52\" r=\"4\" fill=\"#145a32\"/><circle cx=\"46\" cy=\"60\" r=\"3\" fill=\"#145a32\"/>",
"cadenas": "<path d=\"M30 44V30q0-20 20-20t20 20v14\" stroke=\"#566573\" stroke-width=\"8\" fill=\"none\"/><rect x=\"18\" y=\"42\" width=\"64\" height=\"48\" rx=\"8\" fill=\"#f1c40f\"/><circle cx=\"50\" cy=\"62\" r=\"7\" fill=\"#7d6608\"/><rect x=\"47\" y=\"64\" width=\"6\" height=\"14\" fill=\"#7d6608\"/>",
"lune": "<path d=\"M62 10a40 40 0 1 0 28 66A34 34 0 1 1 62 10z\" fill=\"#5d6d7e\"/><path d=\"M76 22l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z\" fill=\"#f4d03f\"/>",
"horloge": "<circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#fff\" stroke=\"#2c3e50\" stroke-width=\"6\"/><path d=\"M50 50V24M50 50l18 10\" stroke=\"#e74c3c\" stroke-width=\"6\" stroke-linecap=\"round\"/>",
"masque": "<circle cx=\"50\" cy=\"44\" r=\"22\" fill=\"#f0b27a\"/><path d=\"M14 94q0-32 36-32t36 32z\" fill=\"#5dade2\"/><rect x=\"22\" y=\"34\" width=\"56\" height=\"16\" rx=\"8\" fill=\"#1c2833\"/>",
"bulle": "<path d=\"M14 16h72q8 0 8 8v36q0 8-8 8H44L26 86V68H14q-8 0-8-8V24q0-8 8-8z\" fill=\"#fff\" stroke=\"#e74c3c\" stroke-width=\"5\"/><path d=\"M34 32l32 22M66 32L34 54\" stroke=\"#e74c3c\" stroke-width=\"6\" stroke-linecap=\"round\"/>",
"parler": "<circle cx=\"32\" cy=\"36\" r=\"14\" fill=\"#f0b27a\"/><path d=\"M8 90q0-30 24-30t24 30z\" fill=\"#8e1b5c\"/><path d=\"M58 14h32q6 0 6 6v20q0 6-6 6H74l-10 10V46h-6q-6 0-6-6V20q0-6 6-6z\" fill=\"#2ecc71\"/><path d=\"M64 26h20M64 34h14\" stroke=\"#fff\" stroke-width=\"4\"/>"
};
if (!window.FR.emo) window.FR.emo = {
"adore": "<circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"#f7dc6f\" stroke=\"#b9770e\" stroke-width=\"3\"/><path d=\"M30 30q-8 0-8 8 0 6 14 16 14-10 14-16 0-8-8-8-4 0-6 4-2-4-6-4zM58 30q-8 0-8 8 0 6 14 16 14-10 14-16 0-8-8-8-4 0-6 4-2-4-6-4z\" fill=\"#e74c3c\" transform=\"translate(-4 0) scale(1)\"/><path d=\"M30 64q20 20 40 0z\" fill=\"#6e2c00\"/>",
"sourire": "<circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"#f7dc6f\" stroke=\"#b9770e\" stroke-width=\"3\"/><circle cx=\"36\" cy=\"40\" r=\"5\" fill=\"#4d2600\"/><circle cx=\"64\" cy=\"40\" r=\"5\" fill=\"#4d2600\"/><path d=\"M30 60q20 18 40 0\" stroke=\"#4d2600\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/>",
"aime": "<path d=\"M50 88L14 52Q2 38 12 24t28-6l10 10 10-10q18-8 28 6t-2 28z\" fill=\"#e74c3c\"/>",
"colere": "<circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"#ec7063\" stroke=\"#b9770e\" stroke-width=\"3\"/><path d=\"M26 34l18 8M74 34l-18 8\" stroke=\"#4d0000\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"36\" cy=\"46\" r=\"5\" fill=\"#4d0000\"/><circle cx=\"64\" cy=\"46\" r=\"5\" fill=\"#4d0000\"/><path d=\"M32 72q18-14 36 0\" stroke=\"#4d0000\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/>",
"etonne": "<circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"#f7dc6f\" stroke=\"#b9770e\" stroke-width=\"3\"/><circle cx=\"36\" cy=\"38\" r=\"7\" fill=\"#fff\" stroke=\"#4d2600\" stroke-width=\"3\"/><circle cx=\"64\" cy=\"38\" r=\"7\" fill=\"#fff\" stroke=\"#4d2600\" stroke-width=\"3\"/><circle cx=\"36\" cy=\"38\" r=\"3\" fill=\"#4d2600\"/><circle cx=\"64\" cy=\"38\" r=\"3\" fill=\"#4d2600\"/><ellipse cx=\"50\" cy=\"68\" rx=\"9\" ry=\"12\" fill=\"#4d2600\"/>",
"triste": "<circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"#f7dc6f\" stroke=\"#b9770e\" stroke-width=\"3\"/><circle cx=\"36\" cy=\"42\" r=\"5\" fill=\"#4d2600\"/><circle cx=\"64\" cy=\"42\" r=\"5\" fill=\"#4d2600\"/><path d=\"M32 72q18-16 36 0\" stroke=\"#4d2600\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M68 50q-4 8 0 12 4-4 0-12z\" fill=\"#5dade2\"/>"
};
