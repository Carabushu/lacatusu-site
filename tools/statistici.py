"""Statistici de vizite cu GoatCounter (gratuit, fără cookie-uri, fără banner GDPR).

Pune scriptul GoatCounter înainte de </head> în TOATE paginile .html publicate pe lacatusu.com
(pagina de start, lecții, teste, pagini scrise de mână, proiecte noi), în afară de continut/,
unde stau doar bucăți de pagină (laboratoare). Rulează singur la sfârșitul lui tools/build.py
și al lui tools/pagina_start.py; se poate rula și separat: python3 tools/statistici.py

Codul contului e mai jos (COD). Dacă se schimbă, schimbă-l doar aici și rulează build-ul:
scriptul vechi e înlocuit peste tot. Panoul cu vizitele: https://<COD>.goatcounter.com
"""
import re
from pathlib import Path

COD = 'lacatusu'
SCRIPT = f'<script data-goatcounter="https://{COD}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>'
VECHI = re.compile(r'<script data-goatcounter="[^"]*" async src="//gc\.zgo\.at/count\.js"></script>\n?')
ROOT = Path(__file__).resolve().parent.parent
SARI = {'continut', 'tools', 'docs', '.git', '.github', 'node_modules'}


def adauga(root=ROOT):
    pagini = 0
    for f in sorted(root.rglob('*.html')):
        if SARI & set(f.relative_to(root).parts[:-1]):
            continue
        text = f.read_text()
        if '</head>' not in text:
            continue
        nou = VECHI.sub('', text).replace('</head>', SCRIPT + '\n</head>', 1)
        if nou != text:
            f.write_text(nou)
        pagini += 1
    print(f'statistici GoatCounter ({COD}.goatcounter.com): {pagini} pagini')


if __name__ == '__main__':
    adauga()
