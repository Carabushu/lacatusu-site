// Modele 3D în laboratoare, cu three.js (biblioteca stă în lib/three/, fără CDN).
// Folosire într-un laborator (continut/<materie>-<clasa>/<slug>.<nume>.html):
//
//   <div class="scena3d" role="img" aria-label="ce se vede"></div>
//   <script type="module">
//   import { scena3d } from '../lab3d.js';
//   const s = await scena3d(document.querySelector('#lab-x .scena3d'), {
//     distanta: 12,                         // cât de departe stă camera
//     setup({ THREE, root }) { ... },       // construiești modelul în root (Group)
//     frame({ THREE, root }, dt) { ... },   // opțional: animație, dt în secunde
//   });
//   if (s) { ... }                          // null = fără WebGL: apare un mesaj în locul modelului
//   </script>
//
// Ce face singur: aduce three.js abia când laboratorul ajunge pe ecran (paginile rămân ușoare),
// rotire cu degetul sau mouse-ul (pe telefon, tragerea în sus/jos derulează pagina),
// rotire lentă automată, oprită dacă dispozitivul cere „mișcare redusă” sau dacă s.misca = false,
// pauză când modelul nu e pe ecran, redimensionare, mesaj dacă dispozitivul nu are WebGL.

const THREE_URL = new URL('./lib/three/three.module.min.js', import.meta.url).href;
const MESAJ = 'Modelul 3D nu poate fi afișat pe acest dispozitiv. Restul lecției merge normal.';

export function areWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

function cand_vizibil(el) {
  return new Promise(res => {
    if (!('IntersectionObserver' in window)) return res();
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { io.disconnect(); res(); }
    }, { rootMargin: '400px' });
    io.observe(el);
  });
}

function fara3d(box, text) {
  box.classList.add('fara3d');
  box.innerHTML = `<p>${text || MESAJ}</p>`;
  return null;
}

export async function scena3d(box, { distanta = 12, fov = 40, setup, frame, fallback, autoRotire = 0.25 } = {}) {
  if (!areWebGL()) return fara3d(box, fallback);
  box.innerHTML = '<p class="incarc">Se încarcă modelul 3D…</p>';
  await cand_vizibil(box);
  let THREE;
  try { THREE = await import(THREE_URL); } catch (e) { return fara3d(box, fallback); }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return fara3d(box, fallback); }
  box.innerHTML = '';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 500);
  camera.position.set(0, 0, distanta);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x556677, 1.8));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(5, 7, 9);
  scene.add(sun);
  const root = new THREE.Group();
  root.rotation.x = 0.35;
  scene.add(root);

  const redus = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = { THREE, scene, camera, renderer, root, misca: !redus, distanta };

  // Rotire cu degetul / mouse-ul, cu puțină inerție.
  const cv = renderer.domElement;
  let trage = null, vx = 0, vy = 0;
  cv.addEventListener('pointerdown', e => { trage = { x: e.clientX, y: e.clientY }; vx = vy = 0; cv.setPointerCapture(e.pointerId); box.classList.add('trage'); });
  cv.addEventListener('pointermove', e => {
    if (!trage) return;
    const dx = e.clientX - trage.x, dy = e.clientY - trage.y;
    trage = { x: e.clientX, y: e.clientY };
    vx = dx * 0.01; vy = dy * 0.01;
    rote(vx, vy);
  });
  const gata = () => { trage = null; box.classList.remove('trage'); };
  cv.addEventListener('pointerup', gata);
  cv.addEventListener('pointercancel', () => { gata(); vx = vy = 0; });
  function rote(dx, dy) {
    root.rotation.y += dx;
    root.rotation.x = Math.max(-1.4, Math.min(1.4, root.rotation.x + dy));
  }

  function marime() {
    const w = box.clientWidth || 300, h = box.clientHeight || w;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  marime();
  if ('ResizeObserver' in window) new ResizeObserver(marime).observe(box);
  else window.addEventListener('resize', marime);

  if (setup) setup(s);

  let ultim = 0, peEcran = true;
  function tick(t) {
    const dt = ultim ? Math.min(0.05, (t - ultim) / 1000) : 0;
    ultim = t;
    if (!trage && (vx || vy)) { rote(vx, vy); vx *= 0.92; vy *= 0.92; if (Math.abs(vx) + Math.abs(vy) < 1e-4) vx = vy = 0; }
    if (s.misca && !trage && !vx && autoRotire) root.rotation.y += dt * autoRotire;
    // camera se apropie / se depărtează lin când se schimbă s.distanta
    camera.position.z += (s.distanta - camera.position.z) * Math.min(1, dt * 4 || 1);
    if (frame) frame(s, s.misca ? dt : 0, t / 1000);
    renderer.render(scene, camera);
  }
  const porneste = () => renderer.setAnimationLoop(peEcran && !document.hidden ? tick : null);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { peEcran = es[0].isIntersecting; ultim = 0; porneste(); }).observe(box);
  }
  document.addEventListener('visibilitychange', () => { ultim = 0; porneste(); });
  porneste();
  return s;
}

// Etichetă text care stă mereu cu fața spre cameră (ex. numele unui strat, al unui organ).
export function eticheta(THREE, text, { culoare = '#4d7fb5', marime = 0.6 } = {}) {
  const c = document.createElement('canvas'), px = 64;
  const ctx = c.getContext('2d');
  ctx.font = `700 ${px}px system-ui, sans-serif`;
  c.width = Math.ceil(ctx.measureText(text).width) + 16; c.height = px + 16;
  ctx.font = `700 ${px}px system-ui, sans-serif`;
  ctx.fillStyle = culoare; ctx.textBaseline = 'middle';
  ctx.fillText(text, 8, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(marime * c.width / c.height, marime, 1);
  return sp;
}
