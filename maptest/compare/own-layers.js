/* Own-map compare pages: extra layers from public MileCheck data (Leah 12/18: "every layer in the app").
   window.MCOwnLayers.add(map, 'WA'|'OR'|'FL'). The toggles live in #ownlayers and drive every map added. */
(function () {
  var API = 'https://api.milecheckapp.com', W = 'https://milepost-proxy.leahgerber93.workers.dev';
  var maps = [], state = null, on = {}, feeds = [], data = {}, REFRESH = 5 * 60000;
  // key, label, default, color
  var L = [
    ['closed', 'Closures', 0, '#dc2626'], ['crash', 'Crashes', 0, '#b91c1c'], ['work', 'Work zones', 0, '#f59e0b'],
    ['hazard', 'Hazards', 0, '#f97316'], ['wx', 'Road weather', 0, '#0ea5e9'], ['draw', 'Drawbridges (Seattle)', 0, '#7c3aed'],
    ['low', 'Low bridges', 0, '#d32f2f'], ['wt', 'Weight-posted bridges', 0, '#ef6c00'], ['park', 'Truck parking', 0, '#2563eb'],
    ['stop', 'Truck stops', 0, '#0f766e'], ['weigh', 'Weigh stations', 0, '#6d28d9'], ['ramp', 'Runaway truck ramps', 0, '#a16207'], ['rest', 'Rest areas', 0, '#15803d']
  ];
  // Every layer starts off (Leah 12/26). ?layers=all turns all on, ?layers=none all off, ?<key>=1 (for example ?wx=1) turns one on.
  var Q = new URLSearchParams(location.search), LM = (Q.get('layers') || '').toLowerCase();
  var COL = {}; L.forEach(function (l) { COL[l[0]] = l[3]; on[l[0]] = ['1', 'true', 'on'].indexOf(Q.get(l[0])) > -1 || (LM === 'all' ? true : LM === 'none' ? false : !!l[2]); });
  var BR = [['fremont', 'Fremont Bridge', 47.6476, -122.3499], ['ballard', 'Ballard Bridge', 47.6596, -122.3765], ['montlake', 'Montlake Bridge', 47.6473, -122.3045], ['south-park', 'South Park Bridge', 47.529, -122.314], ['first-ave-s', '1st Ave S Bridge', 47.542, -122.3343]];
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var cut = function (s, n) { s = String(s || ''); if (s.length <= n) return s; var c = s.slice(0, n), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf(' ')); return (i > n * 0.5 ? c.slice(0, i) : c).replace(/[ ,;:]+$/, '') + '…'; };
  var clean = function (t) { return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
  var pt = function (lon, lat, p) { return { type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [lon, lat] } }; };
  var ok = function (a, b) { return isFinite(a) && isFinite(b) && (a || b); };
  var ftin = function (i) { return Math.floor(i / 12) + ' ft ' + Math.round(i % 12) + ' in'; };

  // Does this text say the road itself is closed? A lane, shoulder, ramp or exit closure is not a closed road, and
  // neither is a road that has reopened. "All lanes closed" is. For a crash, "blocked" counts too when it is the whole road.
  // Same reading as closureOwnWords() in the Worker.
  var SHUT = '(?:closed|closure|blocked|shut|impassable)', PART = '(?:lanes?|shoulders?|ramps?|exit|rest area)';
  var ALL_LANES = new RegExp('\\b(?:all|both)\\s+(?:(?!left|right|cent|middle|shoulder|ramp|exit)[\\w-]+\\s+){0,3}lanes\\b[^.;,]{0,40}\\b' + SHUT + '\\b|\\b(?:closed|closing|blocked|blocking|blocks)\\s+(?:all|both)\\s+(?:(?!left|right|cent|middle)[\\w-]+\\s+){0,3}lanes\\b', 'i');
  var ROAD_SHUT = new RegExp('\\b(?:road|roadway|highway|hwy|interstate|freeway|bridge|pass|both directions|(?:I|US|SR|[A-Z]{2})[- ]?\\d+[A-Z]?)\\s+(?:(?:is|are|was|has been|remains|now|fully|completely|north|south|east|west)(?:bound)?\\s+)*' + SHUT + '\\b|\\bfull closure\\b', 'i');
  var PART_SHUT = new RegExp('\\b' + PART + '\\b[^.;,]{0,40}\\b' + SHUT + '\\b|\\b' + SHUT + '\\s+(?:(?:of|the|left|right|center)\\s+){0,2}(?:lanes?|shoulders?|ramps?)\\b|\\b' + PART + '\\s+closures?\\b', 'gi');
  function saysRoadClosed(text) {
    var t = String(text || '');
    if (/\bre-?opened\b/i.test(t) && !/\b(?:until|before|when|once|be|not)\b[^.;]{0,30}\bre-?opened\b/i.test(t)) return false;
    return ALL_LANES.test(t) || ROAD_SHUT.test(t) || /\b(?:closed|closure)\b/i.test(t.replace(PART_SHUT, ' '));
  }
  // A crash that closes the road is a closure and a crash, so it goes in both layers. When both are on, the closure sign is the one drawn (see show()).
  function incidents(d) {
    var out = [], seenW = {};
    ((d && d['incident-reports']) || []).forEach(function (r) {
      var t = r['event-type-id'], loc = r.location || {}, sl = loc['start-location'] || {};
      var la = +sl['start-lat'], lo = +sl['start-long']; if (!ok(la, lo)) return;
      var txt = clean(r.headline || r.description || r['impact-desc']);
      var crash = t === 'AC' || /\b(crash|collision|wreck|overturned)\b/i.test(txt);
      var closed = t === 'CL' || saysRoadClosed(crash ? [r.headline, r.description, r['impact-desc']].map(clean).filter(Boolean).join('. ') : txt);
      var cat = closed ? 'closed' : crash ? 'crash' : t === 'RW' ? 'work' : 'hazard';
      var rt = (loc['route-id'] || '').trim(), mp = parseFloat(sl['start-mile-marker']);
      if (cat === 'work') { var wk = rt + '|' + txt.slice(0, 50).toLowerCase(); if (seenW[wk]) return; seenW[wk] = 1; }
      var name = closed && crash ? 'Closed by a crash' : cat === 'crash' ? 'Crash' : cat === 'closed' ? 'Closure' : cat === 'work' ? 'Work zone' : t === 'WE' ? 'Weather' : 'Hazard';
      var p = { cat: cat, t: name + (rt ? ' · ' + rt : ''), d: (mp > 0 ? 'Mile ' + mp + '. ' : '') + cut(txt, 420) };
      out.push(pt(lo, la, p));
      if (closed && crash) out.push(pt(lo, la, Object.assign({}, p, { cat: 'crash', shut: 1 })));
    });
    return out;
  }
  // Seattle bridges. "Down, open to traffic" only when the feed answered and is moving. No answer, or a feed the Worker calls frozen, is not "down".
  function seattleBridges(d) {
    var known = !!(d && Array.isArray(d.raised) && !d.feedFrozen);
    return BR.map(function (b) {
      var u = known && d.raised.indexOf('WA-bridge-' + b[0]) >= 0;
      return pt(b[3], b[2], { t: b[1], d: !known ? 'Status unavailable right now. The bridge may be up or down.' : u ? 'Raised right now' : 'Down, open to traffic', up: !known ? -1 : u ? 1 : 0 });
    });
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
  var osm = function (j, t) { return ((j && j.features) || []).map(function (f) { var p = f.properties || {}; return pt(f.geometry.coordinates[0], f.geometry.coordinates[1], { t: t, d: (p.n || '') + (p.n ? '. ' : '') + 'OpenStreetMap' }); }); };
  function bridges(j) {
    var low = [], wt = [];
    ((j && j.features) || []).forEach(function (f) {
      var p = f.properties, k = p.k || '', c = f.geometry.coordinates;
      if (k.indexOf('L') >= 0) { var u = p.u, o = p.o; low.push(pt(c[0], c[1], { t: 'Low bridge', d: (p.on || '') + ' over ' + (p.x || '') + '. ' + (u ? ftin(u) + ' under the bridge. ' : '') + (o ? ftin(o) + ' on the deck. ' : '') + 'FHWA bridge inventory; use the sign.' })); }
      if (k.indexOf('W') >= 0 || k.indexOf('C') >= 0 || k.indexOf('R') >= 0) wt.push(pt(c[0], c[1], { t: k.indexOf('C') >= 0 ? 'Closed bridge' : 'Weight-posted bridge', d: (p.on || '') + ' over ' + (p.x || '') + '. Use the tons on the sign.' }));
    });
    return { low: low, wt: wt };
  }
  // The Worker answers 200 with source_status "failed" when a state's own feed is down and there is no saved copy.
  var usable = function (key) { return function (d) { return !!d && Array.isArray(d[key]) && d.source_status !== 'failed'; }; };
  // One feed per source. Each loads the first time one of its layers is on, retries by itself, and never blocks the others.
  function makeFeeds(st) {
    var S = st.toUpperCase(), R = '/data/restrictions/', index = null;
    var put = function (o) { Object.keys(o).forEach(function (k) { data[k] = o[k]; show(k); }); };
    var mk = function (label, keys, get, read, extra) { return MCFeed.feed(Object.assign({ label: label, keys: keys, active: function () { return keys.some(function (k) { return on[k]; }); }, get: get, onData: function (d) { put(read(d)); } }, extra || {})); };
    // data/restrictions/index.json lists which states have a file for each kind. Skip the request where a state has none, so no 404s.
    var rf = function (k) { return function () {
      if (!index) { index = MCFeed.json(R + 'index.json'); index.catch(function () { index = null; }); }
      return index.then(function (ix) { var l = ix && ix.layers && ix.layers[k]; return l && !l[S] ? null : MCFeed.json(R + k + '/' + S + '.geojson'); });
    }; };
    var one = function (k, t) { return function (j) { var o = {}; o[k] = osm(j, t); return o; }; };
    var out = [
      mk('closures, crashes, work zones and hazards', ['closed', 'crash', 'work', 'hazard'], function () { return MCFeed.json(API + '/incidents?state=' + S, usable('incident-reports')); }, function (d) {
        var g = { closed: [], crash: [], work: [], hazard: [] }; incidents(d).forEach(function (f) { g[f.properties.cat].push(f); }); return g;
      }, { refreshMs: REFRESH }),
      mk('road weather', ['wx'], function () { return MCFeed.json(API + '/conditions?state=' + S, usable('road-weather-reports')); }, function (d) { return { wx: conditions(d) }; }, { refreshMs: REFRESH }),
      mk('low and weight-posted bridges', ['low', 'wt'], rf('bridges'), bridges),
      mk('truck parking', ['park'], rf('parking'), one('park', 'Truck parking')), mk('truck stops', ['stop'], rf('stops'), one('stop', 'Truck stop')),
      mk('weigh stations', ['weigh'], rf('weigh'), one('weigh', 'Weigh station')), mk('runaway truck ramps', ['ramp'], rf('ramps'), one('ramp', 'Runaway truck ramp')),
      mk('rest areas', ['rest'], rf('rest'), one('rest', 'Rest area'))
    ];
    if (S === 'WA') out.push(mk('Seattle drawbridge status', ['draw'], function () { return MCFeed.json(W + '/bridge-status', function (d) { return !!d && Array.isArray(d.raised); }); }, function (d) { return { draw: seattleBridges(d) }; }, { refreshMs: 60000, onFail: function () { put({ draw: seattleBridges(null) }); } }));
    // Everywhere else: bridges from the Coast Guard operating rules (33 CFR 117). No live raised or down feed is wired for these states.
    else out.push(mk('drawbridges', ['draw'], function () { return MCFeed.json('/maptest/compare/drawbridges-static.json'); }, function (j) {
      return { draw: ((j && j.bridges) || []).filter(function (b) { return b.s === S; }).map(function (b) { return pt(b.lon, b.lat, { t: b.n, d: 'Raised or down status is not available for this bridge. ' + (b.w ? b.w + '. ' : '') + cut(b.r, 420) + ' Source: ' + (b.c || '33 CFR 117') + ', US Coast Guard. Check the current notice before you go.', up: -1 }); }) };
    }));
    return out;
  }
  var wanted = function (f) { return f.keys.some(function (k) { return on[k]; }); };
  var startWanted = function () { feeds.forEach(function (f) { if (wanted(f)) f.start(); }); };
  // What a layer draws. A crash that closed the road shows once, as the closure, while closures are on.
  function featuresFor(k) { var l = data[k] || []; return k === 'crash' && on.closed ? l.filter(function (f) { return !f.properties.shut; }) : l; }
  function show(k) { maps.forEach(function (m) { [('own-' + k), ('own-inc-' + k)].forEach(function (id) { var s = m.getSource && m.getSource(id); if (s) s.setData({ type: 'FeatureCollection', features: featuresFor(k) }); }); }); }

  // ---- Incident icons (closure, crash, work zone, hazard). Shapes differ so they read without color: red circle with a bar, red-orange burst with "!",
  // amber diamond with a cone, yellow triangle with "!". White halo, 32 px at size 1 (work and hazard drawn at 10 to 18 px, closed and crash 14 to 24 px). Shared with the legibility page through window.MCIncIcons.
  var INC = { closed: ['Closed', '#d00000', '#9b0000'], crash: ['Crash', '#c2410c', '#9a3412'], work: ['Work', '#f59e0b', '#92400e'], hazard: ['Hazard', '#facc15', '#854d0e'] };
  function incImg(k) {
    var n = 64, c = document.createElement('canvas'); c.width = c.height = n; var x = c.getContext('2d'), col = INC[k][1], i, a, r;
    x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 6; x.fillStyle = col; x.beginPath();
    if (k === 'closed') x.arc(32, 32, 25, 0, 7);
    else if (k === 'crash') { for (i = 0; i < 16; i++) { a = -Math.PI / 2 + i * Math.PI / 8; r = i % 2 ? 20 : 30; (i ? x.lineTo : x.moveTo).call(x, 32 + r * Math.cos(a), 32 + r * Math.sin(a)); } x.closePath(); }
    else if (k === 'work') { x.moveTo(32, 4); x.lineTo(60, 32); x.lineTo(32, 60); x.lineTo(4, 32); x.closePath(); }
    else { x.moveTo(32, 5); x.lineTo(60, 55); x.lineTo(4, 55); x.closePath(); }
    x.stroke(); x.fill(); x.fillStyle = k === 'closed' || k === 'crash' ? '#fff' : '#111';
    if (k === 'closed') { x.fillRect(15, 26, 34, 12); }
    else if (k === 'crash') { x.beginPath(); x.moveTo(28.5, 15); x.lineTo(35.5, 15); x.lineTo(34, 37); x.lineTo(30, 37); x.closePath(); x.fill(); x.beginPath(); x.arc(32, 45, 4.2, 0, 7); x.fill(); }
    else if (k === 'work') { x.beginPath(); x.moveTo(32, 15); x.lineTo(42, 40); x.lineTo(22, 40); x.closePath(); x.fill(); x.fillRect(18, 40, 28, 6); x.fillStyle = '#f59e0b'; x.fillRect(26, 28, 12, 4); }
    else { x.beginPath(); x.moveTo(29, 22); x.lineTo(35, 22); x.lineTo(34, 40); x.lineTo(30, 40); x.closePath(); x.fill(); x.beginPath(); x.arc(32, 47, 3.8, 0, 7); x.fill(); }
    return x.getImageData(0, 0, n, n);
  }
  function incEnsure(m) { Object.keys(INC).forEach(function (k) { if (!m.hasImage('mcinc-' + k)) m.addImage('mcinc-' + k, incImg(k), { pixelRatio: 2 }); }); }
  // Sizes in px = number x 32. Work zones and hazards stay small (10 px at z9 to 18 px at z15). Closures and crashes run a bit larger (14 to 24 px).
  var ZSM = ['interpolate', ['linear'], ['zoom'], 9, .31, 12, .45, 15, .56], ZSB = ['interpolate', ['linear'], ['zoom'], 6, .38, 9, .44, 12, .6, 15, .75];
  function incLayers(m, k, vis, f) {
    var id = 'own-' + k, src = 'own-inc-' + k;
    if (!m.getSource(src)) m.addSource(src, { type: 'geojson', cluster: true, clusterRadius: 46, clusterMaxZoom: 13, data: { type: 'FeatureCollection', features: f } });
    if (m.getLayer(id + '-i')) return;
    var small = k === 'work' || k === 'hazard', mz = small ? 10 : 0, ZS = small ? ZSM : ZSB;
    m.addLayer({ id: id + '-cl', type: 'circle', source: src, minzoom: mz, filter: ['has', 'point_count'], layout: { visibility: vis }, paint: { 'circle-color': INC[k][1], 'circle-radius': ['step', ['get', 'point_count'], small ? 9 : 12, 10, small ? 11 : 15, 50, small ? 13 : 18], 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });
    m.addLayer({ id: id + '-cn', type: 'symbol', source: src, minzoom: mz, filter: ['has', 'point_count'], layout: { visibility: vis, 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['bold'], 'text-size': small ? 10 : 12, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': k === 'work' || k === 'hazard' ? '#111' : '#fff' } });
    m.addLayer({ id: id + '-i', type: 'symbol', source: src, minzoom: mz, filter: ['!', ['has', 'point_count']], layout: { visibility: vis, 'icon-image': 'mcinc-' + k, 'icon-size': ZS, 'icon-allow-overlap': false, 'icon-padding': 3, 'symbol-sort-key': { closed: 0, crash: 1, work: 2, hazard: 3 }[k],
      'text-field': ['step', ['zoom'], '', small ? 13 : 11, INC[k][0]], 'text-font': ['bold'], 'text-size': small ? 11 : 12, 'text-anchor': 'top', 'text-offset': [0, small ? .9 : 1.1], 'text-optional': true, 'text-padding': 2 },
      paint: { 'text-color': INC[k][2], 'text-halo-color': '#fff', 'text-halo-width': 2.4 } });
  }
  window.MCIncIcons = { ensure: incEnsure, kinds: INC };
  function addTo(m) {
    var ids = [];
    L.forEach(function (l) {
      var k = l[0], sid = 'own-' + k;
      if (!m.getSource(sid)) m.addSource(sid, { type: 'geojson', data: { type: 'FeatureCollection', features: featuresFor(k) } });
      if (m.getLayer(sid)) return;
      m.addLayer({ id: sid, type: 'circle', source: sid, minzoom: k === 'rest' || k === 'park' || k === 'stop' || k === 'low' || k === 'wt' ? 8 : 0,
        layout: { visibility: INC[k] ? 'none' : on[k] ? 'visible' : 'none' },
        paint: { 'circle-radius': k === 'draw' ? 9 : ['interpolate', ['linear'], ['zoom'], 6, 4, 12, 7, 16, 9], 'circle-color': k === 'draw' ? ['case', ['==', ['get', 'up'], 1], '#dc2626', ['==', ['get', 'up'], -1], '#8b7fb0', '#7c3aed'] : COL[k], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      ids.push(sid);
    });
    // Closures are added last. The map places the top layer's signs first, so a closure keeps its spot and the others give way.
    incEnsure(m); Object.keys(INC).reverse().forEach(function (k) { incLayers(m, k, on[k] ? 'visible' : 'none', featuresFor(k)); });
    if (!m.getLayer('own-draw-l')) m.addLayer({ id: 'own-draw-l', type: 'symbol', source: 'own-draw', minzoom: 10, layout: { 'text-field': ['get', 't'], 'text-font': ['bold'], 'text-size': 12, 'text-offset': [0, 1.3], visibility: on.draw ? 'visible' : 'none' }, paint: { 'text-color': '#4c1d95', 'text-halo-color': '#fff', 'text-halo-width': 2.4 } });
    if (!m._ownClick) {
      m._ownClick = 1;
      var all = L.map(function (l) { return 'own-' + l[0]; }).filter(function (x) { return !INC[x.slice(4)]; });
      Object.keys(INC).forEach(function (k) { all.push('own-' + k + '-i', 'own-' + k + '-cl'); });
      m.on('click', function (e) {
        var q = all.filter(function (x) { return m.getLayer(x); });
        var p = e.point, fs = m.queryRenderedFeatures([[p.x - 10, p.y - 10], [p.x + 10, p.y + 10]], { layers: q });
        if (!fs.length) return; var f0 = fs[0], pr = f0.properties, lid = f0.layer.id;
        if (pr.cluster_id != null) {
          var sid = f0.layer.source, go = function (z) { m.easeTo({ center: f0.geometry.coordinates, zoom: Math.min(z + .3, 16) }); };
          var r = m.getSource(sid).getClusterExpansionZoom(pr.cluster_id, function (er, z) { if (!er) go(z); });
          if (r && r.then) r.then(go).catch(function () { go(m.getZoom() + 2); });
          return;
        }
        var kk = /^own-(closed|crash|work|hazard)-i$/.exec(lid), cc = kk ? INC[kk[1]][1] : m.getPaintProperty(lid, 'circle-color');
        new maplibregl.Popup({ maxWidth: '280px', focusAfterOpen: false }).setLngLat(e.lngLat).setHTML(window.MCPop ? MCPop.fromTD(pr.t, pr.d, typeof cc === 'string' ? cc : '#d32f2f') : '<b>' + esc(pr.t) + '</b><br>' + esc(pr.d)).addTo(m);
      });
      all.forEach(function (x) { m.on('mouseenter', x, function () { m.getCanvas().style.cursor = 'pointer'; }); m.on('mouseleave', x, function () { m.getCanvas().style.cursor = ''; }); });
    }
  }
  function applyVis() {
    startWanted(); show('crash');
    maps.forEach(function (m) { if (m._mcFeedBar) m._mcFeedBar.draw(); });
    maps.forEach(function (m) { L.forEach(function (l) { var id = 'own-' + l[0], v = on[l[0]] ? 'visible' : 'none'; if (INC[l[0]]) { ['-i', '-cl', '-cn'].forEach(function (x) { if (m.getLayer(id + x)) m.setLayoutProperty(id + x, 'visibility', v); }); } else if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', v); if (l[0] === 'draw' && m.getLayer('own-draw-l')) m.setLayoutProperty('own-draw-l', 'visibility', v); }); });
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
    _test: { incidents: incidents, saysRoadClosed: saysRoadClosed, seattleBridges: seattleBridges },
    set: function (k, v) { if (!(k in on)) return false; on[k] = !!v; panel(); applyVis(); return true; },
    add: function (m, st) {
      if (state !== st) { feeds.forEach(function (f) { f.stop(); }); state = st; maps = []; data = {}; feeds = makeFeeds(st); }
      maps.push(m); panel(); MCFeed.bar(m, feeds, wanted);
      var go = function () { if (state !== st) return; try { addTo(m); } catch (e) { console.warn('own-layers add', e); } };
      if (m.isStyleLoaded()) go(); else m.once('idle', go);
      startWanted();
    }
  };
})();
