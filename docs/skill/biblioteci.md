# Biblioteci JS aprobate și capcane (secțiunea 4c din skill)

> Parte din skill-ul `lectie-invata-altfel` (mutată din SKILL.md, Dec 23, cuvânt cu cuvânt). Skill-ul cere citirea acestui fișier înainte de lucrul descris aici. Reguli în vigoare, nu arhivă.

### 4c. Biblioteci JS aprobate (decis cu Ciprian, Dec 18)

Cinci biblioteci pot fi folosite în laboratoare, când chiar ajută. Ele stau în repository, în `invata-altfel/lib/<nume>/`, lângă `lib/three/`. Se încarcă cu `<script>` doar în pagina care le folosește, de preferință abia când elevul ajunge la laborator, cu mesaj de rezervă dacă nu se încarcă. Din pagina unei lecții (`invata-altfel/<materie>-<clasa>/x.html`) calea e `../lib/<nume>/...`. Nu folosi CDN.

| Bibliotecă | Folder | Fișiere | Pentru ce |
|---|---|---|---|
| GSAP 3.15.1 + ScrollTrigger | `lib/gsap/` | `gsap.min.js`, `ScrollTrigger.min.js` | doar pentru ce nu poate `pasi.js`: mișcare pe curbe, transformarea unei forme în alta, animație legată de derulare. Pentru animațiile în pași folosește `pasi.js` (secțiunea 4a) |
| Matter.js 0.20.0 | `lib/matter/` | `matter.min.js` | fizică 2D credibilă: sedimentare, plutire după densitate, ciocniri de particule, difuzie |
| 3Dmol.js 2.5.5 | `lib/3dmol/` | `3Dmol-min.js` | molecule reale din fișiere PDB/SDF/XYZ (apă, CO2, ADN, proteine). Pentru chimie și biologie, în loc să construiești molecula de mână în three.js |
| NGL 2.5.0 | `lib/ngl/` | `ngl.js` | alternativă pentru structuri mari (proteine, ADN); folosește-o doar dacă 3Dmol nu ajunge |
| JSXGraph 1.14.4 | `lib/jsxgraph/` | `jsxgraphcore.js`, `jsxgraph.css` | geometrie și grafice de funcții cu puncte trase cu degetul (matematică, fizică); merge bine pe atingere |
| KaTeX 0.19.1 | `lib/katex/` | `katex.min.js`, `katex.min.css`, `mhchem.min.js`, `auto-render.min.js`, `fonts/*.woff2` | formule și ecuații chimice (`\ce{2H2 + O2 -> 2H2O}`); `mhchem.min.js` se încarcă după `katex.min.js`, iar `katex.min.css` rămâne lângă `fonts/` |
| Leaflet 1.9.4 | `lib/leaflet/` | `leaflet.js`, `leaflet.css`, `images/*.png` | istorie: hărți interactive ușoare, cu hărți istorice în GeoJSON. Pentru axe ale timpului îți ajunge SVG-ul, fără bibliotecă |
| Rapier 0.21.0 (WebAssembly inclus) | `lib/rapier/` | `rapier3d.mjs`, `rapier2d.mjs` | fizică avansată: 3D cu gravitație și ciocniri. Doar când Matter.js în 2D nu mai ajunge |
| GLTFLoader (three 0.187.0) | `lib/three-gltf/` | `loaders/GLTFLoader.js`, `utils/BufferGeometryUtils.js`, `utils/SkeletonUtils.js`, `three/three.module.js`, `three/three.core.js` | biologie: modele 3D de organe și celule ca fișiere `.glb` gata făcute (Sketchfab cu licență CC, baze NIH 3D) încărcate cu loader-ul GLTF din three.js |

Dacă un folder lipsește din repository (verifică cu `ls invata-altfel/lib`), instalează cu `npm install gsap matter-js 3dmol ngl jsxgraph katex` într-un folder temporar, în afara repository-ului, și copiază doar fișierele din tabel: `gsap/dist/`, `matter-js/build/`, `3dmol/build/`, `ngl/dist/ngl.js`, `jsxgraph/distrib/`, `katex/dist/` (cu `contrib/mhchem.min.js`, `contrib/auto-render.min.js` și `fonts/*.woff2`). Pentru Leaflet, Rapier și GLTFLoader: `npm install leaflet @dimforge/rapier3d-compat @dimforge/rapier2d-compat three`, apoi copiază `leaflet/dist/{leaflet.js,leaflet.css,images/*}`, `@dimforge/rapier3d-compat/dist/rapier.mjs` ca `rapier3d.mjs`, `@dimforge/rapier2d-compat/dist/rapier.mjs` ca `rapier2d.mjs`, `three/examples/jsm/loaders/GLTFLoader.js`, `three/examples/jsm/utils/{BufferGeometryUtils,SkeletonUtils}.js` și `three/build/{three.module.js,three.core.js}`; în cele trei fișiere GLTFLoader/utils schimbă `from 'three'` în `from '../three/three.module.js'`. Rapier și GLTFLoader sunt module ES: se încarcă cu `<script type="module">` (cu `await import('../lib/rapier/rapier3d.mjs')`, apoi `await RAPIER.init()`), iar pagina trebuie servită, nu deschisă din `file://`. Dacă site-ul are deja three.js în `lib/three/`, folosește o singură copie: potrivește versiunea lui GLTFLoader cu cea a lui three din site și șterge `three-gltf/three/` dacă nu mai e nevoie de ea, ca să nu ai două versiuni pe aceeași pagină. Fișierele `.glb` nu se instalează cu npm: Ciprian le descarcă și le pune în proiect (cu licența și autorul scrise în pagină); nu le căuta prin sandbox, rețeaua nu le ajunge. Fă commit separat, cu mesajul „Adaugă bibliotecile pentru laboratoare”. Dacă `CLAUDE.md` din repository spune altceva despre KaTeX sau despre generator, are prioritate. Dacă generatorul nu știe să încarce aceste scripturi, le pui în HTML-ul laboratorului (`<slug>.<nume>.html`).

Capcane verificate în Chrome (nu le repeta):
- **Matter.js 0.20**: `Engine.run` e scos din uz și face un singur pas, deci corpurile rămân în aer. Folosește `Matter.Runner.run(Matter.Runner.create(), engine)` și `Render.run(render)`.
- **NGL**: `new NGL.Stage(id)` singur lasă un pătrat negru. Încărcă mereu o structură, de exemplu `stage.loadFile(new Blob([pdb]), {ext:'pdb'}).then(c => { c.addRepresentation('ball+stick'); c.autoView(); })`, și apelează `stage.handleResize()` la `resize`.
- **3Dmol**: `$3Dmol.createViewer(id)`, apoi `addModel(text, 'xyz'|'pdb'|'sdf')`, `setStyle`, `zoomTo()` și `render()`; containerul are nevoie de `position:relative` și înălțime fixă.
- La final în repository, rulează pagina în Chrome headless (`--enable-unsafe-swiftshader --use-angle=swiftshader`) și uită-te la captură: un canvas gol sau negru înseamnă că laboratorul nu merge, chiar dacă nu apare nicio eroare în consolă.

Reguli: o bibliotecă se folosește doar când aduce ceva ce SVG-ul simplu nu poate arăta. Cel mult un model 3D (three.js, 3Dmol sau NGL) pe pagină. Păstrează laboratorul 2D existent și modul „explorează” plus „provocare”. Testează și fără biblioteci încărcate (mesajul de rezervă apare) și la 390 px.
