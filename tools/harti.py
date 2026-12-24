#!/usr/bin/env python3
"""Hărțile din laboratoarele de istorie și geografie (invata-altfel/harti/*.json).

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
from shapely.geometry import shape, box, Polygon, MultiPolygon, LineString, MultiLineString, Point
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
    'regiuni': NE + 'ne_50m_geography_regions_polys.geojson',
    'regiuni10': NE + 'ne_10m_geography_regions_polys.geojson',
    'lacuri': NE + 'ne_50m_lakes.geojson',
    'rauri50': NE + 'ne_50m_rivers_lake_centerlines.geojson',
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


# ---------------- Africa (geografie, clasa a VII-a) ----------------
# Nume, capitală și regiunea Uniunii Africane (N, V, C, E, S) pentru fiecare stat.
AFRICA = {
    'DZA': ('Algeria', 'N'), 'EGY': ('Egipt', 'N'), 'LBY': ('Libia', 'N'), 'MAR': ('Maroc', 'N'), 'TUN': ('Tunisia', 'N'),
    'MRT': ('Mauritania', 'N'),
    'BEN': ('Benin', 'V'), 'BFA': ('Burkina Faso', 'V'), 'CPV': ('Capul Verde', 'V'), 'CIV': ("Côte d'Ivoire", 'V'),
    'GMB': ('Gambia', 'V'), 'GHA': ('Ghana', 'V'), 'GIN': ('Guineea', 'V'), 'GNB': ('Guineea-Bissau', 'V'),
    'LBR': ('Liberia', 'V'), 'MLI': ('Mali', 'V'), 'NER': ('Niger', 'V'), 'NGA': ('Nigeria', 'V'), 'SEN': ('Senegal', 'V'),
    'SLE': ('Sierra Leone', 'V'), 'TGO': ('Togo', 'V'),
    'BDI': ('Burundi', 'C'), 'CMR': ('Camerun', 'C'), 'CAF': ('Republica Centrafricană', 'C'), 'TCD': ('Ciad', 'C'),
    'COG': ('Republica Congo', 'C'), 'COD': ('Republica Democratică Congo', 'C'), 'GNQ': ('Guineea Ecuatorială', 'C'),
    'GAB': ('Gabon', 'C'), 'STP': ('São Tomé și Príncipe', 'C'),
    'COM': ('Comore', 'E'), 'DJI': ('Djibouti', 'E'), 'ERI': ('Eritreea', 'E'), 'ETH': ('Etiopia', 'E'), 'KEN': ('Kenya', 'E'),
    'MDG': ('Madagascar', 'E'), 'MUS': ('Mauritius', 'E'), 'RWA': ('Rwanda', 'E'), 'SYC': ('Seychelles', 'E'),
    'SOM': ('Somalia', 'E'), 'SDS': ('Sudanul de Sud', 'E'), 'SDN': ('Sudan', 'E'), 'TZA': ('Tanzania', 'E'), 'UGA': ('Uganda', 'E'),
    'AGO': ('Angola', 'S'), 'BWA': ('Botswana', 'S'), 'SWZ': ('Eswatini', 'S'), 'LSO': ('Lesotho', 'S'), 'MWI': ('Malawi', 'S'),
    'MOZ': ('Mozambic', 'S'), 'NAM': ('Namibia', 'S'), 'ZAF': ('Africa de Sud', 'S'), 'ZMB': ('Zambia', 'S'),
    'ZWE': ('Zimbabwe', 'S'),
}
INSULE_MICI = ('CPV', 'STP', 'COM', 'MUS', 'SYC')


def id_af(nume):
    import unicodedata
    t = unicodedata.normalize('NFKD', slug(nume).replace("'", ''))
    return ''.join(c for c in t if not unicodedata.combining(c))


def stat_african(a3):
    geo = ne(a3, 'SOL') if a3 == 'SOM' else ne(a3)
    if a3 in INSULE_MICI:  # insulele mici se măresc, ca să se poată atinge
        geo = unary_union([geo, geo.convex_hull.buffer(0.45)])
    return geo


def africa_uscat():
    return unary_union([stat_african(a3) for a3, v in AFRICA.items() if v] + [ne('SAH')])


def regiune(nume):
    r = [g(f) for f in F('regiuni') if f['properties']['NAME'] == nume]
    r = r or [g(f) for f in F('regiuni10') if f['properties']['NAME'] == nume]
    assert r, nume
    return unary_union(r)


def lac(nume):
    r = [g(f) for f in F('lacuri') if f['properties'].get('name') == nume]
    assert r, nume
    return unary_union(r)


def rau(*nume, gros=0.3):
    r = [shape(f['geometry']) for f in F('rauri50') if f['properties'].get('name') in nume]
    assert r, nume
    return unary_union(r).buffer(gros, quad_segs=2)


def context(H):
    """Uscatul din jur (Europa, Asia), doar ca să se vadă strâmtorile."""
    eu = ('ESP', 'PRT', 'FRA', 'ITA', 'GRC', 'TUR', 'CYP', 'CYN', 'MLT', 'ALB', 'MKD', 'BGR', 'MNE', 'BIH', 'HRV', 'SVN', 'CHE', 'AUT')
    asia = ('SAU', 'YEM', 'OMN', 'ARE', 'QAT', 'ISR', 'PSX', 'JOR', 'LBN', 'SYR', 'IRQ', 'KWT', 'IRN', 'BHR')
    H.piesa('europa', 'Europa (nu face parte din Africa)', ne(*eu))
    H.piesa('asia', 'Asia (nu face parte din Africa)', ne(*asia))


def harta_africa_politica():
    H = Harta('africa-politica', (-26, 60), (-36, 38.5), 0, w=600, tol=0.04)
    context(H)
    for a3, v in AFRICA.items():
        if v: H.piesa(id_af(v[0]), v[0], stat_african(a3))
    H.piesa('sahara-occidentala', 'Sahara Occidentală (teritoriu disputat)', ne('SAH'))
    st = [[i] for i in H.p if i not in ('europa', 'asia')]
    H.era('azi', st)
    H.scrie()


def harta_africa_fizica():
    H = Harta('africa-fizica', (-26, 60), (-36, 38.5), 0, w=600, tol=0.04)
    context(H)
    H.piesa('uscat', 'Africa', africa_uscat())
    reg = [('sahara', 'Deșertul Sahara', 'SAHARA'), ('sahel', 'Sahelul', 'SAHEL'),
           ('kalahari', 'Deșertul Kalahari', 'KALAHARI DESERT'), ('namib', 'Deșertul Namib', 'NAMIB DESERT'),
           ('depresiunea-congo', 'Depresiunea Congo', 'CONGO BASIN'), ('podisul-etiopiei', 'Podișul Etiopiei (Abisiniei)', 'ETHIOPIAN HIGHLANDS'),
           ('podisul-shaba', 'Podișul Shaba (Katanga)', 'KATANGA PLATEAU'), ('podisul-angola', 'Podișul Angolei (Bié)', 'Bié Plateau'),
           ('muntii-atlas', 'Munții Atlas', 'ATLAS MOUNTAINS'), ('muntii-scorpiei', 'Munții Scorpiei (Drakensberg)', 'DRAKENSBERG'),
           ('hoggar', 'Munții Hoggar (Ahaggar)', 'AHAGGAR MTS.'), ('tibesti', 'Munții Tibesti', 'TIBESTI MTS.'),
           ('peninsula-somalia', 'Peninsula Somalia („Cornul Africii”)', 'SOMALI PENINSULA')]
    for i, nume, ne_n in reg:
        H.piesa(i, nume, regiune(ne_n))
    H.piesa('riftul', 'Marele Rift African', regiune('GREAT RIFT VALLEY'))
    for i, nume, ne_n in [('victoria', 'Lacul Victoria', 'Lake Victoria'), ('tanganyika', 'Lacul Tanganyika', 'Lake Tanganyika'),
                          ('malawi', 'Lacul Malawi', 'Lake Malawi'), ('ciad', 'Lacul Ciad', 'Lake Chad'), ('turkana', 'Lacul Turkana', 'Lake Turkana'),
                          ('albert', 'Lacul Albert', 'Lake Albert'), ('kivu', 'Lacul Kivu', 'Lake Kivu'), ('volta-lac', 'Lacul Volta (de acumulare)', 'Lake Volta'),
                          ('nasser', 'Lacul Nasser (de acumulare)', 'Lake Nasser'), ('kariba', 'Lacul Kariba (de acumulare)', 'Lake Kariba')]:
        H.piesa(i, nume, lac(ne_n).buffer(0.12))
    for i, nume, ns in [('nil', 'Fluviul Nil', ('Nile', 'Victoria Nile', 'Albert Nile', 'Bahr el Jebel', 'El Bahr el Abyad', 'Rosetta Branch', 'Damietta Branch')),
                        ('congo', 'Fluviul Congo', ('Congo', 'Lualaba')), ('niger', 'Fluviul Niger', ('Niger',)),
                        ('zambezi', 'Fluviul Zambezi', ('Zambezi',)), ('orange', 'Fluviul Orange', ('Orange',)),
                        ('limpopo', 'Fluviul Limpopo', ('Limpopo',)), ('senegal', 'Fluviul Senegal', ('Sénégal', 'Bafing')),
                        ('okavango', 'Râul Okavango', ('Okavango', 'Cubango')), ('volta', 'Fluviul Volta', ('Volta', 'Mouhoun'))]:
        H.piesa(i, nume, rau(*ns).intersection(africa_uscat().buffer(0.2)))
    H.era('azi', [])
    H.scrie()


def harta_tara(nume, a3, lon, lat, extra):
    """Hartă mărită a unui stat (studiile de caz): statul, vecinii, apoi piesele din `extra`."""
    H = Harta(nume, lon, lat, (lat[0] + lat[1]) / 2, w=600, tol=0.02)
    tinta = stat_african(a3)
    H.piesa('tara', AFRICA[a3][0], tinta)
    zona = box(lon[0], lat[0], lon[1], lat[1])
    for b3, v in AFRICA.items():
        if v and b3 != a3 and stat_african(b3).intersects(zona):
            H.piesa(id_af(v[0]), v[0], stat_african(b3))
    if ne('SAH').intersects(zona): H.piesa('sahara-occidentala', 'Sahara Occidentală', ne('SAH'))
    for i, n, geo in extra(tinta):
        H.piesa(i, n, geo)
    H.era('azi', [[i] for i in H.p if i in ('tara',) or i in [id_af(v[0]) for v in AFRICA.values() if v]])
    H.scrie()


def harta_egipt():
    def extra(t):
        nil = linemerge(unary_union([shape(f['geometry']) for f in F('rauri50') if f['properties'].get('name') == 'Nile']))
        ls = max(nil.geoms, key=lambda x: x.length) if hasattr(nil, 'geoms') else nil
        pts = sorted(ls.coords, key=lambda c: c[1])
        pts = [c for c in pts if c[1] < 30.1] + [(31.25, 30.15), (31.1, 33)]
        vest = Polygon([(20, 20)] + [(c[0], c[1]) for c in pts] + [(20, 33)]).buffer(0)
        sinai = t.intersection(Polygon([(32.33, 31.35), (35.0, 31.6), (35.0, 27.6), (34.25, 27.7), (32.55, 29.95), (32.3, 30.6)]))
        return [('sinai', 'Peninsula Sinai (Asia)', sinai),
                ('desertul-libiei', 'Deșertul Libiei (de Vest)', t.intersection(vest).difference(box(0, 29.9, 40, 40))),
                ('desertul-arabic', 'Deșertul de Est (Arabic)', t.difference(vest).difference(sinai.buffer(0.05)).difference(box(0, 29.9, 40, 40)).difference(box(0, 0, 40, 22.6))),
                ('desertul-nubiei', 'Deșertul Nubiei', t.difference(vest).intersection(box(0, 0, 40, 22.6)).union(regiune('NUBIAN DESERT').intersection(box(30, 19, 40, 23)))),
                ('delta-nilului', 'Delta Nilului', regiune('Nile Delta')),
                ('nasser', 'Lacul Nasser', lac('Lake Nasser').buffer(0.06)),
                ('nil', 'Fluviul Nil', rau('Nile', 'Rosetta Branch', 'Damietta Branch', gros=0.13)),
                ('canalul-suez', 'Canalul Suez', rau('Suez Canal', gros=0.1))]
    harta_tara('egipt', 'EGY', (23.5, 37.5), (21.0, 32.2), extra)


def harta_congo():
    def extra(t):
        return [('depresiunea-congo', 'Depresiunea Congo', regiune('CONGO BASIN').intersection(t)),
                ('podisul-shaba', 'Podișul Shaba (Katanga)', regiune('KATANGA PLATEAU').intersection(t)),
                ('muntii-mitumba', 'Munții Mitumba', regiune('MITUMBA MTS.').intersection(t)),
                ('tanganyika', 'Lacul Tanganyika', lac('Lake Tanganyika').buffer(0.05)),
                ('kivu', 'Lacul Kivu', lac('Lake Kivu').buffer(0.05)), ('albert', 'Lacul Albert', lac('Lake Albert').buffer(0.05)),
                ('edward', 'Lacul Edward', lac('Lake Edward').buffer(0.05)),
                ('congo', 'Fluviul Congo', rau('Congo', 'Lualaba', gros=0.14)), ('kasai', 'Râul Kasai', rau('Kasai', gros=0.11)),
                ('ubangi', 'Râul Ubangi', rau('Ubangi', gros=0.11))]
    harta_tara('rd-congo', 'COD', (11.0, 32.0), (-14.0, 6.0), extra)


def harta_africa_de_sud():
    def extra(t):
        return [('muntii-scorpiei', 'Munții Scorpiei (Drakensberg)', regiune('DRAKENSBERG').intersection(t).difference(ne('LSO').buffer(0.03))),
                ('kalahari', 'Deșertul Kalahari', regiune('KALAHARI DESERT').intersection(box(16, -29, 29, -17))),
                ('karoo', 'Podișul Karoo', unary_union([regiune('Great Karroo'), regiune('Northern Karroo')]).intersection(t)),
                ('orange', 'Fluviul Orange', rau('Orange', gros=0.11)), ('vaal', 'Râul Vaal', rau('Vaal', gros=0.09)),
                ('limpopo', 'Fluviul Limpopo', rau('Limpopo', gros=0.11))]
    harta_tara('africa-de-sud', 'ZAF', (15.5, 33.5), (-35.2, -21.8), extra)


# ---------------- America de Nord și America de Sud (geografie, clasa a VII-a, U3) ----------------
# Nume românesc și zona: N = America de Nord, C = America Centrală continentală, I = America Centrală insulară, S = America de Sud.
AMERICA = {
    'CAN': ('Canada', 'N'), 'USA': ('SUA', 'N'), 'MEX': ('Mexic', 'N'),
    'GTM': ('Guatemala', 'C'), 'BLZ': ('Belize', 'C'), 'HND': ('Honduras', 'C'), 'SLV': ('El Salvador', 'C'),
    'NIC': ('Nicaragua', 'C'), 'CRI': ('Costa Rica', 'C'), 'PAN': ('Panama', 'C'),
    'CUB': ('Cuba', 'I'), 'HTI': ('Haiti', 'I'), 'DOM': ('Republica Dominicană', 'I'), 'JAM': ('Jamaica', 'I'),
    'BHS': ('Bahamas', 'I'), 'ATG': ('Antigua și Barbuda', 'I'), 'BRB': ('Barbados', 'I'), 'DMA': ('Dominica', 'I'),
    'GRD': ('Grenada', 'I'), 'KNA': ('Saint Kitts și Nevis', 'I'), 'LCA': ('Saint Lucia', 'I'),
    'VCT': ('Saint Vincent și Grenadine', 'I'), 'TTO': ('Trinidad și Tobago', 'I'),
    'COL': ('Columbia', 'S'), 'VEN': ('Venezuela', 'S'), 'GUY': ('Guyana', 'S'), 'SUR': ('Surinam', 'S'),
    'ECU': ('Ecuador', 'S'), 'PER': ('Peru', 'S'), 'BRA': ('Brazilia', 'S'), 'BOL': ('Bolivia', 'S'),
    'PRY': ('Paraguay', 'S'), 'CHL': ('Chile', 'S'), 'ARG': ('Argentina', 'S'), 'URY': ('Uruguay', 'S'),
}
TERITORII = {'GRL': ('Groenlanda (teritoriu autonom, Danemarca)', 'groenlanda'), 'PRI': ('Puerto Rico (teritoriu al SUA)', 'puerto-rico'),
             'FLK': ('Insulele Falkland (Malvine, teritoriu britanic)', 'falkland')}
INSULE_MICI_AM = ('ATG', 'BRB', 'DMA', 'GRD', 'KNA', 'LCA', 'VCT')
LON_AM, LAT_AM = (-168, -34), (-56.5, 84)


def id_am(a3):
    return id_af(AMERICA[a3][0])


def stat_am(a3):
    geo = ne(a3)
    if a3 in INSULE_MICI_AM:
        geo = unary_union([geo, geo.convex_hull.buffer(0.55)])
    if a3 == 'USA':  # Alaska și Hawaii la scară: păstrăm doar ce e în cadru, fără Hawaii
        geo = geo.intersection(box(-170, 24, -60, 74))
    if a3 == 'CHL':
        geo = geo.intersection(box(-80, -56.5, -60, -17))
    return geo


def uscat_am():
    return unary_union([stat_am(a3) for a3 in AMERICA] + [ne(t) for t in TERITORII])


def rau_am(*nume, gros=0.3, bbox=None):
    r = [shape(f['geometry']) for f in F('rauri50') if f['properties'].get('name') in nume]
    if bbox:
        r = [x.intersection(box(*bbox)) for x in r]
    r = [x for x in r if not x.is_empty]
    assert r, nume
    return unary_union(r).buffer(gros, quad_segs=2)


def harta_america_politica():
    H = Harta('america-politica', LON_AM, LAT_AM, 25, w=600, tol=0.08)
    for a3 in AMERICA:
        H.piesa(id_am(a3), AMERICA[a3][0], stat_am(a3))
    for a3, (nume, i) in TERITORII.items():
        geo = ne(a3)
        if a3 == 'PRI': geo = unary_union([geo, geo.convex_hull.buffer(0.45)])
        H.piesa(i, nume, geo)
    H.era('azi', [[i] for i in H.p])
    H.scrie()


def harta_america_fizica():
    H = Harta('america-fizica', LON_AM, LAT_AM, 25, w=600, tol=0.08)
    H.piesa('uscat', 'America', uscat_am())
    reg = [('muntii-stancosi', 'Munții Stâncoși', 'ROCKY MOUNTAINS'), ('muntii-alaska', 'Munții Alaska', 'ALASKA RANGE'),
           ('muntii-coastei', 'Munții Coastei', 'COAST MOUNTAINS'), ('muntii-cascadelor', 'Munții Cascadelor', 'CASCADE RANGE'),
           ('sierra-nevada', 'Sierra Nevada', 'SIERRA NEVADA'), ('sierra-madre-vest', 'Sierra Madre de Vest', 'SIERRA MADRE OCCIDENTAL'),
           ('sierra-madre-est', 'Sierra Madre de Est', 'SIERRA MADRE ORIENTAL'), ('muntii-apalasi', 'Munții Apalași', 'APPALACHIAN MTS.'),
           ('anzii', 'Munții Anzi', 'ANDES'),
           ('podisul-colorado', 'Podișul Colorado', 'COLORADO PLATEAU'), ('podisul-columbia', 'Podișul Columbia', 'COLUMBIA PLAT.'),
           ('podisul-marelui-bazin', 'Podișul Marelui Bazin', 'GREAT BASIN'), ('podisul-mexican', 'Podișul Mexican', 'ALTI-PLANICIE MEXICANA'),
           ('podisul-labrador', 'Podișul Labrador (Scutul Canadian)', 'CANADIAN SHIELD'),
           ('altiplano', 'Altiplano', 'ALTIPLANO'), ('podisul-guyanelor', 'Podișul Guyanelor', 'GUIANA SHIELD'),
           ('podisul-brazilian', 'Podișul Brazilian', 'BRAZILIAN HIGHLANDS'), ('podisul-patagoniei', 'Podișul Patagoniei', 'PATAGONIA'),
           ('preriile', 'Podișul Preriilor (Marile Câmpii)', 'GREAT PLAINS'), ('campia-mississippi', 'Câmpia Mississippi', 'CENTRAL LOWLAND'),
           ('campia-amazonului', 'Câmpia Amazonului', 'AMAZON BASIN'), ('campia-orinoco', 'Câmpia Orinoco (Llanos)', 'LLANOS'),
           ('campia-la-plata', 'Câmpia La Plata (Pampas)', 'PAMPAS'), ('campia-chaco', 'Câmpia Gran Chaco', 'GRAN CHACO'),
           ('desertul-atacama', 'Deșertul Atacama', 'DESIERTO DE ATACAMA'), ('desertul-sonora', 'Deșertul Sonora', 'SONORAN DESERT')]
    for i, nume, n in reg:
        H.piesa(i, nume, regiune(n))
    for i, nume, n in [('superior', 'Lacul Superior', 'Lake Superior'), ('michigan', 'Lacul Michigan', 'Lake Michigan'),
                       ('huron', 'Lacul Huron', 'Lake Huron'), ('erie', 'Lacul Erie', 'Lake Erie'), ('ontario', 'Lacul Ontario', 'Lake Ontario'),
                       ('titicaca', 'Lacul Titicaca', 'Lago Titicaca'), ('ursilor', 'Lacul Urșilor', 'Great Bear Lake'),
                       ('sclavilor', 'Lacul Sclavilor', 'Great Slave Lake'), ('marele-lac-sarat', 'Marele Lac Sărat', 'Great Salt Lake')]:
        H.piesa(i, nume, lac(n).buffer(0.2))
    am = (-170, -57, -34, 75)
    for i, nume, ns, bb in [('amazon', 'Fluviul Amazon', ('Amazonas', 'Marañón', 'Ucayali'), None),
                            ('mississippi', 'Fluviul Mississippi', ('Mississippi',), None), ('missouri', 'Râul Missouri', ('Missouri',), None),
                            ('parana', 'Fluviul Paraná', ('Paraná',), None), ('mackenzie', 'Fluviul Mackenzie', ('Mackenzie',), None),
                            ('yukon', 'Fluviul Yukon', ('Yukon',), None), ('sao-francisco', 'Fluviul São Francisco', ('São  Francisco',), None),
                            ('sf-laurentiu', 'Fluviul Sfântul Laurențiu', ('St. Lawrence',), None),
                            ('rio-grande', 'Fluviul Rio Grande', ('Rio Grande',), (-110, 24, -96, 38)),
                            ('colorado', 'Fluviul Colorado', ('Colorado',), (-118, 30, -104, 42)),
                            ('orinoco', 'Fluviul Orinoco', ('Orinoco',), None), ('columbia', 'Fluviul Columbia', ('Columbia',), (-126, 42, -112, 54))]:
        H.piesa(i, nume, rau_am(*ns, bbox=bb or am, gros=0.35).intersection(uscat_am().buffer(0.3)))
    H.era('azi', [])
    H.scrie()


def harta_stat_am(nume, a3, lon, lat, extra, vecini=True):
    H = Harta(nume, lon, lat, (lat[0] + lat[1]) / 2, w=600, tol=0.03)
    tinta = stat_am(a3)
    H.piesa('tara', AMERICA[a3][0], tinta)
    zona = box(lon[0], lat[0], lon[1], lat[1])
    if vecini:
        for b3 in AMERICA:
            if b3 != a3 and stat_am(b3).intersects(zona):
                H.piesa(id_am(b3), AMERICA[b3][0], stat_am(b3))
    for i, n, geo in extra(tinta):
        H.piesa(i, n, geo)
    H.era('azi', [[i] for i in H.p if i == 'tara' or i in [id_am(a) for a in AMERICA]])
    H.scrie()


def harta_sua():
    def extra(t):
        return [('muntii-apalasi', 'Munții Apalași', regiune('APPALACHIAN MTS.').intersection(t)),
                ('muntii-stancosi', 'Munții Stâncoși', regiune('ROCKY MOUNTAINS').intersection(t)),
                ('sierra-nevada', 'Sierra Nevada', regiune('SIERRA NEVADA').intersection(t)),
                ('muntii-cascadelor', 'Munții Cascadelor', regiune('CASCADE RANGE').intersection(t)),
                ('preriile', 'Marile Câmpii (preriile)', regiune('GREAT PLAINS').intersection(t)),
                ('campia-mississippi', 'Câmpia Mississippi', regiune('CENTRAL LOWLAND').intersection(t)),
                ('podisul-colorado', 'Podișul Colorado', regiune('COLORADO PLATEAU').intersection(t)),
                ('podisul-marelui-bazin', 'Podișul Marelui Bazin', regiune('GREAT BASIN').intersection(t)),
                ('desertul-sonora', 'Deșertul Sonora', regiune('SONORAN DESERT').intersection(t)),
                ('superior', 'Lacul Superior', lac('Lake Superior').buffer(0.1)), ('michigan', 'Lacul Michigan', lac('Lake Michigan').buffer(0.1)),
                ('huron', 'Lacul Huron', lac('Lake Huron').buffer(0.1)), ('erie', 'Lacul Erie', lac('Lake Erie').buffer(0.1)),
                ('ontario', 'Lacul Ontario', lac('Lake Ontario').buffer(0.1)),
                ('mississippi', 'Fluviul Mississippi', rau_am('Mississippi', gros=0.2).intersection(t)),
                ('missouri', 'Râul Missouri', rau_am('Missouri', gros=0.2).intersection(t)),
                ('colorado', 'Fluviul Colorado', rau_am('Colorado', bbox=(-118, 30, -104, 42), gros=0.2)),
                ('columbia', 'Fluviul Columbia', rau_am('Columbia', bbox=(-126, 42, -112, 54), gros=0.2).intersection(t))]
    harta_stat_am('sua', 'USA', (-126, -66), (24, 50.5), extra)


def harta_brazilia():
    def extra(t):
        return [('campia-amazonului', 'Câmpia Amazonului', regiune('AMAZON BASIN').intersection(t)),
                ('podisul-guyanelor', 'Podișul Guyanelor', regiune('GUIANA SHIELD').intersection(t)),
                ('podisul-brazilian', 'Podișul Brazilian', regiune('BRAZILIAN HIGHLANDS').intersection(t)),
                ('mato-grosso', 'Podișul Mato Grosso', regiune('PLANALTO DO MATO GROSSO').intersection(t)),
                ('caatinga', 'Caatinga', regiune('CAATINGAS').intersection(t)),
                ('pantanal', 'Pantanal', regiune('PANTANAL').intersection(t)),
                ('serra-do-mar', 'Serra do Mar', regiune('Serra do Mar').intersection(t)),
                ('amazon', 'Fluviul Amazon', rau_am('Amazonas', gros=0.22).intersection(t)),
                ('sao-francisco', 'Fluviul São Francisco', rau_am('São  Francisco', gros=0.18).intersection(t)),
                ('parana', 'Fluviul Paraná', rau_am('Paraná', gros=0.18).intersection(t)),
                ('tocantins', 'Râul Tocantins', rau_am('Tocantins', gros=0.15).intersection(t)),
                ('madeira', 'Râul Madeira', rau_am('Madeira', gros=0.15).intersection(t))]
    harta_stat_am('brazilia', 'BRA', (-74.5, -33.5), (-34, 5.8), extra)


# ---------------- Unitatea 4: Australia, Oceania, Antarctica ----------------
from shapely.ops import transform as _transform
import math as _m

AU_ST = [('nsw', 'Noua Galie de Sud', 'New South Wales'), ('victoria', 'Victoria', 'Victoria'), ('queensland', 'Queensland', 'Queensland'),
         ('australia-de-sud', 'Australia de Sud', 'South Australia'), ('australia-de-vest', 'Australia de Vest', 'Western Australia'),
         ('tasmania', 'Tasmania', 'Tasmania'), ('teritoriul-de-nord', 'Teritoriul de Nord', 'Northern Territory'),
         ('teritoriul-capitalei', 'Teritoriul Capitalei Australiene', 'Australian Capital Territory')]


def harta_australia():
    lon, lat = (111, 156), (-45, -9)
    H = Harta('australia', lon, lat, -27, w=600, tol=0.05)
    t = ne('AUS')
    H.piesa('tara', 'Australia', t)
    for a3, i, n in [('IDN', 'indonezia', 'Indonezia (nu face parte din Australia)'), ('PNG', 'papua', 'Papua-Noua Guinee (Oceania)'),
                     ('TLS', 'timor', 'Timorul de Est'), ('NZL', 'noua-zeelanda', 'Noua Zeelandă (Oceania)')]:
        H.piesa(i, n, ne(a3))
    reg = [('podisul-australiei-de-vest', 'Podișul Australiei de Vest', 'WESTERN PLATEAU'),
           ('cordiliera-australiana', 'Cordiliera Australiană (Marile Munți Despărțitori)', 'GREAT DIVIDING RANGE'),
           ('campia-nullarbor', 'Câmpia Nullarbor (relief carstic)', 'NULLARBOR PLAIN'),
           ('bazinul-artezian', 'Marele Bazin Artezian (zona depresionară centrală)', 'GREAT ARTESIAN BASIN'),
           ('bazinul-murray-darling', 'Bazinul Murray-Darling', 'MURRAY-DARLING BASIN'),
           ('desertul-marele-nisipos', 'Deșertul Marele Nisipos (Great Sandy)', 'GREAT SANDY DESERT'),
           ('desertul-marele-victoria', 'Deșertul Marele Victoria', 'GREAT VICTORIA DESERT'),
           ('desertul-gibson', 'Deșertul Gibson', 'Gibson Desert'),
           ('desertul-simpson', 'Deșertul Simpson', 'Simpson Desert'),
           ('desertul-tanami', 'Deșertul Tanami', 'Tanami Desert'),
           ('podisul-kimberley', 'Podișul Kimberley', 'KIMBERLEY PLATEAU'),
           ('peninsula-york', 'Peninsula York (Capul York)', 'CAPE YORK PEN.')]
    for i, n, r in reg:
        H.piesa(i, n, regiune(r).intersection(t))
    H.piesa('eyre', 'Lacul Eyre (sărat, de obicei fără apă)', lac('Lake Eyre North').union(lac('Lake Eyre South')).buffer(0.12))
    H.piesa('murray', 'Fluviul Murray', rau_am('Murray', gros=0.12, bbox=(110, -45, 156, -9)))
    H.piesa('darling', 'Râul Darling', rau_am('Darling', gros=0.12, bbox=(110, -45, 156, -9)))
    H.era('azi', [['tara'], ['indonezia'], ['papua'], ['timor'], ['noua-zeelanda']])
    H.scrie()


def harta_australia_state():
    lon, lat = (111, 156), (-45, -9)
    H = Harta('australia-state', lon, lat, -27, w=600, tol=0.05)
    for i, n, e in AU_ST:
        geo = adm1('AUS', e)
        if i == 'teritoriul-capitalei':
            geo = unary_union([geo, geo.convex_hull.buffer(0.35)])
        H.piesa(i, n, geo)
    for a3, i, n in [('IDN', 'indonezia', 'Indonezia'), ('PNG', 'papua', 'Papua-Noua Guinee'), ('TLS', 'timor', 'Timorul de Est'),
                     ('NZL', 'noua-zeelanda', 'Noua Zeelandă')]:
        H.piesa(i, n, ne(a3))
    H.era('azi', [[i] for i in H.p])
    H.scrie()


OC_STAT = {'PNG': ('papua', 'Papua-Noua Guinee'), 'SLB': ('solomon', 'Insulele Solomon'), 'VUT': ('vanuatu', 'Vanuatu'),
           'FJI': ('fiji', 'Fiji'), 'NZL': ('noua-zeelanda', 'Noua Zeelandă'), 'PLW': ('palau', 'Palau'),
           'FSM': ('micronezia', 'Micronezia (stat)'), 'MHL': ('marshall', 'Insulele Marshall'), 'KIR': ('kiribati', 'Kiribati'),
           'NRU': ('nauru', 'Nauru'), 'WSM': ('samoa', 'Samoa'), 'TON': ('tonga', 'Tonga'), 'TUV': ('tuvalu', 'Tuvalu')}
OC_TER = {'NCL': ('noua-caledonie', 'Noua Caledonie (teritoriu francez)'), 'PYF': ('polinezia-franceza', 'Polinezia Franceză (teritoriu francez)'),
          'GUM': ('guam', 'Guam (teritoriu american)'), 'MNP': ('mariane', 'Insulele Mariane de Nord (teritoriu american)'),
          'ASM': ('samoa-americana', 'Samoa Americană (teritoriu american)'), 'COK': ('cook', 'Insulele Cook (asociate cu Noua Zeelandă)'),
          'NIU': ('niue', 'Niue (asociat cu Noua Zeelandă)'), 'WLF': ('wallis', 'Wallis și Futuna (teritoriu francez)'), 'PCN': ('pitcairn', 'Insulele Pitcairn (teritoriu britanic)')}
OC_LON, OC_LAT = (125, 245), (-50, 26)
OC_PROV = ['papua', 'solomon', 'vanuatu', 'fiji', 'noua-caledonie', 'noua-zeelanda', 'palau', 'micronezia', 'marshall', 'kiribati', 'nauru',
           'guam', 'mariane', 'samoa', 'tonga', 'tuvalu', 'samoa-americana', 'cook', 'niue', 'wallis', 'polinezia-franceza', 'pitcairn', 'hawaii']


def _vest(geom):
    """Mută longitudinile negative cu +360, ca Pacificul să nu fie tăiat la meridianul de 180°."""
    return _transform(lambda x, y, z=None: ([c + 360 if c < 0 else c for c in x], y), geom)  # noqa


def _mare(geom, r=0.9):
    return geom.buffer(r, quad_segs=3) if geom.area < 3 else geom.buffer(0.2)


def harta_oceania():
    H = Harta('oceania', OC_LON, OC_LAT, -12, w=600, tol=0.06)
    H.piesa('australia', 'Australia (continent)', _vest(ne('AUS')))
    H.piesa('indonezia', 'Indonezia (Asia)', _vest(ne('IDN')))
    for a3, (i, n) in OC_STAT.items():
        geo = _vest(ne(a3))
        H.piesa(i, n, geo if a3 in ('PNG', 'NZL', 'FJI', 'SLB', 'VUT') else _mare(geo))
    for a3, (i, n) in OC_TER.items():
        geo = _vest(ne(a3))
        H.piesa(i, n, _mare(geo, 0.75))
    hw = _vest(adm1('USA', 'Hawaii')).intersection(box(190, 15, 210, 25))
    H.piesa('hawaii', 'Arhipelagul Hawaii (statul american Hawaii)', _mare(hw, 0.75))
    H.era('azi', [[i] for i in H.p])
    H.scrie()


def _polar(geom, lat_max=-58.5):
    """Proiecție azimutală centrată pe Polul Sud: «lon» = est-vest în grade, «lat» = nord-sud, cu Greenwich în sus."""
    geom = geom.segmentize(0.6)
    def f(xs, ys, z=None):
        X, Y = [], []
        for lo, la in zip(xs, ys):
            r = la + 90
            X.append(r * _m.sin(_m.radians(lo))); Y.append(r * _m.cos(_m.radians(lo)))
        return X, Y
    return _transform(f, geom)


def polar_xy(lon, lat):
    r = lat + 90
    return round(r * _m.sin(_m.radians(lon)), 2), round(r * _m.cos(_m.radians(lon)), 2)


def harta_antarctica():
    R = 33
    H = Harta('antarctica', (-R, R), (-R, R), 0, w=600, tol=0.05)
    ata = ne('ATA')
    H.piesa('antarctida', 'Antarctida (uscatul de sub calota glaciară)', _polar(ata))
    for i, n, r in [('peninsula-antarctica', 'Peninsula Antarctică', 'Antarctic Peninsula'),
                    ('muntii-transantarctici', 'Munții Transantarctici', 'Transantarctic Mountains')]:
        H.piesa(i, n, _polar(regiune(r).intersection(ata.buffer(0.2))))
    H.era('azi', [[i] for i in H.p])
    H.scrie()


# ---------------------------------------------------------------- Asia (Unitatea 1)
# a3: (nume, capitala, regiune: N nord, C centrală, E est, SE sud-est, S sud, V vest și sud-vest)
ASIA = {
    'RUS': ('Federația Rusă', 'Moscova', 'N'),
    'KAZ': ('Kazahstan', 'Astana', 'C'), 'UZB': ('Uzbekistan', 'Tașkent', 'C'), 'TKM': ('Turkmenistan', 'Așgabat', 'C'),
    'KGZ': ('Kârgâzstan', 'Biškek', 'C'), 'TJK': ('Tadjikistan', 'Dușanbe', 'C'),
    'CHN': ('China', 'Beijing', 'E'), 'MNG': ('Mongolia', 'Ulan Bator', 'E'), 'JPN': ('Japonia', 'Tōkyō', 'E'),
    'PRK': ('Coreea de Nord', 'Phenian', 'E'), 'KOR': ('Coreea de Sud', 'Seul', 'E'),
    'VNM': ('Vietnam', 'Hanoi', 'SE'), 'LAO': ('Laos', 'Vientiane', 'SE'), 'KHM': ('Cambodgia', 'Phnom Penh', 'SE'),
    'THA': ('Thailanda', 'Bangkok', 'SE'), 'MMR': ('Myanmar', 'Naypyidaw', 'SE'), 'MYS': ('Malaysia', 'Kuala Lumpur', 'SE'),
    'SGP': ('Singapore', 'Singapore', 'SE'), 'BRN': ('Brunei', 'Bandar Seri Begawan', 'SE'), 'IDN': ('Indonezia', 'Jakarta', 'SE'),
    'PHL': ('Filipine', 'Manila', 'SE'), 'TLS': ('Timorul de Est', 'Dili', 'SE'),
    'IND': ('India', 'New Delhi', 'S'), 'PAK': ('Pakistan', 'Islamabad', 'S'), 'BGD': ('Bangladesh', 'Dhaka', 'S'),
    'NPL': ('Nepal', 'Kathmandu', 'S'), 'BTN': ('Bhutan', 'Thimphu', 'S'), 'LKA': ('Sri Lanka', 'Sri Jayawardenepura Kotte', 'S'),
    'MDV': ('Maldive', 'Malé', 'S'), 'AFG': ('Afghanistan', 'Kabul', 'S'), 'IRN': ('Iran', 'Teheran', 'S'),
    'TUR': ('Turcia', 'Ankara', 'V'), 'GEO': ('Georgia', 'Tbilisi', 'V'), 'ARM': ('Armenia', 'Erevan', 'V'),
    'AZE': ('Azerbaidjan', 'Baku', 'V'), 'SYR': ('Siria', 'Damasc', 'V'), 'LBN': ('Liban', 'Beirut', 'V'),
    'ISR': ('Israel', 'Ierusalim (după declarația Israelului)', 'V'), 'JOR': ('Iordania', 'Amman', 'V'), 'IRQ': ('Irak', 'Bagdad', 'V'),
    'SAU': ('Arabia Saudită', 'Riad', 'V'), 'KWT': ('Kuweit', 'Kuwait City', 'V'), 'BHR': ('Bahrain', 'Manama', 'V'),
    'QAT': ('Qatar', 'Doha', 'V'), 'ARE': ('Emiratele Arabe Unite', 'Abu Dhabi', 'V'), 'OMN': ('Oman', 'Muscat', 'V'),
    'YEM': ('Yemen', 'Sanaa', 'V'),
}
ASIA_TERIT = {'TWN': ('taiwan', 'Taiwan (provincie chineză autoproclamată stat)'), 'PSX': ('palestina', 'Teritoriile palestiniene (statut special)')}
LON_AS, LAT_AS = (26, 165), (-11.5, 79)
INSULE_MICI_AS = ('SGP', 'MDV', 'BHR', 'BRN', 'QAT')


def id_as(a3):
    return id_af(ASIA[a3][0])


def stat_as(a3):
    if a3 == 'RUS':  # doar partea asiatică, la est de Munții Ural (circa 59° E)
        return ne('RUS').intersection(box(59, 36, 200, 84))
    geo = ne(a3)
    if a3 in INSULE_MICI_AS:
        geo = unary_union([geo, geo.convex_hull.buffer(0.55)])
    return geo


def uscat_as():
    return unary_union([stat_as(a3) for a3 in ASIA] + [ne(a) for a in ASIA_TERIT])


def context_as(H):
    eu = ('ROU', 'BGR', 'GRC', 'UKR', 'MDA', 'BLR', 'POL', 'SRB', 'MKD', 'ALB', 'HUN', 'SVK', 'CYP', 'CYN', 'LTU', 'LVA', 'EST', 'FIN', 'NOR', 'SWE')
    af = ('EGY', 'LBY', 'SDN', 'SDS', 'ETH', 'ERI', 'DJI', 'SOM', 'KEN')
    H.piesa('europa', 'Europa (nu face parte din Asia)', unary_union([ne(*eu), ne('RUS').intersection(box(26, 36, 59, 84))]))
    H.piesa('africa', 'Africa (nu face parte din Asia)', ne(*af))
    H.piesa('australia', 'Australia (nu face parte din Asia)', ne('AUS', 'PNG'))


def harta_asia_politica():
    H = Harta('asia-politica', LON_AS, LAT_AS, 35, w=640, tol=0.06)
    context_as(H)
    for a3 in ASIA:
        H.piesa(id_as(a3), ASIA[a3][0], stat_as(a3))
    for a3, (i, n) in ASIA_TERIT.items():
        H.piesa(i, n, ne(a3))
    H.era('azi', [[i] for i in H.p if i not in ('europa', 'africa', 'australia')])
    H.scrie()


def harta_asia_fizica():
    H = Harta('asia-fizica', LON_AS, LAT_AS, 35, w=640, tol=0.06)
    context_as(H)
    H.piesa('uscat', 'Asia', uscat_as())
    reg = [('himalaya', 'Munții Himalaya', 'HIMALAYAS'), ('tibet', 'Podișul Tibet', 'PLATEAU OF TIBET'), ('pamir', 'Podișul Pamir', 'PAMIRS'),
           ('karakorum', 'Munții Karakorum', 'KARAKORAM RA.'), ('hindukush', 'Munții Hindukush', 'HINDU KUSH'),
           ('tian-shan', 'Munții Tian Shan', 'TIAN SHAN'), ('altai', 'Munții Altai', 'ALTAY MOUNTAINS'), ('kunlun', 'Munții Kunlun', 'KUNLUN MOUNTAINS'),
           ('ural', 'Munții Ural', 'URAL MOUNTAINS'), ('caucaz', 'Munții Caucaz', 'CAUCASUS MTS.'), ('zagros', 'Munții Zagros', 'ZAGROS MOUNTAINS'),
           ('deccan', 'Podișul Deccan', 'DECCAN PLATEAU'), ('siberia-centrala', 'Podișul Siberiei Centrale', 'CENTRAL SIBERIAN PLATEAU'),
           ('anatolia', 'Podișul Anatoliei', 'ANATOLIA'), ('arabia', 'Peninsula Arabia (podiș)', 'ARABIAN PENINSULA'),
           ('siberia-vest', 'Câmpia Siberiei de Vest', 'WESTERN SIBERIAN PLAIN'), ('gange', 'Câmpia Gangelui', 'GANGES PLAIN'),
           ('campia-chineza', 'Marea Câmpie Chineză', 'NORTH CHINA PLAIN'), ('turan', 'Câmpia Turanului', 'TURAN LOWLAND'),
           ('mesopotamia', 'Câmpia Mesopotamiei', 'Mesopotamia'), ('gobi', 'Deșertul Gobi', 'GOBI DESERT'),
           ('taklamakan', 'Deșertul Taklamakan', 'TAKLIMAKAN DESERT'), ('thar', 'Deșertul Thar', 'THAR DESERT'),
           ('rub-al-khali', 'Deșertul Rub al-Khali', "RUB’ AL KHALI")]
    for i, nume, n in reg:
        H.piesa(i, nume, regiune(n))
    for i, nume, n in [('baikal', 'Lacul Baikal', 'Lake Baikal'), ('balhas', 'Lacul Balhaș', 'Lake Balkhash'), ('marea-moarta', 'Marea Moartă', 'Dead Sea'),
                       ('aral', 'Lacul Aral (secat în mare parte)', 'South Aral Sea'), ('qinghai', 'Lacul Qinghai', 'Qinghai Hu'),
                       ('van', 'Lacul Van', 'Lake Van'), ('issyk-kul', 'Lacul Issyk-Kul', 'Issyk-Kul'), ('toba', 'Lacul Toba', 'Danau Toba'),
                       ('tonle-sap', 'Lacul Tonlé Sap', 'Tonlé Sap')]:
        H.piesa(i, nume, lac(n).buffer(0.25))
    asia = uscat_as().buffer(0.3)
    for i, nume, ns in [('ob', 'Fluviul Obi', ('Ob', 'Ertis', 'Irtysh', 'Ertix')), ('enisei', 'Fluviul Enisei', ('Yenisey', 'Verkhniy Yenisey', 'Malyy Yenisey')),
                        ('lena', 'Fluviul Lena', ('Lena',)), ('amur', 'Fluviul Amur', ('Amur', 'Heilong Jiang')),
                        ('huang-he', 'Fluviul Huang He', ('Huang',)), ('chang-jiang', 'Fluviul Chang Jiang', ('Chang Jiang', 'Yangtze', 'Jinsha', 'Tongtian')),
                        ('mekong', 'Fluviul Mekong', ('Mekong', 'Lancang')), ('gange', 'Fluviul Gange', ('Ganges',)),
                        ('brahmaputra', 'Fluviul Brahmaputra', ('Brahmaputra', 'Yarlung', 'Dihang')), ('indus', 'Fluviul Indus', ('Indus',)),
                        ('tigru', 'Fluviul Tigru', ('Tigris', 'Dicle')), ('eufrat', 'Fluviul Eufrat', ('Euphrates', 'Firat', 'Al Furat')),
                        ('amu-daria', 'Fluviul Amu-Daria', ('Amu  Darya',)), ('sir-daria', 'Fluviul Sîr-Daria', ('Syr Darya',))]:
        H.piesa(i + '-r', nume, rau(*ns, gros=0.3).intersection(asia))
    H.era('azi', [])
    H.scrie()


def harta_tara_as(nume, a3, lon, lat, extra=None, vecini=True):
    H = Harta(nume, lon, lat, (lat[0] + lat[1]) / 2, w=600, tol=0.03)
    H.piesa('tara', ASIA[a3][0], stat_as(a3))
    zona = box(lon[0], lat[0], lon[1], lat[1])
    if vecini:
        for b3 in ASIA:
            if b3 != a3 and stat_as(b3).intersects(zona):
                H.piesa(id_as(b3), ASIA[b3][0], stat_as(b3))
        for a, (i, n) in ASIA_TERIT.items():
            if ne(a).intersects(zona): H.piesa(i, n, ne(a))
    for i, n, geo in (extra(stat_as(a3)) if extra else []):
        H.piesa(i, n, geo)
    H.era('azi', [[i] for i in H.p])
    H.scrie()


def _reg(i, n, r):
    return (i, n, regiune(r))


def _riu(i, n, *r, gros=0.12):
    return (i, n, rau(*r, gros=gros))


def harta_india():
    harta_tara_as('india', 'IND', (66, 99), (5, 38.5), lambda t: [
        _reg('himalaya', 'Munții Himalaya', 'HIMALAYAS'), _reg('deccan', 'Podișul Deccan', 'DECCAN PLATEAU'), _reg('thar', 'Deșertul Thar', 'THAR DESERT'),
        _reg('gange-c', 'Câmpia Gangelui', 'GANGES PLAIN'), _reg('ghati-v', 'Ghații de Vest', 'WESTERN GHATS'), _reg('ghati-e', 'Ghații de Est', 'EASTERN GHATS'),
        _riu('gange', 'Fluviul Gange', 'Ganges'), _riu('brahmaputra', 'Fluviul Brahmaputra', 'Brahmaputra', 'Dihang'), _riu('indus', 'Fluviul Indus', 'Indus'),
        _riu('godavari', 'Râul Godavari', 'Godävari')])


def harta_china():
    harta_tara_as('china', 'CHN', (72, 136), (17, 54.5), lambda t: [
        _reg('himalaya', 'Munții Himalaya', 'HIMALAYAS'), _reg('tibet', 'Podișul Tibet', 'PLATEAU OF TIBET'), _reg('tian-shan', 'Munții Tian Shan', 'TIAN SHAN'),
        _reg('kunlun', 'Munții Kunlun', 'KUNLUN MOUNTAINS'), _reg('taklamakan', 'Deșertul Taklamakan', 'TAKLIMAKAN DESERT'), _reg('gobi', 'Deșertul Gobi', 'GOBI DESERT'),
        _reg('loess', 'Podișul de Loess', 'Loess Plateau'), _reg('campia-chineza', 'Marea Câmpie Chineză', 'NORTH CHINA PLAIN'),
        _reg('manciuria', 'Câmpia Manciuriei', 'MANCHURIAN PLAIN'), _reg('sichuan', 'Depresiunea Sichuan', 'SICHUAN BASIN'),
        _riu('huang-he', 'Fluviul Huang He', 'Huang'), _riu('chang-jiang', 'Fluviul Chang Jiang', 'Chang Jiang', 'Yangtze', 'Jinsha', 'Tongtian', gros=0.15)])


def harta_japonia():
    harta_tara_as('japonia', 'JPN', (122, 148), (24, 46), lambda t: [], vecini=True)


def harta_coreea():
    H = Harta('coreea', (123.5, 131.5), (33, 43.2), 38, w=600, tol=0.02)
    for a3 in ('PRK', 'KOR', 'CHN', 'RUS', 'JPN'):
        H.piesa({'PRK': 'coreea-de-nord', 'KOR': 'coreea-de-sud', 'CHN': 'china', 'RUS': 'federatia-rusa', 'JPN': 'japonia'}[a3], ASIA[a3][0], stat_as(a3))
    H.piesa('paektu', 'Vârful Paektu-san (2 744 m)', Point(128.08, 41.99).buffer(0.12))
    H.era('azi', [[i] for i in H.p])
    H.scrie()


def harta_turcia():
    harta_tara_as('turcia', 'TUR', (25, 46), (35, 43), lambda t: [
        _reg('anatolia', 'Podișul Anatoliei', 'ANATOLIA'), _reg('pontici', 'Munții Pontici', 'PONTIC MOUNTAINS'),
        ('van', 'Lacul Van', lac('Lake Van').buffer(0.1)), ('tuz', 'Lacul Tuz', lac('Lake Tuz').buffer(0.1)),
        ('ararat', 'Vulcanul Ararat (5 165 m)', Point(44.3, 39.7).buffer(0.2)),
        _riu('tigru', 'Fluviul Tigru', 'Tigris', 'Dicle'), _riu('eufrat', 'Fluviul Eufrat', 'Euphrates', 'Firat')])


if __name__ == '__main__':
    toate = {'1933': harta_1933_1939, 'regimuri': harta_regimuri, 'razboi': harta_razboi, 'rece': harta_razboiul_rece,
             'ue': harta_ue, 'africa': lambda: (harta_africa_politica(), harta_africa_fizica()),
             'egipt': harta_egipt, 'congo': harta_congo, 'sud': harta_africa_de_sud,
             'america': lambda: (harta_america_politica(), harta_america_fizica()), 'sua': harta_sua, 'brazilia': harta_brazilia,
             'australia': lambda: (harta_australia(), harta_australia_state()), 'oceania': harta_oceania, 'antarctica': harta_antarctica,
             'asia': lambda: (harta_asia_politica(), harta_asia_fizica()), 'india': harta_india, 'china': harta_china,
             'japonia': harta_japonia, 'coreea': harta_coreea, 'turcia': harta_turcia}
    for k in (sys.argv[1:] or toate):
        toate[k]()
