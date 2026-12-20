#!/usr/bin/env python3
"""Transformă piese BodyParts3D (OBJ) într-un singur fișier GLB pentru un model 3D de organ.

Folosire:
  python3 tools/obj2glb.py tools/organe3d/ochi.json <folder-cu-FJ*.obj> [--out invata-altfel/modele3d/ochi.glb]

Specificația (JSON): {"scala": 0.1, "piese": [{"id": "cornee", "fisiere": ["FJ1289", "FJ1340"], "fete": 1500}, ...]}
 - id: numele piesei în model (îl folosește laboratorul)
 - fisiere: elementele BodyParts3D (FJxxxx; pentru stânga/dreapta se pun ambele)
 - fete: câte fețe rămân după simplificare (implicit 2000)
 "centreaza_pe": ["id", ...] (opțional): modelul se centrează doar pe aceste piese (ex. globul ocular, fără nervul optic)
Fără "fisiere", piesa poate fi schematică: "elipsoizi": [[cx, cy, cz, rx, ry, rz], ...] (mm, coordonatele BodyParts3D).
Fiecare piesă devine un nod cu numele ei. Normalele nu se salvează (se calculează în pagină), ca fișierul să fie mic.
Modelul se centrează în origine; scala înmulțește coordonatele (BodyParts3D e în milimetri).
Date: BodyParts3D, © The Database Center for Life Science, CC BY 4.0 (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)
"""
import argparse, json, sys, pathlib
import numpy as np, trimesh, fast_simplification

ap = argparse.ArgumentParser()
ap.add_argument('spec'); ap.add_argument('folder'); ap.add_argument('--out')
a = ap.parse_args()
spec = json.load(open(a.spec))
folder = pathlib.Path(a.folder)
scala = spec.get('scala', 0.1)
piese = []
for p in spec['piese']:
    ms = []
    for e in p.get('elipsoizi', []):   # piesă schematică: elipsoizi [centru x, y, z, raze x, y, z] în coordonatele BodyParts3D (mm)
        sf = trimesh.creation.icosphere(subdivisions=3)
        sf.vertices = sf.vertices * np.array(e[3:6]) + np.array(e[0:3])
        ms.append(sf)
    for f in p.get('fisiere', []):
        m = trimesh.load(folder / f'{f}.obj', force='mesh', process=False)
        ms.append(m)
    for m in ms:   # fișierele „oglindite” (stânga) pot avea fețele întoarse: le îndreptăm spre exterior
        if m.is_watertight and m.volume < 0:
            m.invert()
    m = trimesh.util.concatenate(ms)
    m.merge_vertices()
    piese.append((p, m))
alll = np.vstack([m.vertices for p, m in piese if not spec.get('centreaza_pe') or p['id'] in spec['centreaza_pe']])
centru = spec.get('centru') or ((alll.min(0) + alll.max(0)) / 2).tolist()
# BodyParts3D: x = stânga/dreapta, y = înapoi/înainte, z = sus/jos; three.js: y = sus, z = spre privitor
R = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)
scene = trimesh.Scene()
tot = 0
for p, m in piese:
    v = (m.vertices - centru) * scala
    f = m.faces
    n = p.get('fete', 2000)
    if len(f) > n:
        v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=1 - n / len(f))
    v = (np.asarray(v) @ R.T).astype(np.float32)
    mm = trimesh.Trimesh(v, f, process=False)
    mm.merge_vertices()
    scene.add_geometry(mm, node_name=p['id'], geom_name=p['id'])
    tot += len(mm.faces)
out = pathlib.Path(a.out or ('invata-altfel/modele3d/' + pathlib.Path(a.spec).stem + '.glb'))
out.parent.mkdir(parents=True, exist_ok=True)
out.write_bytes(scene.export(file_type='glb'))
print(f'{out}: {out.stat().st_size/1024:.0f} KB, {tot} fețe, {len(piese)} piese')
