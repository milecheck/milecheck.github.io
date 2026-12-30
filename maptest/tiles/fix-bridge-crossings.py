#!/usr/bin/env python3
"""Geometry patches for road lines (Census TIGER) that zig-zag or cross on bridges and highways.

Found 2026-12-26 on the SR 520 floating bridge (Lake Washington). TIGER draws SR 520 as two
one-way lines. About mile 3, at the pontoon transition, one line jogs 45 m out and back over 3 vertices
and the two carriageways swap sides there. The map road layer and the nav route graph both drew it.

Two patches, both on state / US / interstate lines and on lines named like a bridge:
  1. JOG: two sharp turns in opposite directions within 150 m, with the road heading unchanged
     afterwards (an out-and-back kink). The two kink vertices are dropped. Switchbacks are left alone
     because their heading reverses.
  2. CROSS: two lines with the same ref that cross at a shallow angle (paired carriageways that swap
     sides). The tails are swapped at the crossing so the pair no longer crosses.
  3. LENS: two same-named bridge lines (Floating Brg, Causeway ...) are drawn with a centerline between them
     and each carriageway placed 10 m to its own side, so they run parallel instead of drifting 80 m apart.
     Only interior vertices beside the pair move. The same move is applied to the state / US line that
     covers the same bridge.
Intersections are never moved: only the interior kink vertices are dropped.

Usage
  fix-bridge-crossings.py scan  roads.geojsonl [more.geojsonl ...] [--json out.json]
  fix-bridge-crossings.py fix   roads.geojsonl out.geojsonl            (build step before tippecanoe for base*.pmtiles)
  fix-bridge-crossings.py graph graph.json out.json roads.geojsonl     (nav routing graph, edge point lists; roads file finds the bridge pairs)
Input is GeoJSONSeq with properties c (interstate|us|state|minor), ref, n (name), as written by
tools/own-map/build-state.sh. Needs shapely for scan and fix.
"""
import sys, json, math
from collections import Counter

MAJOR = {'interstate', 'us', 'state'}
BRIDGE_WORDS = ('brg', 'bridge', 'causeway', 'viaduct', 'tunnel', 'floating', 'trestle', 'overseas')
TURN_A, TURN_B = 55.0, 40.0      # degrees, sharp turn at the first and second kink vertex
MAX_LEG, MAX_DEV, MIN_DEV = 150.0, 120.0, 12.0   # meters
LAND_MIN_DEV = 35.0              # on a road not named like a bridge, only jogs this large are patched (smaller ones are real bends)
KEEP_HEADING = 60.0              # heading after the kink within this many degrees of the heading before it
CROSS_MAX_ANGLE = 25.0           # degrees between two lines at their crossing


def xy(c, lat0):
    kx, ky = 111320.0 * math.cos(math.radians(lat0)), 110540.0
    return [(p[0] * kx, p[1] * ky) for p in c]


def heading(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))


def turn(h1, h2):
    return (h2 - h1 + 180) % 360 - 180


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def seg_dev(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = dx * dx + dy * dy
    if L == 0:
        return dist(p, a)
    t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L))
    return dist(p, (a[0] + t * dx, a[1] + t * dy))


def find_jogs(c):
    """Return [(i, deviation_m)] where c[i], c[i+1] are the two kink vertices. c is lon/lat."""
    if len(c) < 5:
        return []
    m = xy(c, c[len(c) // 2][1])
    out = []
    i = 1
    while i < len(m) - 2:
        a, b, cc, d = m[i - 1], m[i], m[i + 1], m[i + 2]
        if dist(b, cc) <= MAX_LEG and dist(a, b) <= MAX_LEG * 3 and dist(cc, d) <= MAX_LEG * 3:
            h0, h1, h2 = heading(a, b), heading(b, cc), heading(cc, d)
            t1, t2 = turn(h0, h1), turn(h1, h2)
            if abs(t1) >= TURN_A and abs(t2) >= TURN_B and t1 * t2 < 0 and abs(turn(h0, h2)) <= KEEP_HEADING:
                dev = max(seg_dev(b, a, d), seg_dev(cc, a, d))
                if MIN_DEV <= dev <= MAX_DEV:
                    out.append((i, dev))
                    i += 2
                    continue
        i += 1
    return out


def remove_jogs(c, bridge=False):
    jogs = [(i, d) for i, d in find_jogs(c) if bridge or d >= LAND_MIN_DEV]
    if not jogs:
        return c, []
    drop = set()
    for i, _ in jogs:
        drop.update((i, i + 1))
    return [p for k, p in enumerate(c) if k not in drop], jogs


def is_bridge(p):
    n = (p.get('n') or '').lower()
    return any(w in n for w in BRIDGE_WORDS)


def is_target(p):
    return p.get('c') in MAJOR or is_bridge(p)


def lines_of(f):
    g = f['geometry']
    return g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]


def local_dir(line, pt):
    d = line.project(pt)
    a, b = line.interpolate(max(0, d - 1e-4)), line.interpolate(min(line.length, d + 1e-4))
    return math.atan2(b.y - a.y, (b.x - a.x) * math.cos(math.radians(pt.y)))


def crossing_angle(l1, l2, pt):
    d = abs(math.degrees(local_dir(l1, pt) - local_dir(l2, pt))) % 180
    return min(d, 180 - d)


def cross_pairs(feats):
    """Paired lines with the same ref that cross at a shallow angle: (fi, li, fj, lj, (lon, lat), angle)."""
    from shapely.geometry import LineString
    from shapely.strtree import STRtree
    items = []
    for fi, f in enumerate(feats):
        p = f['properties']
        if p.get('c') not in MAJOR or not p.get('ref'):
            continue
        for li, c in enumerate(lines_of(f)):
            if len(c) >= 3:
                items.append((fi, li, p['ref'], LineString(c)))
    tree = STRtree([it[3] for it in items])
    res = []
    for a, it in enumerate(items):
        for b in tree.query(it[3]):
            if b <= a or items[b][2] != it[2]:
                continue
            o = items[b]
            if not it[3].crosses(o[3]):
                continue
            x = it[3].intersection(o[3])
            pts = [x] if x.geom_type == 'Point' else list(getattr(x, 'geoms', []))
            for pt in pts:
                if pt.geom_type == 'Point':
                    ang = crossing_angle(it[3], o[3], pt)
                    if ang <= CROSS_MAX_ANGLE:
                        res.append((it[0], it[1], o[0], o[1], (pt.x, pt.y), ang))
    return res


def swap_tails(ca, cb, pt):
    from shapely.geometry import LineString, Point
    la, lb = LineString(ca), LineString(cb)
    da, db = la.project(Point(pt)), lb.project(Point(pt))

    def split(c, l, d):
        head, tail = [], []
        for k in range(len(c)):
            (head if l.project(Point(c[k])) <= d else tail).append(c[k])
        return head, tail
    ha, ta = split(ca, la, da)
    hb, tb = split(cb, lb, db)
    return ha + [list(pt)] + tb, hb + [list(pt)] + ta


# ---- paired bridge carriageways: clamp both lines to a fixed offset from their shared centerline ----
HALF_GAP = 10.0      # meters from the centerline to each carriageway after the patch
LENS_MIN = 40.0      # scan reports a pair when the two lines drift this far apart (meters)


def _resample(m, n=60):
    d = [0.0]
    for a, b in zip(m, m[1:]):
        d.append(d[-1] + dist(a, b))
    L = d[-1]
    out, j = [], 0
    for k in range(n + 1):
        t = L * k / n
        while j < len(d) - 2 and d[j + 1] < t:
            j += 1
        u = (t - d[j]) / ((d[j + 1] - d[j]) or 1)
        out.append((m[j][0] + u * (m[j + 1][0] - m[j][0]), m[j][1] + u * (m[j + 1][1] - m[j][1])))
    return out


def bridge_pairs(feats):
    """Centerlines of bridge-named carriageway pairs: [{'lat0', 'C': [(x, y) meters], 'sep': max gap m, 'name'}]."""
    byname = {}
    for f in feats:
        p = f['properties']
        if is_bridge(p) and p.get('n'):
            for c in lines_of(f):
                if len(c) >= 3:
                    byname.setdefault(p['n'], []).append(c)
    out = []
    for name, cs in byname.items():
        if len(cs) < 2:
            continue
        cs = sorted(cs, key=len, reverse=True)[:2]
        lat0 = cs[0][len(cs[0]) // 2][1]
        a, b = xy(cs[0], lat0), xy(cs[1], lat0)
        if dist(a[0], b[0]) + dist(a[-1], b[-1]) > dist(a[0], b[-1]) + dist(a[-1], b[0]):
            b = b[::-1]
        if max(dist(a[0], b[0]), dist(a[-1], b[-1])) > 150:
            continue
        ra, rb = _resample(a), _resample(b)
        C = [((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) for p, q in zip(ra, rb)]
        seps = [dist(p, q) for p, q in zip(ra, rb)][3:-3]
        # a lens: the lines are together somewhere (under 30 m) and drift far apart elsewhere.
        # Two bridges that stand apart the whole way (Tacoma Narrows) are real and are left alone.
        lens = min(seps) < 30 and max(seps) >= LENS_MIN
        out.append({'lat0': lat0, 'C': C, 'sep': max(seps), 'lens': lens, 'name': name})
    return out


def _project(C, p):
    best = None
    acc = 0.0
    total = sum(dist(C[i], C[i + 1]) for i in range(len(C) - 1))
    for i in range(len(C) - 1):
        a, b = C[i], C[i + 1]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L2 = dx * dx + dy * dy or 1e-9
        t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2))
        q = (a[0] + t * dx, a[1] + t * dy)
        d = dist(p, q)
        if best is None or d < best[0]:
            L = math.sqrt(L2)
            n = (-dy / L, dx / L)
            best = (d, q, n, (acc + t * L) / total, (p[0] - q[0]) * n[0] + (p[1] - q[1]) * n[1])
        acc += math.sqrt(L2)
    return best


def clamp_to_pairs(c, pairs):
    """Move interior vertices of c that lie beside a bridge pair to HALF_GAP from its centerline, on their own side."""
    if len(c) < 3 or not pairs:
        return c, 0
    out, moved = [list(p) for p in c], 0
    for pr in pairs:
        m = xy(c, pr['lat0'])
        kx, ky = 111320.0 * math.cos(math.radians(pr['lat0'])), 110540.0
        hit = []
        for k in range(1, len(m) - 1):
            d, q, n, fr, s = _project(pr['C'], m[k])
            if 0.02 < fr < 0.98 and d < 150:
                hit.append((k, q, n, s))
        if len(hit) < 2:
            continue
        ss = sorted(h[3] for h in hit)
        side = 1 if ss[len(ss) // 2] >= 0 else -1
        for k, q, n, s in hit:
            out[k] = [(q[0] + n[0] * side * HALF_GAP) / kx, (q[1] + n[1] * side * HALF_GAP) / ky]
            moved += 1
    return out, moved


def read(path):
    return [json.loads(l) for l in open(path) if l.strip()]


def cmd_scan(paths, jpath):
    rows = []
    for path in paths:
        feats = read(path)
        for f in feats:
            p = f['properties']
            if not is_target(p):
                continue
            for c in lines_of(f):
                for i, dev in find_jogs(c):
                    rows.append({'file': path, 'kind': 'jog', 'name': p.get('n'), 'ref': p.get('ref'), 'lon': c[i][0], 'lat': c[i][1], 'm': round(dev), 'fixed': is_bridge(p) or dev >= LAND_MIN_DEV})
        for pr in bridge_pairs(feats):
            if pr['lens']:
                lon = pr['C'][len(pr['C']) // 2][0] / (111320.0 * math.cos(math.radians(pr['lat0'])))
                rows.append({'file': path, 'kind': 'lens', 'name': pr['name'], 'ref': '', 'lon': lon, 'lat': pr['C'][len(pr['C']) // 2][1] / 110540.0, 'm': round(pr['sep']), 'fixed': True})
        for fi, li, fj, lj, pt, ang in cross_pairs(feats):
            p = feats[fi]['properties']
            rows.append({'file': path, 'kind': 'cross', 'name': p.get('n'), 'ref': p.get('ref'), 'lon': pt[0], 'lat': pt[1], 'm': round(ang, 1)})
    if jpath:
        json.dump(rows, open(jpath, 'w'))
    print(dict(Counter(r['kind'] for r in rows)))
    for r in sorted(rows, key=lambda r: -r['m'] if r['kind'] in ('jog', 'lens') else r['m'])[:40]:
        print(r)


def cmd_fix(src, dst):
    feats = read(src)
    nj = nc = 0
    for fi, li, fj, lj, pt, ang in cross_pairs(feats):
        ca, cb = lines_of(feats[fi])[li], lines_of(feats[fj])[lj]
        na, nb = swap_tails(ca, cb, pt)
        if len(na) >= 2 and len(nb) >= 2:
            ca[:] = na
            cb[:] = nb
            nc += 1
    pairs = [p for p in bridge_pairs(feats) if p['lens']]
    nl = 0
    for f in feats:
        if is_target(f['properties']):
            g = f['geometry']
            new = []
            for c in lines_of(f):
                c2, jogs = remove_jogs(c, is_bridge(f['properties']))
                nj += len(jogs)
                c2, mv = clamp_to_pairs(c2, pairs)
                nl += mv
                new.append(c2)
            f['geometry'] = {'type': g['type'], 'coordinates': new if g['type'] == 'MultiLineString' else new[0]}
    with open(dst, 'w') as o:
        for f in feats:
            o.write(json.dumps(f, separators=(',', ':')) + '\n')
    print('jogs removed', nj, 'crossings untangled', nc, 'bridge vertices squared up', nl, 'pairs', len(pairs))


def cmd_graph(src, dst, roads):
    pairs = [p for p in bridge_pairs(read(roads)) if p['lens']]
    g = json.load(open(src))
    n = 0
    ename = {e[5]: g['s'][e[4]] for e in g['e']}
    for pi, flat in enumerate(g['p']):
        c = [[flat[i], flat[i + 1]] for i in range(0, len(flat), 2)]
        c2, jogs = remove_jogs(c, is_bridge({'n': ename.get(pi, '')}))
        c2, mv = clamp_to_pairs(c2, pairs)
        jogs = jogs + [0] * mv
        if jogs:
            g['p'][pi] = [round(v, 5) for p in c2 for v in p]
            n += len(jogs)
    json.dump(g, open(dst, 'w'), separators=(',', ':'))
    print('graph edge jogs removed', n)


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a:
        print(__doc__)
        sys.exit(1)
    if a[0] == 'scan':
        j = None
        if '--json' in a:
            k = a.index('--json')
            j = a[k + 1]
            a = a[:k] + a[k + 2:]
        cmd_scan(a[1:], j)
    elif a[0] == 'fix':
        cmd_fix(a[1], a[2])
    elif a[0] == 'graph':
        cmd_graph(a[1], a[2], a[3])
    else:
        print(__doc__)
