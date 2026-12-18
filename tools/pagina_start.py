#!/usr/bin/env python3
"""Pagina de start lacatusu.com (index.html din rădăcină), generată din proiecte.yaml.

Rulează singur (python3 tools/pagina_start.py) sau prin python3 tools/build.py.
Desenele cardurilor sunt în continut/pagina-start/<fisier>.svg.
"""
import html, re
from pathlib import Path
import markdown, yaml

ROOT = Path(__file__).resolve().parent.parent
esc = lambda s: html.escape(str(s), quote=True)
HEX = re.compile(r'^#[0-9a-fA-F]{6}$')

CSS = """:root{color-scheme:light dark;--bg:light-dark(#fff,#0f1217);--ink:light-dark(#10131a,#e8eaef);--mute:light-dark(#555c6b,#a3a9b6);--line:light-dark(#dfe2e8,#2a2f3a);--soft:light-dark(#f4f5f8,#171b23)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 Literata,Georgia,serif;overflow-x:clip}
.wrap{max-width:1240px;margin:0 auto;padding:0 20px}
header{border-bottom:1px solid var(--line)}
header .wrap{min-height:56px;display:flex;align-items:center;justify-content:space-between;gap:16px}
header b{font-size:18px}
h1{font-size:clamp(34px,6vw,56px);line-height:1.05;margin:0 0 .3em;font-weight:600}
.intro{padding:48px 0 32px}
.intro p{font-size:19px;color:var(--mute);max-width:60ch;margin:0}
.card{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);background:var(--c);color:#fff;border-radius:16px;overflow:hidden;text-decoration:none;margin-bottom:24px}
.card .t{padding:40px 36px}
.card small{font-size:15px;opacity:.9}
.card h2{font-size:clamp(32px,5vw,48px);line-height:1.05;margin:.2em 0 .4em;font-weight:600}
.card p{margin:0 0 .6em;opacity:.95;max-width:46ch}
.card span{display:inline-block;margin-top:14px;border-bottom:2px solid #fff;font-weight:600}
.card:hover span{border-bottom-width:4px}
.card .art{background:var(--c2);display:flex;align-items:center;justify-content:center;padding:24px}
.card svg{width:100%;max-width:380px;height:auto}
.card .emoji{font-size:clamp(96px,16vw,160px);line-height:1}
@media(max-width:760px){.card{grid-template-columns:minmax(0,1fr)}.card .art{order:-1}.card .emoji{font-size:96px}}
.soon{border:2px dashed var(--line);border-radius:16px;padding:28px 32px;color:var(--mute)}
.soon h2{font-size:24px;margin:0 0 .3em;color:var(--ink);font-weight:600}
footer{margin-top:48px;border-top:1px solid var(--line);padding:24px 0;font-size:14px;color:var(--mute)}
a:focus-visible{outline:3px solid #c1121f;outline-offset:3px}"""


def check(P, i):
    where = f'proiecte.yaml, proiectul {i} ({P.get("id", "fără id")})'
    for k in ('id', 'titlu', 'descriere', 'link'):
        assert P.get(k), f'{where}: lipsește „{k}”'
    assert re.match(r'^[a-z0-9-]+$', P['id']), f'{where}: id-ul are doar litere mici fără diacritice, cifre și cratimă'
    assert isinstance(P.get('vizibil', True), bool), f'{where}: vizibil trebuie să fie true sau false'
    for k in ('culoare', 'culoare2'):
        if P.get(k): assert HEX.match(str(P[k])), f'{where}: {k} trebuie să fie un cod ca "#1b7f3b", între ghilimele'
    link = str(P['link'])
    if not re.match(r'^https?://', link):
        assert (ROOT / link.split('#')[0].split('?')[0]).exists(), f'{where}: linkul „{link}” nu există în site'
    if P.get('desen'):
        assert (ROOT / 'continut/pagina-start' / P['desen']).exists(), f'{where}: nu găsesc continut/pagina-start/{P["desen"]}'


def card(P):
    c, c2 = P.get('culoare') or '#0b4f8a', P.get('culoare2') or P.get('culoare') or '#c1121f'
    desc = markdown.markdown(str(P['descriere']))
    if P.get('desen'):
        art = (ROOT / 'continut/pagina-start' / P['desen']).read_text().strip()
    else:
        art = f'<div class="emoji">{esc(P.get("pictograma") or "✨")}</div>'
    ext = ' target="_blank" rel="noopener"' if re.match(r'^https?://', str(P['link'])) else ''
    return (f'<a class="card" id="{esc(P["id"])}" href="{esc(P["link"])}"{ext} style="--c:{c};--c2:{c2}">\n<div class="t">\n'
            + (f'<small>{esc(P["eticheta"])}</small>\n' if P.get('eticheta') else '')
            + f'<h2>{esc(P["titlu"])}</h2>\n{desc}\n<span>{esc(P.get("buton") or "Deschide")}</span>\n</div>\n'
            f'<div class="art" aria-hidden="true">\n{art}\n</div>\n</a>\n')


def build():
    D = yaml.safe_load((ROOT / 'proiecte.yaml').read_text())
    pg, projs = D.get('pagina') or {}, D.get('proiecte') or []
    ids = set()
    for i, P in enumerate(projs, 1):
        check(P, i)
        assert P['id'] not in ids, f'proiecte.yaml: id duplicat {P["id"]}'
        ids.add(P['id'])
    vis = [P for P in projs if P.get('vizibil', True)]
    names = ', '.join(P['titlu'] for P in vis) or 'niciun proiect încă'
    out = ('<!DOCTYPE html>\n<html lang="ro">\n<head>\n<meta charset="utf-8">\n'
           '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
           '<!-- Generat de tools/pagina_start.py din proiecte.yaml. Nu edita direct: editează proiecte.yaml. -->\n'
           f'<title>lacatusu.com · {esc(names)}</title>\n'
           f'<meta name="description" content="Proiecte personale: {esc(names)}.">\n'
           '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
           '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600;7..72,700&display=swap">\n'
           f'<style>\n{CSS}\n</style>\n</head>\n<body>\n'
           '<header><div class="wrap"><b>lacatusu.com</b></div></header>\n<main class="wrap">\n'
           f'<section class="intro">\n<h1>{esc(pg.get("titlu", "Proiecte"))}</h1>\n'
           + (f'<p>{esc(pg["text"])}</p>\n' if pg.get('text') else '') + '</section>\n'
           + ''.join(card(P) for P in vis)
           + (f'<section class="soon"><h2>Urmează</h2><p style="margin:0">{esc(pg["urmeaza"])}</p></section>\n' if pg.get('urmeaza') else '')
           + '</main>\n<footer><div class="wrap">lacatusu.com</div></footer>\n</body>\n</html>\n')
    (ROOT / 'index.html').write_text(out)
    hidden = [P['id'] for P in projs if not P.get('vizibil', True)]
    print('pagina de start: index.html,', len(vis), 'proiecte vizibile' + (f', ascunse: {", ".join(hidden)}' if hidden else ''))


if __name__ == '__main__':
    build()
    import seo, statistici
    seo.ruleaza()
    statistici.adauga()  # scriptul GoatCounter în toate paginile publicate
