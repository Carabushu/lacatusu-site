# Imagini (secțiunea 5 din skill)

> Parte din skill-ul `lectie-invata-altfel` (mutată din SKILL.md, Dec 23, cuvânt cu cuvânt). Skill-ul cere citirea acestui fișier înainte de lucrul descris aici. Reguli în vigoare, nu arhivă.

## 5. Imagini

- 2–4 imagini reale cu licență liberă de pe Wikimedia Commons (căutare prin API-ul commons.wikimedia.org cu `generator=search&gsrnamespace=6` și `extmetadata` pentru licență și autor).
- Descarcă de pe `upload.wikimedia.org` (calea originală: `/wikipedia/commons/<h0>/<h0h1>/<Nume_fisier>`, unde h = md5 al numelui cu `_` în loc de spații), câte una, la 5–15 secunde distanță: IP-ul comun primește des 429.
- **Rezervă când upload.wikimedia.org dă 429:** descarcă prin `https://commons.wikimedia.org/w/thumb.php?f=<Nume_fisier>&w=700` (alt server, merge de obicei și când upload e blocat). Dacă și API-ul Commons dă 429 la căutare, caută și citește licența/autorul prin browserul integrat de pe calculatorul lui Ciprian (pagina JSON a API-ului + `javascript_tool`), apoi descarcă fișierul din container cu thumb.php. Nu transfera imaginile ca base64 prin browser (prea scump). Dacă tot nu merge, continuă cu desene SVG, spune ce imagine lipsește și cere-i lui Ciprian să pună imaginile în fișierele proiectului.
- `[[fig …]]` afișează imaginea pe toată lățimea; pentru portrete folosește un `<figure>` HTML cu `float:right;max-width:200px`.
- Convertește la WebP cu Pillow (max ~700 px), salvează în `invata-altfel/img/`, cu autor, licență și link în `figcaption`.
