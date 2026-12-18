#!/usr/bin/env python3
"""Pregătește site-ul pentru Google (Search Console): sitemap.xml, robots.txt și etichetele din <head>.

Rulează singur la finalul lui tools/build.py (și al lui tools/pagina_start.py); se poate rula și separat:
python3 tools/seo.py

- sitemap.xml (în rădăcină): lista tuturor paginilor publicate (.html din afara lui continut/, tools/, docs/),
  cu adresa lor completă pe https://lacatusu.com. Sar peste ea: paginile cu <meta name="robots" content="noindex">
  și folderele proiectelor ascunse din proiecte.yaml (vizibil: false). O pagină nouă intră singură în listă.
- robots.txt: lasă toate paginile deschise motoarelor de căutare și arată unde e sitemap.xml.
- În <head>, între <!-- seo --> și <!-- /seo -->: adresa canonică (link rel=canonical) și etichetele Open Graph
  (titlul, descrierea și adresa afișate când cineva trimite linkul pe WhatsApp, Facebook etc.), luate din
  <title> și <meta name="description"> ale paginii. Nu le scrie de mână: se refac la fiecare rulare.
  Ca o pagină să apară bine în Google, contează mai ales <title> și <meta name="description">: scurte, clare,
  cu cuvintele pe care le caută oamenii (ex. „Atomul – lecție interactivă, Chimie clasa a VII-a”).
"""
import html, re
from pathlib import Path
import yaml

SITE = 'https://lacatusu.com/'
ROOT = Path(__file__).resolve().parent.parent
SARI = {'continut', 'tools', 'docs', '.git', '.github', 'node_modules'}
BLOC = re.compile(r'<!-- seo -->.*?<!-- /seo -->\n?', re.S)
TITLU = re.compile(r'<title>(.*?)</title>', re.S)
DESCR = re.compile(r'<meta name="description" content="([^"]*)"')
NOINDEX = re.compile(r'<meta name="robots" content="[^"]*noindex', re.I)


def adresa(rel):
    """Adresa publică a paginii: index.html se scrie ca folder (https://lacatusu.com/invata-altfel/)."""
    p = rel.as_posix()
    return SITE + (p[:-len('index.html')] if p == 'index.html' or p.endswith('/index.html') else p)


def foldere_ascunse(root):
    f = root / 'proiecte.yaml'
    if not f.exists():
        return set()
    proj = (yaml.safe_load(f.read_text()) or {}).get('proiecte') or []
    return {str(P['link']).split('/')[0] for P in proj
            if not P.get('vizibil', True) and '/' in str(P.get('link', '')) and not str(P['link']).startswith('http')}


def ruleaza(root=ROOT):
    ascunse, harta = foldere_ascunse(root), []
    for f in sorted(root.rglob('*.html')):
        rel = f.relative_to(root)
        if SARI & set(rel.parts[:-1]):
            continue
        text = f.read_text()
        if '</head>' not in text:
            continue
        curat = BLOC.sub('', text)
        if NOINDEX.search(curat):
            nou = curat
        else:
            url = adresa(rel)
            t = TITLU.search(curat)
            d = DESCR.search(curat)
            titlu = html.unescape(t.group(1).strip()) if t else ''
            bloc = ['<!-- seo -->', f'<link rel="canonical" href="{url}">',
                    '<meta property="og:type" content="website">', '<meta property="og:locale" content="ro_RO">',
                    '<meta property="og:site_name" content="lacatusu.com">', f'<meta property="og:url" content="{url}">']
            if titlu:
                bloc.append(f'<meta property="og:title" content="{html.escape(titlu, quote=True)}">')
            if d:
                bloc.append(f'<meta property="og:description" content="{d.group(1)}">')
            bloc.append('<!-- /seo -->')
            nou = curat.replace('</head>', '\n'.join(bloc) + '\n</head>', 1)
            if rel.parts[0] not in ascunse:
                harta.append(url)
        if nou != text:
            f.write_text(nou)
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<!-- Generat de tools/seo.py la fiecare build. Nu edita direct. -->\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
           + ''.join(f'  <url><loc>{html.escape(u)}</loc></url>\n' for u in harta) + '</urlset>\n')
    (root / 'sitemap.xml').write_text(xml)
    (root / 'robots.txt').write_text('# Generat de tools/seo.py. Toate paginile sunt deschise motoarelor de căutare.\n'
                                     'User-agent: *\nAllow: /\n\n' + f'Sitemap: {SITE}sitemap.xml\n')
    print(f'seo: sitemap.xml cu {len(harta)} pagini, robots.txt, etichete canonical/Open Graph')


if __name__ == '__main__':
    ruleaza()
