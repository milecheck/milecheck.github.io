#!/usr/bin/env python3
"""Town names for the ship or drive calculator: assets/towns/<letter>.txt, one "Name|ST|lon|lat" a line, bigger towns first
where we know the size. Source: US Census Bureau TIGERweb places (public domain), read 2027-01-01. Lower 48 and DC.
  python3 scripts/build-ship-towns.py raw.json   # raw.json = list of {BASENAME, STATE, INTPTLAT, INTPTLON}"""
import json, sys, os, collections
F = dict(zip("01 04 05 06 08 09 10 11 12 13 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56".split(),
  "AL AZ AR CA CO CT DE DC FL GA ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split()))
NAME = {('Boise City', 'ID'): 'Boise', ('Nashville-Davidson', 'TN'): 'Nashville', ('Louisville/Jefferson County', 'KY'): 'Louisville', ('Indianapolis city (balance)', 'IN'): 'Indianapolis', ('Nashville-Davidson metropolitan government (balance)', 'TN'): 'Nashville', ('Louisville/Jefferson County metro government (balance)', 'KY'): 'Louisville'}
pop = {(p[0], p[1]): p[4] for p in json.load(open('maptest/tiles/places-us.json'))}
out = collections.defaultdict(dict)
for r in json.load(open(sys.argv[1])):
    s = F.get(r['STATE'])
    if not s: continue
    n = NAME.get((r['BASENAME'], s), r['BASENAME'])
    k = n[0].lower() if n[0].isascii() and n[0].isalpha() else 'z'
    out[k].setdefault((n, s), (float(r['INTPTLON']), float(r['INTPTLAT'])))
os.makedirs('assets/towns', exist_ok=True)
for k, v in out.items():
    rows = sorted(v.items(), key=lambda t: (-pop.get(t[0], 0), t[0]))
    open(f'assets/towns/{k}.txt', 'w').write('\n'.join(f'{n}|{s}|{x:.2f}|{y:.2f}' for (n, s), (x, y) in rows) + '\n')
print({k: len(v) for k, v in sorted(out.items())})
