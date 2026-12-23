# Jocurile: sortare și „Pune în ordine” (secțiunile 4a bis și 4a ter din skill)

> Parte din skill-ul `lectie-invata-altfel` (mutată din SKILL.md, Dec 23, cuvânt cu cuvânt). Skill-ul cere citirea acestui fișier înainte de lucrul descris aici. Reguli în vigoare, nu arhivă.

### 4a bis. Jocul de sortare (motorul `sortare.js`, decis cu Ciprian, Dec 19–20)

Dacă la test se cere o clasificare (straturi, părți ale unui organ, tipuri, tabere, reguli), pune în lecție un joc de sortare, fără cod, direct în YAML (cheia `md`), lângă textul pe care îl exersează:

```
:::sortare Titlul jocului
nota: Un sfat scurt, sub fișă (opțional).
runda: 12            # opțional: câte cărți la întâmplare în Provocare
## Întrebarea setului (opțional, doar când sunt mai multe seturi)
cutii: Cutia 1 | Cutia 2 | Cutia 3
- carte | 1 | explicația scurtă (de ce intră acolo)
- altă carte | 3 | ...
:::
```

- 2–5 cutii, 8–17 cărți pe set, fiecare cu explicație. Doar termeni și exemple din lecție (ce e nou se verifică și intră în „Surse”). Un lucru are o singură cutie corectă: fără cazuri discutabile (ex. timpanul între urechea externă și medie, țări care au schimbat tabăra, doar dacă scrii perioada: „România, până în august 1944”).
- Nu începe numele unei cutii cu `+ ` sau `- ` (Markdown îl face listă).
- Nu pune joc unde clasele se includ unele în altele (pătratul e și romb) sau unde lecția are deja un laborator „clasifică”. Pentru ordine și procese folosește `pasi.js`.
- Exemple: `biologie-7/urechea.yaml`, `glandele.yaml` (2 seturi, 4 cutii), `chimie-7/moleculele.yaml`, `fizica-7/legea-arhimede.yaml` (în apă și în mercur), `istorie-7/razboiul-rece.yaml`, `franceza-7/feminin-noms.yaml` (5 cutii).
- Verifică jucând tot jocul (o greșeală intenționată, apoi corect) la 390 px și 1000 px, plus fișa.

### 4a ter. Jocul „Pune în ordine” (`:::ordine`, decis cu Ciprian, Dec 20)

Motorul comun `invata-altfel/ordine.js` (nu-l modifica). În YAML (cheia `md`): bloc `:::ordine Titlu`, opțional `intrebare: …` și `nota: …`, apoi câte un rând `- pas | explicație | etichetă` scris în ORDINEA CORECTĂ (3–8 pași; explicația și eticheta sunt opționale, dar eticheta fie la toți pașii, fie la niciunul; altfel build-ul se oprește). Jocul amestecă singur. Elevul mută pașii cu ▲ ▼ sau atinge doi pași ca să-i schimbe, apasă Verifică (verde/roșu), după 2 greșeli poate cere ordinea corectă. Scor = pașii puși bine din prima verificare. Etichetele (ani, date) apar ca axă a timpului după rezolvare. Fără JS se vede lista corectă.

**Modul „cuvinte” (franceză, română):** pune `mod: cuvinte` în bloc și scrie câte un rând pe propoziție: `- Je / ne / mangerai / pas / de pain. || explicație (opțională) || cerința în română (opțională)`. Grupurile de cuvinte se separă cu ` / ` (3–9 pe propoziție, 1–5 propoziții pe bloc; un apostrof la sfârșitul unei grupe lipește grupa următoare: `Est-ce qu' / il`). Elevul atinge două cuvinte ca să le schimbe, le mută cu ◀ ▶ sau cu săgețile de la tastatură, apasă Verifică (verde/roșu, după 2 greșeli „Arată ordinea corectă”), scor pe cuvinte la final. `limba: fr` (și la modul cu pași) adaugă 🔊 (franceza.js, vocea dispozitivului) și pune textul din Fișă în italic.

**Când:** doar unde manualul testează o succesiune reală, fără dubii: cronologii și lanțuri cauză→efect (istorie), drumul unui stimul (lumină, sunet, miros, atingere), lanțuri hormonale, pașii unei metode sau ai unui experiment (chimie, fizică). Maximum un joc pe lecție, de obicei lângă `:::chain`-ul pe care îl exersează. Nu pentru clasificări (acolo `:::sortare`), nici pentru ordini discutabile; La română: pași, cronologii, structuri (momentele acțiunii, etapele unui interviu, părțile cererii, analiza unui pronume, drumul unui cuvânt); modul „cuvinte” doar când gramatica fixează ordinea (ordinea cuvintelor în română e liberă, deci aproape niciodată). La franceză: modul „cuvinte” la negativ (ne … pas), întrebări (est-ce que, inversiune), comparativ și superlativ, expresii cu de + infinitiv; pașii (e-mail, proiect, metodă) cu modul obișnuit. Matematică: doar dacă există o succesiune naturală.

**Ce verifici:** textul pasului nu dă ordinea (fără „mai întâi”; data nu stă în text, ci în etichetă); datele și faptele sunt doar din lecție, altfel verificate pe web și trecute în „Surse”; o singură ordine posibilă (la evenimente cu intervale suprapuse alege-le cu ani de început diferiți). La modul „cuvinte”: o singură ordine posibilă (prima grupă are majusculă și spune cu ce începe propoziția; nu pune grupe care se pot muta, de ex. subiect și complement la fel de potrivite; traducerea în română din câmpul 3 fixează sensul); doar propoziții și forme din lecție; maximum un joc pe lecție, lângă laboratorul sau lista pe care le exersează. Verificare: `python3 tools/build.py` fără erori, `node --check`, Chromium pe o mostră la 390 și 1000 px. Exemple pentru cuvinte: `franceza-7/degres-comparaison.yaml`, `futur-simple.yaml`, `verbe-pouvoir.yaml`; pentru pași: `franceza-7/ordinateur-internet.yaml`, `romana-7/cererea.yaml`.

Exemple: `istorie-7/uniunea-europeana.yaml` (cu date), `biologie-7/urechea.yaml`, `chimie-7/tabelul.yaml`, `fizica-7/presiunea-atmosferica.yaml`.
