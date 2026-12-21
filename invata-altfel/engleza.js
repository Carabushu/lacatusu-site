// Ajutorul comun pentru lecțiile de limba engleză (Învață altfel).
// 1. Pronunția: orice text în italic (*a pencil case*) din lecție și orice element cu clasa „en” se poate
//    atinge ca să-l auzi în engleză. Vocea e cea a dispozitivului (Web Speech API): gratuit, fără server.
//    Dacă dispozitivul nu are voce engleză, textul rămâne doar de citit.
// 2. Ajutoare pentru laboratoare (script clasic, nu modul):
//
//   <script src="../engleza.js"></script>
//   <script>{
//     const lab = document.getElementById('lab-x');
//     EN.spune('a pencil case');                         // citește cu voce tare
//     EN.moduri(lab, {ex: () => {...}, joc: () => {...}});   // butoanele .tabs [data-m] (Explorează / Provocare)
//     EN.galerie(cutie, iteme, {laAtingere(it){...}}); // grilă de desene atingibile: {en, ro, svg, nota}
//     EN.gaseste(cutie, iteme, out);                // provocare: „Atinge: a skirt” (se și aude)
//     EN.provocare(cutie, intrebari, {amesteca:true});   // întrebări cu variante: {q, o:[...], a, e, spune}
//   }</script>
//
// Butoanele au minimum 44 px; totul merge și fără voce.
if (!window.EN) {
const EN = window.EN = window.FR = {};  // FR = alias, ca ordine.js să meargă la fel și la engleză
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
EN.esc = esc;
EN.amesteca = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const areVoce = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
EN.areVoce = areVoce;
let voce = null;
const alegeVoce = () => {
  const v = speechSynthesis.getVoices();
  voce = v.find(x => /^en[-_]GB/i.test(x.lang) && /google|natural|premium|enhanced/i.test(x.name)) || v.find(x => /^en[-_]GB/i.test(x.lang)) || v.find(x => /^en[-_]US/i.test(x.lang) && /google|natural|premium|enhanced/i.test(x.name)) || v.find(x => /^en/i.test(x.lang)) || null;
};
if (areVoce) { alegeVoce(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', alegeVoce); }
EN.spune = (text, rata) => {
  if (!areVoce || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[«»*_]/g, '').replace(/\s*\/\s*/g, ', '));
    u.lang = 'en-GB'; if (voce) u.voice = voce; u.rate = rata || 0.9;
    speechSynthesis.speak(u);
  } catch (e) {}
};

const CSS = `
em.say,dt.say,.en.say{cursor:pointer;font-style:italic;text-decoration:underline dotted var(--acc);text-underline-offset:3px;border-radius:3px}
em.say:hover,dt.say:hover,.en.say:hover,em.say:focus,dt.say:focus,.en.say:focus{background:color-mix(in srgb,var(--acc) 14%,transparent);outline:none}
em.say::after,dt.say::after,.en.say::after{content:" 🔊";font-size:.72em;font-style:normal;opacity:.75}
.lab .en-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin:0 0 10px}
.lab .en-gal button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;min-height:96px;line-height:1.2;font-size:14px}
.lab .en-gal button svg{width:58px;height:58px}
.lab .en-gal button.ok{border:2px solid var(--good)}
.lab .en-gal button.no{border:2px solid var(--bad)}
.lab .en-gal button.sel{border:2px solid var(--acc);background:color-mix(in srgb,var(--acc) 10%,var(--bg))}
.lab .en-gal.ascuns span{visibility:hidden}
.lab .en-q{font-size:18px;margin:4px 0 10px}
.lab .en-q svg,.lab .en-mic svg{width:70px;height:70px;display:inline-block;vertical-align:middle}
.lab .en-o{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:0 0 10px}
.lab .en-o button.ok{background:var(--good);border-color:var(--good);color:#fff}
.lab .en-o button.no{border:2px solid var(--bad)}
.lab .en-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.lab .en-sc{font-size:14px;color:var(--mute)}
.lab .gm{display:inline-block;font:600 12px/1 system-ui,sans-serif;padding:3px 6px;border-radius:10px;color:#fff;vertical-align:middle}
.lab .gm.m{background:#0b4f8a}.lab .gm.f{background:#a4134d}.lab .gm.pl{background:#555c6b}
.en-nota{font-size:14px;color:var(--mute);margin:8px 0 0}`;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

const fac = el => {
  if (el.classList.contains('say') || el.closest('#quiz, .mini, .opts, button, a, .tpaper, summary')) return;
  el.classList.add('say'); el.tabIndex = 0; el.setAttribute('role', 'button');
  el.title = 'Atinge ca să auzi în engleză';
  const go = () => EN.spune(el.dataset.en || el.textContent);
  el.addEventListener('click', go);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
};
EN.activeaza = (root = document) => { if (areVoce) root.querySelectorAll('article.txt em, .hero em, aside em, dl.gl dt, .en').forEach(fac); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => EN.activeaza()); else setTimeout(() => EN.activeaza(), 0);

EN.gen = g => `<span class="gm ${g}">${{m: 'masculin', f: 'feminin', pl: 'plural'}[g] || g}</span>`;

EN.moduri = (lab, fns) => {
  const bs = [...lab.querySelectorAll('.tabs [data-m]')];
  const pune = (m, init) => { bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); lab.querySelectorAll('[data-mod]').forEach(d => d.hidden = d.dataset.mod !== m); fns[m] && fns[m](!!init); };
  bs.forEach(b => b.addEventListener('click', () => pune(b.dataset.m)));
  pune(bs.length ? bs[0].dataset.m : 'ex', true);
  return pune;
};

EN.galerie = (cutie, iteme, opt = {}) => {
  cutie.classList.add('en-gal');
  cutie.innerHTML = iteme.map((it, k) => `<button data-k="${k}" aria-label="${esc(it.en)}"><svg viewBox="0 0 100 100" aria-hidden="true">${it.svg}</svg><span>${esc(it.en)}</span></button>`).join('');
  const bs = [...cutie.children];
  bs.forEach((b, k) => b.addEventListener('click', () => opt.laAtingere && opt.laAtingere(iteme[k], b, k)));
  return bs;
};

EN.gaseste = (cutie, iteme, out, opt = {}) => {
  // provocare pe o galerie: se cere un cuvânt, elevul atinge desenul
  const ord = EN.amesteca(iteme.map((x, k) => k)).slice(0, opt.n || Math.min(10, iteme.length));
  let i = 0, scor = 0, gresit = false;
  cutie.classList.add('ascuns');
  const bs = EN.galerie(cutie, iteme, {laAtingere(it, b, k) {
    if (i >= ord.length) return;
    const t = iteme[ord[i]];
    if (k === ord[i]) {
      if (!gresit) scor++; gresit = false; b.classList.add('ok'); EN.spune(t.en); i++;
      out.innerHTML = `<span style="color:var(--good)">✔ Corect:</span> <b>${esc(t.en)}</b> = ${esc(t.ro)}.` + (i < ord.length ? `<br>Acum atinge: <b class="en">${esc(iteme[ord[i]].en)}</b> <button class="rep">🔊 Ascultă</button>` : `<br><b>Gata: ${scor} din ${ord.length} din prima încercare.</b> <button class="rep2">Încă o dată</button>`);
      leaga();
    } else {
      gresit = true; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 700);
      out.innerHTML = `<span style="color:var(--bad)">✘ Acesta e <b>${esc(it.en)}</b> (${esc(it.ro)}).</span> Caută: <b>${esc(t.en)}</b> <button class="rep">🔊 Ascultă</button>`; leaga();
    }
  }});
  const leaga = () => {
    const r = out.querySelector('.rep'); if (r) r.onclick = () => EN.spune(iteme[ord[i]].en);
    const r2 = out.querySelector('.rep2'); if (r2) r2.onclick = () => EN.gaseste(cutie, iteme, out, opt);
  };
  out.innerHTML = `Ascultă și atinge desenul potrivit (numele sunt ascunse): <b>${esc(iteme[ord[0]].en)}</b> <button class="rep">🔊 Ascultă</button>`;
  leaga(); EN.spune(iteme[ord[0]].en);
  return bs;
};

EN.provocare = (cutie, intrebari, opt = {}) => {
  const lista = opt.amesteca === false ? intrebari.slice() : EN.amesteca(intrebari);
  const n = Math.min(opt.n || lista.length, lista.length);
  let i = 0, scor = 0, gresit = false;
  const arata = () => {
    if (i >= n) {
      cutie.innerHTML = `<p class="en-q"><b>Gata: ${scor} din ${n} din prima încercare.</b> ${scor === n ? 'Excelent!' : scor >= n * 0.7 ? 'Foarte bine!' : 'Mai încearcă o dată: întrebările vin în altă ordine.'}</p><div class="en-bar"><button class="din-nou">Încă o dată</button></div>`;
      cutie.querySelector('.din-nou').onclick = () => EN.provocare(cutie, intrebari, opt); return;
    }
    const q = lista[i], ord = opt.fixe || q.fix ? q.o.map((x, k) => k) : EN.amesteca(q.o.map((x, k) => k));
    cutie.innerHTML = `<p class="en-sc">Întrebarea ${i + 1} din ${n} · corecte din prima: ${scor}</p><p class="en-q">${q.q}${q.spune ? ' <button class="asc" aria-label="Ascultă">🔊</button>' : ''}</p><div class="en-o">${ord.map(k => `<button data-k="${k}">${esc(q.o[k])}</button>`).join('')}</div><div class="out" aria-live="polite">Alege răspunsul.</div>`;
    const out = cutie.querySelector('.out'), asc = cutie.querySelector('.asc');
    if (asc) asc.onclick = () => EN.spune(q.spune);
    cutie.querySelectorAll('.en-o button').forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (k === q.a) {
        if (!gresit) scor++; gresit = false; b.classList.add('ok');
        cutie.querySelectorAll('.en-o button').forEach(x => x.disabled = true);
        if (q.dupa) EN.spune(q.dupa);
        out.innerHTML = `<span style="color:var(--good)">✔ Corect.</span> ${q.e || ''}<div class="en-bar"><button class="urm">${i + 1 < n ? 'Următoarea →' : 'Vezi scorul'}</button></div>`;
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
