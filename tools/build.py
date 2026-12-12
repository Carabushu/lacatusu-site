#!/usr/bin/env python3
"""Generatorul „Învață altfel”.

Citește continut/<materie>-<clasa>/materie.yaml și continut/<materie>-<clasa>/<slug>.yaml
și scrie invata-altfel/<materie>-<clasa>/<slug>.html, invata-altfel/<materie>-<clasa>/index.html
și invata-altfel/intrebari.js. Rulează local: python3 tools/build.py  (cere: pip install markdown pyyaml)

În textul unei secțiuni (cheia md) poți folosi Markdown și scurtături:
  :::box Titlu        caseta obișnuită        :::sci Titlu   caseta „Ce știe știința azi”
  :::ro Titlu         caseta „În România”     :::cards       carduri: câte un rând „**Titlu** text”
  :::test             două coloane: „Ce cere testul” / „Ce știe știința azi”, despărțite de un rând ---
  :::chain            pași numerotați: câte un rând „- pas”
  :::                 închide blocul
  [[mini]]            locul mini-întrebărilor secțiunii (implicit: la finalul secțiunii)
  [[lab nume]]        include continut/<materie>-<clasa>/<slug>.<nume>.html (laborator interactiv)
  [[fig fisier.webp | text alternativ | legendă cu autor și licență]]
Cheia html în loc de md pune HTML-ul exact cum e (folosit pentru lecțiile vechi).
"""
import html, json, re, sys
from pathlib import Path
import markdown, yaml

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'continut', ROOT / 'invata-altfel'
esc = lambda s: html.escape(str(s), quote=True)

def md(text):
    return markdown.markdown(text or '', extensions=['tables', 'attr_list', 'md_in_html'])

def inline(text):
    h = md(text).strip()
    return h[3:-4] if h.startswith('<p>') and h.endswith('</p>') and h.count('<p>') == 1 else h

def blocks(text, lesson_dir, slug):
    out, buf, i, lines = [], [], 0, (text or '').split('\n')
    def flush():
        if buf: out.append(md('\n'.join(buf))); buf.clear()
    while i < len(lines):
        ln = lines[i]
        m = re.match(r'^:::(\w+)\s*(.*)$', ln)
        if m and m.group(1) in ('box', 'sci', 'ro', 'cards', 'test', 'chain'):
            flush()
            kind, title, body = m.group(1), m.group(2).strip(), []
            i += 1
            while i < len(lines) and lines[i].strip() != ':::':
                body.append(lines[i]); i += 1
            b = '\n'.join(body)
            if kind in ('box', 'sci', 'ro'):
                cls = {'box': 'box', 'sci': 'box sci', 'ro': 'box ro'}[kind]
                out.append(f'<div class="{cls}">' + (f'<h3>{inline(title)}</h3>' if title else '') + md(b) + '</div>')
            elif kind == 'cards':
                cards = []
                for row in [r for r in body if r.strip()]:
                    mm = re.match(r'^\*\*(.+?)\*\*\s*(.*)$', row.strip())
                    cards.append(f'<div><b>{inline(mm.group(1))}</b>{inline(mm.group(2))}</div>' if mm else f'<div>{inline(row)}</div>')
                out.append('<div class="cards">' + ''.join(cards) + '</div>')
            elif kind == 'chain':
                out.append('<ol class="chain">' + ''.join(f'<li>{inline(r.strip()[1:].strip())}</li>' for r in body if r.strip().startswith('-')) + '</ol>')
            elif kind == 'test':
                a, _, c = b.partition('\n---\n')
                out.append(f'<div class="test"><div><h3>Ce cere testul (după manual)</h3>{md(a)}</div><div><h3>Ce știe știința azi</h3>{md(c)}</div></div>')
            i += 1; continue
        m = re.match(r'^\[\[lab\s+([\w-]+)\]\]\s*$', ln)
        if m:
            flush(); out.append((lesson_dir / f'{slug}.{m.group(1)}.html').read_text()); i += 1; continue
        m = re.match(r'^\[\[fig\s+(.+?)\s*\|\s*(.+?)\s*\|\s*(.+?)\]\]\s*$', ln)
        if m:
            flush()
            out.append(f'<figure><img src="../img/{esc(m.group(1))}" alt="{esc(m.group(2))}" loading="lazy" style="width:100%;height:auto;border-radius:8px"><figcaption>{inline(m.group(3))}</figcaption></figure>')
            i += 1; continue
        if ln.strip() == '[[mini]]':
            flush(); out.append('[[mini]]'); i += 1; continue
        buf.append(ln); i += 1
    flush()
    return '\n'.join(out)

def section_html(sec, lesson_dir, slug, has_mini):
    body = sec['html'] if 'html' in sec else blocks(sec.get('md', ''), lesson_dir, slug)
    mini = f'<div class="mini" data-at="{esc(sec["id"])}"></div>' if has_mini else ''
    body = body.replace('[[mini]]', mini) if '[[mini]]' in body else body + ('\n' + mini if mini else '')
    return f'<h2 id="{esc(sec["id"])}">{inline(sec["titlu"])}</h2>\n{body}\n'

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

def lesson_page(M, L, lesson_dir):
    slug, qs = L['slug'], L.get('intrebari', [])
    finals = [q for q in qs if q.get('at') == 'final']
    with_mini = {q['at'] for q in qs if q.get('at') != 'final'}
    secs = L['sectiuni']
    toc = [('incepe', 'Tu ce crezi?')]
    for s in secs:  # toc_extra: [[după_secțiunea, ancora, eticheta]] pentru ancore din interiorul secțiunilor
        toc.append((s['id'], s.get('toc', s['titlu'])))
        toc += [(x[1], x[2]) for x in L.get('toc_extra', []) if x[0] == s['id']]
    toc += [('pescurt', 'Pe scurt'), ('greseli', 'Greșeli frecvente'), ('test', 'Verifică-te')]
    g = L['ghiceste']
    p = [HEAD.format(title=esc(L['titlu']), desc=esc(L.get('descriere', L['intro'])), extra=''), GEN,
         f'<body class="{M["clasa_css"]}" data-lesson="{slug}">\n',
         f'<header class="top"><div class="wrap"><a href="index.html">Învață altfel · {esc(M["nume"])} {M["clasa"]}</a><nav><a href="#{secs[0]["id"]}">Lecția</a><a href="#test">Verifică-te</a><a href="../exerseaza.html">Exersează</a><a href="#surse">Surse</a></nav></div></header>\n',
         f'<section class="hero" style="background:{M["culoare"]}"><div class="wrap">\n<div>\n<p style="font-size:15px;margin-bottom:.4em">{esc(L["eticheta"])}</p>\n<h1>{esc(L["intrebare"])}</h1>\n<p>{inline(L["intro"])}</p>\n',
         f'<div class="meta"><span>{esc(L["durata"])}</span><span>{len(finals)} întrebări de verificare</span><span>după programa și manualul de clasa {esc(M["clasa_text"])}</span></div>\n</div>\n{L.get("hero_svg", "").strip()}\n</div></section>\n\n',
         '<div class="toc"><div class="scroll">' + ''.join(f'<a href="#{esc(i)}">{esc(t)}</a>' for i, t in toc) + '</div></div>\n\n',
         '<main><div class="wrap">\n<article class="txt">\n\n',
         f'<h2 id="incepe">Înainte să citești: tu ce crezi?</h2>\n{md(g["intrebare"])}\n<details><summary>{esc(g["variante"])}. Vezi răspunsul</summary>\n{md(g["raspuns"])}\n</details>\n\n']
    for s in secs:
        p.append(section_html(s, lesson_dir, slug, s['id'] in with_mini) + '\n')
    p.append('<h2 id="pescurt">Pe scurt</h2>\n<ol class="sum">\n' + ''.join(f'<li>{inline(x)}</li>\n' for x in L['pe_scurt']) + '</ol>\n\n')
    p.append('<h2 id="greseli">Greșeli frecvente</h2>\n<ul class="err">\n' + ''.join(f'<li><s>„{inline(a)}”</s> <strong>{inline(b)}</strong></li>\n' for a, b in L['greseli']) + '</ul>\n\n')
    p.append('<h2 id="test">Verifică-te</h2>\n<p>Fiecare răspuns programează o repetare la <a href="../exerseaza.html">Exersează</a>: greșelile revin mâine, iar răspunsurile bune peste câteva zile. Progresul rămâne doar pe acest dispozitiv.</p>\n<div id="quiz"></div>\n\n')
    p.append('<h2 id="surse">Surse</h2>\n<ul class="src">\n' + ''.join(f'<li>{inline(x)}</li>\n' for x in L['surse']) + '</ul>\n</article>\n\n')
    p.append('<aside>\n<div class="side"><h3>Cuvinte de știut</h3>\n<dl class="gl">\n' + ''.join(f'<dt>{esc(a)}</dt><dd>{inline(b)}</dd>\n' for a, b in L['glosar']) + '</dl></div>\n')
    p.append(f'<div class="side"><h3>Despre această pagină</h3><p>Lecție alternativă, scrisă independent după programa școlară și manualul de clasa {esc(M["clasa_text"])}. Nu este un manual aprobat de minister și nu a fost încă verificată de un profesor de {esc(M["profesor"])}.</p></div>\n</aside>\n</div></main>\n\n')
    nxt = ''.join(f' · <a href="{esc(h)}">{esc(t)}</a>' for h, t in L.get('linkuri_subsol', []))
    p.append(f'<footer><div class="wrap">Învață altfel · <a href="index.html">Toate lecțiile de {esc(M["nume"].lower())}</a> · <a href="../index.html">Învață altfel</a>{nxt}</div></footer>\n\n')
    p.append('<script src="../intrebari.js"></script>\n<script src="../quiz.js"></script>\n</body>\n</html>\n')
    return ''.join(p)

def subject_page(M, lessons):
    rows = ''
    for n, u in enumerate(M['unitati'], 1):
        ls = [lessons[s] for s in u.get('lectii', []) if s in lessons]
        if ls:
            items = ''.join(f'<li><a href="{L["slug"]}.html"><b>{esc(L["titlu"])}</b></a><br><span style="color:var(--mute)">{esc(L["intrebare"])}</span></li>' for L in ls)
            rows += f'<div class="unit"><p class="un">Unitatea {n}</p><h2>{esc(u["titlu"])}</h2><ul>{items}</ul></div>'
        else:
            rows += f'<div class="unit off"><p class="un">Unitatea {n}</p><h2>{esc(u["titlu"])}</h2><p style="color:var(--mute);margin:0">În lucru</p></div>'
    style = '<style>\n.units{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin:28px 0}\n.unit{background:var(--soft);border-radius:10px;padding:18px 20px;border-top:4px solid var(--acc)}\n.unit.off{border-top-color:var(--line)}\n.unit h2{font-size:22px;margin:0 0 .5em}\n.unit .un{margin:0 0 4px;font-size:14px;color:var(--mute)}\n.unit ul{list-style:none;padding:0;margin:0}\n.unit li{margin-bottom:.6em}\n.unit li a{font-size:17px}\n</style>\n'
    t = f'{M["nume"]} clasa {M["clasa_text"]}'
    return (HEAD.format(title=esc(t + ' · Învață altfel'), desc=esc(f'Lecții de {M["nume"].lower()} pentru clasa {M["clasa_text"]}, explicate pe înțeles, după programa școlară.'), extra=style) + GEN +
            f'<body class="{M["clasa_css"]}">\n<header class="top"><div class="wrap"><a href="../index.html">Învață altfel</a><nav><a href="../exerseaza.html">Exersează</a><a href="../index.html">Alte materii</a></nav></div></header>\n'
            f'<section class="hero" style="background:{M["culoare"]}"><div class="wrap" style="grid-template-columns:minmax(0,1fr)">\n<div><p style="font-size:15px;margin-bottom:.4em">Învață altfel · clasa {esc(M["clasa_text"])}</p><h1>{esc(M["nume"])}</h1><p style="margin:0">{esc(M["descriere"])}</p></div>\n</div></section>\n'
            '<main><div class="wrap" style="display:block">\n<div class="due-banner" hidden><span>Ai <b></b> de repetat azi.</span><a href="../exerseaza.html">Exersează acum</a></div>\n'
            f'<div class="units">{rows}</div>\n<p class="src">Unitățile urmează ordinea din manualul de clasa {esc(M["clasa_text"])}. Lecțiile noi apar aici pe măsură ce sunt gata.</p>\n</div></main>\n'
            '<footer><div class="wrap">Învață altfel · <a href="../index.html">Toate materiile</a> · <a href="../../index.html">lacatusu.com</a></div></footer>\n<script src="../intrebari.js"></script>\n<script src="../quiz.js"></script>\n</body>\n</html>\n')

def main():
    bank, ids = {}, set()
    for mdir in sorted(p for p in SRC.iterdir() if (p / 'materie.yaml').exists()):
        M = yaml.safe_load((mdir / 'materie.yaml').read_text())
        lessons = {}
        for f in sorted(mdir.glob('*.yaml')):
            if f.name == 'materie.yaml': continue
            L = yaml.safe_load(f.read_text())
            assert L['slug'] == f.stem, f'{f}: slug diferit de numele fișierului'
            for q in L.get('intrebari', []):
                assert q['id'] not in ids, f'id de întrebare duplicat: {q["id"]}'
                ids.add(q['id'])
                assert q.get('at') == 'final' or q['at'] in {s['id'] for s in L['sectiuni']}, f'{q["id"]}: secțiune necunoscută {q["at"]}'
            lessons[L['slug']] = L
            out = OUT / mdir.name / f'{L["slug"]}.html'
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(lesson_page(M, L, mdir))
            bank[L['slug']] = {'title': L['titlu'], 'subject': M['nume'], 'url': f'{mdir.name}/{L["slug"]}.html', 'q': L.get('intrebari', [])}
            print('lecție:', out.relative_to(ROOT))
        (OUT / mdir.name / 'index.html').write_text(subject_page(M, lessons))
        print('materie:', mdir.name)
    (OUT / 'intrebari.js').write_text('/* Generat de tools/build.py din fișierele YAML din continut. Nu edita direct.\n   Id-urile întrebărilor nu se schimbă niciodată: de ele depinde repetarea salvată pe dispozitivele elevilor. */\nwindow.BANK = ' + json.dumps(bank, ensure_ascii=False, indent=1) + ';\n')
    print('intrebari.js:', len(ids), 'întrebări')

if __name__ == '__main__':
    main()
