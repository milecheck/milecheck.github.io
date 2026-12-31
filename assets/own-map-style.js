/* own-map-style.js: the MileCheck base map as one US and Canada map, for the Leaflet pages assets/map-switch.js turns on.
   2026-12-30 (Leah: "map showing surrounding states too"). Before this the switch drew one state on an empty background.
   Two parts:
     1. The shared map: land, relief, sea, lakes, highways, state and province lines, towns, for the US and Canada at every zoom.
     2. Detail: each state in view from zoom 7 gets its own road file (shields, minor roads, small towns). Its highways in the
        shared map switch off only after its own tiles have loaded, so a slow or missing file leaves the shared roads in place.
   Tiles: api.milecheckapp.com/basemap/t/<file>/{z}/{x}/{y} (one cached request each). WA, OR, FL, ID, MT read their files from
   /maptest/tiles/. Sources: US Census, USGS, FHWA, state DOTs, Natural Earth, Statistics Canada, Natural Resources Canada. */
(function (root) {
  'use strict';
  var T = 'https://api.milecheckapp.com/basemap/t/';
  // Rough state boxes [west, south, east, north]: which states are in view. Not drawn.
  var BOX = { AL: [-88.5, 30.1, -84.9, 35.1], AK: [-170, 51.2, -129.9, 71.5], AZ: [-114.9, 31.3, -109, 37.1], AR: [-94.7, 33, -89.6, 36.6], CA: [-124.5, 32.5, -114.1, 42.1], CO: [-109.1, 36.9, -102, 41.1], CT: [-73.8, 40.9, -71.7, 42.1], DE: [-75.8, 38.4, -75, 39.9], FL: [-87.7, 24.4, -80, 31.1], GA: [-85.7, 30.3, -80.8, 35.1], HI: [-160.3, 18.9, -154.8, 22.3], ID: [-117.3, 41.9, -111, 49.1], IL: [-91.6, 36.9, -87.4, 42.6], IN: [-88.1, 37.7, -84.7, 41.8], IA: [-96.7, 40.3, -90.1, 43.6], KS: [-102.1, 36.9, -94.5, 40.1], KY: [-89.6, 36.4, -81.9, 39.2], LA: [-94.1, 28.9, -88.8, 33.1], ME: [-71.1, 43, -66.9, 47.5], MD: [-79.5, 37.9, -75, 39.8], MA: [-73.6, 41.2, -69.9, 42.9], MI: [-90.5, 41.6, -82.4, 48.3], MN: [-97.3, 43.4, -89.4, 49.4], MS: [-91.7, 30.1, -88, 35.1], MO: [-95.8, 35.9, -89, 40.7], MT: [-116.1, 44.3, -104, 49.1], NE: [-104.1, 39.9, -95.3, 43.1], NV: [-120.1, 35, -114, 42.1], NH: [-72.6, 42.6, -70.6, 45.4], NJ: [-75.6, 38.9, -73.8, 41.4], NM: [-109.1, 31.3, -103, 37.1], NY: [-79.8, 40.4, -71.8, 45.1], NC: [-84.4, 33.8, -75.4, 36.6], ND: [-104.1, 45.9, -96.5, 49.1], OH: [-84.9, 38.4, -80.5, 42], OK: [-103.1, 33.6, -94.4, 37.1], OR: [-124.7, 41.9, -116.4, 46.3], PA: [-80.6, 39.7, -74.6, 42.3], RI: [-71.9, 41.1, -71.1, 42.1], SC: [-83.4, 32, -78.5, 35.3], SD: [-104.1, 42.4, -96.4, 46], TN: [-90.4, 34.9, -81.6, 36.7], TX: [-106.7, 25.8, -93.5, 36.6], UT: [-114.1, 36.9, -109, 42.1], VT: [-73.5, 42.7, -71.4, 45.1], VA: [-83.7, 36.5, -75.2, 39.5], WA: [-124.8, 45.5, -116.9, 49.1], WV: [-82.7, 37.2, -77.7, 40.7], WI: [-92.9, 42.4, -86.8, 47.1], WY: [-111.1, 40.9, -104, 45.1] };
  // Where each state's name is written, clear of its biggest cities where there is room.
  var NAME = { AL: ['Alabama', -86.8, 32.8], AK: ['Alaska', -152.5, 65], AZ: ['Arizona', -111.8, 34.6], AR: ['Arkansas', -92.6, 35.3], CA: ['California', -119.6, 37.2], CO: ['Colorado', -106, 39], ID: ['Idaho', -114.6, 44.4], IL: ['Illinois', -89.3, 40.3], IN: ['Indiana', -86.3, 40.4], IA: ['Iowa', -93.6, 42.3], FL: ['Florida', -81.8, 28.9], GA: ['Georgia', -83.3, 32.7], KS: ['Kansas', -98.7, 38.5], KY: ['Kentucky', -85.3, 37.4], LA: ['Louisiana', -92.4, 31], ME: ['Maine', -69.2, 45.5], MI: ['Michigan', -84.8, 44.3], MN: ['Minnesota', -94.8, 46.4], MS: ['Mississippi', -89.7, 32.9], MO: ['Missouri', -92.5, 38.3], MT: ['Montana', -109.4, 47], NE: ['Nebraska', -99.8, 41.6], NV: ['Nevada', -116.7, 39.4], NH: ['New Hampshire', -71.5, 44.1], NM: ['New Mexico', -106.1, 34.2], NY: ['New York', -75.3, 43], NC: ['North Carolina', -78.9, 35.3], ND: ['North Dakota', -100.4, 47.5], OH: ['Ohio', -82.7, 40.5], OK: ['Oklahoma', -97.3, 35.9], OR: ['Oregon', -120.4, 43.9], PA: ['Pennsylvania', -77.7, 41], SC: ['South Carolina', -80.7, 33.7], SD: ['South Dakota', -100.3, 44.5], TN: ['Tennessee', -86.4, 35.7], TX: ['Texas', -99.4, 31.3], UT: ['Utah', -111.6, 39.2], VT: ['Vermont', -72.7, 44.2], VA: ['Virginia', -78.4, 37.5], WA: ['Washington', -120.2, 47.3], WV: ['West Virginia', -80.7, 38.7], WI: ['Wisconsin', -89.9, 44.6], WY: ['Wyoming', -107.6, 43] };

  function zw() { return ['interpolate', ['linear'], ['zoom']].concat([].slice.call(arguments)); }
  function plus(w, x) { return w.map(function (v, i) { return i >= 4 && i % 2 === 0 ? v + x : v; }); }
  var WI = zw(3, .8, 5, 1.5, 8, 2.8, 11, 5, 14, 11), WU = zw(4, .5, 6, .9, 8, 1.6, 11, 3.2, 14, 7.5), WS = zw(6, .4, 8, 1, 11, 2.2, 14, 5), WM = ['interpolate', ['exponential', 1.6], ['zoom'], 6, .3, 12, 1.2, 14, 3.4, 17, 18];

  function colors(dark) {
    return dark ? { land: '#1b2420', water: '#0f2a3a', line: '#6f7f76', minor: '#3b4741', st: '#8a7a4a', us: '#c4954a', i: '#5a9fe0', ic: '#101915', txt: '#d5dfd9', halo: '#0e1411', cas: '#101915' }
      : { land: '#f1ecdf', water: '#b3d2e5', line: '#8d897c', minor: '#d8d0bf', st: '#dfb04c', us: '#e29636', i: '#4a7fcf', ic: '#f8f4ea', txt: '#3f3b31', halo: '#f7f3e9', cas: '#a9843f' };
  }
  // The tile server sometimes answers 500 for a tile it serves fine a second later, and MapLibre never asks twice. This does.
  function retry(url, signal, left) {
    return fetch(url, { signal: signal }).then(function (r) {
      if (r.ok) return r.arrayBuffer().then(function (d) { return { data: d }; });
      if (r.status === 404) return { data: new ArrayBuffer(0) };
      throw new Error('tile ' + r.status + ' ' + url);
    }).catch(function (e) {
      if (left < 1 || signal.aborted) throw e;
      return new Promise(function (go) { setTimeout(go, 700); }).then(function () { return retry(url, signal, left - 1); });
    });
  }
  function begin() { if (!begin.done) { begin.done = 1; root.maplibregl.addProtocol('mctile', function (q, ctl) { return retry(q.url.replace('mctile://', 'https://'), ctl.signal, 2); }); } }
  var V = T.replace('https://', 'mctile://');
  function shared(f, min, max, bounds) {
    var s = { type: 'vector', tiles: [V + f + '/{z}/{x}/{y}.pbf'], minzoom: min, maxzoom: max };
    if (bounds) s.bounds = bounds;
    return s;
  }
  function pic(f, ext, min, max, bounds) { return { type: 'raster', tiles: [T + f + '/{z}/{x}/{y}.' + ext], tileSize: 256, minzoom: min, maxzoom: max, bounds: bounds }; }
  // Rectangles that cover places the relief or sea files leave black or blank.
  function boxes(list) { return { type: 'geojson', data: { type: 'FeatureCollection', features: list.map(function (b) { return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [b[0], b[1]]]] } }; }) } }; }
  // The Census files some cities under long legal names. These are the names on the road signs.
  var CITY = ['match', ['get', 'n'], 'Urban Honolulu', 'Honolulu', 'Indianapolis city (balance)', 'Indianapolis', 'Louisville/Jefferson County metro government (balance)', 'Louisville', 'Nashville-Davidson metropolitan government (balance)', 'Nashville',
    'Lexington-Fayette', 'Lexington', 'Athens-Clarke County unified government (balance)', 'Athens', 'Augusta-Richmond County consolidated government (balance)', 'Augusta', 'Milford city (balance)', 'Milford', 'Butte-Silver Bow (balance)', 'Butte', 'Boise City', 'Boise', 'San Buenaventura (Ventura)', 'Ventura', 'Macon-Bibb County', 'Macon', 'El Paso de Robles (Paso Robles)', 'Paso Robles', 'Anaconda-Deer Lodge County', 'Anaconda', 'Greeley County unified government (balance)', '', ['get', 'n']];
  function anchor(id) { return { id: id, type: 'background', layout: { visibility: 'none' } }; }

  // The shared US and Canada map. dark: the Dark choice under the map.
  function style(dark) {
    begin();
    var C = colors(dark), sat = dark ? .25 : 1;
    var src = {
      nb: shared('us-context', 3, 11), cb: shared('canada-base', 3, 11, [-141.1, 41.5, -52, 83]), oc: shared('ocean-na', 0, 11), bnd: shared('us-boundaries-v3', 3, 12),
      cab: shared('ca-boundaries-v2', 3, 12, [-141.1, 41.6, -52.5, 83]), cw: shared('canada-water', 4, 12, [-137.9, 41.4, -73.5, 62.2]), cw2: shared('canada-water-east', 4, 12, [-77.8, 43.4, -52.5, 71.2]),
      l: shared('streets', 12, 14), nm: shared('names-v1', 3, 12),
      hs: pic('hillshade', 'jpg', 4, 12, [-125, 24, -65, 50]), hc: pic('ca-hillshade', 'webp', 4, 10, [-141, 49.05, -52, 60]), hh: pic('hillshade-hi', 'png', 3, 10, [-160.6, 18.7, -154.6, 22.5]),
      noUS: boxes([[-141, 49, -95.15, 60], [-141, 50, -50, 84], [-66.95, 20, -50, 52], [-130, 20, -60, 24.35], [-141, 45, -124.9, 49.1]]), sea: boxes([[-230, -20, -180, 84], [-180, -20, -20, 14.2], [-50.2, 14, 0, 58]]),
      // East Siberia, roughly: the sea file stops at the date line and Alaska's map shows a little past it.
      sib: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-179.9, 65.1], [-182.5, 64.7], [-181, 63], [-180.8, 62.4], [-185, 62], [-188, 61], [-190, 60], [-196, 60.5], [-197, 58], [-198, 56], [-201, 52], [-204, 53], [-204, 57], [-196.5, 61.8], [-205, 60], [-215, 59], [-230, 54], [-230, 73], [-220, 71.5], [-210, 71.5], [-200, 69.7], [-190, 70], [-184, 69.5], [-179.9, 68.97], [-179.9, 65.1]]] } } },
      sn: { type: 'geojson', data: { type: 'FeatureCollection', features: Object.keys(NAME).map(function (k) { return { type: 'Feature', properties: { n: NAME[k][0].toUpperCase() }, geometry: { type: 'Point', coordinates: [NAME[k][1], NAME[k][2]] } }; }) } }
    };
    var shade = function (id, s, o) { return { id: id, type: 'raster', source: s, paint: { 'raster-opacity': zw(4, o * .8, 10, o, 13, o * .6, 15, 0), 'raster-contrast': dark ? 0 : .4, 'raster-brightness-min': dark ? 0 : .4, 'raster-fade-duration': 0 } }; };
    var L = [{ id: 'bg', type: 'background', paint: { 'background-color': C.land } }, shade('hs', 'hs', .5 * sat), { id: 'noUS', type: 'fill', source: 'noUS', paint: { 'fill-color': C.land, 'fill-antialias': false } }, shade('hc', 'hc', .5 * sat), shade('hh', 'hh', .5 * sat),
      { id: 'sea', type: 'fill', source: 'sea', paint: { 'fill-color': C.water, 'fill-antialias': false } }, { id: 'sib', type: 'fill', source: 'sib', paint: { 'fill-color': C.land, 'fill-antialias': false } },
      { id: 'ocean', type: 'fill', source: 'oc', 'source-layer': 'ocean', paint: { 'fill-color': C.water } },
      { id: 'lake', type: 'fill', source: 'nb', 'source-layer': 'lake', filter: ['==', ['get', 'k'], 'w'], paint: { 'fill-color': C.water } },
      { id: 'cwf', type: 'fill', source: 'cw', 'source-layer': 'water', paint: { 'fill-color': C.water } }, { id: 'cw2f', type: 'fill', source: 'cw2', 'source-layer': 'water', paint: { 'fill-color': C.water } },
      { id: 'river', type: 'line', source: 'nb', 'source-layer': 'river', minzoom: 5, paint: { 'line-color': C.water, 'line-width': zw(5, .4, 8, 1, 11, 2) } }, anchor('a-water'),
      { id: 'county', type: 'line', source: 'bnd', 'source-layer': 'county_lines', minzoom: 8, paint: { 'line-color': C.line, 'line-width': .7, 'line-dasharray': [4, 3], 'line-opacity': zw(8, .25, 11, .5) } },
      { id: 'streets', type: 'line', source: 'l', 'source-layer': 'local', minzoom: 12, layout: { 'line-cap': 'round' }, paint: { 'line-color': dark ? '#36413b' : ['step', ['zoom'], C.minor, 14, '#ffffff'], 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 12, .8, 14, 2.6, 17, 10] } }];
    [['sec', 'minor', C.minor, WM, 9], ['sr', 'state', C.st, WS, 6.5], ['us', 'us', C.us, WU, 4], ['i', 'interstate', C.i, WI, 3]].forEach(function (r) {
      var lay = function (id, s, f) { return { id: id, type: 'line', source: s, 'source-layer': 'roads', minzoom: r[4], filter: f, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': r[2], 'line-width': r[3] } }; };
      L.push(lay('nb-' + r[0], 'nb', ['==', ['get', 'c'], r[0]]), Object.assign(lay('cb-' + r[0], 'cb', ['==', ['get', 'c'], r[1]]), { minzoom: Math.max(r[4], r[0] === 'us' ? 5.4 : 3) }));
    });
    L.push(anchor('a-road'),
      { id: 'prov', type: 'line', source: 'cab', 'source-layer': 'province_lines', paint: { 'line-color': C.line, 'line-width': zw(3, .7, 8, 1.4), 'line-dasharray': [4, 2.5] } },
      { id: 'state', type: 'line', source: 'bnd', 'source-layer': 'state_lines', paint: { 'line-color': C.line, 'line-width': zw(3, .7, 8, 1.6), 'line-dasharray': [4, 2.5] } });
    var text = function (id, s, sl, min, max, filter, size, extra, paint) {
      return { id: id, type: 'symbol', source: s, 'source-layer': sl, minzoom: min, maxzoom: max, filter: filter, layout: Object.assign({ 'text-field': ['get', 'n'], 'text-font': ['bold'], 'text-size': size, 'text-letter-spacing': .03, 'text-max-width': 7, 'text-padding': 4 }, extra || {}), paint: Object.assign({ 'text-color': C.txt, 'text-halo-color': C.halo, 'text-halo-width': 1.7 }, paint || {}) };
    };
    // Symbol layers higher in the list win a label clash, so the least important come first.
    L.push(text('street-n', 'l', 'local', 13, 24, ['!=', ['get', 'n'], ''], zw(13, 9.5, 17, 13), { 'symbol-placement': 'line', 'symbol-spacing': 300, 'text-max-angle': 35, 'text-max-width': 20 }));
    var water = { 'text-color': dark ? '#7fb5d6' : '#2f6f99' }, park = { 'text-color': dark ? '#a9d2a3' : '#2d6a35' };
    [[3, 9, 11], [2, 7.5, 9.5], [1, 5.5, 7]].forEach(function (c) {
      L.push(text('nm-p' + c[0], 'nm', 'nm', c[2], 24, ['all', ['==', ['get', 'k'], 'p'], ['==', ['get', 'c'], c[0]]], zw(5, 9.5, 12, 12), { 'text-padding': 10 }, park),
        text('nm-l' + c[0], 'nm', 'nm', c[1], 24, ['all', ['==', ['get', 'k'], 'l'], ['==', ['get', 'c'], c[0]]], zw(5, 9.5, 12, 12.5), { 'text-letter-spacing': .08, 'text-padding': 8 }, water));
    });
    L.push(anchor('a-label'));
    [[0, 11, 10], [1, 10, 11], [2, 9, zw(9, 10.5, 12, 12.5)], [3, 7, zw(7, 10.5, 10, 13.5)], [4, 5.5, zw(5, 10.5, 10, 15)], [5, 4, zw(4, 11, 10, 17)]].forEach(function (p) {
      var f = ['==', ['coalesce', ['get', 'pc'], 0], p[0]];
      L.push(text('cab-p' + p[0], 'cab', 'place_labels', p[1], 14, f, p[2]), text('bnd-p' + p[0], 'bnd', 'place_labels', p[1], 14, f, p[2], { 'text-field': CITY, 'symbol-sort-key': ['-', 0, ['coalesce', ['get', 'pop'], 0]] }));
    });
    var big = { 'text-letter-spacing': .18, 'text-max-width': 8, 'text-padding': 2 }, dim = { 'text-opacity': .62 };
    var sn = text('state-n', 'sn', null, 3.6, 7.6, ['has', 'n'], zw(3.6, 9, 7, 14), big, dim); delete sn['source-layer'];
    L.push(text('prov-n', 'cab', 'province_labels', 3.6, 7.6, ['has', 'n'], zw(3.6, 9, 7, 14), Object.assign({}, big, { 'text-field': ['upcase', ['get', 'n']] }), dim), sn);
    return { version: 8, glyphs: location.origin + '/maptest/tiles/fonts/{fontstack}/{range}.pbf', sources: src, layers: L };
  }

  function shield(id) {
    var c = document.createElement('canvas'); c.width = c.height = 32;
    var g = c.getContext('2d'), r = id === 'shI' ? 7 : id === 'shU' ? 3 : 11;
    g.beginPath(); if (g.roundRect) g.roundRect(1.5, 1.5, 29, 29, r); else g.rect(1.5, 1.5, 29, 29);
    g.fillStyle = id === 'shI' ? '#2f5fa8' : id === 'shU' ? '#ffffff' : '#fff6d6'; g.fill();
    g.lineWidth = 2.4; g.strokeStyle = id === 'shI' ? '#ffffff' : '#1b1b16'; g.stroke();
    return g.getImageData(0, 0, 32, 32);
  }

  function fileSource(f) {
    var m = /\/basemap\/([a-z0-9-]+)\.pmtiles$/.exec(f);
    return m ? { type: 'vector', tiles: [V + m[1] + '/{z}/{x}/{y}.pbf'], minzoom: 4, maxzoom: 12 } : { type: 'vector', url: 'pmtiles://' + location.origin + '/maptest/tiles/' + f };
  }

  // Adds detail for the states in view. states: the table in own-map-states.json. home: this page's own state code, or null.
  function follow(gl, states, home, isDark) {
    var on = {}, ready = {};
    function add(code) {
      var st = states[code.toLowerCase()]; if (!st || on[code]) return;
      on[code] = 1;
      var C = colors(isDark()), s = 'd-' + code, own = code === home, b = BOX[code];
      var bs = fileSource(st.b); bs.bounds = b; gl.addSource(s, bs);
      if (st.w) { var ws = fileSource(st.w); ws.bounds = b; if (ws.tiles) { ws.minzoom = 9; } gl.addSource(s + 'w', ws); gl.addLayer({ id: s + '-w', type: 'fill', source: s + 'w', 'source-layer': 'water', minzoom: 9, paint: { 'fill-color': C.water } }, 'a-water'); }
      var road = function (k, cls, color, w, min, cap) { gl.addLayer({ id: s + '-' + k, type: 'line', source: s, 'source-layer': 'roads', minzoom: min, filter: ['==', ['get', 'c'], cls], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': w } }, 'a-road'); };
      // Alaska and Hawaii open zoomed out and the shared map has few of their roads, so theirs start sooner.
      var from = own && (code === 'AK' || code === 'HI') ? 4 : 7;
      road('m', 'minor', C.minor, WM, 9); road('sc', 'state', C.cas, plus(WS, 1), 9); road('uc', 'us', C.cas, plus(WU, 1), 9);
      road('s', 'state', C.st, from < 7 ? zw(4, 1.3, 8, 1.8, 11, 2.2, 14, 5) : WS, from); road('u', 'us', C.us, WU, from); road('ic', 'interstate', C.ic, plus(WI, 2), 7); road('i', 'interstate', C.i, WI, from);
      gl.addLayer({ id: s + '-ref', type: 'symbol', source: s, 'source-layer': 'roads', minzoom: own ? 5 : 7,
        filter: ['all', ['!=', ['get', 'ref'], ''], ['any', ['==', ['get', 'c'], 'interstate'], ['all', ['==', ['get', 'c'], 'us'], ['>=', ['zoom'], 7.5]], ['all', ['==', ['get', 'c'], 'state'], ['>=', ['zoom'], 9]]]],
        layout: { 'symbol-sort-key': ['match', ['get', 'c'], 'interstate', 0, 'us', 1, 2], 'symbol-placement': 'line', 'symbol-spacing': zw(5, 190, 8, 280, 12, 420), 'text-padding': 5, 'text-field': ['get', 'ref'], 'text-font': ['bold'], 'text-size': zw(5, 9, 8, 10, 12, 11.5), 'icon-image': ['match', ['get', 'c'], 'interstate', 'shI', 'us', 'shU', 'shS'], 'icon-text-fit': 'both', 'icon-text-fit-padding': [2, 4, 2, 4], 'icon-rotation-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'icon-padding': 2 },
        paint: { 'text-color': ['match', ['get', 'c'], 'interstate', '#ffffff', '#1b1b16'] } }, 'a-label');
    }
    // Shared highways off for states whose own file is drawing. Below zoom 7 every state stays on.
    function filters() {
      var list = Object.keys(ready), z = gl.getZoom() >= 7;
      ['sec', 'sr', 'us', 'i'].forEach(function (k) { gl.setFilter('nb-' + k, z && list.length ? ['all', ['==', ['get', 'c'], k], ['!', ['in', ['get', 'st'], ['literal', list]]]] : ['==', ['get', 'c'], k]); });
    }
    var was = null;
    function look() {
      if (!gl.getLayer('a-label')) return;
      var z = gl.getZoom(), v = gl.getBounds();
      if (home && (z >= 5 || home === 'AK')) add(home);
      if (z >= 7) Object.keys(BOX).forEach(function (k) { var b = BOX[k]; if (b[0] < v.getEast() && b[2] > v.getWest() && b[1] < v.getNorth() && b[3] > v.getSouth()) add(k); });
      if (was !== (z >= 7)) { was = z >= 7; filters(); }
    }
    function seen(e) {
      var m = /^d-([A-Z]{2})$/.exec(e.sourceId || ''); if (!m || ready[m[1]] || !e.isSourceLoaded || gl.getZoom() < 7) return;
      if (!gl.querySourceFeatures(e.sourceId, { sourceLayer: 'roads' }).length) return;
      ready[m[1]] = 1; filters();
    }
    function begin() { on = {}; ready = {}; was = null; ['shI', 'shU', 'shS'].forEach(function (k) { if (!gl.hasImage(k)) gl.addImage(k, shield(k)); }); look(); }
    gl.on('moveend', look); gl.on('zoomend', look); gl.on('sourcedata', seen); gl.on('style.load', begin);
    if (gl.isStyleLoaded()) begin();
  }

  root.MCOwnStyle = { style: style, follow: follow, BOX: BOX, CREDIT: 'Map data: US Census, USGS, FHWA, state DOTs, Natural Earth. Canada: Statistics Canada and Natural Resources Canada, Open Government Licence - Canada (MileCheck map)' };
})(window);
