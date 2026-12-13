#!/usr/bin/env python3
"""Aduce rezultatele de aseară de la football-data.org și scrie date.json.
Cheia vine din variabila FOOTBALL_DATA_TOKEN (GitHub Secrets), nu se pune în repo."""
import json, os, time, urllib.request
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
RO = ZoneInfo('Europe/Bucharest')


def api(path, token):
    time.sleep(7)  # planul gratuit: cel mult 10 cereri pe minut
    req = urllib.request.Request('https://api.football-data.org/v4' + path, headers={'X-Auth-Token': token})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def local(m):
    return datetime.fromisoformat(m['utcDate'].replace('Z', '+00:00')).astimezone(RO)


def nume(t):
    return t.get('shortName') or t.get('name') or '?'


def meci(m):
    s = (m.get('score') or {}).get('fullTime') or {}
    return {'liga': m['competition']['code'], 'data': local(m).isoformat(timespec='minutes'),
            'gazde': nume(m['homeTeam']), 'oaspeti': nume(m['awayTeam']),
            'gazde_full': m['homeTeam'].get('name') or '', 'oaspeti_full': m['awayTeam'].get('name') or '',
            'sg': s.get('home'), 'so': s.get('away'), 'stare': m['status']}


def build(token, now, get=api):
    cfg = json.loads((HERE / 'echipe.json').read_text())
    codes = list(cfg['competitii'])
    ieri = now.date() - timedelta(days=1)
    raw = get(f"/matches?competitions={','.join(codes)}&dateFrom={ieri - timedelta(days=1)}&dateTo={now.date() + timedelta(days=1)}", token)
    # „aseară” = ziua de ieri; un meci început după miezul nopții ține tot de seara de ieri
    meciuri = [meci(m) for m in raw['matches'] if (local(m) - timedelta(hours=6)).date() == ieri]
    clasamente, urmatoare = {}, []
    for code in codes:
        if code != 'CL':
            st = get(f'/competitions/{code}/standings', token)
            total = next(s for s in st['standings'] if s['type'] == 'TOTAL')
            clasamente[code] = [{'loc': r['position'], 'echipa': nume(r['team']), 'full': r['team'].get('name') or '',
                                 'meciuri': r['playedGames'], 'puncte': r['points']} for r in total['table']]
        nxt = get(f'/competitions/{code}/matches?dateFrom={now.date()}&dateTo={now.date() + timedelta(days=45)}', token)
        urmatoare += [meci(m) for m in nxt['matches'] if m['status'] in ('SCHEDULED', 'TIMED') and local(m) > now]
    urmatoare.sort(key=lambda m: m['data'])
    return {'proba': False, 'actualizat': now.isoformat(timespec='minutes'), 'ziua': ieri.isoformat(),
            'meciuri': meciuri, 'clasamente': clasamente, 'urmatoare': urmatoare}


if __name__ == '__main__':
    token = os.environ.get('FOOTBALL_DATA_TOKEN')
    if not token:
        print('Nu există încă FOOTBALL_DATA_TOKEN; rămân datele actuale.')
    else:
        d = build(token, datetime.now(RO))
        (HERE / 'date.json').write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
        print(len(d['meciuri']), 'meciuri pentru', d['ziua'])
