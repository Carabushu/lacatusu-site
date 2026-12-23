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
