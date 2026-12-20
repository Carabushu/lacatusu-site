# lacatusu.com

Site static publicat cu GitHub Pages din ramura `main` (fiecare push pe `main` se publică în ~1 minut pe https://lacatusu.com). HTML + CSS + JavaScript simplu, fără framework. Site-ul găzduiește mai multe proiecte ale lui Ciprian, foarte diferite între ele; primul e „Învață altfel” (lecții de clasa a VII-a). Ciprian scrie în română: răspunde-i în română, pe înțeles (nu e programator).

## Proiectele și pagina de start (citește asta pentru orice proiect nou)

- Pagina de start `index.html` se **generează** din `proiecte.yaml` (de `tools/pagina_start.py`, apelat și de `tools/build.py`). Nu edita `index.html` direct.
- Un proiect = un bloc în `proiecte.yaml` (`id`, `vizibil`, `titlu`, `eticheta`, `descriere`, `link`, `buton`, `culoare`, `culoare2`, `desen` sau `pictograma`; câmpurile sunt explicate în capul fișierului). Ordinea din fișier e ordinea de pe pagină.
- **Ascunde / arată**: `vizibil: false` scoate cardul de pe pagina de start, fără să șteargă nimic; pagina proiectului rămâne la adresa ei (ascuns ≠ secret: repo-ul e public). `vizibil: true` îl readuce.
- **Proiect nou**: (1) folder propriu în rădăcină, numit ca `id`-ul (ex. `fotbal-alex/`), cu `index.html` care merge singur (CSS/JS în folder sau inline) și un link înapoi spre `../index.html` (lacatusu.com); (2) bloc nou în `proiecte.yaml`; (3) desenul cardului, opțional, ca SVG propriu în `continut/pagina-start/<id>.svg` (viewBox ~400×300, fără text), altfel un emoji în `pictograma`; (4) `python3 tools/build.py`, verifică pagina la 390 și 1000 px, commit sursa + `index.html`, push pe `main`. Nu atinge alte proiecte.
- Generatorul verifică: câmpurile obligatorii, id-uri unice, culori `"#rrggbb"` între ghilimele, că linkul și desenul există.
- `.github/workflows/genereaza.yml` rulează `tools/build.py` la fiecare push pe `main` care schimbă `proiecte.yaml`, `continut/` sau `tools/` și salvează paginile refăcute. Așa merge și editarea direct pe github.com. Dacă ai generat local, nu face nimic.
- **Fără costuri pentru vizitatori**: doar fișiere statice. Fără AI, server sau bază de date la vizită. Date care se schimbă (ex. rezultatele meciurilor de ieri) se aduc cu o sarcină programată GitHub Actions (`.github/workflows/<id>.yml`, `on: schedule` cu cron în UTC + `workflow_dispatch`) care scrie un fișier JSON în folderul proiectului (ex. `fotbal-alex/date.json`) și îl face commit; pagina îl citește cu `fetch`. Cheile de API stau doar în Settings → Secrets and variables → Actions, niciodată în repo. Alege surse gratuite, cu termeni care permit folosirea, și scrie sursa în pagină.
- **Statistici de vizite (GoatCounter)**: fiecare pagină publicată are scriptul GoatCounter înainte de `</head>` (gratuit, fără cookie-uri, fără banner GDPR; panoul: https://lacatusu.goatcounter.com). Nu-l scrie de mână: `tools/statistici.py` (rulat singur la finalul lui `tools/build.py`) îl pune în toate `.html` din afara lui `continut/`, inclusiv în paginile scrise de mână și în proiectele noi. Codul contului e doar în `tools/statistici.py` (`COD`). Nu adăuga Google Analytics sau alte trackere cu cookie-uri (vizitatorii sunt copii din UE).
- **Google (Search Console)**: `tools/seo.py` (rulat singur de `tools/build.py`, înainte de statistici) scrie `sitemap.xml` și `robots.txt` în rădăcină și pune în `<head>` al fiecărei pagini blocul `<!-- seo -->…<!-- /seo -->` (canonical + Open Graph, din `<title>` și `<meta name="description">`). Nu le edita de mână. Paginile cu `noindex` și folderele proiectelor cu `vizibil: false` nu intră în sitemap. Fiecare pagină nouă are nevoie de un `<title>` și o `<meta name="description">` proprii, scrise cum caută oamenii (subiectul întâi, apoi materia și clasa). Titlurile lecțiilor le face generatorul: „<titlu> – <materie> clasa a VII-a, lecție interactivă” (`nume_scurt` din `materie.yaml` scurtează materia); descrierea vine din cheia `descriere` a lecției. Site-ul e verificat în Search Console ca proprietate de tip Domain (TXT la GoDaddy).
- Repo-ul e public: nu pune date personale (adrese, școli, telefoane, nume complete ale copiilor) în pagini sau în YAML.
- Instrucțiunile pentru Ciprian (fără cod): `docs/proiecte-pe-lacatusu.md`. Ține-le la zi dacă schimbi procedura.

# Învață altfel

## Generatorul (important)

Lecțiile, cuprinsurile materiilor și `intrebari.js` se **generează** din `continut/`:

```
pip install -r requirements.txt
python3 tools/build.py
```

- `continut/<materie>-<clasa>/materie.yaml`: numele, culoarea, clasa CSS, unitățile din manual și ce lecții are fiecare unitate.
- `continut/<materie>-<clasa>/<slug>.yaml`: o lecție (text Markdown cu scurtături, întrebări, surse). Model complet: `continut/MODEL.yaml`. Scurtăturile sunt descrise la începutul lui `tools/build.py`.
- `continut/<materie>-<clasa>/<slug>.<nume>.html`: laboratorul interactiv al lecției, inclus cu `[[lab nume]]`.
- `continut/<materie>-<clasa>/teste-u<N>.yaml`: banca testelor recapitulative ale unității N (model: `continut/MODEL-teste.yaml`). Generatorul face `invata-altfel/<materie>-<clasa>/teste-u<N>.html`: 10 teste a câte 10 întrebări (I. 4 alegere, II. 3 A/F, III. completare, IV. asociere, V. aplicație), 9 p + 1 p din oficiu, notă rotunjită; linkurile din cuprins, lecții și Exersează apar singure. Motorul: `invata-altfel/teste.js` (generic, nu-l modifica pentru o unitate).
- **Nu edita direct** fișierele generate (`invata-altfel/<materie>-<clasa>/*.html`, `invata-altfel/intrebari.js`, `teste-u*.html`): se suprascriu. Editează YAML-ul și rulează generatorul. Commit atât sursa, cât și fișierele generate (GitHub Pages servește HTML-ul).
- Fișierele scrise de mână: `invata-altfel/index.html`, `exerseaza.html`, `quiz.js`, `teste.js`, `style.css`, `lab3d.js`, `harta.js`, `analiza.js`, `franceza.js`, `pagina.js`, `pasi.js`, `sortare.js` (hărțile din `harti/` se fac cu `tools/harti.py`).
- `invata-altfel/pagina.js` (inclus de generator în fiecare lecție): bara de progres a citirii, secțiunea curentă luminată în bara de secțiuni, „Tu ce crezi?” cu butoane și textul din desenele SVG mărit spre 12 px pe telefon (cel mult +25%, doar dacă etichetele nu se suprapun). Tot el face atingibili în text termenii din glosarul lecției („Cuvinte de știut”): prima apariție din fiecare secțiune arată definiția la atingere (și la hover pe calculator), cu formele cu articol sau de plural (glandă → glandele); un termen cu majusculă se caută doar cu majusculă; nu se aplică la franceză (acolo italicul se citește cu voce). De aceea, în glosar, termenul se scrie la forma de bază, cum apare în text (ex. „număr atomic (Z)”), iar definiția e scurtă. Butonul „Lecția următoare” îl pune generatorul, după ordinea din `materie.yaml`.
- Indicii care „cheamă” copilul (tot `pagina.js`, pentru toate lecțiile): un „Tu ce crezi?”, o „Verifică rapid” sau un `.lab` care stă pe ecran ~2 s neatins primește o etichetă în colț și pulsează de 3 ori; prima atingere îl oprește. Textul se alege singur după conținut: `.scena3d` → „↻ Trage ca să rotești”, `.lab.pasi` → „▶ Apasă pașii, pe rând”, `.lab.sortare` → „👆 Încearcă să sortezi”, `.harta` → „👆 Atinge harta”, `id="lab-an-…"` (analiză) → „👆 Atinge un cuvânt”, `input[type=range]` → „↔ Trage cursorul”, altfel „👆 Atinge și încearcă”. Laboratoarele noi nu au nevoie de nimic în plus; nu pune `position` pe `.lab` (eticheta e poziționată față de el).

## Probleme pas cu pas și „Rândul tău” (orice materie)

- Fără cod, în YAML (cheia `md`). `:::rezolvat Titlu`: textul de la început e cerința, apoi câte un rând `- pas`, iar după pași un text opțional (concluzia). Pe pagină pașii apar pe rând („Pasul următor (2 din 4) ▸” sau „Arată tot”), iar concluzia apare la final. Fără JavaScript se văd toți. Trebuie să aibă cel puțin 2 pași.
- `:::randul Titlu` („Rândul tău”), pus imediat după exemplul rezolvat: problema, apoi rândurile `raspuns: 2,5 | mol` (număr, cu virgulă, sau text, de exemplu `Na2S`, cu unitatea după `|`, opțional), opțional `toleranta: 0,1` (implicit răspunsul trebuie să fie exact; pune toleranță doar când e vorba de rotunjiri), `indiciu: …` și `rezolvare: …` (Markdown, pe un rând). Elevul scrie răspunsul și îl verifică pe loc. Numerele acceptă virgulă, punct și „5 000”. Textul ignoră spațiile, iar cifrele mici (Na₂S) sunt egale cu cele normale; dacă diferă doar literele mari sau mici, apare un mesaj de atenționare. După o greșeală e îndemnat spre indiciu, după două poate deschide rezolvarea; la răspuns corect, rezolvarea se deschide singură. Logica e în `pagina.js` (secțiunea 7).
- Problema din „Rândul tău” e nouă, nu copiată din manual, și are un singur răspuns. Toate lecțiile (în afară de cele scrise cu cheia `html`) au deja exemplul principal ca `:::rezolvat`, iar cele mai multe și un `:::randul`; o lecție nouă face la fel. Ce fel de răspuns, pe materii: rezultatul unui calcul (chimie, fizică, matematică), un termen (biologie: *biceps*, *insulina*), un an sau un nume (istorie), funcția sau cazul unui cuvânt (română), o formă (franceză: *journaux*, *mettez*). La cuvinte, scrie variantele acceptate cu ` / ` (`raspuns: atribut adjectival / atribut`); majusculele, punctuația și diacriticele lipsă sunt iertate (cu o notă), doar formulele chimice cer literele mari exact. Fără „Rândul tău” la lecțiile unde ar fi nepotrivit (ex. Holocaustul) sau unde nu există un singur răspuns scurt (compuneri, texte de citit). Exemple: `continut/fizica-7/presiunea.yaml`, `chimie-7/calcule.yaml`, `chimie-7/formulele.yaml` (Na₂S), `biologie-7/muschii.yaml`, `istorie-7/al-doilea-razboi.yaml`, `romana-7/adverbul.yaml`, `franceza-7/pluriel-noms.yaml`.

## Animații pas cu pas (orice materie)

- Motorul comun `invata-altfel/pasi.js` (script clasic, `window.Pasi`, fără biblioteci): un desen SVG se construiește în pași, cu butoane ◀ 1 2 3 … ▶ și „Redă tot”, plus explicația fiecărui pas (citită și de cititoarele de ecran). Instrucțiunile sunt în capul fișierului: elementele au `data-p="nume"`, iar fiecare pas spune ce se schimbă (`o` opacitate, `x`/`y` deplasare, `s` mărire, `sx`/`sy` mărire pe o singură direcție (bare, fire, coloane de lichid), `r` rotire în grade, `f`/`st`/`w` culori, `t` text, `d` întârziere pentru „pe rând”). Rotirea și `sx`/`sy` se fac în jurul centrului elementului sau al punctului dat cu `data-o="x y"` (ex. sprijinul pârghiei). `t` schimbă doar elemente fără copii (un text), nu un `<g>`. Stările se adună, deci Înapoi și săriturile merg corect; la „mișcare redusă” schimbările se fac pe loc.
- Un astfel de fișier e tot un laborator (`continut/<materie>-<clasa>/<slug>.<nume>.html`, `<div class="lab pasi">`, inclus cu `[[lab nume]]`), cu `<script src="../pasi.js"></script>` înaintea scriptului lui. Se pune lângă textul pe care îl explică, ca o completare: nu înlocuiește laboratorul cu Explorează / Provocare, iar pașii se scriu și în text.
- Desenele din script: `const u = Pasi.unelte(svg)` dă `u.el(tag, atribute, text)`, `u.atom({x, y, simbol, text, straturi, p})` (atom cu straturi și electroni; părțile se numesc `p`, `p-n`, `p-s{i}`, `p-e{i}-{j}`) `u.puncte({x, y, n, p, start})` (electronii de valență ca puncte în jurul simbolului, `p-d{k}`) `u.sageata(x1, y1, x2, y2, {c, p, w, o})` (forțe, viteze), `u.unghi(V, A, B, {r, c, p, text})` (arcul unghiului AVB, cu măsura) și `u.drept(V, A, B, {p})` (semnul de unghi drept). `Pasi.unelte(alt <g>)` desenează într-un grup (ex. tot ce se rotește împreună). Detalii în capul lui `pasi.js`.
- Exemple (toată chimia U3–U4 are câte una): `continut/chimie-7/formulele.cruce.html` (regula în cruce, Al₂O₃), `invelisul.umplere.html` (calciul își umple straturile), `atomul.construieste.html` (Na din p, n, e), `izotopi.media.html` (100 de atomi → 35,5), `tabelul.loc.html` (locul Al în tabel), `metalele.izoelectronic.html` / `nemetalele.izoelectronic.html` (ion ↔ gaz rar), `compusii-ionici.transfer.html` (Na → Cl), `moleculele.hcl.html` (pereche comună), `valenta.apa.html` (mâinile atomilor), `masa-molara.pachete.html` (36 g apă = 2 mol), `calcule.fier.html` (% Fe în Fe₂O₃), `ioni-molecule.doua-cai.html` (ionic vs. molecular). Fizica U4–U5 are și ea câte una în fiecare lecție, de ex. `continut/fizica-7/parghia.ranga.html` (rotire în jurul sprijinului), `scripetele.mobil.html` (fire care se scurtează cu `sy`), `centrul-greutate.carton.html` (cartonul agățat din două găuri), `presiunea-atmosferica.tub.html` (Torricelli), `legea-arhimede.cub.html`. Matematica U4–U5 are câte o demonstrație animată în fiecare lecție, de ex. `continut/matematica-7/paralelogramul.laturi.html` (triunghiul rotit cu 180° peste celălalt), `linia-mijlocie.simetric.html`, `trapezul.linia.html`, `tangente.cioc.html` (oglindire cu `sy: -1`), `unghi-inscris.cazul1.html`. Biologia are și ea câte una în fiecare lecție, de ex. `continut/biologie-7/ochiul.drum.html` (lumina → retină → nervul optic → lobul occipital), `articulatiile.antagonisti.html` (antebrațul rotit în jurul cotului, bicepsul și tricepsul schimbate între contractat și relaxat), `pancreasul.balanta.html` (termometrul glicemiei cu `sy`), `oasele.experiment.html` (osul în oțet și osul ars), `integrarea.reflex.html`; un lanț simplu de etape (casete în șerpuire, cu un punct care trece prin ele) e în `nasul.drum.html` și `pielea.drum.html`: copiază-l și schimbă doar textele. La istorie (doar unde ajută, multe lecții au hărți și axe): `continut/istorie-7/crize-economice.domino.html` (falimentele în lanț), `comunism-nazism.alegeri.html` (bare care cresc cu `sy`), `reconstructia.marshall.html`, `drepturile-omului.vot.html` (58 de puncte colorate pe rând), `lumea-contemporana.poli.html`, `femeia.razboi.html` (lanț), `uniunea-europeana.lege.html` (drumul unei legi), `sua.lege.html` (ramificație: semnătură sau veto), `razboiul-rece.podaerian.html` (avioane care zboară pe culoare). La gramatică (română, franceză), cuvintele se așază măsurându-le cu `getComputedTextLength()` (cu `style: 'white-space:pre'`, altfel spațiile dispar) și se mută cu `x`: `continut/romana-7/pronumele-posesiv.nastere.html`, `pronumele-relativ.leaga.html`, `adjectivul-de-intarire.trei.html`, `numeralul.ordinal.html`, `pronumele-demonstrativ.adjectiv.html`, `adverbul.adjectiv.html` (arce cu întrebarea), `continut/franceza-7/futur-simple.ordine.html` (ne … pas și inversiunea), `degres-comparaison.fleuves.html`, `pluriel-noms.terminatii.html` (terminația schimbată cu `t`; propozițiile franceze în `<g class="fr">` se pot asculta). Potrivit pentru: construcții geometrice, circuite, cronologii, procese din biologie, analiza unei fraze.

## Jocul de sortare (orice materie)

- Motorul comun `invata-altfel/sortare.js` (script clasic, fără biblioteci) face jocul „pune fiecare lucru în cutia lui”: modul „Fișa” (cutiile cu tot ce intră în ele; atingi un termen și vezi explicația) și „Provocare” (atingi o carte, apoi cutia; corect = intră în cutie cu explicația, greșit = se scutură; scor din prima încercare, „Încă o dată”).
- Nu se scrie cod: în YAML (cheia `md`) se pune un bloc `:::sortare Titlu` cu rândul `cutii: A | B | C`, apoi câte un rând `- carte | numărul cutiei (de la 1) | explicație (opțional)`; opțional `nota: …` (sub fișă), mai multe seturi cu `## Întrebarea setului` + propriul `cutii:`, și `runda: 12` (câte cărți alese la întâmplare în Provocare). Generatorul face fișa în HTML (se vede și fără JavaScript) și adaugă singur scriptul în pagină; un rând greșit oprește build-ul.
- Exemple: `continut/istorie-7/democratie-totalitarism.yaml` (2 cutii, cu explicații), `continut/chimie-7/nemetalele.yaml` (metal/nemetal după electronii de valență), `continut/biologie-7/locomotia.yaml` (recapitulare: 6 seturi, `runda: 12`). Potrivit pentru clasificări de la test (tipuri de oase, regimuri, părți de vorbire, metale/nemetale, cauze/consecințe), nu pentru ordine sau desene (acolo `pasi.js`).

## Modele 3D în laboratoare (three.js)

- three.js r187 (MIT) stă în `invata-altfel/lib/three/` (build oficial micșorat, fără CDN; vezi `CITESTE.md` acolo). Nu-l modifica și nu-l încărca direct.
- Helperul comun `invata-altfel/lab3d.js` (`scena3d`, `eticheta`): aduce three.js abia când laboratorul ajunge pe ecran (celelalte pagini nu-l încarcă deloc), rotire cu degetul/mouse-ul (pe telefon, tragerea sus/jos derulează pagina), rotire automată lentă (oprită la „mișcare redusă”), pauză când nu e pe ecran, mesaj dacă nu există WebGL. Instrucțiunile de folosire sunt în capul fișierului.
- Un laborator 3D e un fișier `continut/<materie>-<clasa>/<slug>.<nume>.html` cu `<div class="scena3d" role="img" aria-label="...">` și `<script type="module">import { scena3d } from '../lab3d.js'; ...</script>`, inclus cu `[[lab nume]]` (merge și în secțiunile cu cheia `html`, pe rând separat). Interfața (butoane, texte, provocare) se pornește imediat, fără să aștepte modelul; tot ce ține de model verifică dacă scena există (`null` = fără WebGL), ca laboratorul să meargă și fără 3D.
- Exemplu complet: `continut/chimie-7/atomul.atom3d.html` (atomul primelor 20 de elemente, cu mod Explorează și Provocare). Folosește 3D doar unde ajută la înțelegere (atomi, molecule, cristale, corpuri geometrice, organe), cel mult un model 3D pe pagină, cu forme simple (sfere, cilindri), fără fișiere de modele mari.
- Verificare: în Chromium headless WebGL merge cu `--enable-unsafe-swiftshader --use-angle=swiftshader`; testează și cu `--disable-3d-apis` (trebuie să apară mesajul, iar restul laboratorului să meargă).

## Hărți animate în laboratoare (istorie, geografie)

- Motorul comun `invata-altfel/harta.js` (`harta(lab, cfg)`): hartă SVG cu cadre pe ani (cursor, ▶, ◀/▶|), culori și legendă pe cadru, săgeți, puncte, linii, etichete, „atinge o țară” (Explorează) și provocări „atinge pe hartă”. Instrucțiunile sunt în capul fișierului. Harta se încarcă abia când laboratorul ajunge pe ecran.
- Hărțile sunt JSON-uri în `invata-altfel/harti/` (piese = regiuni, `b` = granițele pe „ere”), făcute cu `python3 tools/harti.py` (rulat de mână, nu de build; are nevoie de `pip install shapely`). Nu edita JSON-urile de mână: schimbă `tools/harti.py` și rulează-l.
- Surse: Natural Earth (domeniu public) pentru granițele de azi, județe, landuri, râuri; historical-basemaps (A. Ourednik, GPL-3.0) pentru granițele din 1930 și 1938. Sursa și „hartă simplificată / aproximativ” se scriu sub fiecare hartă.
- Exemple: `continut/istorie-7/relatii-internationale.harta.html` (Europa 1933–1939), `democratie-totalitarism.regimuri.html`, `razboiul-rece.cortina.html`, `al-doilea-razboi.harta.html`, `uniunea-europeana.extindere.html`. Schemele care nu sunt hărți (ex. `razboiul-rece.berlin.html`) se desenează direct în SVG, cu nota „schemă, nu la scară”.

## Limbi străine (franceză): pronunție și laboratoare

- Ajutorul comun `invata-altfel/franceza.js` (script clasic, `window.FR`): în lecțiile de franceză, orice text în *italic* din articol, hero, glosar (`dt`) și orice element `.fr` se poate atinge ca să fie citit cu vocea franceză a dispozitivului (Web Speech API, gratuit, fără server). De aceea, în YAML-urile de franceză, italicul se folosește **doar pentru text francez**.
- Laboratoarele îl includ cu `<script src="../franceza.js"></script>` înaintea scriptului lor: `FR.spune`, `FR.moduri` (tab-urile `[data-m]` + blocuri `[data-mod]`), `FR.galerie` / `FR.gaseste` (desene atingibile, „ascultă și găsește”), `FR.provocare` (întrebări cu variante, scor) și `FR.desene` (desene SVG de haine și accesorii). Instrucțiunile sunt în capul fișierului.
- Exemple: `continut/franceza-7/les-vetements.garderobe.html`, `comparer-qualites.balance.html`, `defile-de-mode.tenue.html`. Textele din manual (dialoguri, lecturi) nu se copiază: se scriu altele, pe aceeași temă.

## Analiza gramaticală animată (română)

- Motorul comun `invata-altfel/analiza.js` (`analiza(lab, cfg)`): propoziții cu cuvinte atingibile; la atingere apar săgeata de la cuvântul de care depinde (cu întrebarea pe ea) și fișa de analiză rând cu rând (felul, persoana, numărul, cazul, funcția). Mod „Provocare”: elevul atinge cuvântul de care depinde, apoi alege funcția. Instrucțiunile sunt în capul fișierului (`|` = cuvinte lipite cu cratimă, `tip: 'inter'` subiect ↔ predicat, `tip: 'ternar'` nume predicativ, `cap: null` fără funcție).
- Exemple: `continut/romana-7/pronumele-personal.analiza.html`, `combinatii-pronume.analiza.html`, `numeralul.analiza.html`, `adverbul.analiza.html`. Propozițiile sunt create pentru exercițiu (sau citate scurte deja folosite în lecție).
- Alte animații la română (SVG simplu, script inline): `structura-dramatic.scena.html` (didascaliile jucate pe o scenă), `spatiul-timpul.muntele.html` (momentele subiectului, ordinea povestirii), `textul-dramatic.labirint.html`, `semnificatii-loturi.roata.html` (roata Fortunei); 3D: `arta-spectacolului.teatru3d.html` (teatrul, cine lucrează unde; listă de butoane ca rezervă fără WebGL).

## Structură

- `index.html`: pagina de start lacatusu.com, generată din `proiecte.yaml` (vezi mai sus).
- `invata-altfel/index.html`: alegerea materiei. Fiecare materie/clasă nouă primește un bloc colorat aici.
- `invata-altfel/<materie>-<clasa>/index.html`: cuprinsul materiei (unitățile din manual; lecțiile gata au link, restul „În lucru”).
- `invata-altfel/<materie>-<clasa>/<slug>.html`: o lecție. Slug scurt, fără diacritice (ex. `gustul`, `atomul`).
- `invata-altfel/intrebari.js`: banca de întrebări (`window.BANK`), câte o intrare pe lecție, indexată după slug: slug-ul trebuie să fie unic în toate materiile (generatorul oprește build-ul la duplicat; de aceea recapitulările au nume proprii, ex. `echilibrul-corpurilor`).
- `invata-altfel/quiz.js`: motorul întrebărilor și repetarea la distanță. Nu-l modifica pentru o lecție anume.
- `invata-altfel/style.css`: stilul comun. Clasa de pe `<body>` dă culoarea materiei (`bio` roșu #c1121f, `chem` albastru #0b4f8a, `ist` maro #7a4410, `fiz` violet #5a2d91). O materie nouă primește o clasă nouă cu `--acc`/`--acc2` și o culoare proprie.
- `invata-altfel/img/`: fotografii WebP (max ~700 px lățime), nume fără diacritice.
- `invata-altfel/exerseaza.html`: exersarea; citește automat toate lecțiile din BANK.

Lecțiile de referință: `continut/biologie-7/gustul.yaml` și `continut/chimie-7/atomul.yaml` (convertite din HTML, folosesc cheia `html`; lecțiile noi folosesc `md`, mult mai scurt).

## Reguli de conținut (cerute de Ciprian)

- Limba: română, cu diacritice corecte (ș, ț cu virgulă). Ton cald, la persoana a II-a („tu”), pentru elevi de 12–15 ani.
- Lecția urmează programa și conținutul lecției din manual: tot ce se cere la test trebuie să fie în pagină, cu termenii din manual.
- Doar informații reale, verificate. Orice fapt care nu e în manual (date, nume, cifre, curiozități) se verifică pe web și apare în „Surse”.
- Unde manualul e depășit sau greșit: caseta „Ce cere testul (după manual)” + caseta „Ce știe știința azi” (titlul coloanei a doua din `:::test` se schimbă cu cheia `azi` din `materie.yaml`; la istorie: „Ce știu istoricii azi”). Elevul scrie la test ce cere manualul, dar află și adevărul.
- Nu copia text sau figuri din manual (drepturi de autor). Rescrie, desenează SVG propriu, sau folosește imagini libere.
- Imagini: doar domeniu public / CC0 / CC BY / CC BY-SA, de pe Wikimedia Commons sau surse publice (NASA, CDC, NIST). Autorul, licența și linkul spre pagina fișierului apar în `figcaption`.
- Fără puncte, insigne sau jocuri fără legătură cu materia.

## Structura unei lecții (în această ordine)

1. Hero colorat: materia · unitatea, titlu-întrebare captivant, 1–2 propoziții, etichete (durată, nr. întrebări), un desen SVG.
2. Bara de secțiuni (`.toc`), cu ancore.
3. „Înainte să citești: tu ce crezi?”: cheia `ghiceste`, cu `variante` scrise „a) … · b) … · c) …” (devin butoane) și `raspuns` care începe cu litera corectă (ex. `**b)**`); generatorul oprește build-ul dacă nu le găsește.
4. Secțiuni scurte (`<h2 id="...">`), fiecare urmată de `<div class="mini" data-at="<id>"></div>` (1–2 întrebări „Verifică rapid”).
5. Cel puțin un „Laborator” interactiv (`<div class="lab">`): desen SVG pe care elevul îl atinge sau îl modifică, cu mod „explorează” și mod „provocare/găsește”. Script inline, vanilla JS, în bloc `{ }`.
6. „Exemplu rezolvat” (`:::rezolvat`, pas cu pas, urmat de `:::randul` „Rândul tău” unde se potrivește), „În România” (casetă `.box.ro`) cu un fapt românesc verificat, experiment acasă sigur (dacă se potrivește).
7. „Pe scurt” (5–6 puncte = tot ce trebuie știut la test), „Greșeli frecvente” (`ul.err`, greșit → corect).
8. „Verifică-te”: `<div id="quiz"></div>` (întrebările cu `at:'final'`, 7–8 bucăți, tipuri amestecate).
9. „Surse”, aside cu glosar și „Despre această pagină” (lucrare independentă, neverificată încă de un profesor).
10. Antetul, bara de secțiuni, `body`, scripturile și subsolul le pune generatorul.

## Întrebările (cheia `intrebari` din YAML-ul lecției)

- Generatorul le adună în `invata-altfel/intrebari.js` și verifică id-urile duplicate și secțiunile inexistente.
- Fiecare întrebare: `id` unic și **niciodată schimbat** (repetarea salvată pe dispozitive depinde de el; prefix scurt pe lecție, ex. `g-m1`, `a-3`), `at` (id-ul secțiunii pentru mini-întrebări sau `'final'`), `sec` (secțiunea la care trimite „Recitește paragraful”), `t` (`mcq`, `tf`, `num`, `match`), `q`, `e` (explicație), plus `o`/`a` sau `pairs`.
- Întrebările seamănă cu cele de la test (adevărat/fals, asociere, calcul, completare), cu explicație care spune de ce.

## Verificare înainte de push

- `node --check` pe fiecare script; test în jsdom sau Chrome headless (`google-chrome --headless=new --screenshot`) servind folderul cu `python3 -m http.server`: zero erori în consolă, mini-întrebările și laboratorul răspund, aspect bun la 390 px și 1000 px lățime.
- Adaugă slug-ul lecției la unitatea ei în `materie.yaml` (cuprinsul se regenerează) și actualizează „Disponibil acum” în `invata-altfel/index.html`.
