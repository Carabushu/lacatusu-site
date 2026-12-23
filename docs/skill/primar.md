# Clasele primare (I–IV): materie, ton, manual scanat, laboratoare

> Parte din skill-ul `lectie-invata-altfel` (adăugată Dec 23, din lucrul la Română a IV-a). Skill-ul cere citirea acestui fișier înainte de orice lecție de clasa I–IV. Reguli în vigoare, nu arhivă.

## Materia și clasa (completează „Materie nouă sau clasă nouă” din `materie-noua.md`)

9. **Clasele din primar (I–IV)** (Dec 23, Română a IV-a, `continut/romana-4`): `build.py` acceptă acum clasele 1–12 (`clasa_text`: I, a II-a, a III-a, a IV-a…). Aceeași materie păstrează `clasa_css` și culoarea (`rom`, `#1e6b3a`); `profesor: învățământ primar`. Prefixe de întrebări: `iv<unitate><literă>-` (ex. `iv5a-`), recapitularea `iv<unitate>z-`, testele `riv<unitate>-`. Pentru altă clasă din primar: `iii…`, `ii…` etc. **Matematica a IV-a** (`continut/matematica-4`, aceeași `clasa_css: mate` și culoare ca matematica a VII-a) are prefixe cu `m` în față, fiindcă `iv5a-` etc. sunt luate de româna a IV-a: `miv<unitate><literă>-` (ex. `miv5a-`), recapitularea `miv<unitate>z-`, testele `rmiv<unitate>-`. Pune în `materie.yaml` toate unitățile din cuprins (cele fără lecții, cu `lectii: []`, apar „În lucru”).
10. **Ton pentru 9–10 ani**: secțiuni de 150–250 de cuvinte, propoziții scurte, un singur termen nou pe secțiune, exemple din viața copilului (școală, familie, sărbători); butoane de laborator ≥ 48 px, text 18–19 px; 6–7 întrebări finale. Termenii și definițiile rămân cele din manual.
11. **Pagina de start cu mai multe clase**: un vizitator nou vede întâi clasa cea mai mică (ordinea e după `clasa`); cine a deschis deja o lecție vede clasa ei (`la7-prog`). Nu modifica `start.js` pentru asta.

## Extragerea lecției (secțiunea 1 din skill)

- **Manual scanat (fără text)**: dacă `pdftotext` dă un fișier gol (PDF-urile de clasa a IV-a sunt imagini), citește paginile direct cu Read (`pages: "1-7"`, maxim 20 pe apel); în container nu există OCR (tesseract).
- **Matematica a IV-a, lecții pe care le-am învățat (Dec 23)**: dacă slug-ul unei lecții există deja la clasa a VII-a (ex. `organizarea-datelor`), pune `-4` la sfârșit (`organizarea-datelor-4`); numele laboratorului conține slug-ul complet. Laboratoarele de calcul se pot genera dintr-un șablon (Explorează + Provocare cu 6 sarcini, răspunsuri numerice exacte, 2 încercări) și se verifică într-un test Playwright care rezolvă independent fiecare sarcină din textul ei. Băncile de teste se pot genera din Python (calculele cu `eval`, nu de mână); la `match`: minimum 3 perechi, coloana B fără repetări. La un laborator pas cu pas cu paranteze, scoate automat parantezele care au rămas cu un singur număr, altfel elevul rămâne blocat la „( 5 )”.

## Laboratoare (secțiunea 4 din skill)

- **Lecții „Ascultăm și comunicăm” fără fișierul audio din manualul digital**: scrie un text propriu pe aceeași temă și fă-l ascultabil cu vocea dispozitivului (Web Speech, `lang: ro-RO`), cu „Arată textul” ca rezervă și o Provocare cu întrebări amestecate. Model: `continut/romana-4/parola-mosului.asculta.html`; varianta cu cuvinte „bruiate” (citite „fâșș”): `buletinul-meteo.asculta.html`.
- **Laboratorul „găsește cuvintele”** (cuvinte atingibile într-un text, ex. `romana-4/pronumele-persoana.gaseste.html`): în Provocare, orice cuvânt nemarcat se socotește greșit, deci textul nu are voie să conțină forme nemarcate ale categoriei căutate (ex. la pronume: „mi-”, „te”, „le”, „mine”). Citește textul cuvânt cu cuvânt înainte de commit. Cuvântul și punctuația lipită de el stau într-un `<span class="nw">` (nu se rup pe rânduri diferite).
