/* Planul „Am test” (scris de mână): elevul spune materia, lecțiile și data, iar recapitularea se împarte pe zile.
   Aici e doar motorul (window.Plan) și cardul .plan-card; ecranele sunt în plan.html. Fără server, fără notificări.

   localStorage 'la7-plan' = {v, m, n, css, u: [unitățile luate întregi], data, creat, min (minute pe zi), proba: 1 după probă,
     l: [{s: slug, t: titlu, url, niv: 0 slab | 1 de verificat | 2 știut, ok: 1 dacă a terminat-o cu ≥ 3/4, r0: runde văzute, inc: încercări slabe}],
     azi: {zi, s: [sarcinile de azi]}, t: [{k, nota, zi}]}. Un singur plan activ.

   Cum se face planul (D = zile până la test; se reface singur în fiecare zi nouă din ce a rămas, deci o zi sărită nu strică nimic):
   - proba (10–15 întrebări) dă nivelul fiecărei lecții; lecțiile știute apar doar în întrebări;
   - zilele de învățare: întâi lecțiile slabe, împărțite egal, plus câteva întrebări din ce a văzut deja;
   - cu două zile înainte (dacă planul are cel puțin 4 zile): test cu notă; în ultima zi: greșelile și încă un test, fără materie nouă;
   - dacă nu încape tot, lecțiile se scurtează, apoi cele mai puțin urgente trec la „Dacă mai ai timp”.
   Terminarea se vede singură din 'la7-misiune' (Verifică-te) și 'la7-teste' (teste cu notă). */
{
const KEY = 'la7-plan';
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const amesteca = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const pad = n => String(n).padStart(2, '0');
const zi = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const plus = (z, n) => { const d = new Date(z + 'T12:00'); d.setDate(d.getDate() + n); return zi(d); };
const dif = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const zile = n => n === 1 ? 'o zi' : n + (n % 100 >= 20 || (n && n % 100 === 0) ? ' de zile' : ' zile');
const minute = n => n === 1 ? 'un minut' : n + (n % 100 >= 20 ? ' de minute' : ' minute');

const citeste = () => { const p = get(KEY, null); return p && p.v === 1 && Array.isArray(p.l) ? p : null; };
const scrie = p => { try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch (e) { return false; } };
const sterge = () => { try { localStorage.removeItem(KEY); } catch (e) {} };
const eRecap = l => /recapitula/i.test(l.t);
const COST = {slab: 8, mediu: 5, test: 15, simulare: 8};  // minute; testul cu notă din site are 10 întrebări, simularea din plan.html la fel
const cost = (l, scurt) => l.niv === 0 && !scurt ? COST.slab : COST.mediu;

/* Un plan nou: M = materia din UNITATI, slugs = lecțiile alese */
function nou(M, slugs, data, min) {
  const ales = new Set(slugs), mis = get('la7-misiune', {}), l = [], u = [];
  for (const U of M.u) {
    if (U.teste && U.l.every(([s]) => ales.has(s))) u.push(U.k);
    for (const [s, t] of U.l) if (ales.has(s)) l.push({s, t, url: `${M.m}/${s}.html`, niv: 1, r0: (mis[s] || {}).r || 0, inc: 0});
  }
  const p = {v: 1, m: M.m, n: M.n, css: M.css, u, data, creat: zi(), min, proba: 0, l, t: []};
  p.nt = Object.fromEntries(M.u.map(U => [U.k, U.teste]));
  return p;
}
const trecut = s => { const b = (get('la7-misiune', {})[s] || {}).b; return b ? b[0] / b[1] : null; };

/* Proba: câte 1–2 întrebări din fiecare lecție, 10–15 în total */
function proba(p) {
  const N = Math.min(15, Math.max(10, p.l.length));
  const coada = [...amesteca(p.l.filter(l => !eRecap(l))), ...amesteca(p.l.filter(eRecap))].map(l => {
    const q = ((window.BANK || {})[l.s] || {q: []}).q, f = amesteca(q.filter(x => x.at === 'final')), m = amesteca(q.filter(x => x.at !== 'final'));
    return {lid: l.s, q: [...f, ...m].sort((a, b) => (a.t === 'tf') - (b.t === 'tf'))};
  });
  const out = [];
  for (let r = 0; out.length < N && r < 20; r++) for (const c of coada) if (out.length < N && c.q[r]) out.push({q: c.q[r], lid: c.lid});
  return amesteca(out);
}
/* rasp = [{lid, ok}] sau null, dacă elevul sare peste probă */
function dupaProba(p, rasp) {
  for (const l of p.l) {
    const r = (rasp || []).filter(x => x.lid === l.s), t = trecut(l.s);
    if (r.some(x => !x.ok)) l.niv = 0;
    else if (r.length >= 2 || (t !== null && t >= 0.75)) l.niv = 2;
    else l.niv = t !== null && t < 0.75 ? 0 : 1;
  }
  p.proba = 1; delete p.azi;
}

/* Ce s-a făcut între timp pe paginile lecțiilor și ale testelor */
function sincron(p) {
  const mis = get('la7-misiune', {}), T = get('la7-teste', {}), S = (p.azi || {s: []}).s;
  for (const s of S) if (s.t === 'lectie' && !s.f && ((mis[s.s] || {}).r || 0) > s.r) s.f = 1;
  for (const l of p.l) {
    const m = mis[l.s] || {};
    if ((m.r || 0) <= l.r0) continue;
    const u = m.u || m.b; l.r0 = m.r;
    if (u[0] / u[1] >= 0.75) { l.ok = 1; l.inc = 0; } else { l.ok = 0; l.niv = 0; l.inc++; }
  }
  for (const s of S) if (s.t === 'test' && !s.f && T[s.k] && JSON.stringify(T[s.k]) !== s.v) {
    s.f = 1; p.t.push({k: s.k, nota: T[s.k].last, zi: p.azi.zi});
    gresite(p, T[s.k].g || []);
  }
}
/* Lecțiile la care a greșit la un test se întorc în plan */
function gresite(p, slugs) { for (const l of p.l) if (slugs.includes(l.s)) { l.ok = 0; l.niv = 0; } }
/* Răspunsurile de la întrebările zilei: o lecție „știută” cu o greșeală se mai verifică o dată */
function dupaIntrebari(p, rasp) { for (const l of p.l) if (l.niv === 2 && rasp.some(x => x.lid === l.s && !x.ok)) l.niv = 1; }

function alegeTest(p) {
  const T = get('la7-teste', {});
  const facute = k => p.t.filter(x => x.k.startsWith(k + '-t')).length;
  const k = [...p.u].sort((a, b) => facute(a) - facute(b))[0];
  if (!k) return null;
  let n = 0; const N = (p.nt || {})[k] || 10;
  for (let i = 1; i <= N; i++) if (!T[`${k}-t${i}`]) { n = i; break; }
  if (!n) n = [...Array(N).keys()].map(i => i + 1).sort((a, b) => T[`${k}-t${a}`].last - T[`${k}-t${b}`].last)[0];
  const id = `${k}-t${n}`, [m, u] = [k.slice(0, k.lastIndexOf('-u')), k.slice(k.lastIndexOf('-u') + 2)];
  return {t: 'test', k: id, nr: n, u, url: `${m}/teste-u${u}.html#t${n}`, v: JSON.stringify(T[id] || null), min: COST.test};
}

/* Zilele rămase: [{zi, x: zile până la test, s: [sarcini]}] și lecțiile care nu mai încap */
function zileleRamase(p, azi = zi()) {
  const D = dif(azi, p.data), D0 = dif(p.creat, p.data), B = p.min, mis = get('la7-misiune', {});
  const nq = B <= 10 ? 3 : 5, mq = B <= 10 ? 2 : 3;
  const blocat = p.azi && p.azi.zi === azi ? p.azi : null;
  const inLucru = blocat ? blocat.s.filter(s => s.t === 'lectie' && !s.f).map(s => s.s) : [];
  let rest = p.l.filter(l => !l.ok && l.niv < 2 && !inLucru.includes(l.s))
    .map((l, i) => ({l, i})).sort((a, b) => eRecap(a.l) - eRecap(b.l) || a.l.niv - b.l.niv || a.l.inc - b.l.inc || a.i - b.i).map(x => x.l);
  const lectie = (l, scurt) => ({t: 'lectie', s: l.s, sc: scurt || l.niv > 0 ? 1 : 0, r: (mis[l.s] || {}).r || 0, min: cost(l, scurt)});
  const ia = (S, cap, scurt) => { while (rest.length && cost(rest[0], scurt) <= cap) { cap -= cost(rest[0], scurt); S.push(lectie(rest.shift(), scurt)); } return cap; };
  // testul din site doar dacă intră la test o unitate întreagă și ajunge timpul; altfel 10 întrebări chiar în plan
  const cuNota = B >= 20 && D0 > 1 && p.u.length > 0, cT = cuNota ? COST.test : COST.simulare;
  const test = () => (cuNota && alegeTest(p)) || {t: 'simulare', n: 10, min: COST.simulare};
  const eInvatare = x => x >= 3 || (x === 2 && (D0 < 4 || rest.length > p.l.length / 2));
  const out = [];
  for (let i = 0; i < D; i++) {
    const z = plus(azi, i), x = D - i, S = [];
    if (i === 0 && blocat) { out.push({zi: z, x, s: blocat.s}); continue; }
    const intrebari = {t: 'intrebari', n: nq, min: mq};
    if (x === 1 && D0 > 1) {
      if (B > 10) { S.push({t: 'greseli', n: nq, min: mq}); ia(S, B - cT - mq, true); }
      S.push(test());
    } else if (x === 1) {
      ia(S, B > 10 ? B - cT : B, true);
      if (B > 10 || !S.length) S.push(test());
    } else if (eInvatare(x)) {
      const prima = z === p.creat, cap = B - (prima ? 6 : mq);
      let K = 0; for (let y = x; y >= 2; y--) if (y >= 3 || D0 < 4) K++;
      K = Math.max(1, K);
      const suma = s => rest.reduce((a, l) => a + cost(l, s), 0), scurt = suma(false) > K * cap;
      const tinta = Math.min(cap, Math.ceil(suma(scurt) / K));
      if (!prima) S.push(intrebari);
      let folosit = 0;
      while (rest.length) {
        const s = scurt || (cost(rest[0]) > cap), c = cost(rest[0], s);
        if (folosit && folosit + c > Math.max(tinta, 0) + 2) break;
        if (folosit + c > cap && (folosit || !prima)) break;
        S.push(lectie(rest.shift(), s)); folosit += c;
      }
      if (!folosit) { S.length = 0; S.push(B > 10 ? {t: 'intrebari', n: 10, min: 6} : intrebari); }
    } else {
      if (B > 10) { S.push(intrebari); ia(S, B - cT - mq, false); }
      S.push(test());
    }
    out.push({zi: z, x, s: S});
  }
  return {zile: out, rest};
}

/* Aduce planul la zi și fixează sarcinile de azi. Întoarce {p, D, zile, rest, azi} sau null */
function laZi() {
  const p = citeste();
  if (!p) return null;
  const azi = zi(), D = dif(azi, p.data);
  if (!p.proba) return {p, D, zile: [], rest: [], azi: null};
  sincron(p);
  const sarit = p.azi && p.azi.zi < azi && dif(p.azi.zi, azi) > 0 && (dif(p.azi.zi, azi) > 1 || p.azi.s.some(s => !s.f));
  let Z = {zile: [], rest: []};
  if (D > 0) {
    if (p.azi && p.azi.zi !== azi) { p.refacut = sarit ? azi : ''; delete p.azi; }
    Z = zileleRamase(p, azi);
    if (!p.azi) p.azi = {zi: azi, s: Z.zile[0].s};
  }
  scrie(p);
  return {p, D, ...Z, azi: D > 0 ? p.azi : null};
}

/* Data sau timpul s-au schimbat: ziua de azi se reface, dar sarcinile făcute rămân bifate */
function schimba(p) {
  const facute = p.azi && p.azi.zi === zi() ? p.azi.s.filter(s => s.f) : [];
  delete p.azi;
  if (p.proba && dif(zi(), p.data) > 0) {
    const nou = zileleRamase(p).zile[0].s, folosit = facute.reduce((a, s) => a + s.min, 0);
    let loc = p.min - folosit;
    p.azi = {zi: zi(), s: [...facute, ...nou.filter(s => !facute.some(f => f.t === s.t && f.s === s.s) && (!facute.length || (loc -= s.min) >= 0))]};
  }
  scrie(p);
}

// întrebările lecției, plus „Rândul tău” (răspuns scris)
const toate = s => { const L = (window.BANK || {})[s]; return L ? [...L.q, ...(L.r || [])] : []; };
/* Întrebările zilei: întâi cele greșite, apoi cele nevăzute de mult, cel mult 2 pe lecție cât se poate */
function alege(p, n) {
  const srs = get('la7-srs', {}), azi = zi(), c = [];
  for (const l of p.l) for (const q of toate(l.s)) {
    const r = srs[q.id];
    if (!r && !(l.ok || l.niv === 2)) continue;
    const rang = !r ? 2 : r.seen === azi ? (r.b === 0 ? 3 : 4) : r.b === 0 ? 0 : 1;
    c.push({q, lid: l.s, rang, v: r ? r.seen : ''});
  }
  if (c.length < n) for (const l of p.l) for (const q of toate(l.s)) if (!c.some(x => x.q.id === q.id)) c.push({q, lid: l.s, rang: 5, v: ''});
  const ord = amesteca(c).sort((a, b) => a.rang - b.rang || (a.v < b.v ? -1 : a.v > b.v ? 1 : 0));
  const out = [], pe = {};
  for (const max of [2, 99]) for (const x of ord) if (out.length < n && !out.includes(x) && (pe[x.lid] || 0) < max) { out.push(x); pe[x.lid] = (pe[x.lid] || 0) + 1; }
  return amesteca(out).map(({q, lid}) => ({q, lid}));
}
/* Testul de probă din plan.html, când nu intră la test o unitate întreagă: 10 întrebări din toate lecțiile alese */
function simulare(p, n = 10) {
  const srs = get('la7-srs', {}), out = [];
  const pe = amesteca(p.l).map(l => ({lid: l.s, q: amesteca(((window.BANK || {})[l.s] || {q: []}).q).sort((a, b) => !!srs[a.id] - !!srs[b.id])}));
  for (let r = 0; out.length < n && r < 30; r++) for (const c of pe) if (out.length < n && c.q[r]) out.push({q: c.q[r], lid: c.lid});
  return amesteca(out);
}

const titlu = (p, s) => (p.l.find(l => l.s === s) || {t: ''}).t;
const nume = (p, s) => s.t === 'lectie' ? titlu(p, s.s) : s.t === 'test' ? 'un test cu notă' : s.t === 'simulare' ? 'un test de probă' : s.t === 'greseli' ? 'ce ai greșit' : s.n + ' întrebări';
const cand = D => D === 0 ? 'e azi' : D === 1 ? 'e mâine' : 'e peste ' + zile(D);

function card(el) {
  const baza = el.dataset.baza || '', st = laZi(), p = st && st.p;
  let mic, mare;
  if (!st || st.D < 0) { mic = 'Ai un test în curând?'; mare = 'Fă-ți un plan pe zile'; }
  else {
    mic = `Testul la ${p.n.toLowerCase()} ${cand(st.D)}`;
    if (!p.proba) mare = 'Începe cu proba de 10 minute';
    else if (st.D === 0) mare = 'Succes!';
    else {
      const r = st.azi.s.filter(s => !s.f);
      mare = r.length ? `Azi: ${r.slice(0, 2).map(s => nume(p, s)).join(', ')}${r.length > 2 ? ' și încă ' + (r.length - 2) : ''} · cam ${minute(r.reduce((a, s) => a + s.min, 0))}` : 'Gata pe azi';
    }
  }
  const m = (!st || st.D < 0) && el.dataset.m ? '?m=' + encodeURIComponent(el.dataset.m) : '';
  el.innerHTML = `<a href="${esc(baza)}plan.html${m}"><small>${esc(mic)}</small><b>${esc(mare)} →</b></a>`;
}

window.Plan = {citeste, scrie, sterge, nou, proba, dupaProba, dupaIntrebari, gresite, laZi, schimba, zileleRamase, alege, simulare, titlu, nume, cand, zi, plus, dif, zile, minute, esc};
const carduri = () => document.querySelectorAll('.plan-card').forEach(card);
carduri();
if (document.querySelector('.plan-card')) addEventListener('pageshow', e => { if (e.persisted) carduri(); });
}
