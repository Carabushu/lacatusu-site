// Modele 3D de organe reale (BodyParts3D) în laboratoare: atingi o piesă și afli ce e și ce face,
// secțiune (tăietură) cu un cursor, ascunde piesele din față, mod „Provocare”.
// Modelele (.glb) stau în invata-altfel/modele3d/ și se fac cu tools/obj2glb.py (nu le edita de mână).
// Folosire într-un laborator (continut/<materie>-<clasa>/<slug>.<nume>.html):
//
//   <div class="lab" id="lab-x"><h3>Laborator 3D: ...</h3></div>
//   <script type="module">
//   import { organ3d } from '../organ3d.js';
//   organ3d(document.getElementById('lab-x'), {
//     glb: '../modele3d/ochi.glb', eticheta: 'Model 3D al ...',       // aria-label al modelului
//     aspect: '4/5',                                                   // opțional: forma casetei (implicit pătrat)
//     distanta: 9, vedere: [0.2, -0.5],                                // cât de departe stă camera; rotația de start (x, y)
//     parti: [{ id: 'cornee', nume: 'cornee', culoare: '#9ad', opac: 0.5, text: 'ce e și ce face (html)',
//               ascunde: true }],                                       // id = numele nodului din .glb
//     taie: { axa: 'x', eticheta: 'Taie ochiul pe mijloc', min: -1.3, max: 1.3, vedere: [0.1, 1.3] },   // opțional: cursor de secțiune;
//        vedere = rotația (x, y) spre care se întoarce modelul când începi să tai, ca să vezi tăietura
//     provocari: [{ q: 'Atinge ...', ok: ['retina'], e: 'explicație' }],            // opțional
//     runda: 6,                                                          // opțional: câte provocări (alese la întâmplare) într-o rundă
//     // piesă „context” (corp, creier ca fundal): context: true → transparentă, fără buton, nu se atinge
//     // vederi: [{ nume: 'Capul', piesa: 'hipofiza', d: 5 }] → butoane care apropie camera de o piesă; parti[].vedere = numele vederii
//     nota: 'text în plus sub model (html)',
//   });
//   </script>
//
// Ce face singur: pune interfața (butoane, listă de piese, rezultat), aduce three.js și modelul abia când
// laboratorul ajunge pe ecran (prin lab3d.js), rotire cu degetul, mesaj + listă de piese dacă nu există WebGL.
// Atribuirea BodyParts3D (CC BY 4.0) apare singură sub model.

import { scena3d, areWebGL } from './lab3d.js';

const GLTF_URL = new URL('./lib/three-gltf/GLTFLoader.min.js', import.meta.url).href;
const SURSA = 'Model 3D: <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noopener">BodyParts3D</a>, © The Database Center for Life Science, licență <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Piesele au fost alese, simplificate și colorate de noi.';

export function organ3d(lab, cfg) {
  const toate = cfg.parti, cuId = Object.fromEntries(toate.map(p => [p.id, p]));
  const parti = toate.filter(p => !p.context);
  const web = areWebGL();
  const h = (t, at = {}, par) => { const e = document.createElement(t); for (const k in at) { if (k === 'html') e.innerHTML = at[k]; else if (k === 'text') e.textContent = at[k]; else e.setAttribute(k, at[k]); } if (par) par.appendChild(e); return e; };

  // ——— interfața ———
  const tabs = h('div', { class: 'tabs mod' }, lab);
  const bEx = h('button', { 'aria-pressed': 'true', text: 'Explorează' }, tabs);
  const bPr = cfg.provocari && h('button', { 'aria-pressed': 'false', text: 'Provocare: găsește piesa' }, tabs);
  const grid = h('div', { class: 'grid' }, lab);
  const st = h('div', {}, grid), dr = h('div', {}, grid);
  const box = h('div', { class: 'scena3d', role: 'img', 'aria-label': cfg.eticheta || 'Model 3D de organ' }, st);
  if (cfg.aspect && web) box.style.aspectRatio = cfg.aspect;
  if (!web) { box.style.aspectRatio = 'auto'; box.style.minHeight = '90px'; }
  let slider = null, bAscunse = null;
  if (cfg.taie) {
    const l = h('label', { style: 'display:block;margin-top:10px;font-size:15px' }, st);
    l.append(cfg.taie.eticheta + ': ');
    slider = h('input', { type: 'range', min: 0, max: 100, value: 100, style: 'width:100%;accent-color:var(--acc)' }, l);
    slider.disabled = !web;
  }
  let vederiB = null;
  if (cfg.vederi) {
    vederiB = h('div', { class: 'tabs', style: 'margin:10px 0 0' }, st); vederiB.hidden = !web;
    cfg.vederi.forEach((v, i) => { const b = h('button', { 'aria-pressed': i === 0, text: v.nume }, vederiB); b.onclick = () => vedere(i); });
  }
  const out = h('div', { class: 'out', 'aria-live': 'polite' }, dr);
  const actiuni = h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0' }, dr);
  const lista = h('div', { class: 'alege', style: 'margin:10px 0 0' + (parti.length > 10 ? ';max-height:340px;overflow-y:auto;padding-right:4px' : '') }, dr);
  const butoane = {};
  let grupAnt = null;
  parti.forEach(p => {
    if (p.grup && p.grup !== grupAnt) { grupAnt = p.grup; h('div', { text: p.grup, style: 'grid-column:1/-1;font-size:13px;font-weight:700;color:var(--mute);margin-top:4px' }, lista); }
    const b = h('button', { style: 'text-align:left;display:flex;align-items:center;gap:8px;min-height:40px;padding:4px 10px;font-size:14px' }, lista);
    h('span', { style: `width:14px;height:14px;border-radius:4px;flex:none;background:${p.culoare};border:1px solid rgba(0,0,0,.25)` }, b);
    b.append(p.nume);
    b.onclick = () => alege(p.id);
    butoane[p.id] = b;
  });
  h('p', { class: 'src', style: 'margin:10px 0 0', html: (cfg.nota ? cfg.nota + ' ' : '') + SURSA }, lab);

  // ——— stare ———
  let pr = [], cutC = 1e3, mod = 'ex', sel = null, tinta = null, runda = 0, bune = 0, scena = null, parte3d = {}, ctx3d = {}, ascunse = new Set(), plan = null;
  const nume = id => cuId[id].nume;

  function intro() {
    out.innerHTML = web
      ? 'Trage peste model ca să-l rotești. <b>Atinge o piesă</b> (sau alege-o din listă) ca să afli ce este și ce face.' + (cfg.taie ? ' Cu cursorul de sub model îl tai și vezi înăuntru.' : '')
      : 'Modelul 3D nu poate fi afișat pe acest dispozitiv. Alege o piesă din listă ca să afli ce este și ce face.';
  }
  function stil() {
    // piesa aleasă strălucește, celelalte devin transparente; fără selecție, fiecare are culoarea ei
    parti.forEach(p => {
      const m = parte3d[p.id]; if (!m) return;
      const on = sel === p.id, alta = sel && !on;
      const opac = on ? 1 : alta ? Math.min(0.14, p.opac ?? 1) : (p.opac ?? 1);
      m.material.opacity = opac;
      const t = opac < 0.999;
      if (m.material.transparent !== t) { m.material.transparent = t; m.material.needsUpdate = true; }
      m.material.depthWrite = !t || on;
      m.material.emissive.set(on ? p.culoare : '#000000'); m.material.emissiveIntensity = on ? 0.45 : 0;
      m.visible = !ascunse.has(p.id);
    });
    parti.forEach(p => butoane[p.id].setAttribute('aria-pressed', sel === p.id));
    actiuni.innerHTML = '';
    if (mod === 'ex' && sel && cuId[sel].ascunde && web) {
      const b = h('button', { text: ascunse.has(sel) ? `Arată ${nume(sel)}` : `Ascunde ${nume(sel)}` }, actiuni);
      b.onclick = () => { ascunse.has(sel) ? ascunse.delete(sel) : ascunse.add(sel); if (ascunse.has(sel)) sel = null; stil(); if (!sel) intro(); };
    }
    if (mod === 'ex' && (ascunse.size || sel) && web) {
      const b = h('button', { text: 'Arată tot' }, actiuni);
      b.onclick = () => { ascunse.clear(); sel = null; if (cfg.vederi) vedere(0); if (slider) { slider.value = 100; taie(); } stil(); intro(); };
    }
  }
  let tintaPoz = null;
  function vedere(i) {
    const v = cfg.vederi[i]; if (!v) return;
    vederiB.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    if (!scena || !(parte3d[v.piesa] || ctx3d[v.piesa])) return;
    const o = parte3d[v.piesa] || ctx3d[v.piesa]; o.geometry.computeBoundingBox();
    const c = o.geometry.boundingBox.getCenter(new scena.THREE.Vector3());   // centrul piesei, în coordonatele modelului
    tintaPoz = c.negate();
    scena.distanta = v.d;
  }
  function alege(id) {
    if (!cuId[id]) return;
    if (mod === 'pr') return raspunde(id);
    sel = id; stil();
    if (cuId[id].vedere && cfg.vederi) vedere(cfg.vederi.findIndex(v => v.nume === cuId[id].vedere));
    out.innerHTML = `<b>${cuId[id].nume[0].toUpperCase() + cuId[id].nume.slice(1)}.</b> ${cuId[id].text}`;
  }
  function taie() {
    if (!slider) return;
    const { min, max } = cfg.taie, t = slider.value / 100;
    cutC = t >= 0.995 ? 1e3 : min + (max - min) * t;       // 100% = fără tăietură
  }
  function raspunde(id) {
    if (!tinta) return;
    const q = tinta;
    if (q.ok.includes(id)) {
      if (!q.gresit) bune++;
      sel = id; stil();
      out.innerHTML = `<b style="color:var(--good)">Da!</b> ${q.e}<br><button data-next style="margin-top:8px">${runda >= pr.length ? 'Vezi scorul' : 'Mai departe'}</button>`;
      tinta = null;
      out.querySelector('[data-next]').onclick = provocare;
    } else {
      q.gresit++;
      out.innerHTML = `<b style="color:var(--bad)">Nu încă.</b> Ai atins: ${nume(id)}.<br>${q.q}`;
    }
  }
  function provocare() {
    runda++; sel = null;
    if (runda > pr.length) {
      out.innerHTML = `<b>Gata!</b> Ai nimerit ${bune} din ${pr.length} din prima.<br><button data-next style="margin-top:8px">Ia-o de la capăt</button>`;
      out.querySelector('[data-next]').onclick = () => { noua(); provocare(); };
      tinta = null; stil(); return;
    }
    tinta = pr[runda - 1]; tinta.gresit = 0; stil();
    out.innerHTML = `<b>${runda} din ${pr.length}.</b> ${tinta.q}`;
  }
  function noua() {
    runda = 0; bune = 0;
    pr = cfg.provocari.slice();
    if (cfg.runda) { pr.sort(() => Math.random() - 0.5); pr = pr.slice(0, cfg.runda); }
  }
  function setMod(m) {
    mod = m; sel = null; tinta = null; ascunse.clear();
    bEx.setAttribute('aria-pressed', m === 'ex'); if (bPr) bPr.setAttribute('aria-pressed', m === 'pr');
    lista.hidden = m === 'pr';
    if (m === 'pr') { noua(); if (!web) { out.innerHTML = 'Provocarea are nevoie de modelul 3D. Încearcă pe alt dispozitiv sau citește explicațiile din modul „Explorează”.'; stil(); return; } provocare(); }
    else { stil(); intro(); }
  }
  bEx.onclick = () => setMod('ex');
  if (bPr) bPr.onclick = () => setMod('pr');
  if (slider) slider.addEventListener('input', () => { taie(); if (scena && cfg.taie.vedere && cutC < 1e3) { scena.misca = false; scena.catre = cfg.taie.vedere; } });
  intro(); stil();

  // ——— modelul 3D ———
  if (!web) { scena3d(box, { fallback: 'Modelul 3D nu poate fi afișat pe acest dispozitiv. Restul lecției merge normal.' }); return; }
  scena3d(box, {
    distanta: cfg.distanta || 10,
    autoRotire: 0.2,
    setup(s) {
      const { THREE } = s;
      s.root.rotation.set(cfg.vedere ? cfg.vedere[0] : 0.15, cfg.vedere ? cfg.vedere[1] : -0.4, 0);
      s.renderer.localClippingEnabled = true;
      s.moduri = { plan: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e3) };
      plan = s.moduri.plan;
      s.mod = new THREE.Group(); s.root.add(s.mod);
      s.incarca = import(GLTF_URL).then(({ GLTFLoader }) => new GLTFLoader().loadAsync(new URL(cfg.glb, import.meta.url).href)).then(g => {
        g.scene.traverse(o => {
          if (!o.isMesh || !cuId[o.name]) return;
          const p = cuId[o.name];
          if (p.context) { o.geometry.deleteAttribute('normal'); o.geometry.computeVertexNormals(); o.material = new THREE.MeshStandardMaterial({ color: p.culoare, roughness: 0.8, side: THREE.FrontSide, transparent: true, opacity: p.opac ?? 0.1, depthWrite: false, clippingPlanes: [plan] }); o.userData.context = true; ctx3d[o.name] = o; return; }
          o.geometry.deleteAttribute('normal'); o.geometry.computeVertexNormals();
          o.material = new THREE.MeshStandardMaterial({ color: p.culoare, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, clippingPlanes: [plan], transparent: (p.opac ?? 1) < 1, opacity: p.opac ?? 1 });
          o.material.depthWrite = (p.opac ?? 1) >= 1;
          parte3d[o.name] = o;
        });
        toate.forEach(p => { if (!parte3d[p.id] && !ctx3d[p.id]) console.warn('organ3d: lipsește piesa', p.id); });
        s.mod.add(g.scene);
        stil();
      }).catch(() => { box.classList.add('fara3d'); box.innerHTML = '<p>Modelul 3D nu s-a putut încărca. Restul lecției merge normal.</p>'; });
    },
    frame(s) {
      if (tintaPoz) { s.mod.position.lerp(tintaPoz, 0.12); if (s.mod.position.distanceTo(tintaPoz) < 0.002) tintaPoz = null; }
      // tăietura merge odată cu modelul: planul se rotește împreună cu el
      if (!cfg.taie) return;
      if (s.catre) {   // întoarce lin modelul spre tăietură, până atinge utilizatorul modelul
        const r = s.root.rotation;
        r.x += (s.catre[0] - r.x) * 0.08; r.y += (s.catre[1] - r.y) * 0.08;
        if (Math.abs(s.catre[1] - r.y) < 0.01) s.catre = null;
      }
      const V = s.THREE.Vector3, ax = cfg.taie.axa === 'z' ? [0, 0, 1] : [1, 0, 0];
      s.mod.updateWorldMatrix(true, false);
      const n = new V(...ax).negate().transformDirection(s.mod.matrixWorld);
      const punct = new V(...ax).multiplyScalar(cutC).applyMatrix4(s.mod.matrixWorld);
      plan.normal.copy(n); plan.constant = -n.dot(punct);
    },
  }).then(async s => {
    if (!s) return;
    scena = s;
    const cv = s.renderer.domElement;
    cv.addEventListener('pointerdown', () => { s.misca = false; s.catre = null; });
    // atingere (fără tragere) = alege piesa din față
    let p0 = null;
    cv.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY }; });
    cv.addEventListener('pointerup', e => {
      if (!p0 || Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > 6) return;
      const r = cv.getBoundingClientRect(), THREE = s.THREE;
      const rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), s.camera);
      const hit = rc.intersectObjects(Object.values(parte3d).filter(m => m.visible), false)
        .find(x => plan.distanceToPoint(x.point) >= 0 && x.object.material.opacity >= 0.2);
      if (hit) return alege(hit.object.name);
      // piese mici (ex. hipofiza): alege piesa al cărei centru e cel mai aproape de deget (sub ~34 px)
      let best = null, bd = 34;
      Object.values(parte3d).filter(m => m.visible).forEach(m => {
        const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).project(s.camera);
        const d = Math.hypot((c.x * 0.5 + 0.5) * r.width - (e.clientX - r.left), (-c.y * 0.5 + 0.5) * r.height - (e.clientY - r.top));
        if (d < bd) { bd = d; best = m; }
      });
      if (best) alege(best.name);
    });
  });
}
