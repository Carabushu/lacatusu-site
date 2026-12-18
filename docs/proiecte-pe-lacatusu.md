# Cum adaug, ascund sau arăt un proiect pe lacatusu.com

Pagina de start lacatusu.com se face dintr-un singur fișier: **`proiecte.yaml`** (în repo-ul `Carabushu/lacatusu-site`). Fiecare proiect e un bloc de câteva rânduri acolo. Ordinea blocurilor e ordinea cardurilor pe pagină.

Ai două căi. Prima e cea mai simplă.

## Calea 1: îi ceri lui Claude (din orice proiect Claude)

1. Într-un proiect Claude (nou sau vechi), adaugă repo-ul **Carabushu/lacatusu-site** la proiect. Claude citește singur regulile din repo (fișierul `CLAUDE.md`), deci nu are nevoie de conversațiile de aici.
2. Scrie-i ce vrei, de exemplu:
   - „Fă un proiect nou pe lacatusu.com: o pagină pentru Alex cu rezultatele meciurilor de fotbal de ieri.”
   - „Ascunde proiectul Învață altfel de pe pagina de start.”
   - „Arată din nou proiectul fotbal-alex pe pagina de start.”
   - „Mută proiectul X primul pe pagina de start.”
3. Dacă ai salvat skill-ul **proiect-nou-lacatusu** în contul tău, Claude îl folosește automat și știe pașii chiar și fără repo-ul deschis.

## Calea 2: singur, din browser, pe github.com

### Ca să ascunzi un proiect (sau să-l arăți din nou)

1. Deschide https://github.com/Carabushu/lacatusu-site/blob/main/proiecte.yaml (trebuie să fii logat pe GitHub).
2. Apasă iconița creion (✏️, „Edit this file”), sus în dreapta fișierului.
3. Găsește blocul proiectului (începe cu `- id: numele-proiectului`) și schimbă rândul
   `vizibil: true` în `vizibil: false`. Ca să-l arăți din nou, pune înapoi `vizibil: true`.
4. Apasă butonul verde **Commit changes...**, lasă bifat „Commit directly to the main branch” și apasă din nou **Commit changes**.
5. Așteaptă 1–2 minute și reîncarcă lacatusu.com.

Proiectul ascuns **nu se șterge**: pagina lui rămâne la adresa ei (de exemplu lacatusu.com/fotbal-alex/) și o poate deschide oricine are linkul. Doar nu mai apare pe pagina de start.

### Ca să adaugi un proiect

Un card nou are nevoie și de **pagina proiectului** (folderul lui din repo). Pagina o face de obicei Claude (calea 1). Dacă pagina există deja, sau vrei un card care duce spre alt site, poți adăuga cardul singur:

1. Deschide `proiecte.yaml` ca mai sus și apasă creionul.
2. Copiază un bloc întreg, de la `- id:` până la ultimul lui rând, și lipește-l sub el (sau unde vrei să apară).
3. Schimbă textele: `id` (scurt, fără spații și diacritice), `titlu`, `eticheta`, `descriere`, `link`, `buton`. Pentru culori scrie un cod între ghilimele, de exemplu `"#1b7f3b"` (verde). În loc de desen poți pune un emoji: `pictograma: "⚽"` (și șterge rândul `desen`).
4. Commit, ca mai sus.

Exemplu de bloc:

```yaml
  - id: fotbal-alex
    vizibil: true
    titlu: Meciurile de ieri
    eticheta: sport
    descriere: Rezultatele meciurilor de fotbal de ieri, actualizate în fiecare dimineață.
    link: fotbal-alex/index.html
    buton: Vezi rezultatele
    culoare: "#1b7f3b"
    culoare2: "#0f5a28"
    pictograma: "⚽"
```

### Trei reguli ca să nu se strice nimic

- **Spațiile de la începutul rândurilor contează.** Păstrează-le exact ca la blocurile vecine (folosește bara de spațiu, nu tasta Tab).
- **Culorile se scriu între ghilimele**: `"#1b7f3b"`, nu `#1b7f3b`.
- `vizibil` e doar `true` sau `false`.

### Dacă ceva nu merge

După fiecare salvare, GitHub reface pagina singur. Ca să vezi dacă a mers, deschide https://github.com/Carabushu/lacatusu-site/actions : bifa verde înseamnă gata, X roșu înseamnă o greșeală în fișier. Apasă pe X și apoi pe „build”: mesajul e în română și spune ce lipsește (de exemplu „culoare trebuie să fie un cod ca "#1b7f3b", între ghilimele”). Cât timp e X roșu, site-ul rămâne cum era înainte, nu se strică. Corectează fișierul și salvează din nou, sau trimite-i lui Claude mesajul de eroare.

## Câte vizite are site-ul

Vizitele se numără cu GoatCounter (gratuit, fără cookie-uri, deci fără bannerul „Acceptați cookie-urile”). Le vezi la https://lacatusu.goatcounter.com după ce intri în cont: câte vizite au fost pe zi și ce pagini s-au deschis. Nu trebuie să faci nimic pentru paginile noi: generatorul pune singur codul GoatCounter în fiecare pagină, inclusiv în proiectele noi.

## Google (Search Console)

Search Console îi arată lui Google toate paginile site-ului și îți spune ce caută oamenii când ajung la tine. Partea din site e gata și se ține singură la zi: la fiecare publicare, generatorul refă **lacatusu.com/sitemap.xml** (lista tuturor paginilor) și **lacatusu.com/robots.txt**, iar fiecare lecție are titlu și descriere pentru Google.

Ce faci tu, o singură dată:

1. Intră pe https://search.google.com/search-console cu contul Google și apasă **Add property**. Alege caseta din stânga, **Domain**, scrie `lacatusu.com` și apasă **Continue**.
2. Google îți arată un text care începe cu `google-site-verification=`. Apasă **Copy**.
3. În GoDaddy: **My Products → lacatusu.com → DNS → Add New Record**. Type: **TXT**, Name: **@**, Value: lipește textul copiat, TTL: lasă cum e. Apasă **Save**. Nu șterge înregistrările existente (cele pentru GitHub Pages).
4. Înapoi în Search Console apasă **Verify**. Dacă spune că nu a găsit înregistrarea, mai așteaptă (de la câteva minute la câteva ore) și apasă din nou.
5. După verificare, din meniul din stânga: **Sitemaps** → scrie `sitemap.xml` în căsuță → **Submit**. Trebuie să apară „Success” și numărul de pagini găsite.
6. Opțional, ca Google să vină mai repede: în bara de sus (**URL inspection**) lipește `https://lacatusu.com/invata-altfel/` și apasă **Request indexing**. Poți face la fel pentru paginile materiilor (de exemplu `https://lacatusu.com/invata-altfel/chimie-7/`). Google acceptă doar câteva cereri pe zi.

Ce urmărești apoi:

- **Pages** (după câteva zile): câte pagini sunt în Google și, pentru cele care nu sunt, de ce. „Discovered – currently not indexed” e normal la un site nou; se rezolvă cu timpul.
- **Performance** (după 2–3 săptămâni): ce au căutat oamenii (de exemplu „atomul clasa 7”), de câte ori a apărut site-ul și pe ce loc. Trimite-i lui Claude ce vezi acolo și ajustează titlurile lecțiilor după cuvintele pe care le folosesc copiii.
