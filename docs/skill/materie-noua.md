# Unități speciale, pagina de start, materie sau clasă nouă (secțiunea 7 din skill)

> Parte din skill-ul `lectie-invata-altfel` (mutată din SKILL.md, Dec 23, cuvânt cu cuvânt). Skill-ul cere citirea acestui fișier înainte de lucrul descris aici. Reguli în vigoare, nu arhivă.

**Unități speciale (Dec 23):** o parte din manual care nu e o unitate numerotată (de ex. „Welcome” la engleză, „Mise en route” la franceză) se trece în `materie.yaml` ca unitate cu cheile `eticheta:` (textul afișat în loc de număr) și `sus: true` (apare înaintea Unității 1, fără să schimbe numărotarea testelor); vezi `CLAUDE.md`. Rubricile care nu se pot preda pe site (proiecte de clasă, portofolii) nu se fac. „Evaluation/Bilan/Test yourself”, „Pronunciation”, „Get it right”, „Culture/Literature”, „Probleme recapitulative” se fac, câte o pagină, cu texte proprii, nu copiate.

- **Pagina de start `invata-altfel/index.html` e generată (Dec 23; dacă există `continut/pagina-start/invata-altfel.html`).** Nu o edita și nu trece lecția nouă pe ea: arată doar „Misiunea de azi”, „Continuă”, „Ai un test” și butoanele materiilor. O lecție nouă intră singură în misiune, în căutare, în plan și la Exersează, dacă e în `materie.yaml`. Nu adăuga pe pagina de start liste de lecții, bannere sau noutăți: o singură decizie pentru copil. Misiunea ia câte un pas din lecție, deci pașii de 5–7 minute contează.
- **Materie nouă sau clasă nouă (Dec 23), fără cod:**
  1. Copiază `continut/MODEL-materie.yaml` în `continut/<materie>-<clasa>/materie.yaml` (folder cu litere mici, fără diacritice: `geografie-7`, `biologie-8`) și completează toate cheile: `nume`, `clasa`, `clasa_text` („a VIII-a”), `ordine`, `clasa_css`, `culoare`, `profesor`, `descriere`, `unitati` (toate unitățile din manual, cele fără lecții cu `lectii: []`); opțional `nume_buton`, dacă numele e lung.
  2. Aceeași materie în altă clasă păstrează `clasa_css` și culoarea. O materie nouă primește o culoare diferită de celelalte și destul de închisă pentru text alb.
  3. Slug-urile sunt unice între clase: la aceeași temă în altă clasă, pune clasa la sfârșit (`ochiul-8`).
  4. Scrie cel puțin o lecție: o materie fără lecții nu apare pe pagina de start.
  5. Rulează build-ul. Butonul, culorile (și tema întunecată), alegerea clasei pe pagina de start și în „Am test”, Exersează și căutarea apar singure. Dacă fișa e greșită, build-ul se oprește și spune ce trebuie schimbat: corectează fișa, nu generatorul. Nu edita HTML, CSS sau JS pentru asta.
  6. Actualizează `descriere` din `proiecte.yaml` (materiile și clasele de pe cardul lacatusu.com). O limbă străină nouă are nevoie și de ajutorul ei de pronunție, după modelul `engleza.js`.
  7. Adaptează tonul și dificultatea la vârstă și urmează programa clasei respective: nu presupune cunoscut ce se învață mai târziu.
  8. Verifică la 390 px: pagina de start (butonul și alegerea clasei), cuprinsul, `plan.html?m=<materie>-<clasa>`, Exersează.
  Detalii: `CLAUDE.md`, secțiunile „Pagina de start Învață altfel” și „Materie nouă sau clasă nouă”.
