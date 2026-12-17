#!/usr/bin/env python3
"""Hărțile din laboratoarele de istorie (invata-altfel/harti/*.json).

Nu rulează la fiecare build: se rulează o singură dată, când se schimbă o hartă.
    pip install shapely
    python3 tools/harti.py            # descarcă sursele în /tmp/harti-surse și scrie JSON-urile

Surse (scrise și sub fiecare hartă):
- Natural Earth (domeniu public): granițele de azi, județe/landuri, râuri.
  https://github.com/nvkelso/natural-earth-vector
- historical-basemaps, A. Ourednik (licență GPL-3.0): granițele din 1930 și 1938.
  https://github.com/aourednik/historical-basemaps
Hărțile sunt simplificate; unde granița e refăcută de noi (Transilvania de Nord, Renania,
împărțirea Poloniei), scrie „aproximativ” în laborator.

Formatul JSON: {w, h, pr:[lon0, lat0, k, cos], p:{id: "d"}, n:{id: nume}, b:{era: "d"}}
Proiecția (aceeași în harta.js): x = (lon - lon0) * cos * k, y = (lat0 - lat) * k.
"""
import json, math, os, sys, urllib.request
from shapely.geometry import shape, box, Polygon, MultiPolygon, LineString, MultiLineString
from shapely.ops import unary_union, linemerge

CACHE = '/tmp/harti-surse'
OUT = os.path.join(os.path.dirname(__file__), '..', 'invata-altfel', 'harti')
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
HB = 'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/'
SURSE = {
    'ne50': NE + 'ne_50m_admin_0_countries.geojson',
    'adm1': NE + 'ne_10m_admin_1_states_provinces.geojson',
    'rauri': NE + 'ne_10m_rivers_lake_centerlines.geojson',
    'w1930': HB + 'world_1930.geojson',
    'w1938': HB + 'world_1938.geojson',
}


def incarca(k):
    os.makedirs(CACHE, exist_ok=True)
    f = os.path.join(CACHE, k + '.geojson')
    if not os.path.exists(f):
        print('descarc', SURSE[k])
        urllib.request.urlretrieve(SURSE[k], f)
    return json.load(open(f, encoding='utf-8'))['features']


def g(feat):
    return shape(feat['geometry']).buffer(0)


_cache = {}
def F(k):
    if k not in _cache:
        _cache[k] = incarca(k)
    return _cache[k]


def hb(an, nume):
    return unary_union([g(f) for f in F('w%d' % an) if f['properties'].get('NAME') == nume and f['geometry']])


def ne(*a3):
    return unary_union([g(f) for f in F('ne50') if f['properties']['ADM0_A3'] in a3])


def adm1(a3, *nume):
    r = [g(f) for f in F('adm1') if f['properties']['adm0_a3'] == a3 and (not nume or f['properties']['name'] in nume)]
    assert r, (a3, nume)
    return unary_union(r)


def curat(geom, minarie=0.004):
    """Păstrează doar bucățile mai mari decât minarie (grade pătrate): scoate fâșiile dintre surse."""
    if geom.is_empty:
        return geom
    ps = list(geom.geoms) if hasattr(geom, 'geoms') else [geom]
    ps = [p for p in ps if p.geom_type == 'Polygon' and p.area >= minarie]
    return MultiPolygon(ps) if ps else Polygon()


class Harta:
    def __init__(self, nume, lon, lat, latc, w=600, tol=0.05):
        self.nume, self.cut = nume, box(lon[0], lat[0], lon[1], lat[1])
        self.cos = math.cos(math.radians(latc))
        self.k = w / ((lon[1] - lon[0]) * self.cos)
        self.lon0, self.lat0 = lon[0], lat[1]
        self.w, self.h = w, round((lat[1] - lat[0]) * self.k)
        self.tol, self.p, self.n, self.eras = tol, {}, {}, {}

    def xy(self, lon, lat):
        return (lon - self.lon0) * self.cos * self.k, (self.lat0 - lat) * self.k

    def d(self, geom, inchis=True):
        geom = geom.simplify(self.tol, preserve_topology=True)
        out = []
        def ring(cs):
            pts = [self.xy(*c[:2]) for c in cs]
            s = 'M' + 'L'.join('%.1f %.1f' % p for p in pts)
            out.append(s + ('Z' if inchis else ''))
        def walk(gm):
            t = gm.geom_type
            if t == 'Polygon':
                ring(gm.exterior.coords)
                for i in gm.interiors: ring(i.coords)
            elif t == 'LineString':
                ring(gm.coords)
            elif hasattr(gm, 'geoms'):
                for x in gm.geoms: walk(x)
        walk(geom)
        return ''.join(out)

    def piesa(self, id, nume, geom):
        geom = curat(geom.intersection(self.cut))
        if geom.is_empty:
            print('  (gol)', self.nume, id); return
        self.p[id] = geom; self.n[id] = nume

    def era(self, nume, state):
        """state: listă de liste de piese care formează câte un stat în acea perioadă."""
        self.eras[nume] = state

    def scrie(self):
        b = {}
        P = {i: geo.simplify(self.tol, preserve_topology=True) for i, geo in self.p.items()}
        bf = lambda x, r: x.buffer(r, quad_segs=1, join_style='mitre')
        land = bf(bf(unary_union([bf(x, 0.05) for x in P.values()]), -0.05), 0)
        coast = land.boundary.buffer(0.07, quad_segs=1)
        for era, state in self.eras.items():
            linii = []
            for st in state:
                u = bf(unary_union([bf(P[i], 0.15) for i in st if i in P]), -0.15)
                linii.append(u.boundary.difference(coast))
            acc = []
            for ln in linii:
                if acc:
                    ln = ln.difference(unary_union(acc).buffer(0.1, quad_segs=1))
                if not ln.is_empty: acc.append(ln)
            u = linemerge(unary_union(acc)) if acc else Polygon()
            if not u.is_empty:
                ls = [x for x in (u.geoms if hasattr(u, 'geoms') else [u]) if x.length > 0.25]
                u = MultiLineString(ls) if ls else Polygon()
            b[era] = self.d(u, inchis=False) if not u.is_empty else ''
        doc = {'w': self.w, 'h': self.h, 'pr': [self.lon0, self.lat0, round(self.k, 4), round(self.cos, 5)],
               'p': {i: self.d(geo) for i, geo in self.p.items()}, 'n': self.n, 'b': b}
        os.makedirs(OUT, exist_ok=True)
        f = os.path.join(OUT, self.nume + '.json')
        json.dump(doc, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(self.nume, os.path.getsize(f) // 1024, 'KB,', len(self.p), 'piese')


# ---------------- Europa interbelică (piese comune) ----------------
def interbelic(H):
    G30 = unary_union([hb(1930, 'Germany'), hb(1930, 'East Prussia')])
    G38 = hb(1938, 'Germany')
    AT = hb(1930, 'Austria')
    CZ30 = hb(1930, 'Czechoslovakia')
    HU30 = hb(1930, 'Hungary')
    HU38 = hb(1938, 'Hungary')
    saar = adm1('DEU', 'Saarland')
    sudeti = G38.intersection(CZ30).difference(AT)
    sk_hu = HU38.intersection(CZ30)
    rest = CZ30.difference(sudeti).difference(sk_hu)
    boemia = rest.intersection(ne('CZE').buffer(0.05))
    slovacia = rest.intersection(ne('SVK').buffer(0.05)).difference(boemia)
    rutenia = rest.difference(boemia).difference(slovacia)
    PL = hb(1938, 'Poland')
    pl_e = PL.difference(ne('POL')).union(PL.intersection(adm1('POL', 'Podlachian')))
    pl_v = PL.difference(pl_e).difference(G30)
    H.piesa('germania', 'Germania', G30.difference(saar).difference(AT))
    H.piesa('saar', 'Teritoriul Saar', saar)
    H.piesa('austria', 'Austria', AT)
    H.piesa('sudeti', 'Regiunea sudetă', sudeti)
    H.piesa('boemia', 'Cehia (Boemia și Moravia)', boemia)
    H.piesa('slovacia', 'Slovacia', slovacia)
    H.piesa('rutenia', 'Rutenia Subcarpatică', rutenia)
    H.piesa('slovacia-sud', 'Sudul Slovaciei', sk_hu)
    H.piesa('ungaria', 'Ungaria', HU30)
    H.piesa('danzig', 'Orașul liber Danzig', hb(1930, 'Danzig'))
    H.piesa('polonia-v', 'Polonia (vest)', pl_v)
    H.piesa('polonia-e', 'Polonia (est)', pl_e)
    taken = unary_union([H.p[i] for i in list(H.p)]) if H.p else Polygon()
    rest38 = {'France': 'Franța', 'Italy': 'Italia', 'Switzerland': 'Elveția', 'Belgium': 'Belgia', 'Netherlands': 'Olanda',
              'Luxembourg': 'Luxemburg', 'Denmark': 'Danemarca', 'Lithuania': 'Lituania', 'Latvia': 'Letonia', 'Estonia': 'Estonia',
              'Romania': 'România', 'Yugoslavia': 'Iugoslavia', 'Bulgaria': 'Bulgaria', 'Albania': 'Albania', 'Greece': 'Grecia',
              'USSR': 'URSS', 'Sweden': 'Suedia', 'Norway': 'Norvegia', 'Finland': 'Finlanda', 'United Kingdom': 'Marea Britanie',
              'Ireland': 'Irlanda', 'Spain': 'Spania', 'Portugal': 'Portugalia', 'Turkey': 'Turcia', 'Andorra': None}
    for en, ro in rest38.items():
        if not ro: continue
        geo = hb(1938, en)
        if en == 'Italy':
            geo = geo.difference(box(25, 34, 30, 38))  # fără Dodecanez
        H.piesa(slug(ro), ro, geo.difference(taken))
    return H


def slug(s):
    t = s.lower()
    for a, b in zip('ăâîșțşţ ', 'aaistst-'): t = t.replace(a, b)
    return t


def harta_1933_1939():
    H = interbelic(Harta('europa-1933-1939', (2, 33), (39.3, 59.5), 50))
    # Renania: malul stâng al Rinului + 50 km pe malul drept (aproximativ)
    rin = [shape(f['geometry']) for f in F('rauri') if (f['properties'].get('name') or '') in ('Rhine', 'Rhein', 'Rhin')]
    rin = unary_union(rin).intersection(box(6, 47.4, 9, 52))
    # vestul râului: fâșie spre vest din fiecare punct al Rinului
    fasii = []
    for ln in (rin.geoms if hasattr(rin, 'geoms') else [rin]):
        cs = list(ln.coords)
        for (a, b) in zip(cs, cs[1:]):
            fasii.append(Polygon([(a[0], a[1]), (b[0], b[1]), (3, b[1]), (3, a[1])]).buffer(0.01))
    zona = unary_union(fasii + [rin.buffer(0.7)])
    ren = H.p['germania'].intersection(zona).intersection(box(5.8, 47.4, 9.0, 52.0))
    # sudul (Baden) e tot în zonă, deci e inclus prin fâșia de 50 km
    H.p['germania'] = curat(H.p['germania'].difference(ren))
    H.piesa('renania', 'Renania', ren)
    I = list(H.p)
    base = lambda *grups: [[i] for i in I if not any(i in gg for gg in grups)] + list(grups)
    DE = ['germania', 'renania']
    CZ = ['sudeti', 'boemia', 'slovacia', 'rutenia', 'slovacia-sud']
    H.era('1933', base(DE + [], CZ))
    H.era('1935', base(DE + ['saar'], CZ))
    H.era('1938a', base(DE + ['saar', 'austria'], CZ))
    H.era('1938b', base(DE + ['saar', 'austria', 'sudeti'], ['boemia', 'slovacia', 'rutenia'], ['ungaria', 'slovacia-sud']))
    H.era('1939a', base(DE + ['saar', 'austria', 'sudeti', 'boemia'], ['ungaria', 'slovacia-sud', 'rutenia'], ['italia', 'albania']))
    H.era('1939b', base(DE + ['saar', 'austria', 'sudeti', 'boemia', 'danzig', 'polonia-v'], ['ungaria', 'slovacia-sud', 'rutenia'],
                        ['italia', 'albania'], ['urss', 'polonia-e']))
    H.scrie()


def harta_regimuri():
    H = interbelic(Harta('europa-interbelica', (-10.5, 42), (35, 71), 52))
    I = list(H.p)
    DE = ['germania', 'renania', 'saar']
    CZ = ['sudeti', 'boemia', 'slovacia', 'rutenia', 'slovacia-sud']
    PL = ['polonia-v', 'polonia-e']
    base = lambda *grups: [[i] for i in I if not any(i in gg for gg in grups)] + list(grups)
    H.era('1922', base(DE, CZ, PL))
    H.era('1935', base(DE + ['saar'], CZ, PL))
    H.era('1938', base(DE + ['saar', 'austria'], CZ, PL))
    H.scrie()


def romania_1940(H):
    """Taie România din 1938 în: rămasă, cedată URSS, Ungariei, Bulgariei (granițe aproximative)."""
    R = H.p.pop('romania')
    est = R.difference(ne('ROU').buffer(0.05))
    urss = curat(est.intersection(box(24, 45.0, 31, 49.5)), 0.05)
    bg = curat(est.intersection(box(26, 43, 29, 44.4)), 0.02)
    jud = adm1('ROU', 'Satu Mare', 'Maramures', 'Salaj', 'Bistrita-Nasaud', 'Harghita', 'Covasna', 'Mures', 'Cluj', 'Bihor')
    # linia Dictatului de la Viena, aproximativ (lon, lat), de la vest la est
    linia = [(21.0, 46.62), (21.45, 46.66), (21.9, 46.78), (22.2, 46.84), (22.6, 46.79), (23.0, 46.72), (23.35, 46.68),
             (23.6, 46.66), (24.0, 46.6), (24.3, 46.47), (24.6, 46.4), (24.95, 46.25), (25.15, 46.12), (25.45, 45.95),
             (25.65, 45.78), (26.0, 45.7), (26.4, 45.62), (27.0, 45.5)]
    sud = Polygon(linia + [(27.0, 44.0), (21.0, 44.0)])
    tr = R.intersection(jud.buffer(0.03)).difference(sud).difference(est)
    H.piesa('ro-urss', 'Basarabia, nordul Bucovinei și ținutul Herța', urss)
    H.piesa('ro-ungaria', 'Nord-vestul Transilvaniei', tr)
    H.piesa('ro-bulgaria', 'Cadrilaterul (sudul Dobrogei)', bg)
    H.piesa('romania', 'România', R.difference(urss).difference(tr).difference(bg))


def harta_razboi():
    H = interbelic(Harta('europa-1939-1945', (-6, 46), (40, 61), 50))
    romania_1940(H)
    I = list(H.p)
    base = lambda *grups: [[i] for i in I if not any(i in gg for gg in grups)] + list(grups)
    DE = ['germania', 'renania', 'saar', 'austria', 'sudeti', 'boemia']
    RO = ['romania', 'ro-urss', 'ro-ungaria', 'ro-bulgaria']
    HU = ['ungaria', 'slovacia-sud', 'rutenia']
    H.era('1939', base(DE, RO, HU, ['italia', 'albania'], ['polonia-v', 'polonia-e', 'danzig']))
    H.era('1939b', base(DE + ['danzig', 'polonia-v'], RO, HU, ['italia', 'albania'], ['urss', 'polonia-e']))
    H.era('1940', base(DE + ['danzig', 'polonia-v'], ['romania'], ['urss', 'polonia-e', 'ro-urss'], HU + ['ro-ungaria'],
                       ['bulgaria', 'ro-bulgaria'], ['italia', 'albania']))
    H.era('1941', base(DE + ['danzig', 'polonia-v'], ['romania', 'ro-urss'], ['urss', 'polonia-e'], HU + ['ro-ungaria'],
                       ['bulgaria', 'ro-bulgaria'], ['italia', 'albania']))
    H.scrie()


def moderne(H, extra_a3=()):
    """Statele de azi (Natural Earth), cu Germania împărțită în RFG și RDG."""
    tari = {'FRA': 'Franța', 'ESP': 'Spania', 'PRT': 'Portugalia', 'GBR': 'Marea Britanie', 'IRL': 'Irlanda', 'BEL': 'Belgia',
            'NLD': 'Olanda', 'LUX': 'Luxemburg', 'CHE': 'Elveția', 'AUT': 'Austria', 'ITA': 'Italia', 'DNK': 'Danemarca',
            'NOR': 'Norvegia', 'SWE': 'Suedia', 'FIN': 'Finlanda', 'ISL': 'Islanda', 'POL': 'Polonia', 'CZE': 'Cehia',
            'SVK': 'Slovacia', 'HUN': 'Ungaria', 'ROU': 'România', 'BGR': 'Bulgaria', 'GRC': 'Grecia', 'TUR': 'Turcia',
            'ALB': 'Albania', 'SVN': 'Slovenia', 'HRV': 'Croația', 'BIH': 'Bosnia și Herțegovina', 'SRB': 'Serbia',
            'MNE': 'Muntenegru', 'MKD': 'Macedonia de Nord', 'KOS': 'Kosovo', 'CYP': 'Cipru', 'CYN': None, 'MLT': 'Malta',
            'EST': 'Estonia', 'LVA': 'Letonia', 'LTU': 'Lituania', 'BLR': 'Belarus', 'UKR': 'Ucraina', 'MDA': 'Republica Moldova',
            'RUS': 'Rusia', 'GEO': 'Georgia', 'ARM': 'Armenia', 'AZE': 'Azerbaidjan', 'KAZ': 'Kazahstan', 'AND': None, 'MCO': None,
            'LIE': None, 'SMR': None, 'VAT': None, 'MAR': 'Maroc', 'DZA': 'Algeria', 'TUN': 'Tunisia', 'LBY': 'Libia', 'EGY': 'Egipt',
            'SYR': 'Siria', 'IRQ': 'Irak', 'IRN': 'Iran', 'LBN': 'Liban', 'ISR': 'Israel', 'PSX': None, 'JOR': 'Iordania'}
    est = adm1('DEU', 'Mecklenburg-Vorpommern', 'Brandenburg', 'Berlin', 'Sachsen', 'Sachsen-Anhalt', 'Thüringen')
    D = ne('DEU')
    H.piesa('rfg', 'Germania de Vest (RFG)', D.difference(est.buffer(0.02)))
    H.piesa('rdg', 'Germania de Est (RDG)', D.intersection(est.buffer(0.02)))
    for a3, nume in tari.items():
        if nume: H.piesa(slug(nume), nume, ne(a3))
        elif a3 == 'CYN': H.p['cipru'] = curat(H.p['cipru'].union(ne('CYN'))) if 'cipru' in H.p else ne('CYN')
    return H


URSS = ['rusia', 'ucraina', 'belarus', 'republica-moldova', 'estonia', 'letonia', 'lituania', 'georgia', 'armenia', 'azerbaidjan', 'kazahstan']
IUG = ['slovenia', 'croatia', 'bosnia-si-hertegovina', 'serbia', 'muntenegru', 'macedonia-de-nord', 'kosovo']
CS = ['cehia', 'slovacia']


def harta_razboiul_rece():
    H = moderne(Harta('europa-razboiul-rece', (-11, 45), (34, 71.5), 52))
    I = list(H.p)
    base = lambda *grups: [[i] for i in I if not any(i in gg for gg in grups)] + list(grups)
    H.era('1949', base(URSS, IUG, CS))
    H.era('1990', base(URSS, IUG, CS, ['rfg', 'rdg']))
    H.era('1991', base(IUG, CS, ['rfg', 'rdg']))
    H.scrie()


def harta_ue():
    H = moderne(Harta('europa-ue', (-11, 35), (34.5, 71.5), 52))
    I = list(H.p)
    base = lambda *grups: [[i] for i in I if not any(i in gg for gg in grups)] + list(grups)
    H.era('1957', base(URSS, IUG, CS))
    H.era('1990', base(URSS, IUG, CS, ['rfg', 'rdg']))
    H.era('azi', base(['rfg', 'rdg']))
    H.scrie()


if __name__ == '__main__':
    harta_1933_1939()
    harta_regimuri()
    harta_razboi()
    harta_razboiul_rece()
    harta_ue()
