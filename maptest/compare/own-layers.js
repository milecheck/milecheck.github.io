/* Own-map compare pages: extra layers from public MileCheck data (Leah 12/18: "every layer in the app").
   window.MCOwnLayers.add(map, 'WA'|'OR'|'FL'). The toggles live in #ownlayers and drive every map added. */
(function () {
  var API = 'https://api.milecheckapp.com', W = 'https://milepost-proxy.leahgerber93.workers.dev';
  var maps = [], state = null, on = {}, built = false, cache = {};
  // key, label, default, color
  var L = [
    ['closed', 'Closures', 1, '#dc2626'], ['crash', 'Crashes', 1, '#b91c1c'], ['work', 'Work zones', 1, '#f59e0b'],
    ['hazard', 'Hazards', 1, '#f97316'], ['wx', 'Road weather', 0, '#0ea5e9'], ['draw', 'Drawbridges (Seattle)', 1, '#7c3aed'],
    ['low', 'Low bridges', 0, '#d32f2f'], ['wt', 'Weight-posted bridges', 0, '#ef6c00'], ['park', 'Truck parking', 0, '#2563eb'],
    ['stop', 'Truck stops', 0, '#0f766e'], ['weigh', 'Weigh stations', 0, '#6d28d9'], ['ramp', 'Runaway truck ramps', 0, '#a16207'], ['rest', 'Rest areas', 0, '#15803d']
  ];
  var COL = {}; L.forEach(function (l) { COL[l[0]] = l[3]; on[l[0]] = !!l[2]; });
  var BR = [['fremont', 'Fremont Bridge', 47.6476, -122.3499], ['ballard', 'Ballard Bridge', 47.6596, -122.3765], ['montlake', 'Montlake Bridge', 47.6473, -122.3045], ['south-park', 'South Park Bridge', 47.529, -122.314], ['first-ave-s', '1st Ave S Bridge', 47.542, -122.3343]];
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var cut = function (s, n) { s = String(s || ''); if (s.length <= n) return s; var c = s.slice(0, n), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf(' ')); return (i > n * 0.5 ? c.slice(0, i) : c).replace(/[ ,;:]+$/, '') + '…'; };
  var clean = function (t) { return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
  var getJ = function (u) { return cache[u] || (cache[u] = fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }).catch(function (e) { console.warn('own-layers', e.message); return null; })); };
  var pt = function (lon, lat, p) { return { type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [lon, lat] } }; };
  var ok = function (a, b) { return isFinite(a) && isFinite(b) && (a || b); };
  var ftin = function (i) { return Math.floor(i / 12) + ' ft ' + Math.round(i % 12) + ' in'; };

  function incidents(d, st) {
    var out = [];
    ((d && d['incident-reports']) || []).forEach(function (r) {
      var t = r['event-type-id'], loc = r.location || {}, sl = loc['start-location'] || {};
      var la = +sl['start-lat'], lo = +sl['start-long']; if (!ok(la, lo)) return;
      var txt = clean(r.headline || r.description || r['impact-desc']);
      var closed = (t === 'CL') || (/\b(closed|closure)\b/i.test(txt) && !/\b(ramp|exit|rest area|shoulder|lane)\b/i.test(txt));
      var cat = t === 'AC' || /\b(crash|collision|wreck|overturned)\b/i.test(txt) ? 'crash' : closed ? 'closed' : t === 'RW' ? 'work' : 'hazard';
      var rt = (loc['route-id'] || '').trim(), mp = parseFloat(sl['start-mile-marker']);
      out.push(pt(lo, la, { cat: cat, t: (cat === 'crash' ? 'Crash' : cat === 'closed' ? 'Closure' : cat === 'work' ? 'Work zone' : t === 'WE' ? 'Weather' : 'Hazard') + (rt ? ' · ' + rt : ''), d: (mp > 0 ? 'Mile ' + mp + '. ' : '') + cut(txt, 420) }));
    });
    return out;
  }
  function conditions(d) {
    var out = [];
    ((d && d['road-weather-reports']) || []).forEach(function (r) {
      var loc = r.location || {}, sl = loc['start-location'] || {};
      var la = +(r.latitude || sl['start-lat']), lo = +(r.longitude || sl['start-long']), c = clean(r['road-surface-condition']);
      if (!ok(la, lo) || !c || /^(bare|dry|normal|no report)/i.test(c)) return;
      out.push(pt(lo, la, { t: 'Road weather' + (r['route-id'] ? ' · ' + r['route-id'] : ''), d: clean(r['location-name'] || loc['location-name']).slice(0, 120) + ' ' + cut(c, 420) }));
    });
    return out;
  }
  function loadSet(st) {
    var S = st.toUpperCase(), R = '/data/restrictions/';
    return Promise.all([
      getJ(API + '/incidents?state=' + S), getJ(API + '/conditions?state=' + S),
      getJ(R + 'bridges/' + S + '.geojson'), getJ(R + 'parking/' + S + '.geojson'), getJ(R + 'stops/' + S + '.geojson'),
      getJ(R + 'weigh/' + S + '.geojson'), getJ(R + 'ramps/' + S + '.geojson'), getJ(R + 'rest/' + S + '.geojson'),
      S === 'WA' ? getJ(W + '/bridge-status') : Promise.resolve(null),
      S === 'WA' ? Promise.resolve(null) : getJ('/maptest/compare/drawbridges-static.json')
    ]).then(function (a) {
      var inc = incidents(a[0]), g = { closed: [], crash: [], work: [], hazard: [] };
      inc.forEach(function (f) { g[f.properties.cat].push(f); });
      var low = [], wt = [];
      ((a[2] && a[2].features) || []).forEach(function (f) {
        var p = f.properties, k = p.k || '', c = f.geometry.coordinates;
        var base = { n: p.on || '', x: p.x || '' };
        if (k.indexOf('L') >= 0) { var u = p.u, o = p.o; low.push(pt(c[0], c[1], { t: 'Low bridge', d: (p.on || '') + ' over ' + (p.x || '') + '. ' + (u ? ftin(u) + ' under the bridge. ' : '') + (o ? ftin(o) + ' on the deck. ' : '') + 'FHWA bridge inventory; use the sign.' })); }
        if (k.indexOf('W') >= 0 || k.indexOf('C') >= 0 || k.indexOf('R') >= 0) wt.push(pt(c[0], c[1], { t: k.indexOf('C') >= 0 ? 'Closed bridge' : 'Weight-posted bridge', d: (p.on || '') + ' over ' + (p.x || '') + '. Use the tons on the sign.' }));
      });
      var osm = function (j, t) { return ((j && j.features) || []).map(function (f) { var p = f.properties || {}; return pt(f.geometry.coordinates[0], f.geometry.coordinates[1], { t: t, d: (p.n || '') + (p.n ? '. ' : '') + 'OpenStreetMap' }); }); };
      var draw = [];
      if (S === 'WA') { var up = (a[8] && a[8].raised) || []; BR.forEach(function (b) { var u = up.indexOf('WA-bridge-' + b[0]) >= 0; draw.push(pt(b[3], b[2], { t: b[1], d: u ? 'Raised right now' : 'Down, open to traffic', up: u ? 1 : 0 })); }); }
      // OR and FL: bridges from the Coast Guard operating rules (33 CFR 117). No live raised or down feed is wired for these states.
      if (S !== 'WA') ((a[9] && a[9].bridges) || []).forEach(function (b) { if (b.s !== S) return; draw.push(pt(b.lon, b.lat, { t: b.n, d: 'Raised or down status is not available for this bridge. ' + (b.w ? b.w + '. ' : '') + cut(b.r, 420) + ' Source: ' + (b.c || '33 CFR 117') + ', US Coast Guard. Check the current notice before you go.', up: -1 })); });
      return { closed: g.closed, crash: g.crash, work: g.work, hazard: g.hazard, wx: conditions(a[1]), draw: draw, low: low, wt: wt,
        park: osm(a[3], 'Truck parking'), stop: osm(a[4], 'Truck stop'), weigh: osm(a[5], 'Weigh station'), ramp: osm(a[6], 'Runaway truck ramp'), rest: osm(a[7], 'Rest area') };
    });
  }
  function addTo(m, data) {
    var ids = [];
    L.forEach(function (l) {
      var k = l[0], sid = 'own-' + k;
      if (!m.getSource(sid)) m.addSource(sid, { type: 'geojson', data: { type: 'FeatureCollection', features: data[k] || [] } });
      if (m.getLayer(sid)) return;
      m.addLayer({ id: sid, type: 'circle', source: sid, minzoom: k === 'rest' || k === 'park' || k === 'stop' || k === 'low' || k === 'wt' ? 8 : 0,
        layout: { visibility: on[k] ? 'visible' : 'none' },
        paint: { 'circle-radius': k === 'draw' ? 9 : ['interpolate', ['linear'], ['zoom'], 6, 4, 12, 7, 16, 9], 'circle-color': k === 'draw' ? ['case', ['==', ['get', 'up'], 1], '#dc2626', ['==', ['get', 'up'], -1], '#8b7fb0', '#7c3aed'] : COL[k], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      ids.push(sid);
    });
    if (!m.getLayer('own-draw-l')) m.addLayer({ id: 'own-draw-l', type: 'symbol', source: 'own-draw', minzoom: 10, layout: { 'text-field': ['get', 't'], 'text-font': ['bold'], 'text-size': 12, 'text-offset': [0, 1.3], visibility: on.draw ? 'visible' : 'none' }, paint: { 'text-color': '#4c1d95', 'text-halo-color': '#fff', 'text-halo-width': 2.4 } });
    if (!m._ownClick) {
      m._ownClick = 1;
      var all = L.map(function (l) { return 'own-' + l[0]; });
      m.on('click', function (e) {
        var q = all.filter(function (x) { return m.getLayer(x); });
        var p = e.point, fs = m.queryRenderedFeatures([[p.x - 8, p.y - 8], [p.x + 8, p.y + 8]], { layers: q });
        if (!fs.length) return; var pr = fs[0].properties;
        var cc = m.getPaintProperty(fs[0].layer.id, 'circle-color'); new maplibregl.Popup({ maxWidth: '280px', focusAfterOpen: false }).setLngLat(e.lngLat).setHTML(window.MCPop ? MCPop.fromTD(pr.t, pr.d, typeof cc === 'string' ? cc : '#d32f2f') : '<b>' + esc(pr.t) + '</b><br>' + esc(pr.d)).addTo(m);
      });
    }
  }
  function applyVis() {
    maps.forEach(function (m) { L.forEach(function (l) { var id = 'own-' + l[0], v = on[l[0]] ? 'visible' : 'none'; if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', v); if (l[0] === 'draw' && m.getLayer('own-draw-l')) m.setLayoutProperty('own-draw-l', 'visibility', v); }); });
  }
  function panel() {
    var box = document.getElementById('ownlayers'); if (!box) return;
    box.querySelectorAll('label').forEach(function (n) { n.remove(); });
    L.forEach(function (l) {
            var lb = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = on[l[0]]; cb.dataset.own = l[0];
      var sw = document.createElement('span'); sw.style.cssText = 'width:10px;height:10px;border-radius:50%;background:' + l[3] + ';display:inline-block';
      lb.appendChild(cb); lb.appendChild(sw); lb.appendChild(document.createTextNode(' ' + (l[0] === 'draw' && state !== 'WA' ? 'Drawbridges (schedule only)' : l[1]))); box.appendChild(lb);
    });
    box.onchange = function (e) { var k = e.target.dataset && e.target.dataset.own; if (!k) return; on[k] = e.target.checked; applyVis(); };
  }
  window.MCOwnLayers = {
    add: function (m, st) {
      if (state !== st) { state = st; maps = []; cache = {}; }
      maps.push(m); panel();
      return loadSet(st).then(function (d) { if (state !== st) return; var go = function () { try { addTo(m, d); } catch (e) { console.warn('own-layers add', e); } }; if (m.isStyleLoaded()) go(); else m.once('idle', go); });
    }
  };
})();
