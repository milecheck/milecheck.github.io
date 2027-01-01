/* street-line.js: the street, block and cross streets for a phone that is not on a highway (Leah, 2026-12-31).
   Same wording as the app's Mile tab: "300 block of Harvard Ave E, between E Thomas St and E Harrison St".
   The app asks the phone's own geocoder. A browser has none, so this reads the street names already in MileCheck's map
   tiles (US Census TIGER) and works out the answer here. Coordinates are never sent: only tile numbers, each about a
   mile wide or more, the same request any map page makes. Block numbers come from the Census address-range files, which
   cover the areas in BLOCKS. Anything unknown is left out. Nothing is guessed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StreetLine = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var T = 'https://api.milecheckapp.com/basemap/t/';
  // Address-range files on the tile server today: [file, west, south, east, north].
  var BLOCKS = [['blocks-2611', -122.53, 47.15, -121.16, 47.78], ['or-blocks', -123.35, 44.94, -121.7, 45.79], ['fl-blocks', -81.66, 27.64, -80.86, 28.85]];

  // Vector tile reader: line layers and their text properties, nothing else.
  function decode(B) {
    var p = 0, out = {}, td = new TextDecoder();
    function vi() { var r = 0, s = 1, b; do { if (p >= B.length) throw Error('short tile'); b = B[p++]; r += (b & 127) * s; s *= 128; } while (b > 127); return r; }
    function skip(w) { if (w === 0) vi(); else if (w === 2) { var n = vi(); p += n; } else if (w === 5) p += 4; else if (w === 1) p += 8; else throw Error('bad tile'); }
    function str() { var n = vi(), s = td.decode(B.subarray(p, p + n)); p += n; return s; }
    function list() { var e = vi(), a = []; e += p; while (p < e) a.push(vi()); return a; }
    while (p < B.length) {
      var k = vi(); if (k >> 3 !== 3) { skip(k & 7); continue; }
      var end = vi(); end += p;
      var L = { keys: [], vals: [], f: [], extent: 4096, name: '' };
      while (p < end) {
        k = vi(); var t = k >> 3;
        if (t === 1) L.name = str(); else if (t === 3) L.keys.push(str()); else if (t === 5) L.extent = vi();
        else if (t === 4) { var ve = vi(), v = null; ve += p; while (p < ve) { k = vi(); if (k >> 3 === 1) v = str(); else skip(k & 7); } L.vals.push(v); }
        else if (t === 2) { var fe = vi(), F = { tags: [], g: [] }; fe += p; while (p < fe) { k = vi(); if (k >> 3 === 2) F.tags = list(); else if (k >> 3 === 4) F.g = list(); else skip(k & 7); } L.f.push(F); }
        else skip(k & 7);
      }
      out[L.name] = L;
    }
    return out;
  }
  function tileAt(lat, lon, z) { var n = Math.pow(2, z), r = lat * Math.PI / 180; return [(lon + 180) / 360 * n, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n]; }
  // One tile layer as lines in metres from the reader: [{p: {props}, pts: [[x, y], ...]}]
  function lines(layer, z, tx, ty, lat, lon) {
    if (!layer) return [];
    var c = tileAt(lat, lon, z), m = 40075016.7 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z), out = [];
    layer.f.forEach(function (F) {
      var props = {}, x = 0, y = 0, i = 0, cur = null;
      for (var q = 0; q < F.tags.length; q += 2) props[layer.keys[F.tags[q]]] = layer.vals[F.tags[q + 1]];
      while (i < F.g.length) {
        var cmd = F.g[i] & 7, n = F.g[i] >> 3; i++;
        if (cmd === 7) continue;
        for (; n > 0; n--) {
          var dx = F.g[i++], dy = F.g[i++];
          x += dx % 2 ? -(dx + 1) / 2 : dx / 2; y += dy % 2 ? -(dy + 1) / 2 : dy / 2;
          if (cmd === 1) { cur = []; out.push({ p: props, pts: cur }); }
          if (cur) cur.push([(tx + x / layer.extent - c[0]) * m, (c[1] - ty - y / layer.extent) * m]);
        }
      }
    });
    return out;
  }
  // Distance from the origin (the reader) to a segment, and the closest point on it.
  function near(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / L)) : 0, q = [a[0] + t * dx, a[1] + t * dy]; return { d: Math.hypot(q[0], q[1]), q: q, u: L ? [dx / Math.sqrt(L), dy / Math.sqrt(L)] : [1, 0] }; }
  function nearest(ls) { var best = null; ls.forEach(function (l) { for (var i = 1; i < l.pts.length; i++) { var n = near(l.pts[i - 1], l.pts[i]); if (!best || n.d < best.d) { n.l = l; best = n; } } }); return best; }
  // Where segment ab meets cd. An end that stops within 7 m of the other line counts (a T corner after tile rounding).
  function meet(a, b, c, d) {
    var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
    if (den) { var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, w = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den; if (t >= 0 && t <= 1 && w >= 0 && w <= 1) return [a[0] + t * rx, a[1] + t * ry]; }
    var hit = null;
    [[c, a, b], [d, a, b], [a, c, d], [b, c, d]].forEach(function (k) { if (hit) return; var o = k[0], n = near([k[1][0] - o[0], k[1][1] - o[1]], [k[2][0] - o[0], k[2][1] - o[1]]); if (n.d <= 7) hit = o; });
    return hit;
  }
  // "N Main St" and "S Main St" are one street changing its prefix, not a corner.
  function base(n) { return n.toLowerCase().replace(/^(n|s|e|w|ne|nw|se|sw) /, '').replace(/ (n|s|e|w|ne|nw|se|sw)$/, ''); }
  // Numbered state, US and interstate roads. A county highway or an "Old Highway 10" is a street here.
  var HIGHWAY = /^(?:(?:u\.?s\.?|state|interstate)[ -].*\d|i-? ?\d)/i;

  /* streets, highways, blocks: lines around the reader. o: {accuracy (m), post (m to the nearest recorded milepost)}
     Returns {street, block, cross: []} when the reader is clearly on a side street, or null to leave the mile marker answer alone. */
  function pick(streets, highways, blocks, o) {
    var acc = o.accuracy; if (!(acc >= 0) || acc > 65) return null;
    if (o.post != null && o.post <= 45 + acc) return null;
    var hw = nearest(highways); if (hw && hw.d <= Math.max(45, acc + 30)) return null;
    var any = nearest(streets), named = streets.filter(function (l) { return l.p.k === 'st' && l.p.n; }), on = nearest(named);
    if (!on || on.d > Math.max(30, acc + 15)) return null;
    if (any.l.p.k === 'ramp' && any.d < on.d) return null;
    var name = on.l.p.n; if (HIGHWAY.test(name)) return null;
    if (hw && hw.d < on.d) return null;
    var mine = named.filter(function (l) { return base(l.p.n) === base(name); });
    // Corners along this street, by distance ahead (+) or behind (-) of the closest point on it.
    var hits = [];
    function corners(l, label) {
      mine.forEach(function (m) { for (var i = 1; i < m.pts.length; i++) for (var j = 1; j < l.pts.length; j++) {
        var h = meet(m.pts[i - 1], m.pts[i], l.pts[j - 1], l.pts[j]); if (!h) continue;
        var vx = h[0] - on.q[0], vy = h[1] - on.q[1], s = vx * on.u[0] + vy * on.u[1], side = Math.abs(vx * on.u[1] - vy * on.u[0]);
        if (Math.abs(s) <= 400 && side <= 15 + Math.abs(s) * .5) hits.push({ s: s, n: label });
      } });
    }
    named.forEach(function (l) { if (base(l.p.n) !== base(name)) corners(l, l.p.n); });
    highways.forEach(function (l) { corners(l, ''); });
    hits.sort(function (a, b) { return Math.abs(a.s) - Math.abs(b.s); });
    var cross = [];
    if (hits.length && Math.abs(hits[0].s) <= 12) { var at = hits.filter(function (h) { return Math.abs(h.s) <= 12 && h.n; })[0]; if (at) cross = [at.n]; }
    else {
      // A highway corner has no street name in the tiles, so that side is left out rather than naming the corner past it.
      var up = hits.filter(function (h) { return h.s > 0; })[0], down = hits.filter(function (h) { return h.s < 0; })[0];
      [down, up].forEach(function (h) { if (h && h.n && cross.indexOf(h.n) < 0) cross.push(h.n); });
    }
    var b = nearest(blocks.filter(function (l) { return l.p.n === name; })), m = b && b.d <= on.d + 12 && /^(\d+)-(\d+)$/.exec(b.l.p.r || ''), block = null;
    if (m && +m[1] >= 100 && Math.floor(m[1] / 100) === Math.floor(m[2] / 100)) block = Math.floor(m[1] / 100) * 100;
    return { street: name, block: block, cross: cross };
  }
  function words(r) { return { road: (r.block ? r.block + ' block of ' : '') + r.street, cross: r.cross.length === 2 ? 'between ' + r.cross[0] + ' and ' + r.cross[1] : r.cross.length ? 'near ' + r.cross[0] : '' }; }

  function get(fetcher, file, z, x, y, left) {
    return fetcher(T + file + '/' + z + '/' + x + '/' + y + '.pbf', { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) {
      if (r.status === 204 || r.status === 404) return {};
      if (!r.ok) throw Error('tile ' + r.status);
      return r.arrayBuffer().then(function (b) { return b.byteLength ? decode(new Uint8Array(b)) : {}; });
    }).catch(function (e) { if (!left) throw e; return get(fetcher, file, z, x, y, left - 1); });
  }
  // Tiles that touch a box of `pad` metres around the reader: one in most places, up to four near a tile edge.
  function around(fetcher, file, layer, z, lat, lon, pad) {
    var c = tileAt(lat, lon, z), e = pad / (40075016.7 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z)), jobs = [];
    for (var x = Math.floor(c[0] - e); x <= Math.floor(c[0] + e); x++) for (var y = Math.floor(c[1] - e); y <= Math.floor(c[1] + e); y++) (function (x, y) {
      jobs.push(get(fetcher, file, z, x, y, 2).then(function (L) { return lines(L[layer], z, x, y, lat, lon); }));
    })(x, y);
    return Promise.all(jobs).then(function (a) { return [].concat.apply([], a); });
  }
  function lookup(fetcher, pos, postMetres) {
    var lat = pos.latitude, lon = pos.longitude, f = BLOCKS.filter(function (b) { return lon > b[1] && lon < b[3] && lat > b[2] && lat < b[4]; })[0];
    return Promise.all([
      around(fetcher, 'streets', 'local', 14, lat, lon, 250),
      around(fetcher, 'us-context', 'roads', 11, lat, lon, 400).then(function (l) { return l.filter(function (x) { return x.p.c !== 'sec'; }); }),
      f ? around(fetcher, f[0], 'blocks', 14, lat, lon, 60).catch(function () { return []; }) : []
    ]).then(function (a) { return pick(a[0], a[1], a[2], { accuracy: pos.accuracy, post: postMetres }); });
  }
  return { decode: decode, pick: pick, words: words, lookup: lookup };
});
