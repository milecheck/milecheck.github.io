#!/usr/bin/env python3
"""Rebuild assets/own-map-states.json from the STATES table in maptest/compare/index.html.
Base, water and mile-marker sources only. Run from the repo root after the compare page changes."""
import re, json
s = open('maptest/compare/index.html').read()
CANADA = ('bc', 'ab', 'sk', 'mb', 'on', 'qc', 'nb', 'ns', 'pe', 'nl')
out = {}
for m in re.finditer(r"\n ([a-z]{2}):\{n:'([^']+)',code:'(\w+)',c:\[([^\]]+)\],z:(\d+),t:\{([^}]*)\}(.*?)attr:'([^']*)'", s):
    k = m.group(1)
    t = {}
    for a, b in re.findall(r"(\w):((?:CA\+)?'[^']+')", m.group(6)):
        t[a] = 'https://api.milecheckapp.com/basemap/' + b[4:-1] if b.startswith('CA+') else b[1:-1]
    if not t.get('b') or k in CANADA:
        continue
    out[k] = {'n': m.group(2), 'code': m.group(3), 'c': [float(x) for x in m.group(4).split(',')], 'z': int(m.group(5)),
              'b': t['b'], 'w': t.get('w'), 'm': t.get('m'), 'attr': m.group(8)}
json.dump({'note': 'Snapshot of the STATES table in /maptest/compare/index.html (base, water, mile markers only). Relative paths are under /maptest/tiles/. Refresh with scripts/refresh-own-map-states.py when compare changes.', 'states': out},
          open('assets/own-map-states.json', 'w'), indent=0, separators=(',', ':'))
print(len(out), 'states')
