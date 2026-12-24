#!/usr/bin/env python3
"""Generatorul site-ului: pagina de start (din proiecte.yaml, vezi tools/pagina_start.py) și „Învață altfel”.

Citește continut/<materie>-<clasa>/materie.yaml și continut/<materie>-<clasa>/<slug>.yaml
și scrie invata-altfel/<materie>-<clasa>/<slug>.html, invata-altfel/<materie>-<clasa>/index.html
și invata-altfel/intrebari.js. Rulează local: python3 tools/build.py  (cere: pip install markdown pyyaml)

În textul unei secțiuni (cheia md) poți folosi Markdown și scurtături:
  :::box Titlu        caseta obișnuită        :::sci Titlu   caseta „Ce știe știința azi”
  :::ro Titlu         caseta „În România”     :::cards       carduri: câte un rând „**Titlu** text”
  :::test             două coloane: „Ce cere testul” / „Ce știe știința azi”, despărțite de un rând ---
  :::chain            pași numerotați: câte un rând „- pas”
  :::sortare Titlu    joc de sortare (motorul invata-altfel/sortare.js): rând „cutii: A | B | C”, apoi câte
                      un rând „- carte | numărul cutiei | explicație”; opțional „nota: …”, mai multe seturi
                      cu „## Întrebarea setului” + „cutii:”, „runda: 12” (câte cărți în Provocare)
  :::ordine Titlu     joc „Pune în ordine” (invata-altfel/ordine.js): rânduri „- pas | explicație | etichetă (an, dată; opțional)”;
                      cu „mod: cuvinte” (+ „limba: fr”) rândurile sunt propoziții: „- Je / ne / mangerai / pas || explicație || cerința în română”
                      scrise în ORDINEA CORECTĂ (4–8 pași); opțional „intrebare: …” și „nota: …”. Jocul le amestecă.
  :::rezolvat Titlu   exemplu rezolvat pas cu pas: textul de la început = cerința; apoi câte un rând „- pas”
                      (pașii apar pe rând, la apăsare); după pași, alt text (opțional) = concluzia, arătată la final
  :::randul Titlu     „Rândul tău”: problema, apoi rândurile „raspuns: 2,5 | mol” (număr cu virgulă sau text,
                      ex. „Na2S”; după | unitatea, opțional), opțional „toleranta: 0,1”, „indiciu: …”, „rezolvare: …”
                      Elevul scrie răspunsul și îl verifică pe loc (pagina.js); fără JavaScript rămân indiciul și rezolvarea.
                      Problema revine apoi la repetare, fără textul lecției lângă ea; dacă nu se înțelege singură
                      („citește dialogul”, „din tabel”), adaugă rândul „repetare: nu”.
  :::                 închide blocul
  [[mini]]            locul mini-întrebărilor secțiunii (implicit: la finalul secțiunii)
  [[lab nume]]        include continut/<materie>-<clasa>/<slug>.<nume>.html (laborator interactiv)
  [[fig fisier.webp | text alternativ | legendă cu autor și licență]]
Cheia html în loc de md pune HTML-ul exact cum e (folosit pentru lecțiile vechi); acolo merge doar [[lab nume]] pe rând separat.

Desenul din hero: cheia desen_note (în YAML-ul lecției) = „text din desen: explicație de 1–2 propoziții”. Fiecare cheie trebuie
să fie exact un text (<text>) din hero_svg (altfel build-ul se oprește); textul devine atingibil (pagina.js, secțiunea 5).

Teste recapitulative: continut/<materie>-<clasa>/teste-u<N>.yaml (model: continut/MODEL-teste.yaml)
devine invata-altfel/<materie>-<clasa>/teste-u<N>.html: 10 teste a câte 10 întrebări, alese
determinist din banca unității, notate ca la școală (9 puncte + 1 din oficiu). Motorul: invata-altfel/teste.js.
"""
import html, html.parser, json, os, random, re, sys, unicodedata
from pathlib import Path
import math
import markdown, yaml
HOOK_ERORI = []

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'continut', ROOT / 'invata-altfel'
esc = lambda s: html.escape(str(s), quote=True)

AZI = ['Ce știe știința azi']  # titlul coloanei a doua din :::test; materie.yaml îl poate schimba cu cheia azi

def md(text):
    return markdown.markdown(text or '', extensions=['tables', 'attr_list', 'md_in_html'])

class _Text(html.parser.HTMLParser):
    """Textul pe care îl vede elevul (fără scripturi) și datele jocurilor (data-*, aria-label…)."""
    def __init__(self): super().__init__(); self.cod = 0; self.gasit = []
    def nota(self, t):
        if t and '*' in t: self.gasit.append(re.search(r'.{0,25}\*.{0,25}', t.replace('\n', ' ')).group())
    def handle_starttag(self, tag, atr):
        if tag in ('script', 'style'): self.cod += 1
        for k, v in atr:
            if k != 'style': self.nota(v)
    def handle_endtag(self, tag):
        if tag in ('script', 'style'): self.cod -= 1
    def handle_data(self, d):
        if not self.cod: self.nota(d)

def verifica_stelute():
    """O steluță rămasă în pagină = Markdown nefăcut (ex. ***cuvânt*** tăiat greșit). Build-ul se oprește și spune unde."""
    rele = []
    for f in sorted(OUT.glob('*/*.html')):
        p = _Text(); p.feed(f.read_text())
        rele += [f'{f.relative_to(OUT)}: …{x}…' for x in p.gasit]
    if rele: sys.exit(f'EROARE: {len(rele)} steluțe (*) rămase în text; verifică ** și * din YAML (perechi, fără spațiu după prima; la înmulțire scrie × sau ·):\n  ' + '\n  '.join(rele[:30]))

def inline(text):
    h = md(text).strip()
    return h[3:-4] if h.startswith('<p>') and h.endswith('</p>') and h.count('<p>') == 1 else h

def desen_atingibil(svg, note, slug):
    """Pune pe textele din hero_svg numite în desen_note atributele pentru „atinge ca să afli” (class parte, data-dt, data-dd)."""
    if not note: return svg
    ramas = {re.sub(r'\s+', ' ', str(k)).strip().lower(): (str(k), v) for k, v in note.items()}
    gasite = set()
    def pune(m):
        atr, corp = m.group(1), m.group(2)
        eticheta = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', corp))).strip()
        cheie = eticheta.lower()
        if cheie not in ramas or 'class="parte"' in atr: return m.group(0)
        gasite.add(cheie)
        nume, expl = ramas[cheie]
        return (f'<text{atr} class="parte" tabindex="0" role="button" aria-expanded="false" '
                f'data-dt="{esc(eticheta)}" data-dd="{esc(inline(expl))}">{corp}</text>')
    svg = re.sub(r'<text\b([^>]*)>(.*?)</text>', pune, svg, flags=re.S)
    lipsa = [ramas[k][0] for k in ramas if k not in gasite]
    if lipsa: sys.exit(f'{slug}: desen_note are chei care nu sunt texte din hero_svg: {lipsa}')
    # role="img" ascunde copiii față de cititoarele de ecran: desenul devine grup cu aceeași etichetă
    return re.sub(r'(<svg\b[^>]*?)\brole="img"', r'\1role="group"', svg, count=1)

# ---------- Lecția în pași (pentru telefon) ----------
PLIAT = re.compile(r'curio|știai|^ce (se )?(știe|știu)\b.*\bazi\b', re.I)  # titlurile de casetă care se pliază singure
PAS_MAX, PASI_MAX = 7.5, 5  # minute pe pas; câți pași cel mult
PASI = {}    # slug → [[titlul pasului, minute], ...], pentru misiunea de pe pagina de start
START = {}   # slug → numele laboratorului mutat imediat după „Tu ce crezi?”
SPRIJIN = {} # slug → [întrebările lecției]: o casetă pe care se sprijină o întrebare rămâne deschisă
VIZIBIL = {} # slug → rădăcinile cuvintelor din textul mereu vizibil
radacini = lambda t: {w[:6] for w in re.findall(r'\w{4,}|\d+', re.sub(r'[*_]|<[^>]+>', '', str(t).lower()))}

def raspuns_text(q):
    if q['t'] == 'mcq': return str(q['o'][q['a']])
    if q['t'] == 'tf': return q['q']
    if q['t'] == 'fill': return ' '.join(map(str, q['a']))
    if q['t'] == 'match': return ' '.join(f'{x} {y}' for x, y in q['pairs'])
    return str(q['a'])

def pliat(titlu, corp, slug, sub='', sursa=''):
    """Casetă pliată („Pentru curioși”, „Ce știe știința azi”). Rămâne deschisă dacă răspunsul unei întrebări din lecție apare doar în ea."""
    ale = radacini(sursa or corp) - VIZIBIL.get(slug, set())
    deschis = any(len(radacini(raspuns_text(q)) & ale) >= (2 if q['t'] == 'tf' else 1) for q in SPRIJIN.get(slug, []))
    return (f'<details class="pliat"{" open" if deschis else ""}><summary><b>{inline(titlu)}</b>' + (f'<small>{esc(sub)}</small>' if sub else '') + f'</summary>{corp}</details>')

def text_vizibil(L):
    """Tot textul lecției în afara casetelor care se pliază (pentru regula din pliat)."""
    def fara(m):
        k, t, c = m.group(1), m.group(2), m.group(3)
        if k == 'curios' or (k in ('sci', 'box') and PLIAT.search(t)): return ''
        return c.partition('\n---\n')[0] if k == 'test' else m.group(0)
    secs = [re.sub(r'^:::(\w+) ?(.*?)\n(.*?)\n:::$', fara, s.get('md') or s.get('html') or '', flags=re.S | re.M) for s in L['sectiuni']]
    return ' '.join([L['intro'], *secs, *L['pe_scurt'], *(b for _, b in L['greseli']), *(f'{a} {b}' for a, b in L['glosar'])])

def lab_start(L, lesson_dir):
    """Laboratorul care urcă imediat după „Tu ce crezi?” (elevul încearcă, apoi află regula). Cheia `laborator_start`: numele lui sau `nu`;
    fără cheie: primul laborator din prima secțiune, dacă are „Explorează” și nu e animație cu pași sau model 3D."""
    c, slug = L.get('laborator_start'), L['slug']
    nume = [re.findall(r'^\s*\[\[lab\s+([\w-]+)\]\]\s*$', s.get('md') or s.get('html') or '', re.M) for s in L['sectiuni']]
    if c in (False, 'nu'): return None
    if c:
        assert any(c in n for n in nume), f'{slug}: laborator_start: {c}, dar lecția nu are [[lab {c}]]'
        return c
    for n in nume[0]:
        h = (lesson_dir / f'{slug}.{n}.html').read_text()
        if 'Explorează' in h and 'lab pasi' not in h and 'scena3d' not in h and 'organ3d' not in h: return n
    return None

def lab_html(lesson_dir, slug, nume, inapoi=True):
    h = (lesson_dir / f'{slug}.{nume}.html').read_text()
    if not inapoi or START.get(slug) != nume: return h
    t = re.search(r'<h3[^>]*>(.*?)</h3>', h, re.S)
    t = re.sub(r'^\s*Laborator( 3D)?:\s*', '', re.sub(r'<[^>]+>', '', t.group(1))) if t else 'laboratorul'
    return f'<p class="lab-inapoi"><a href="#incearca">Laborator: {t.strip()}</a> L-ai încercat la început. Acum, că știi regula, mai încearcă o dată.</p>'

def minute(h, mini):
    """Cât durează, estimat, o bucată de lecție: ~140 de cuvinte pe minut plus timpul pentru ce se rezolvă."""
    if 'class="lab pasi' in h: return 1
    if 'class="lab ordine' in h: return 1.5
    if 'class="lab sortare' in h: return 2
    if 'class="lab"' in h: return 2.5
    if h.startswith('<details class="pliat">'): return 0
    if h == '[[mini]]': return 0.5 * mini
    t = re.sub(r'<svg.*?</svg>|<script.*?</script>|<details class="r-.*?</details>|<details class="pliat">.*?</details>|<[^>]+>', ' ', h, flags=re.S)
    return len(re.findall(r'\w+', t)) / 140 + (1.5 if 'box randul' in h else 0.7 if 'box rez' in h else 0)

def imparte(buc, k):
    """Împarte lista [(html, minute, titlu)] în k grupe la rând, cât mai egale (cea mai lungă să fie cât mai scurtă)."""
    n, INF = len(buc), 1e9
    s = [0]
    for x in buc: s.append(s[-1] + x[1])
    best = [[(INF, INF, 0)] * (k + 1) for _ in range(n + 1)]
    best[0][0] = (0, 0, 0)
    for i in range(1, n + 1):
        for j in range(1, min(i, k) + 1):
            best[i][j] = min((max(best[p][j - 1][0], s[i] - s[p]), best[p][j - 1][1] + (s[i] - s[p]) ** 2, p) for p in range(j - 1, i))
    out, i = [], n
    for j in range(k, 0, -1):
        p = best[i][j][2]; out.append(buc[p:i]); i = p
    return out[::-1]

def blocks(text, lesson_dir, slug, lista=False):
    out, buf, i, lines = [], [], 0, (text or '').split('\n')
    def flush():
        if buf: out.append(md('\n'.join(buf))); buf.clear()
    while i < len(lines):
        ln = lines[i]
        m = re.match(r'^:::(\w+)\s*(.*)$', ln)
        if m and m.group(1) in ('box', 'sci', 'ro', 'cards', 'test', 'chain', 'sortare', 'ordine', 'rezolvat', 'randul', 'curios'):
            flush()
            kind, title, body = m.group(1), m.group(2).strip(), []
            i += 1
            while i < len(lines) and lines[i].strip() != ':::':
                body.append(lines[i]); i += 1
            b = '\n'.join(body)
            if kind == 'curios' or (kind in ('box', 'sci') and PLIAT.search(title)):
                corp = md(b)
                while i + 1 < len(lines) and not lines[i + 1].strip(): i += 1  # o imagine imediat după casetă ține de ea
                f = FIG.match(lines[i + 1]) if i + 1 < len(lines) else None
                if f: corp += fig_html(f); i += 1
                out.append(pliat(title or 'Pentru curioși', corp, slug, sursa=title + ' ' + b))
            elif kind in ('box', 'sci', 'ro'):
                cls = {'box': 'box', 'sci': 'box sci', 'ro': 'box ro'}[kind]
                out.append(f'<div class="{cls}">' + (f'<h3>{inline(title)}</h3>' if title else '') + md(b) + '</div>')
            elif kind == 'cards':
                cards = []
                for row in [r for r in body if r.strip()]:
                    mm = re.match(r'^\*\*(.+?)\*\*(?!\*)\s*(.*)$', row.strip())  # (?!\*): la ***titlu*** (îngroșat + italic) nu lasă o steluță
                    cards.append(f'<div><b>{inline(mm.group(1))}</b>{inline(mm.group(2))}</div>' if mm else f'<div>{inline(row)}</div>')
                out.append('<div class="cards">' + ''.join(cards) + '</div>')
            elif kind == 'chain':
                out.append('<ol class="chain">' + ''.join(f'<li>{inline(r.strip()[1:].strip())}</li>' for r in body if r.strip().startswith('-')) + '</ol>')
            elif kind == 'sortare':
                out.append(sortare_html(title, body, slug))
            elif kind == 'ordine':
                out.append(ordine_html(title, body, slug))
            elif kind == 'rezolvat':
                out.append(rezolvat_html(title, body, slug))
            elif kind == 'randul':
                out.append(randul_html(title, body, slug))
            elif kind == 'test':
                a, _, c = b.partition('\n---\n')
                out.append(f'<div class="test"><div><h3>Ce cere testul (după manual)</h3>{md(a)}</div>{pliat(AZI[0], md(c), slug, 'ce e nou sau diferit față de manual', c)}</div>')
            i += 1; continue
        m = re.match(r'^\[\[lab\s+([\w-]+)\]\]\s*$', ln)
        if m:
            flush(); out.append(lab_html(lesson_dir, slug, m.group(1))); i += 1; continue
        m = FIG.match(ln)
        if m:
            flush()
            out.append(fig_html(m))
            i += 1; continue
        if ln.strip() == '[[mini]]':
            flush(); out.append('[[mini]]'); i += 1; continue
        buf.append(ln); i += 1
    flush()
    return out if lista else '\n'.join(out)

FIG = re.compile(r'^\[\[fig\s+(.+?)\s*\|\s*(.+?)\s*\|\s*(.+?)\]\]\s*$')
def fig_html(m):
    return f'<figure><img src="../img/{esc(m.group(1))}" alt="{esc(m.group(2))}" loading="lazy" style="width:100%;height:auto;border-radius:8px"><figcaption>{inline(m.group(3))}</figcaption></figure>'

SORT_N = {}
def rezolvat_html(title, body, slug):
    """Blocul :::rezolvat → exemplu rezolvat cu pașii arătați pe rând (pagina.js); fără JavaScript se văd toți."""
    cerinta, pasi, final = [], [], []
    for row in body:
        r = row.strip()
        if r.startswith('- ') and not final: pasi.append(r[2:].strip())
        elif pasi: final.append(row)
        else: cerinta.append(row)
    assert len(pasi) >= 2, f'{slug}: :::rezolvat are nevoie de cel puțin 2 pași (rânduri „- pas”)'
    return ('<div class="box rez">' + (f'<h3>{inline(title)}</h3>' if title else '') + md('\n'.join(cerinta)) +
            '<ol class="rez-pasi">' + ''.join(f'<li>{inline(x)}</li>' for x in pasi) + '</ol>' +
            (f'<div class="rez-final">{md(chr(10).join(final))}</div>' if ''.join(final).strip() else '') + '</div>')

RAND = {}  # slug → {conținutul blocului: întrebarea pentru repetare}; aceeași lecție poate fi randată de două ori (împărțirea în pași)
def randul_html(title, body, slug):
    """Blocul :::randul → „Rândul tău”: căsuța de răspuns se verifică în pagina.js. Problema intră și în BANK[slug].r (tipul „scris”),
    ca să revină la repetare; id-ul e „rt-<slug>” (al doilea bloc din lecție: „rt-<slug>-2”)."""
    text, cfg = [], {}
    for row in body:
        m = re.match(r'^\s*(raspuns|toleranta|indiciu|rezolvare|repetare):\s*(.*)$', row)
        if m: cfg[m.group(1)] = m.group(2).strip()
        elif not cfg: text.append(row)
        else: raise AssertionError(f'{slug}: în :::randul, după „raspuns:” vin doar rânduri „cheie: …”: {row}')
    assert cfg.get('raspuns'), f'{slug}: :::randul are nevoie de „raspuns: …”'
    val, _, unit = (x.strip() for x in cfg['raspuns'].partition('|'))
    num = re.fullmatch(r'-?\d+(?:[.,]\d+)?', val.replace(' ', ''))
    tol = cfg.get('toleranta', '')
    assert not tol or re.fullmatch(r'\d+(?:[.,]\d+)?', tol), f'{slug}: toleranta trebuie să fie un număr: {tol}'
    de = RAND.setdefault(slug, {})
    q = de.setdefault(title + '\n' + '\n'.join(body), {'id': f'rt-{slug}' + (f'-{len(de) + 1}' if de else ''), 't': 'scris'})
    q.update({'q': md('\n'.join(text)).strip(), 'a': val, 'tip': 'num' if num else 'text', 'e': inline(cfg.get('rezolvare', ''))})
    titlu = re.sub(r'^Rândul tău\s*:?\s*', '', title or '')
    if titlu: q['titlu'] = inline(titlu)
    if unit: q['u'] = unit
    if tol: q['tol'] = float(tol.replace(',', '.'))
    if cfg.get('indiciu'): q['ind'] = inline(cfg['indiciu'])
    assert cfg.get('repetare', 'nu') == 'nu', f'{slug}: „repetare:” poate fi doar „nu”'
    if 'repetare' in cfg: q['nu'] = 1
    attrs = ('' if 'nu' in q else f' data-id="{q["id"]}"') + f' data-ok="{esc(val)}" data-tip="{"num" if num else "text"}"' + (f' data-tol="{esc(tol.replace(",", "."))}"' if tol else '')
    rasp = f'<p><b>Răspuns: {esc(val)}{" " + esc(unit) if unit else ""}</b></p>'
    return (f'<div class="box randul"{attrs}><h3>{inline(title or "Rândul tău")}</h3>{md(chr(10).join(text))}'
            f'<div class="r-in"><input type="text" inputmode="{"decimal" if num else "text"}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Răspunsul tău">'
            + (f'<span class="r-u">{esc(unit)}</span>' if unit else '') + '<button type="button">Verifică</button></div>'
            '<p class="r-fb" aria-live="polite"></p>'
            + (f'<details class="r-ind"><summary>Un indiciu</summary>{md(cfg["indiciu"])}</details>' if cfg.get('indiciu') else '')
            + f'<details class="r-rez"><summary>Vezi rezolvarea</summary>{md(cfg.get("rezolvare", ""))}{rasp}</details></div>')

ORD_N = {}
def ordine_html(title, body, slug):
    """Blocul :::ordine → laborator pentru invata-altfel/ordine.js; lista corectă e în HTML (se vede și fără JavaScript)."""
    pasi, nota, intrebare, mod, limba = [], '', '', '', ''
    for row in [r.strip() for r in body if r.strip()]:
        if row.startswith('nota:'): nota = row[5:].strip()
        elif row.startswith('intrebare:'): intrebare = row[10:].strip()
        elif row.startswith('mod:'): mod = row[4:].strip()
        elif row.startswith('limba:'): limba = row[6:].strip()
        elif row.startswith('- ') and mod == 'cuvinte':
            c, *rest = row[2:].split('||')
            e = rest[0].strip() if rest else ''
            t = rest[1].strip() if len(rest) > 1 else ''
            chunks = [x.strip() for x in c.split(' / ')]
            assert 3 <= len(chunks) <= 9 and all(chunks), f'{slug}: o propoziție din :::ordine (mod cuvinte) are 3–9 grupuri separate prin " / ": {row}'
            pasi.append([chunks, e, t])
        elif row.startswith('- '):
            p = [x.strip() for x in re.split(r'\|\|?', row[2:])]  # și „||”, ca la modul cuvinte
            assert p[0], f'{slug}: pas gol în :::ordine: {row}'
            pasi.append([inline(p[0]), inline(p[1]) if len(p) > 1 else '', esc(p[2]) if len(p) > 2 else ''])
        else: raise AssertionError(f'{slug}: rând necunoscut în :::ordine: {row}')
    if mod == 'cuvinte':
        assert 1 <= len(pasi) <= 5, f'{slug}: :::ordine (mod cuvinte) are 1–5 propoziții (acum {len(pasi)})'
        fr = limba in ('fr', 'en')
        ORD_N[slug] = ORD_N.get(slug, 0) + 1
        cfg = esc(json.dumps({'mod': 'cuvinte', 'fr': fr, **({'lang': 'en'} if limba == 'en' else {}), 'intrebare': inline(intrebare) if intrebare else '',
                              'fraze': [{'c': c, 'e': inline(e) if e else '', 't': inline(t) if t else ''} for c, e, t in pasi]}, ensure_ascii=False))
        def lipit(c): return ''.join((' ' if i and not c[i-1].endswith(("'", '’')) else '') + w for i, w in enumerate(c))
        fisa = ''.join('<li>' + (f'<em>{esc(lipit(c))}</em>' if fr else esc(lipit(c))) + (f' ({inline(t)})' if t else '') + (f'<span class="o-ex">{inline(e)}</span>' if e else '') + '</li>' for c, e, t in pasi)
        return (f'<div class="lab ordine" id="ord-{slug}-{ORD_N[slug]}" data-cfg="{cfg}">\n<h3>Laborator: {inline(title)}</h3>\n'
                + (f'<p class="o-q">{inline(intrebare)}</p>\n' if intrebare else '') + f'<ol class="o-fisa">{fisa}</ol>\n'
                + (f'<p class="src" style="margin:8px 0 0">{inline(nota)}</p>\n' if nota else '') + '</div>')
    assert 3 <= len(pasi) <= 8, f'{slug}: :::ordine are nevoie de 3–8 pași (acum {len(pasi)})'
    assert len({bool(p[2]) for p in pasi}) == 1, f'{slug}: în :::ordine fie toți pașii au etichetă, fie niciunul'
    ORD_N[slug] = ORD_N.get(slug, 0) + 1
    cfg = esc(json.dumps({'pasi': pasi, 'intrebare': inline(intrebare) if intrebare else '', **({'fr': True} if limba in ('fr', 'en') else {}), **({'lang': 'en'} if limba == 'en' else {})}, ensure_ascii=False))
    fisa = ''.join('<li>' + (f'<b class="o-data">{p[2]}</b>' if p[2] else '') + p[0] + (f'<span class="o-ex">{p[1]}</span>' if p[1] else '') + '</li>' for p in pasi)
    return (f'<div class="lab ordine" id="ord-{slug}-{ORD_N[slug]}" data-cfg="{cfg}">\n<h3>Laborator: {inline(title)}</h3>\n'
            + (f'<p class="o-q">{inline(intrebare)}</p>\n' if intrebare else '') + f'<ol class="o-fisa">{fisa}</ol>\n'
            + (f'<p class="src" style="margin:8px 0 0">{inline(nota)}</p>\n' if nota else '') + '</div>')

def sortare_html(title, body, slug):
    """Blocul :::sortare → laborator pentru invata-altfel/sortare.js, cu fișa în HTML (merge și fără JavaScript)."""
    seturi, nota, runda = [], '', None
    for row in [r.strip() for r in body if r.strip()]:
        if row.startswith('## '): seturi.append({'titlu': inline(row[3:]), 'cutii': [], 'carti': []})
        elif row.startswith('nota:'): nota = row[5:].strip()
        elif row.startswith('runda:'): runda = int(row[6:])
        elif row.startswith('cutii:'):
            if not seturi or seturi[-1]['cutii']: seturi.append({'titlu': '', 'cutii': [], 'carti': []})
            seturi[-1]['cutii'] = [inline(x.strip()) for x in row[6:].split('|')]
        elif row.startswith('- '):
            p = [x.strip() for x in row[2:].split('|')]
            assert len(p) >= 2 and p[1].isdigit() and seturi and 1 <= int(p[1]) <= len(seturi[-1]['cutii']), f'{slug}: rând greșit în :::sortare: {row}'
            seturi[-1]['carti'].append([inline(p[0]), int(p[1]) - 1, inline(p[2]) if len(p) > 2 else ''])
        else: raise AssertionError(f'{slug}: rând necunoscut în :::sortare: {row}')
    assert seturi and all(s['cutii'] and s['carti'] for s in seturi), f'{slug}: :::sortare are nevoie de „cutii:” și de cărți'
    SORT_N[slug] = SORT_N.get(slug, 0) + 1
    fisa = ''.join((f'<p class="s-q">{s["titlu"]}</p>' if s['titlu'] else '') + '<div class="cards">' + ''.join(
        f'<div><b>{c}</b>' + '<br>'.join(f'<span data-e="{esc(e)}">{t}</span>' for t, k2, e in s['carti'] if k2 == k) + '</div>'
        for k, c in enumerate(s['cutii'])) + '</div>' for s in seturi)
    cfg = esc(json.dumps({'seturi': seturi, 'runda': runda}, ensure_ascii=False))
    return (f'<div class="lab sortare" id="sort-{slug}-{SORT_N[slug]}" data-cfg="{cfg}">\n<h3>Laborator: {inline(title)}</h3>\n'
            f'<div class="s-fisa">{fisa}</div>\n' + (f'<p class="src" style="margin:8px 0 0">{inline(nota)}</p>\n' if nota else '') + '</div>')

def section_html(sec, lesson_dir, slug, n_mini, fin=False):
    """Secțiunea ca listă de bucăți [(html, minute, titlu scurt, titlul de continuare)]: de obicei una; una prea lungă (sau cu fin=True) se taie între blocuri,
    la un titlu de casetă sau de laborator. Titlul de continuare se scrie doar dacă bucata ajunge prima într-un pas."""
    if 'html' in sec:  # și în secțiunile scrise în HTML merge [[lab nume]] pe un rând separat
        body = re.sub(r'^[ \t]*\[\[lab\s+([\w-]+)\]\][ \t]*$', lambda m: lab_html(lesson_dir, slug, m.group(1)), sec['html'], flags=re.M)
        body = re.sub(r'<div class="box sci"><h3>([^<]*)</h3>((?:(?!<div|</div>).)*)</div>', lambda m: pliat(m.group(1), m.group(2), slug) if PLIAT.search(m.group(1)) else m.group(0), body, flags=re.S)
        bl = [body]
        if n_mini and '[[mini]]' not in body: bl.append('[[mini]]')
        mins = [minute(re.sub(r'<div class="lab.*?</script>', '', body, flags=re.S), 0) + 2.5 * len(re.findall(r'<div class="lab[" ]', body)), 0.5 * n_mini][:len(bl)]
    else:
        bl = blocks(sec.get('md', ''), lesson_dir, slug, True)
        if n_mini and '[[mini]]' not in bl: bl.append('[[mini]]')
        mins = [minute(x, n_mini) for x in bl]
    mini = f'<div class="mini" data-at="{esc(sec["id"])}"></div>' if n_mini else ''
    toc = str(sec.get('toc', sec['titlu']))
    grupe = [list(zip(bl, mins))]
    if (fin and sum(mins) >= 5) or sum(mins) > PAS_MAX + 0.5:
        # locuri unde se poate tăia: înaintea unei casete cu titlu sau a unui laborator, dar nu între exemplu și „Rândul tău”, nici după un rând care anunță ce urmează („:”)
        taie = [i for i in range(1, len(bl)) if re.match(r'<div class="(box(?! randul)|lab)', bl[i]) and not re.search(r':\s*(</\w+>\s*)*$', bl[i - 1])]
        buc = [(bl[a:z], sum(mins[a:z]), '') for a, z in zip([0, *taie], [*taie, len(bl)])]
        n = len(buc) if fin else min(len(buc), math.ceil(sum(mins) / PAS_MAX))
        grupe = []
        for g in imparte(buc, n):
            a = sum(len(x) for x in grupe); z = a + sum(len(x[0]) for x in g)
            grupe.append(list(zip(bl[a:z], mins[a:z])))
    out = []
    for i, g in enumerate(grupe):
        h = '\n'.join(x for x, _ in g).replace('[[mini]]', mini)
        cap = f'<h2 id="{esc(sec["id"])}">{inline(sec["titlu"])}</h2>\n' if i == 0 else ''
        out.append((cap + h + '\n', sum(m for _, m in g), toc, f'<h2 class="cont">{inline(sec["titlu"])} <small>(continuare)</small></h2>\n' if i else ''))
    return out

HEAD = '''<!DOCTYPE html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600;7..72,700&display=swap">
<link rel="stylesheet" href="../style.css">
{extra}</head>
'''
GEN = '<!-- Pagină generată de tools/build.py din continut/. Nu o edita direct: editează fișierul YAML și rulează generatorul. -->\n'

def _norm_hook(t):
    """Text simplu pentru comparat: fără etichete HTML, diacritice, majuscule și punctuație."""
    t = re.sub(r'<[^>]+>', ' ', t or '')
    t = unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()
    return ' ' + re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9,. ]|[,.](?!\d)', ' ', t)) + ' '

def hook_fara_raspuns(L, slug):
    """Avertisment: „Tu ce crezi?” nu trebuie să-și dea singur răspunsul. Înainte de întrebare omul vede titlul, întrebarea din hero, intro,
    textele din desen (și explicațiile lor, la atingere). Dacă varianta corectă apare cuvânt cu cuvânt acolo, sau o cifră din ea
    apare în desen și nu în întrebare, build-ul scrie AVERTISMENT (cu HOOK_STRICT=1 se oprește). Verificarea e euristică: citește și tu textul."""
    g = L['ghiceste']
    opts = re.split(r'\s+·\s+', g['variante'].strip())
    ok = re.match(r'^\W*(?:<[^>]+>)*\W*([a-e])\)', g['raspuns'].strip())
    corecta = [re.sub(r'^[a-e]\)\s*', '', o) for o in opts if ok and o.startswith(ok.group(1) + ')')]
    if not corecta:
        return []
    svg = L.get('hero_svg') or ''
    desen = ' '.join(re.findall(r'<text[^>]*>(.*?)</text>', svg, re.S) + re.findall(r'aria-label="([^"]*)"', svg) + [str(v) for v in (L.get('desen_note') or {}).values()])
    vazut = _norm_hook(' '.join([L.get('titlu', ''), L.get('intrebare', ''), L.get('intro', ''), desen]))
    c = _norm_hook(corecta[0]).strip()
    probleme = []
    def _teme(t):
        return {w[:5] for w in _norm_hook(t).split() if len(w) >= 4}
    teme_vazut = _teme(' '.join([L.get('titlu', ''), L.get('intrebare', ''), L.get('intro', ''), desen]))
    gresite = [re.sub(r'^[a-e]\)\s*', '', o) for o in opts if not (ok and o.startswith(ok.group(1) + ')'))]
    # dacă și variantele greșite se văd (listă de vocabular, toate cele trei tipuri numite), nu e un răspuns dat în avans
    toate_vizibile = all(_teme(o) & teme_vazut for o in gresite)
    if len(c) >= 5 and f' {c} ' in vazut and not toate_vizibile:
        probleme.append(f'varianta corectă „{corecta[0]}” apare întocmai înainte de întrebare')
    intrebare = _norm_hook(g['intrebare'])
    for n in set(re.findall(r'\d+[.,]?\d*', c)):
        if len(n) >= 2 and f' {n} ' in _norm_hook(desen) and f' {n} ' not in intrebare:
            probleme.append(f'cifra {n} din varianta corectă se vede în desen')
    return [f'AVERTISMENT hook {slug}: {p}' for p in probleme]

def ghiceste_html(g, slug):
    """„Tu ce crezi?”: variantele devin butoane (pagina.js); răspunsul corect e litera de la începutul lui raspuns.
    Fără JavaScript rămâne caseta care se deschide cu „Vezi răspunsul”."""
    parts = re.split(r'\s+·\s+', g['variante'].strip())
    opts = [re.match(r'^([a-e])\)\s+(.*)$', x, re.S) for x in parts]
    ok = re.match(r'^\W*(?:<[^>]+>)*\W*([a-e])\)', g['raspuns'].strip())
    assert all(opts) and ok and ok.group(1) in [m.group(1) for m in opts], f'{slug}: ghiceste.variante trebuie să fie „a) … · b) … · c) …”, iar raspuns să înceapă cu litera corectă (ex. **b)**)'
    bs = ''.join(f'<button type="button" data-k="{m.group(1)}"><span class="k">{m.group(1)}</span><span>{inline(m.group(2))}</span></button>' for m in opts)
    return (f'<div class="ghici" data-ok="{ok.group(1)}">\n<div class="opts" role="group" aria-label="Alege răspunsul tău">{bs}</div>\n'
            f'<p class="ghici-fb" aria-live="polite"></p>\n<details><summary>Vezi răspunsul</summary>\n{md(g["raspuns"])}\n</details>\n</div>')

def carduri_html(puncte):
    """Cartonașe „Testează-te” din „Pe scurt”: fiecare punct cu 1–4 termeni **îngroșați** devine un card; fața = punctul cu termenii ascunși, spatele = punctul întreg (pagina.js le întoarce). Doar fapte din lecție."""
    carduri = []
    for x in puncte:
        n = len(re.findall(r'\*\*(.+?)\*\*(?!\*)', x))
        if not 1 <= n <= 4: continue
        fata = re.sub(r'\*\*(.+?)\*\*(?!\*)', '@@GOL@@', x)
        fata = inline(fata).replace('@@GOL@@', '<span class="gol">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>')
        carduri.append(f'<button type="button" class="flip" aria-pressed="false"><span class="fata"><small>Ce lipsește? Atinge ca să afli</small>{fata}</span><span class="spate" aria-hidden="true"><small>Răspuns</small>{inline(x)}</span></button>\n')
    if len(carduri) < 2: return ''
    return '<div class="flipcards" aria-label="Cartonașe de autotestare">\n<h3>Testează-te: ce lipsește?</h3>\n<div class="flipgrid">\n' + ''.join(carduri) + '</div>\n</div>\n\n'

def lesson_page(M, L, lesson_dir, tests_link=None, next_link=None):
    slug, qs = L['slug'], L.get('intrebari', [])
    finals = [q for q in qs if q.get('at') == 'final']
    secs = L['sectiuni']
    START[slug], SPRIJIN[slug], VIZIBIL[slug] = lab_start(L, lesson_dir), qs, radacini(text_vizibil(L))
    ocupate = {s['id'] for s in secs} | {x[1] for x in L.get('toc_extra', [])}
    assert not ocupate & {'quiz', 'incepe', 'incearca', 'pescurt'}, f'{slug}: id de secțiune rezervat: {ocupate & {"quiz", "incepe", "incearca", "pescurt"}}'
    ID = {x: x + '-final' if x in ocupate else x for x in ('test', 'greseli', 'surse')}  # secțiunile finale nu se încurcă cu una a lecției care are același id
    toc = [('incepe', 'Tu ce crezi?')] + ([('incearca', 'Laborator')] if START[slug] else [])
    for s in secs:  # toc_extra: [[după_secțiunea, ancora, eticheta]] pentru ancore din interiorul secțiunilor
        toc.append((s['id'], s.get('toc', s['titlu'])))
        toc += [(x[1], x[2]) for x in L.get('toc_extra', []) if x[0] == s['id']]
    toc += [('pescurt', 'Pe scurt'), (ID['greseli'], 'Greșeli frecvente'), (ID['test'], 'Verifică-te')]
    g = L['ghiceste']
    for _w in hook_fara_raspuns(L, slug):
        print(_w)
        if os.environ.get('HOOK_STRICT'):
            HOOK_ERORI.append(_w)
    p = [HEAD.format(title=esc(f'{L["titlu"]} – {M.get("nume_scurt", M["nume"])} clasa {M["clasa_text"]}, lecție interactivă'), desc=esc(L.get('descriere', L['intro'])), extra=''), GEN,
         f'<body class="{M["clasa_css"]}" data-lesson="{slug}">\n',
         f'<header class="top"><div class="wrap"><a href="index.html">Învață altfel · {esc(M["nume"])} {M["clasa"]}</a><nav><a href="#{secs[0]["id"]}">Lecția</a><a href="#{ID["test"]}">Verifică-te</a><a href="../exerseaza.html">Exersează</a><a href="#{ID["surse"]}">Surse</a></nav></div></header>\n',
         f'<section class="hero" style="background:{M["culoare"]}"><div class="wrap">\n<div>\n<p style="font-size:15px;margin-bottom:.4em">{esc(L["eticheta"])}</p>\n<h1>{inline(L["intrebare"])}</h1>\n<p>{inline(L["intro"])}</p>\n',
         f'<div class="meta"><span>@@DURATA@@</span><span>{len(finals)} întrebări de verificare</span><span>după programa și manualul de clasa {esc(M["clasa_text"])}</span></div>\n</div>\n{desen_atingibil(L.get("hero_svg", "").strip(), L.get("desen_note"), slug)}\n</div></section>\n\n',
         '<div class="toc"><div class="scroll">' + ''.join(f'<a href="#{esc(i)}">{esc(t)}</a>' for i, t in toc) + '</div></div>\n\n',
         '<main><div class="wrap">\n<article class="txt">\n\n',
         '@@PASI@@']
    inceput = f'<h2 id="incepe">Înainte să citești: tu ce crezi?</h2>\n{md(g["intrebare"])}\n{ghiceste_html(g, slug)}\n\n'
    if START[slug]:
        inceput += '<h2 id="incearca">Încearcă întâi</h2>\n<p>Nu trebuie să știi regula. Joacă-te puțin cu laboratorul și vezi ce observi. Apoi afli de ce.</p>\n' + lab_html(lesson_dir, slug, START[slug], False) + '\n\n'
    nr_mini = lambda i: sum(q.get('at') == i for q in qs)
    buc = [(inceput, 1.2 + (2.5 if START[slug] else 0), 'Încearcă', '')]
    for s in secs: buc += section_html(s, lesson_dir, slug, nr_mini(s['id']))
    final = 1.5 + 1 + 0.6 * len(finals)
    # pasul 1 = „Tu ce crezi?” + laboratorul; ultimul = „Pe scurt” + „Verifică-te”; între ele, cât mai puțini pași de cel mult PAS_MAX minute
    greu = lambda b, k: max(sum(x[1] for x in g) for g in imparte(b, min(k, len(b))))
    k = next((k for k in range(2, PASI_MAX) if k >= len(buc) or greu(buc, k) <= PAS_MAX + (k == 3)), PASI_MAX - 1)  # mai bine 4 pași puțin mai lungi decât 5
    if k > 3:  # ar ieși 5 pași: dacă se pot tăia și secțiunile, ajung 4
        fin = buc[:1] + [y for s in secs for y in section_html(s, lesson_dir, slug, nr_mini(s['id']), True)]
        if greu(fin, 3) <= PAS_MAX + 0.5: buc, k = fin, 3
    if k == PASI_MAX - 1 and greu(buc, k) > 9: k += 1  # câteva lecții foarte lungi (ochiul): 6 pași
    grupe = imparte(buc, min(k, len(buc)))
    def titlu_pas(g):
        t = list(dict.fromkeys(x[2] for x in g))
        if g[0][3]: t[0] += ' (2)'
        return t[0] if t[0] == 'Încearcă' else ', '.join(t) if len(t) < 3 or len(', '.join(t)) <= 42 else f'{t[0]}, {t[1]} + {len(t) - 2}'
    def pas(i, titlu, minu, corp): return f'<section class="pas{" on" if i == 1 else ""}" data-titlu="{esc(titlu)}" data-min="{max(1, round(minu))}">\n{corp}\n</section>\n\n'
    corp_pasi = ''.join(pas(i, titlu_pas(g_), sum(x[1] for x in g_), g_[0][3] + '\n'.join(x[0] for x in g_)) for i, g_ in enumerate(grupe, 1))
    PASI[slug] = [[titlu_pas(g_), max(1, round(sum(x[1] for x in g_)))] for g_ in grupe] + [['Fixează', round(final)]]
    durata = sum(max(1, round(sum(x[1] for x in g_))) for g_ in grupe) + round(final)
    p[-1] = corp_pasi
    p = [x.replace('@@DURATA@@', f'{len(grupe) + 1} pași, cam {durata} {"de " if durata >= 20 else ""}minute') for x in p]
    p.append(f'<section class="pas" data-titlu="Fixează" data-min="{round(final)}">\n')
    p.append('<h2 id="pescurt">Pe scurt</h2>\n<ol class="sum">\n' + ''.join(f'<li>{inline(x)}</li>\n' for x in L['pe_scurt']) + '</ol>\n\n')
    p.append(carduri_html(L['pe_scurt']))
    p.append(f'<h2 id="{ID["greseli"]}">Greșeli frecvente</h2>\n<ul class="err">\n' + ''.join(f'<li><s>„{inline(a)}”</s> <strong>{inline(b)}</strong></li>\n' for a, b in L['greseli']) + '</ul>\n\n')
    p.append(f'<h2 id="{ID["test"]}">Verifică-te</h2>\n<p>Fiecare răspuns programează o repetare la <a href="../exerseaza.html">Exersează</a>: greșelile revin mâine, iar răspunsurile bune peste câteva zile. Progresul rămâne doar pe acest dispozitiv.</p>\n<div id="quiz"></div>\n' + (f'<p class="tests-link">Gata cu toată unitatea? Dă un <a href="{tests_link[0]}">test recapitulativ cu notă</a> ({esc(tests_link[1])}).</p>\n' if tests_link else '') + '\n')
    if next_link:
        p.append(f'<a class="urm" href="{esc(next_link[0])}"><small>{esc(next_link[2])}</small><b>{esc(next_link[1])} →</b></a>\n\n')
    p.append(f'<h2 id="{ID["surse"]}">Surse</h2>\n<ul class="src">\n' + ''.join(f'<li>{inline(x)}</li>\n' for x in L['surse']) + '</ul>\n</section>\n</article>\n\n')
    p.append('<aside>\n<details class="side cuvinte" open><summary>Cuvinte de știut</summary>\n<dl class="gl">\n' + ''.join(f'<dt>{esc(a)}</dt><dd>{inline(b)}</dd>\n' for a, b in L['glosar']) + '</dl></details>\n')
    p.append(f'<div class="side"><h3>Despre această pagină</h3><p>Lecție alternativă, scrisă independent după programa școlară și manualul de clasa {esc(M["clasa_text"])}. Nu este un manual aprobat de minister și nu a fost încă verificată de un profesor de {esc(M["profesor"])}.</p></div>\n</aside>\n</div></main>\n\n')
    nxt = ''.join(f' · <a href="{esc(h)}">{esc(t)}</a>' for h, t in L.get('linkuri_subsol', []))
    p.append(f'<footer><div class="wrap">Învață altfel · <a href="index.html">Toate lecțiile de {esc(M["nume"].lower())}</a> · <a href="../index.html">Învață altfel</a>{nxt}</div></footer>\n\n')
    if any('class="lab sortare"' in x for x in p): p.append('<script src="../sortare.js"></script>\n')
    if any('class="lab ordine"' in x for x in p): p.append('<script src="../ordine.js"></script>\n')
    p.append('<script src="../intrebari.js"></script>\n<script src="../quiz.js"></script>\n<script src="../pagina.js"></script>\n<script src="../progres.js"></script>\n</body>\n</html>\n')
    page = ''.join(p)
    # ancora #romania din bara de sus: dacă nu există deja, o primește prima casetă „În România”
    if 'href="#romania"' in page and 'id="romania"' not in page:
        page = page.replace('<div class="box ro">', '<div class="box ro" id="romania">', 1)
    return page

def subject_page(M, lessons, tests=None, mdir_name=''):
    rows, tests, lucru = '', tests or {}, []
    for n, u in sorted(enumerate(M['unitati'], 1), key=lambda x: not x[1].get('sus')):  # `sus: true` = unitate afișată prima (ex. Welcome)
        ls = [lessons[s] for s in u.get('lectii', []) if s in lessons]
        if not ls and n not in tests:  # o unitate doar cu teste (ex. „Test final”) apare cu linkul spre teste
            lucru.append(n); continue
        items = ''.join(f'<li data-slug="{L["slug"]}"><a href="{L["slug"]}.html"><b>{esc(L["titlu"])}</b></a><br><span style="color:var(--mute)">{inline(L["intrebare"])}</span></li>' for L in ls)
        if n in tests:
            items += f'<li class="tl" data-test="{esc(mdir_name)}-u{n}"><a href="teste-u{n}.html"><b>Teste recapitulative</b></a><br><span style="color:var(--mute)"><span class="tn"></span>{tests[n]} teste a câte 10 întrebări, cu notă, ca la sfârșitul unității</span></li>'
        rows += f'<div class="unit" data-u="{n}"><p class="un">{esc(u.get('eticheta') or f'Unitatea {n}')}</p><h2>{esc(u["titlu"])}</h2><div class="u-prg"></div><ul>{items}</ul></div>'
    if lucru:  # unitățile fără lecții se strâng pe un singur rând, la final
        nr = ', '.join(str(n) for n in lucru)
        rows += f'<p class="lucru">În lucru: {"unitatea" if len(lucru) == 1 else "unitățile"} {nr}.</p>'
    style = '<style>\n.units{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin:28px 0}\n.unit{background:var(--soft);border-radius:10px;padding:18px 20px;border-top:4px solid var(--acc)}\n.unit h2{font-size:22px;margin:0 0 .5em}\n.unit .un{margin:0 0 4px;font-size:14px;color:var(--mute)}\n.unit ul{list-style:none;padding:0;margin:0}\n.unit li{margin-bottom:.6em}\n.unit li a{font-size:17px}\n.unit li.tl{border-top:1px solid var(--line);padding-top:.6em;margin-top:.8em}\n.lucru{grid-column:1/-1;color:var(--mute);margin:0}\n</style>\n'
    t = f'{M["nume"]} clasa {M["clasa_text"]}'
    return (HEAD.format(title=esc(t + ' – lecții interactive după manual | Învață altfel'), desc=esc(f'Lecții de {M["nume"].lower()} pentru clasa {M["clasa_text"]}, explicate pe înțeles, după programa școlară.'), extra=style) + GEN +
            f'<body class="{M["clasa_css"]}">\n<header class="top"><div class="wrap"><a href="../index.html">Învață altfel</a><nav><a href="../exerseaza.html">Exersează</a><a href="../plan.html?m={esc(mdir_name)}">Am test</a><a href="../index.html">Alte materii</a></nav></div></header>\n'
            f'<section class="hero" style="background:{M["culoare"]}"><div class="wrap" style="grid-template-columns:minmax(0,1fr)">\n<div><p style="font-size:15px;margin-bottom:.4em">Învață altfel · clasa {esc(M["clasa_text"])}</p><h1>{esc(M["nume"])}</h1><p style="margin:0">{esc(M["descriere"])}</p></div>\n</div></section>\n'
            f'<main><div class="wrap" style="display:block" data-indice="{esc(mdir_name)}" data-baza="../">\n<div class="due-banner" hidden><span>Ai <b></b> de repetat azi.</span><a href="../exerseaza.html">Exersează acum</a></div>\n'
            f'<div class="continua" hidden></div>\n<div class="plan-card" data-baza="../" data-m="{esc(mdir_name)}"></div>\n{CAUTA_HTML.format(ex=esc(M["nume"].lower()))}'
            f'<div class="units">{rows}</div>\n<p class="src">Unitățile urmează ordinea din manualul de clasa {esc(M["clasa_text"])}. Lecțiile noi apar aici pe măsură ce sunt gata. Bifele și notele rămân doar pe acest dispozitiv.</p>\n</div></main>\n'
            '<footer><div class="wrap">Învață altfel · <a href="../index.html">Toate materiile</a> · <a href="../../index.html">lacatusu.com</a></div></footer>\n<script src="../intrebari.js"></script>\n<script src="../quiz.js"></script>\n<script src="../cautare.js"></script>\n<script src="../progres.js"></script>\n<script src="../plan.js"></script>\n</body>\n</html>\n')

CAUTA_HTML = '''<form class="cauta" role="search"><label for="cauta-q">Caută o lecție sau un termen</label><input id="cauta-q" type="search" placeholder="de ex. {ex}" autocomplete="off" enterkeyhint="search"><ul class="rez" hidden aria-live="polite"></ul></form>\n'''

def unitati_index(subjects):
    """invata-altfel/unitati.js: materiile, unitățile și lecțiile în ordinea din manual, pentru planul „Am test” (plan.html)."""
    out = []
    for dname, M, lessons, unit_of, tests in subjects:
        us = []
        for n, u in sorted(enumerate(M['unitati'], 1), key=lambda x: not x[1].get('sus')):
            ls = [[s, lessons[s]['titlu'], PASI.get(s, [])] for s in u.get('lectii', []) if s in lessons]
            if ls: us.append({'k': f'{dname}-u{n}', 'e': u.get('eticheta') or f'Unitatea {n}', 't': u['titlu'], 'teste': tests.get(n, 0), 'l': ls})
        out.append({'m': dname, 'n': M['nume'], 'b': M.get('nume_buton', M['nume']), 'c': str(M['clasa']), 'ct': M['clasa_text'], 'css': M['clasa_css'], 'u': us})
    return 'window.UNITATI = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'

CHEI = ('nume', 'clasa', 'clasa_text', 'clasa_css', 'culoare', 'profesor', 'descriere', 'unitati')
ROMANE = {1: 'I', 2: 'a II-a', 3: 'a III-a', 4: 'a IV-a', 5: 'a V-a', 6: 'a VI-a', 7: 'a VII-a', 8: 'a VIII-a', 9: 'a IX-a', 10: 'a X-a', 11: 'a XI-a', 12: 'a XII-a'}
def verifica_greseli(q):
    """Cheia opțională `g` (explicația pe greșeală): mcq {index: mesaj}, tf mesaj, num {rezultat greșit: mesaj}. Mesajul de la num apare înaintea celei de-a doua încercări, deci nu conține răspunsul."""
    g, e = q.get('g'), f'EROARE: întrebarea {q["id"]}, cheia g: '
    if g is None: return
    if q['t'] == 'tf': mesaje = [g]
    elif q['t'] in ('mcq', 'num'):
        if not isinstance(g, dict) or not g: sys.exit(e + 'scrie {greșeală: "mesaj"}')
        mesaje = list(g.values())
        for k in g:
            if isinstance(k, bool) or not isinstance(k, (int, float)): sys.exit(e + f'cheia „{k}” trebuie să fie număr (cu punct la zecimale: 62.5)')
            if k == q['a']: sys.exit(e + f'{k} este răspunsul corect, nu o greșeală')
            if q['t'] == 'mcq' and k not in range(len(q['o'])): sys.exit(e + f'nu există varianta {k} (se numără de la 0)')
        if q['t'] == 'num':
            q['g'] = {(int(k) if k == int(k) else k): v for k, v in g.items()}
            for m in map(str, mesaje):
                nr = [float(re.sub(r'\s', '', x).replace(',', '.')) for x in re.findall(r'(?<![\d,])\d{1,3}(?:[ \u00a0]\d{3})+(?:,\d+)?|\d+(?:,\d+)?', m)]
                if float(q['a']) in nr: sys.exit(e + f'mesajul „{m}” conține răspunsul corect ({q["a"]}); elevul mai are o încercare')
    else: sys.exit(e + f'nu merge la tipul {q["t"]}')
    for m in mesaje:
        if not isinstance(m, str) or not 15 <= len(m) <= 220: sys.exit(e + f'un mesaj are 15–220 de caractere (două propoziții): {m!r}')
        # aceleași reguli ca `rt` din quiz.js: italicul începe cu o literă (eventual după - … ' ’)
        if '*' in re.sub(r"\*[-…'’]?[^\W\d_][^*]*\*", '', re.sub(r'\*\*(.+?)\*\*(?!\*)', '', m)): sys.exit(e + f'ar rămâne steluțe vizibile; pune semnele (=, !, +) între „”: {m!r}')

def verifica_materie(dname, M):
    """Fișa unei materii noi trebuie să fie completă: altfel build-ul se oprește și spune ce lipsește."""
    f = f'continut/{dname}/materie.yaml'
    lipsa = [k for k in CHEI if not M.get(k)]
    if lipsa: sys.exit(f'EROARE: {f}: lipsesc cheile {", ".join(lipsa)}')
    if not re.fullmatch(rf'[a-z]+(-[a-z]+)*-{M["clasa"]}', dname): sys.exit(f'EROARE: folderul {dname} trebuie să se numească <materie>-{M["clasa"]} (litere mici, fără diacritice)')
    if ROMANE.get(M['clasa'], M['clasa_text']) != M['clasa_text']: sys.exit(f'EROARE: {f}: clasa {M["clasa"]} se scrie „{ROMANE[M["clasa"]]}”, nu „{M["clasa_text"]}”')
    if not re.fullmatch(r'#[0-9a-fA-F]{6}', str(M['culoare'])): sys.exit(f'EROARE: {f}: culoare trebuie să fie de forma "#0b4f8a", între ghilimele')
    r_, g_, b_ = (int(M['culoare'][i:i + 2], 16) / 255 for i in (1, 3, 5))
    lin = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    if 1.05 / (0.2126 * lin(r_) + 0.7152 * lin(g_) + 0.0722 * lin(b_) + 0.05) < 4.5: sys.exit(f'EROARE: {f}: culoarea {M["culoare"]} e prea deschisă, textul alb nu se citește pe ea; alege una mai închisă')

def ordonate(subjects):
    """Materiile pe clase, în ordinea din cheia `ordine` (fără ea: la urmă, alfabetic)."""
    return sorted(subjects, key=lambda x: (x[1]['clasa'], x[1].get('ordine', 99), x[1]['nume']))

def si(lista):
    return ' și '.join([', '.join(lista[:-1]), lista[-1]] if len(lista) > 1 else lista)

def pagina_invata(subjects):
    """invata-altfel/index.html din continut/pagina-start/invata-altfel.html: o materie sau o clasă nouă apare singură."""
    S = [x for x in ordonate(subjects) if x[2]]  # doar materiile cu cel puțin o lecție
    clase = list(dict.fromkeys((x[1]['clasa'], x[1]['clasa_text']) for x in S))
    sec = ''
    for c, text in clase:
        but = ''.join(f'<a href="{d}/index.html" style="background:{M["culoare"]}"><b>{esc(M.get("nume_buton", M["nume"]))}</b><em class="prg" data-m="{d}">{len(ls)} lecții</em></a>\n' for d, M, ls, *_ in S if M['clasa'] == c)
        sec += f'<section class="clasa" data-clasa="{c}">\n<h2>{f"Clasa {text}" if len(clase) > 1 else f"Alege o materie de clasa {text}"}</h2>\n<div class="materii">\n{but}</div>\n</section>\n'
    nume = list(dict.fromkeys(M.get('nume_buton', M['nume']).lower() for _, M, *_ in S))
    t = (SRC / 'pagina-start' / 'invata-altfel.html').read_text()
    ct = f'clasa {clase[0][1]}' if len(clase) == 1 else 'clasele ' + si([x for _, x in clase])
    return t.replace('{{CLASE}}', ct).replace('{{MATERII_TEXT}}', si(nume)).replace('{{MATERII}}', sec.strip())

def culori_noi(subjects):
    """O materie cu `clasa_css` nouă primește singură culorile ei (și pentru tema întunecată), într-un bloc generat la sfârșitul lui style.css."""
    f = OUT / 'style.css'
    css = re.sub(r'\n/\* culori generate \*/.*?/\* sfârșit culori generate \*/\n', '', f.read_text(), flags=re.S)
    noi = {}
    for _, M, *_ in subjects:
        k = M['clasa_css']
        if k == 'bio' or f'body.{k}{{' in css: continue  # bio = culorile implicite din :root
        assert re.fullmatch('[a-z]+', k), f'clasa_css „{k}”: doar litere mici'
        noi.setdefault(k, f'body.{k}{{--acc:{M["culoare"]};--acc2:#0b4f8a}}\n@media (prefers-color-scheme:dark){{body.{k}{{--acc:color-mix(in srgb,{M["culoare"]} 45%,#fff)}}}}\n:root[data-theme=light] body.{k}{{--acc:{M["culoare"]}}}\n:root[data-theme=dark] body.{k}{{--acc:color-mix(in srgb,{M["culoare"]} 45%,#fff)}}\n')
    f.write_text(css + ('\n/* culori generate */\n' + ''.join(noi.values()) + '/* sfârșit culori generate */\n' if noi else ''))

def cautare_index(subjects):
    """invata-altfel/cautare.js: indexul static pentru căutare și progres (lecții: titlu, întrebarea „Tu ce crezi?”, termenii din glosar)."""
    clean = lambda t: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>|[*_`]', '', html.unescape(str(t)))).strip()
    lect = []
    for dname, M, lessons, unit_of, _ in subjects:
        for slug, L in lessons.items():
            lect.append({'s': slug, 'm': dname, 'n': M['nume'], 'u': unit_of.get(slug, 0), 't': clean(L['titlu']),
                         'i': clean(L['intrebare']), 'c': clean(L['ghiceste']['intrebare']), 'g': [clean(a) for a, _ in L['glosar']]})
    return 'window.INDEX = ' + json.dumps({'lectii': lect}, ensure_ascii=False, separators=(',', ':')) + ';\n'

# ---------- Teste recapitulative ----------
# (parte, cifra romană, cerința, câte întrebări într-un test, puncte pe întrebare): 4·0,75 + 3·0,5 + 1,5 + 1,5 + 1,5 = 9 p, plus 1 p din oficiu
PARTI = [('mcq', 'I', 'Alege varianta corectă.', 4, 0.75),
         ('tf', 'II', 'Stabilește dacă afirmația este adevărată (A) sau falsă (F).', 3, 0.5),
         ('fill', 'III', 'Completează spațiile libere cu termenii potriviți.', 1, 1.5),
         ('match', 'IV', 'Asociază fiecare element din coloana A cu cel potrivit din coloana B.', 1, 1.5),
         ('app', 'V', 'Aplică ce ai învățat.', 1, 1.5)]
part_of = lambda q: 'app' if q.get('aplicatie') else q['t']

def check_test_q(q, lessons, where):
    w = f'{where} {q.get("id")}'
    for k in ('id', 't', 'lectie', 'sec', 'q', 'e'):
        assert k in q, f'{w}: lipsește cheia {k}'
    assert q['lectie'] in lessons, f'{w}: lecție necunoscută {q["lectie"]}'
    L = lessons[q['lectie']]
    assert q['sec'] in {s['id'] for s in L['sectiuni']} | {x[1] for x in L.get('toc_extra', [])} | {'pescurt', 'greseli'}, f'{w}: secțiune necunoscută {q["sec"]}'
    t = q['t']
    if t == 'mcq': assert isinstance(q['a'], int) and 0 <= q['a'] < len(q['o']), f'{w}: răspuns mcq invalid'
    elif t == 'tf': assert isinstance(q['a'], bool), f'{w}: a trebuie să fie true sau false'
    elif t == 'num': assert isinstance(q['a'], (int, float)), f'{w}: a trebuie să fie număr'
    elif t == 'fill':
        assert q['q'].count('___') == len(q['a']) >= 1, f'{w}: numărul de ___ diferă de numărul răspunsurilor'
        assert all(a in q['o'] for a in q['a']), f'{w}: un răspuns lipsește din lista o'
    elif t == 'match':
        assert len(q['pairs']) >= 3, f'{w}: cel puțin 3 perechi'
        right = [p[1] for p in q['pairs']] + q.get('extra', [])
        assert len(set(right)) == len(right), f'{w}: coloana B are elemente repetate'
    else: raise AssertionError(f'{w}: tip necunoscut {t}')
    assert part_of(q) != 'app' or t in ('mcq', 'num', 'fill', 'match'), f'{w}: aplicația trebuie să fie mcq, num, fill sau match'

def interleave(pool, rnd):
    """O permutare a băncii în care lecțiile alternează, ca un test să nu aibă două întrebări din aceeași lecție (când se poate)."""
    by = {}
    for q in pool: by.setdefault(q['lectie'], []).append(q)
    groups = [rnd.sample(v, len(v)) for _, v in sorted(by.items())]
    rnd.shuffle(groups)
    out = []
    while any(groups):
        for g in groups:
            if g: out.append(g.pop())
    return out

def build_tests(T, key):
    n = T.get('nr_teste', 10)
    tests = [[] for _ in range(n)]
    for part, roman, title, count, pts in PARTI:
        pool = [q for q in T['intrebari'] if part_of(q) == part]
        assert len(pool) >= count, f'{key}: partea {roman} are nevoie de cel puțin {count} întrebări în bancă (are {len(pool)})'
        queue, cycle = [], 0
        for k in range(n):
            chosen, skipped = [], []
            while len(chosen) < count:
                if not queue:
                    queue = interleave(pool, random.Random(f'{key}-{part}-{cycle}')); cycle += 1
                q = queue.pop(0)
                (skipped if q['id'] in {c['id'] for c in chosen} else chosen).append(q)
            queue = skipped + queue
            tests[k].append({'r': roman, 'title': title, 'pts': pts, 'qs': [q['id'] for q in chosen]})
    sigs = [tuple(i for p in t for i in p['qs']) for t in tests]
    assert len(set(sigs)) == n, f'{key}: două teste au ieșit identice; adaugă întrebări în bancă'
    return tests

def test_question(q, key):
    d = {k: q[k] for k in ('t', 'q', 'e', 'lectie', 'sec') if k in q}
    rnd = random.Random(f'{key}-{q["id"]}')
    if q['t'] in ('mcq', 'tf', 'num'): d['a'] = q['a']
    if q['t'] == 'mcq': d['o'] = q['o']
    if q['t'] == 'num': d.update({k: q[k] for k in ('u', 'tol') if k in q})
    if q['t'] == 'fill': d['a'], d['o'] = q['a'], sorted(q['o'], key=lambda x: x.lower())
    if q['t'] == 'match':
        d['left'] = [p[0] for p in q['pairs']]; d['a'] = [p[1] for p in q['pairs']]
        d['right'] = rnd.sample(d['a'] + q.get('extra', []), len(d['a']) + len(q.get('extra', [])))
        d['ha'], d['hb'] = q.get('coloane', ['A', 'B'])
    return d

def tests_page(M, T, lessons, mdir):
    n_unit = T['unitate']
    unit = M['unitati'][n_unit - 1]
    key = f'{mdir.name}-u{n_unit}'
    qs = T['intrebari']
    for q in qs: check_test_q(q, lessons, f'{key}:')
    tests = build_tests(T, key)
    used = {i for t in tests for p in t for i in p['qs']}
    data = {'key': key, 'unit': n_unit, 'unitTitle': unit['titlu'], 'time': T.get('timp', 30), 'tests': tests,
            'q': {q['id']: test_question(q, key) for q in qs if q['id'] in used},
            'lessons': {s: {'title': lessons[s]['titlu'], 'url': f'{s}.html'} for s in unit.get('lectii', []) if s in lessons}}
    n = len(tests)
    title = f'Teste recapitulative · {M["nume"]} {M["clasa"]} · Unitatea {n_unit}'
    titlu_google = f'Teste cu notă: {unit["titlu"]} – {M.get("nume_scurt", M["nume"])} clasa {M["clasa_text"]}, unitatea {n_unit}'
    ls = ''.join(f'<li><a href="{esc(v["url"])}">{esc(v["title"])}</a></li>' for v in data['lessons'].values())
    return (HEAD.format(title=esc(titlu_google), desc=esc(f'{n} teste recapitulative cu notă pentru unitatea „{unit["titlu"]}”, {M["nume"].lower()} clasa {M["clasa_text"]}.'), extra='') + GEN +
            f'<body class="{M["clasa_css"]}">\n<header class="top"><div class="wrap"><a href="index.html">Învață altfel · {esc(M["nume"])} {M["clasa"]}</a><nav><a href="#alege">Teste</a><a href="../exerseaza.html">Exersează</a><a href="index.html">Lecții</a></nav></div></header>\n'
            f'<section class="hero" style="background:{M["culoare"]}"><div class="wrap" style="grid-template-columns:minmax(0,1fr)">\n<div><p style="font-size:15px;margin-bottom:.4em">{esc(M["nume"])} · Unitatea {n_unit} · {esc(unit["titlu"])}</p><h1>Teste recapitulative</h1>\n'
            f'<p>{n} teste a câte 10 întrebări, construite ca testul de la sfârșitul unității din manual. Răspunzi la tot, predai, apoi primești nota și explicația fiecărei întrebări.</p>\n'
            f'<div class="meta"><span>10 întrebări</span><span>cam {data["time"]} de minute</span><span>9 puncte + 1 din oficiu</span></div></div>\n</div></section>\n'
            '<main><div class="wrap" style="display:block">\n<article class="txt" style="max-width:760px">\n'
            f'<h2 id="alege">Alege un test</h2>\n<div class="tgrid" id="tgrid"></div>\n<div id="teste"></div>\n'
            f'<h2>Cum se notează</h2>\n<p>Fiecare test are cinci părți, ca la școală: <b>I.</b> alegere (4 × 0,75 p), <b>II.</b> adevărat/fals (3 × 0,5 p), <b>III.</b> completare (1,5 p), <b>IV.</b> asociere (1,5 p) și <b>V.</b> o aplicație (1,5 p). La completare și asociere primești punctaj parțial pentru fiecare răspuns bun. Se adaugă <b>1 punct din oficiu</b>, iar nota se rotunjește la cel mai apropiat număr întreg (8,50 devine 9). Cea mai bună notă la fiecare test rămâne salvată doar pe acest dispozitiv.</p>\n'
            f'<p>Lecțiile unității:</p>\n<ul>{ls}</ul>\n'
            f'<div class="side" style="margin-top:2em"><h3>Despre aceste teste</h3><p>Întrebările sunt scrise independent, după programa școlară și testul de evaluare din manualul de clasa {esc(M["clasa_text"])}, nu copiate din manual. Nu au fost încă verificate de un profesor de {esc(M["profesor"])}.</p></div>\n'
            '</article>\n</div></main>\n'
            f'<footer><div class="wrap">Învață altfel · <a href="index.html">Toate lecțiile de {esc(M["nume"].lower())}</a> · <a href="../index.html">Învață altfel</a></div></footer>\n'
            '<script>window.TESTE_UNITATE = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';</script>\n<script src="../teste.js"></script>\n</body>\n</html>\n'), n

def verifica_randul():
    """Orice lecție are „Rândul tău” (:::randul), în afară de cele din continut/fara-randul.yaml."""
    scutite = yaml.safe_load((SRC / 'fara-randul.yaml').read_text()) or {}
    lipsa, slugs = [], set()
    for f in sorted(SRC.glob('*/*.yaml')):
        if f.name == 'materie.yaml' or f.name.startswith('teste-'): continue
        slugs.add(f.stem)
        if f.stem not in scutite and ':::randul' not in f.read_text():
            lipsa.append(f'{f.parent.name}/{f.stem}')
    necunoscute = [s for s in scutite if s not in slugs]
    if lipsa or necunoscute:
        msg = ['EROARE: verificarea „Rândul tău”.']
        if lipsa: msg.append('Lecții fără :::randul (adaugă-l, sau, doar dacă lecția n-are un singur răspuns scurt, pune slug-ul în continut/fara-randul.yaml cu motivul):\n  ' + '\n  '.join(lipsa))
        if necunoscute: msg.append('Slug-uri din continut/fara-randul.yaml care nu există: ' + ', '.join(necunoscute))
        sys.exit('\n'.join(msg))

def main():
    import pagina_start
    verifica_randul()
    pagina_start.build()  # pagina de start (index.html) din proiecte.yaml
    bank, ids, alltests, subjects = {}, set(), [], []
    for mdir in sorted(p for p in SRC.iterdir() if (p / 'materie.yaml').exists()):
        M = yaml.safe_load((mdir / 'materie.yaml').read_text())
        verifica_materie(mdir.name, M)
        AZI[0] = M.get('azi', 'Ce știe știința azi')
        lessons, srcs = {}, {}
        for f in sorted(mdir.glob('*.yaml')):
            if f.name == 'materie.yaml' or f.name.startswith('teste-'): continue
            L = yaml.safe_load(f.read_text())
            assert L['slug'] == f.stem, f'{f}: slug diferit de numele fișierului'
            for q in L.get('intrebari', []):
                assert q.get('t') in ('mcq', 'tf', 'num', 'match', 'fill'), f'{q["id"]}: tip de întrebare necunoscut {q.get("t")}: quiz.js nu l-ar desena și elevul ar rămâne blocat'
                if q['t'] == 'fill':
                    assert q['q'].count('___') == len(q['a']) >= 1 and all(a in q['o'] for a in q['a']), f'{q["id"]}: completare invalidă (număr de ___, răspunsuri sau variante)'
                verifica_greseli(q)
                assert q['id'] not in ids, f'id de întrebare duplicat: {q["id"]}'
                ids.add(q['id'])
                assert q.get('at') == 'final' or q['at'] in {s['id'] for s in L['sectiuni']}, f'{q["id"]}: secțiune necunoscută {q["at"]}'
            lessons[L['slug']] = L
        tests = {}
        for f in sorted(mdir.glob('teste-u*.yaml')):
            T = yaml.safe_load(f.read_text())
            assert f.stem == f'teste-u{T["unitate"]}', f'{f}: numele fișierului trebuie să fie teste-u{T["unitate"]}.yaml'
            for q in T['intrebari']:
                assert q['id'] not in ids, f'id de întrebare duplicat: {q["id"]}'
                ids.add(q['id'])
            page, n = tests_page(M, T, lessons, mdir)
            out = OUT / mdir.name / f'{f.stem}.html'
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(page)
            tests[T['unitate']] = n
            alltests.append({'title': f'{M["nume"]} {M["clasa"]}, unitatea {T["unitate"]}: {M["unitati"][T["unitate"] - 1]["titlu"]}', 'url': f'{mdir.name}/{f.stem}.html', 'n': n})
            print('teste:', out.relative_to(ROOT), f'({n} teste, {len(T["intrebari"])} întrebări în bancă)')
        unit_of = {s: i for i, u in enumerate(M['unitati'], 1) for s in u.get('lectii', [])}
        order = [s for u in sorted(M['unitati'], key=lambda x: not x.get('sus')) for s in u.get('lectii', []) if s in lessons]  # ordinea din manual, pentru „Lecția următoare”
        for slug, L in lessons.items():
            u = unit_of.get(slug)
            link = (f'teste-u{u}.html', f'{tests[u]} teste pentru unitatea {u}') if u in tests else None
            i = order.index(slug) if slug in order else -1
            if 0 <= i < len(order) - 1:
                n = order[i + 1]
                nxt = (f'{n}.html', lessons[n]['titlu'], 'Lecția următoare' if unit_of[n] == u else f'Lecția următoare · ' + (M['unitati'][unit_of[n] - 1].get('eticheta') or f'unitatea {unit_of[n]}').lower())
            else:
                nxt = ('index.html', f'Toate lecțiile de {M["nume"].lower()}', 'Ai ajuns la ultima lecție gata' if i >= 0 else 'Înapoi la cuprins')
            out = OUT / mdir.name / f'{slug}.html'
            out.parent.mkdir(parents=True, exist_ok=True)
            page = lesson_page(M, L, mdir, link, nxt)
            out.write_text(page)
            if slug in bank: sys.exit(f'EROARE: slug-ul „{slug}” există deja în {bank[slug]["url"]}. Slug-urile trebuie să fie unice în toate materiile și clasele: pune clasa la sfârșit, de ex. „{slug}-{M["clasa"]}”.')
            bank[slug] = {'title': L['titlu'], 'subject': M['nume'], 'url': f'{mdir.name}/{slug}.html', 'q': L.get('intrebari', [])}
            scrise = []
            for q in RAND.get(slug, {}).values():  # „Rândul tău” revine la repetare; „repetare: nu” îl ține doar în lecție
                if 'nu' in q: continue
                assert q['id'] not in ids, f'id de întrebare duplicat: {q["id"]}'
                ids.add(q['id'])
                q['sec'] = re.findall(r'<h2 id="([^"]+)"', page[:page.index(f'data-id="{q["id"]}"')])[-1]
                scrise.append(q)
            if scrise: bank[slug]['r'] = scrise
            if unit_of.get(slug): bank[slug]['unit'] = f'{mdir.name}-u{unit_of[slug]}'
            print('lecție:', out.relative_to(ROOT))
        (OUT / mdir.name).mkdir(parents=True, exist_ok=True)  # materie nouă, încă fără lecții
        (OUT / mdir.name / 'index.html').write_text(subject_page(M, lessons, tests, mdir.name))
        subjects.append((mdir.name, M, lessons, unit_of, tests))
        print('materie:', mdir.name)
    (OUT / 'intrebari.js').write_text('/* Generat de tools/build.py din fișierele YAML din continut. Nu edita direct.\n   Id-urile întrebărilor nu se schimbă niciodată: de ele depinde repetarea salvată pe dispozitivele elevilor. */\nwindow.BANK = ' + json.dumps(bank, ensure_ascii=False, indent=1) + ';\nwindow.TESTE = ' + json.dumps(alltests, ensure_ascii=False) + ';\n')
    print('intrebari.js:', len(ids), 'întrebări')
    if HOOK_ERORI:
        sys.exit('EROARE (HOOK_STRICT): „Tu ce crezi?” își dă răspunsul în %d lecții; vezi AVERTISMENT mai sus.' % len(HOOK_ERORI))
    (OUT / 'cautare.js').write_text('/* Generat de tools/build.py. Index pentru căutare și progres. Nu edita direct. */\n' + cautare_index(subjects))
    (OUT / 'unitati.js').write_text('/* Generat de tools/build.py. Unitățile și lecțiile, pentru planul „Am test”. Nu edita direct. */\n' + unitati_index(ordonate(subjects)))
    (OUT / 'index.html').write_text(pagina_invata(subjects))
    culori_noi(subjects)
    import statistici
    import seo
    seo.ruleaza()  # sitemap.xml, robots.txt, canonical + Open Graph (pentru Google Search Console)
    statistici.adauga()  # scriptul GoatCounter în toate paginile publicate
    verifica_stelute()

if __name__ == '__main__':
    main()
