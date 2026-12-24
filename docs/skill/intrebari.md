# Întrebările: variante care nu se ghicesc, tipuri, misiunea (secțiunea 6 din skill)

> Parte din skill-ul `lectie-invata-altfel` (mutată din SKILL.md, Dec 23, cuvânt cu cuvânt). Skill-ul cere citirea acestui fișier înainte de lucrul descris aici. Reguli în vigoare, nu arhivă.

- **Răspunsul corect nu trebuie să se poată ghici (decis cu Ciprian, Dec 23).** Înainte, corectul era aproape mereu prima variantă (149 din 149 în testele de română). Regulile pentru orice `mcq`, în lecții și în `teste-u<N>.yaml`:
  - **Locul:** `quiz.js` și `teste.js` amestecă variantele la fiecare afișare (funcția `mcqMix`). Nu scoate și nu ocoli amestecarea; orice motor sau pagină nouă cu întrebări grilă amestecă la fel. Variază totuși și în YAML poziția corectă (`a: 0, 1, 2, 3`), nu o lăsa mereu 0: niciun loc nu are mai mult de jumătate din răspunsurile corecte ale fișierului.
  - **Lungimea:** variantele au lungime și formă apropiate. Varianta corectă e cea mai lungă în cel mult o treime din întrebări: scurteaz-o sau scrie variante greșite la fel de detaliate.
  - **Variantele greșite** sunt credibile: greșeli pe care elevii chiar le fac (vezi „Greșeli frecvente”), nu glume sau absurdități.
  - **Explicația (`e`)** nu pomenește locul sau litera („prima variantă”, „răspunsul b”), ci conținutul variantei, fiindcă ordinea se schimbă.
  - „Toate”, „niciunul”, „nu se poate ști” se scriu ultimele în YAML: motorul le lasă la coadă. Un șir I, II, III își păstrează ordinea, deci acolo variază tu răspunsul corect.
  - **Laboratoarele** cu întrebări cu variante folosesc `EN.provocare` / `FR.provocare` (amestecă singure; `fixe` / `fix` doar când ordinea are sens) sau amestecă în scriptul lor.
  - La „Tu ce crezi?” butoanele nu se amestecă: variază de la o lecție la alta litera corectă (nu mereu b).
- Verificare obligatorie după scrierea întrebărilor, din rădăcina repo-ului, pentru lecție și pentru `teste-u<N>.yaml`. Corectează până când niciun loc nu trece de jumătate, corecta e cea mai lungă la cel mult o treime, iar ultima listă e goală:

```
python3 - continut/<materie>-<clasa>/<slug>.yaml <<'PY'
import sys, re, yaml
from collections import Counter
d = yaml.safe_load(open(sys.argv[1], encoding='utf-8'))
Q = [q for q in d['intrebari'] if q['t'] == 'mcq']
loc = Counter(q['a'] for q in Q)
lung = [q['id'] for q in Q if all(len(str(o)) < len(str(q['o'][q['a']])) for i, o in enumerate(q['o']) if i != q['a'])]
ref = [q['id'] for q in Q if re.search(r'(prima|a doua|a treia|a patra|ultima) variant|(varianta|răspunsul|litera) [a-d]\b', str(q.get('e', '')), re.I)]
print(len(Q), 'mcq | locul corect:', dict(loc), '| corecta cea mai lungă:', len(lung), lung, '| explicații cu loc/literă:', ref)
PY
```
- **Tipuri permise (Dec 23, după o defecțiune: 6 lecții de română aveau `t: fill`, pe care `quiz.js` nu-l desena, deci misiunea rămânea blocată):** în lecții (`intrebari`) doar `mcq`, `tf`, `num`, `match` și `fill`. `fill` = propoziție cu `___` (câte un meniu la fiecare spațiu), `a` = lista răspunsurilor în ordinea spațiilor, `o` = variantele; toate răspunsurile trebuie să fie în `o`. `build.py` oprește build-ul pentru alt tip sau pentru un `fill` cu număr greșit de `___`. Nu inventa tipuri noi: dacă ai nevoie de unul, îl adaugi întâi în `quiz.js` (`html` + `grade`) și în `teste.js`, apoi în build, apoi rulezi testul de randare. În teste (`teste-u*.yaml`) se folosesc aceleași tipuri, plus `aplicatie: true`.
- **„Verifică-te” e o MISIUNE (seif cu lăcate, decis cu Ciprian, Dec 20)**, făcută automat de `quiz.js` pentru orice lecție, fără nimic în YAML. Întrebările cu `at:'final'` sunt lăcatele (corect = lăcat verde; greșit = lăcat roșu, cu explicație, și intră la repetare); seiful se deschide la ≥ 3/4 din lăcate, confetti la toate. Butonul „Altă rundă” aduce același număr de întrebări: mai întâi mini-întrebările lecției (cele cu `at:<id secțiune>`), apoi întrebări din alte lecții din aceeași unitate (cheia `unit` din BANK, pusă de `build.py` din `materie.yaml`), apoi cele deja văzute; fără duplicate într-o rundă, variantele mcq se amestecă. Cerințe pentru o lecție nouă: cel puțin 6 întrebări finale (de obicei 7–8), plus cel puțin 4–5 mini-întrebări cu `sec` corect, ca rundele noi să fie variate; lecția trebuie pusă în `materie.yaml` la unitatea ei (altfel nu primește întrebări din unitate). Scorul e în localStorage `la7-misiune` (`{slug:{b:[corecte,total],r,s}}`); `progres.js` compară proporția. Nu modifica id-urile întrebărilor. Verificare: `build.py` fără erori; jsdom pe toate lecțiile (un script care parcurge 4 runde); Chromium pe 5–10 pagini la 390/1000 px, cu o greșeală intenționată, seif deschis și „Altă rundă”. Regulile sunt și în `CLAUDE.md`, secțiunea „Misiunea Verifică-te”.
- **Explicația pe greșeala făcută (cheia `g`, decis cu Ciprian, Dec 24).** Regula repetată ajută puțin; elevul are nevoie să afle CE a greșit („Ai împărțit invers brațele”). Fizica, matematica, chimia și engleza de clasa a VII-a le au (engleza: la greșelile de gramatică și la prietenii falși; model `continut/engleza-7/so-nor-neither.yaml`); alte modele: `continut/fizica-7/parghia.yaml`, `continut/matematica-7/pitagora.yaml`, `continut/chimie-7/concentratia.yaml`. Cum se scrie:
  - `num`: `g: {50: "Ai împărțit invers brațele. …", 3600: "…"}` = rezultatul greșit și mesajul (zecimale cu punct: `62.5`). **Obligatoriu la orice calcul nou, 1–4 greșeli.** Elevul vede mesajul fără răspunsul corect și mai încearcă o dată, deci mesajul nu conține răspunsul (build-ul se oprește) și nici tot calculul.
  - `mcq`: `g: {0: "…", 2: "…"}` = numărul variantei din YAML (de la 0) și mesajul; doar la 1–2 variante care vin dintr-o confuzie reală. O variantă fără confuzie în spate nu primește mesaj de umplutură.
  - `tf`: `g: "…"` la afirmațiile care sună bine, dar sunt greșite (sau invers).
  - Nu merge la `match`, `fill` și nici în `teste-u<N>.yaml`.
  - **Greșelile de calcul de căutat:** împărțit invers; înmulțit în loc de împărțit; uitat g (masa în loc de greutate); uitat 1/2, pătratul sau radicalul; oprit la un pas intermediar („900 este v²”); unitatea netransformată (cm, g, km/h, minute) sau rezultatul în altă unitate decât cea cerută; adunat în loc de scăzut; sin în loc de cos; dus-întors la ecou. Refă fiecare calcul greșit cu un script: rezultatul trebuie să iasă exact din greșeala descrisă. Dacă același rezultat poate veni din două greșeli, mesajul spune ce să verifice, nu „ai făcut X”.
  - **Tonul:** cel mult două propoziții (15–220 de caractere): ce s-a întâmplat, apoi ce să verifice. Fără „greșit”, „neatent”, „trebuia să știi”. La grile, un exemplu din viață face mai mult decât definiția.
  - **La limbi străine**, mesajul spune ce înseamnă varianta aleasă („«Un prieten» este *un ami*”), nu doar care era bună.
  - Limbi străine: mesajul spune de unde vine greșeala, de obicei din română („În română spui «dacă vei ieși»…”), apoi ce să verifice. Cuvintele străine stau în `*italic*` (merg și `*-ing*`, `*'ll*`). Mesajul se scrie pentru varianta aleasă, nu pentru lecție: citește-l lângă variantă. Explicația `e` nu e un singur cuvânt („Da.”, „Environment.”): la vocabular `*environment* = mediu`, la completare propoziția întreagă, la gramatică regula cu un exemplu.
- **Explicația (`e`) spune de ce**, nu repetă răspunsul: „Dinamometrul.” sau „R = 0.” nu sunt explicații. Țintă: o propoziție întreagă sau calculul complet, cu unități.
