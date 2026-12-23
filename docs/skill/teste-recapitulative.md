# Testele recapitulative (secțiunea 6b din skill)

> Parte din skill-ul `lectie-invata-altfel` (mutată din SKILL.md, Dec 23, cuvânt cu cuvânt). Skill-ul cere citirea acestui fișier înainte de lucrul descris aici. Reguli în vigoare, nu arhivă.

## 6b. Testele recapitulative (când unitatea are toate lecțiile gata)

- Când ai terminat ultima lecție a unei unități (sau se cer „teste recapitulative”), scrie `continut/<materie>-<clasa>/teste-u<N>.yaml` după `continut/MODEL-teste.yaml`. Generatorul face singur pagina `teste-u<N>.html` cu 10 teste a câte 10 întrebări (I. 4 alegere × 0,75 p, II. 3 A/F × 0,5 p, III. completare 1,5 p, IV. asociere 1,5 p, V. aplicație 1,5 p; 9 p + 1 p din oficiu, notă rotunjită) și pune linkurile în cuprins, în lecții și pe Exersează.
- Modelul întrebărilor: testul de evaluare de la finalul unității din manual (`grep -n EVALUARE` în textul PDF-ului) și aplicațiile din lecții: aceleași tipuri și aceeași dificultate, rescrise cu cuvintele tale. Calculele din manual (ex. distanța fulgerului) primesc numere noi.
- Bancă pentru 10 teste: cel puțin 20 mcq, 15 tf, 7 fill, 7 match, 7 aplicații (`aplicatie: true`, de tip num/mcq/fill/match), repartizate pe toate lecțiile unității. Id-uri cu prefix `r<N>-`, neschimbate niciodată. Fiecare are `lectie` și `sec` (secțiunea de recitit) și o explicație; la A/F, explicația unei afirmații false dă varianta corectă. Doar fapte care sunt în lecții sau verificate. Pentru mcq se aplică regulile și verificarea din secțiunea 6 („Răspunsul corect nu trebuie să se poată ghici”).
- Verifică: generatorul trebuie să ruleze fără erori; în Playwright, răspunde corect la toate cele 10 teste (din `window.TESTE_UNITATE`; variantele mcq sunt amestecate, deci găsește butonul după textul variantei corecte, nu după indexul `a`) și confirmă nota 10, apoi o rulare cu greșeli (punctaj parțial, „De recitit”), fără erori în consolă, la 390 px și 1000 px.
- Motorul `invata-altfel/teste.js` e generic: nu-l modifica pentru o unitate anume.
