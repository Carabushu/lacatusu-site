# Animația pas cu pas (pasi.js) (secțiunea 4a din skill)

> Parte din skill-ul `lectie-invata-altfel` (mutată din SKILL.md, Dec 23, cuvânt cu cuvânt). Skill-ul cere citirea acestui fișier înainte de lucrul descris aici. Reguli în vigoare, nu arhivă.

### 4a. Animația pas cu pas (motorul `pasi.js`, decis cu Ciprian, Dec 19)

Pentru fiecare lecție nouă, caută un proces sau o regulă care se înțelege mai bine construită în pași: un atom care cedează un electron, regula în cruce, o construcție geometrică, un circuit, o cronologie, etapele unui proces din biologie sau analiza unei fraze. Dacă există, adaug-o.
- Motorul comun e `invata-altfel/pasi.js` (`window.Pasi`, fără biblioteci, fără GSAP). Instrucțiunile sunt în capul fișierului și în `CLAUDE.md`, secțiunea „Animații pas cu pas”.
- Fișierul se numește `continut/<materie>-<clasa>/<slug>.<nume>.html`. Conține `<div class="lab pasi">` cu un SVG, apoi `<script src="../pasi.js"></script>` înaintea scriptului lui. Se include cu `[[lab nume]]`, imediat după paragraful pe care îl explică.
- Elementele desenului au `data-p="nume"`. `start` dă starea inițială, iar fiecare pas are `titlu`, `text` și `fa` (ce se schimbă: `o`, `x`/`y`, `s`, `sx`/`sy` (bare, fire, coloane), `r` (rotire în grade, în jurul centrului sau al punctului `data-o="x y"`), `f`/`st`/`w`, `t` (doar pe un element fără copii), `d`). Stările se adună, deci săriturile înapoi merg corect. O transformare din pasi înlocuiește atributul `transform` al elementului SVG: pune elementul mutat într-un `<g>` interior.
- Desenele făcute din script folosesc `Pasi.unelte(svg)`: `u.el`, `u.atom` (atom cu straturi și electroni), `u.puncte` (electroni de valență), `u.sageata` (forțe, viteze), `u.unghi` și `u.drept` (geometrie). La gramatică, cuvintele se măsoară cu `getComputedTextLength()` (cu `white-space:pre`). Toate materiile au exemple; lista e în `CLAUDE.md`, secțiunea „Animații pas cu pas”.
- Sunt 3–5 pași, fiecare cu o explicație scurtă, și pașii se regăsesc și în textul lecției. Animația e o completare: nu înlocuiește laboratorul cu Explorează și Provocare.
- Verifică la 390 px, la 1000 px și cu „mișcare redusă”. Treci prin fiecare pas, întoarce-te la pasul 1, apasă „Redă tot” și uită-te la captura ultimului pas, ca să prinzi suprapunerile.
