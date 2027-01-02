/* Own-map compare pages: LIVE layers (Leah 12/18: "every MileCheck app map layer on WA, OR and FL, but not overwhelming").
   window.MCLiveLayers.add(map, 'WA'|'OR'|'FL'). Cameras, snowplows, border waits, fires, NWS warnings, radar.
   Separate from own-layers.js (incidents, bridges, truck stuff). Its toggles live in #livelayers, which this file creates. */
(function () {
  var API = 'https://api.milecheckapp.com';
  var maps = [], state = null, feeds = [], data = {}, cache = {}, on = {}, info = {};
  var BBOX = { WA: [-124.9, 45.5, -116.9, 49.1], OR: [-124.7, 41.9, -116.4, 46.4], FL: [-87.7, 24.4, -79.9, 31.1], ID: [-117.3, 41.9, -111.0, 49.1], MT: [-116.1, 44.3, -104.0, 49.1] };
  // All other US states (approximate boxes, used for the fire query and the border-crossing filter). Canadian provinces are not in the US fire, NWS or CBP feeds.
  'AL:-88.5,30.2,-84.9,35.0;AK:-170,51,-130,71.5;AZ:-114.9,31.3,-109.0,37.0;AR:-94.7,33.0,-89.6,36.5;CA:-124.5,32.5,-114.1,42.0;CO:-109.1,36.99,-102.0,41.0;CT:-73.8,40.95,-71.8,42.05;DE:-75.8,38.4,-75.0,39.85;DC:-77.2,38.8,-76.9,39.0;GA:-85.7,30.3,-80.8,35.0;HI:-160.3,18.9,-154.8,22.3;IL:-91.6,36.9,-87.0,42.6;IN:-88.1,37.7,-84.7,41.8;IA:-96.7,40.35,-90.1,43.55;KS:-102.1,36.99,-94.6,40.0;KY:-89.6,36.45,-81.9,39.2;LA:-94.1,28.9,-88.8,33.1;ME:-71.1,43.0,-66.9,47.5;MD:-79.5,37.9,-75.0,39.75;MA:-73.55,41.2,-69.9,42.9;MI:-90.5,41.7,-82.1,48.3;MN:-97.3,43.5,-89.5,49.4;MS:-91.7,30.1,-88.1,35.0;MO:-95.8,35.95,-89.1,40.65;NE:-104.1,40.0,-95.3,43.0;NV:-120.0,35.0,-114.0,42.0;NH:-72.6,42.7,-70.6,45.3;NJ:-75.6,38.9,-73.9,41.4;NM:-109.05,31.3,-103.0,37.0;NY:-79.8,40.5,-71.8,45.1;NC:-84.4,33.8,-75.4,36.6;ND:-104.1,45.9,-96.5,49.1;OH:-84.9,38.4,-80.5,42.0;OK:-103.0,33.6,-94.4,37.0;PA:-80.6,39.7,-74.7,42.3;RI:-71.9,41.1,-71.1,42.05;SC:-83.4,32.0,-78.5,35.2;SD:-104.1,42.5,-96.4,45.95;TN:-90.3,34.95,-81.6,36.7;TX:-106.7,25.8,-93.5,36.5;UT:-114.1,37.0,-109.0,42.0;VT:-73.5,42.7,-71.5,45.05;VA:-83.7,36.5,-75.2,39.5;WV:-82.7,37.2,-77.7,40.65;WI:-92.9,42.5,-86.8,47.1;WY:-111.1,41.0,-104.05,45.0'.split(';').forEach(function (r) { var p = r.split(':'); BBOX[p[0]] = p[1].split(',').map(Number); });
  var CANADA = { AB: 1, BC: 1, MB: 1, NB: 1, NL: 1, NS: 1, NT: 1, NU: 1, ON: 1, PE: 1, QC: 1, SK: 1, YT: 1 };
  // key, label, default on, swatch color
  var L = [
    ['cam', 'Cameras', 0, '#0e7490'], ['plow', 'Snowplows', 0, '#0369a1'], ['border', 'Border waits', 0, '#0f7a4f'],
    ['fire', 'Fires', 0, '#ea580c'], ['warn', 'NWS warnings', 0, '#dc2626'], ['radar', 'Radar', 0, '#16a34a']
  ];
  // Every layer starts off (Leah 12/26). ?layers=all turns all on, ?layers=none all off, ?<key>=1 (for example ?cam=1) turns one on.
  var Q = new URLSearchParams(location.search), LM = (Q.get('layers') || '').toLowerCase();
  L.forEach(function (l) { on[l[0]] = ['1', 'true', 'on'].indexOf(Q.get(l[0])) > -1 || (LM === 'all' ? true : LM === 'none' ? false : !!l[2]); });
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // A failed load throws, so the feed can retry and the map can say so (feed-retry.js). Only good answers are kept.
  var getJ = function (u) { if (!cache[u]) { cache[u] = MCFeed.json(u); cache[u].catch(function () { delete cache[u]; }); } return cache[u]; };
  var pt = function (lon, lat, p) { return { type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [lon, lat] } }; };
  var fc = function (f) { return { type: 'FeatureCollection', features: f || [] }; };
  var fin = function (a, b) { return isFinite(a) && isFinite(b) && (a || b); };

  /* ---------- loaders ---------- */
  function loadCams(S) {
    return getJ(API + '/cameras?state=' + S).then(function (d) {
      var out = [];
      ((d && d.cameras) || []).forEach(function (c) {
        var la = +c.lat, lo = +c.lon; if (!fin(la, lo) || c.isActive === false) return;
        out.push(pt(lo, la, { t: c.title || 'Camera', r: [c.route, c.direction].filter(Boolean).join(' ') + (c.mile != null ? ' · mile ' + c.mile : ''), img: c.kind === 'snapshot' ? (c.imageUrl || '') : '' }));
      });
      return out;
    });
  }
  function loadPlows(S) {
    return getJ(API + '/plows?state=' + S).then(function (d) {
      var out = [];
      ((d && d.plows) || []).forEach(function (p) {
        var la = +p.lat, lo = +p.lon; if (!fin(la, lo)) return;
        out.push(pt(lo, la, { t: /^[A-Z0-9]{17}$/.test(p.name || '') ? 'Snowplow' : (p.name || 'Snowplow'), d: String(p.status || '') }));
      });
      info.plow = d.unavailable && !out.length ? 'No plow feed in ' + S : '';
      return out;
    });
  }
  function loadBorder(S) {
    if (CANADA[S]) { info.border = 'Border waits cover crossings into the US only'; return Promise.resolve([]); }
    if (['WA', 'ID', 'MT', 'ND', 'MN', 'MI', 'NY', 'VT', 'NH', 'ME', 'AK', 'TX', 'NM', 'AZ', 'CA'].indexOf(S) < 0) { info.border = 'No land border crossings in ' + S; return Promise.resolve([]); }
    return getJ(API + '/border-crossings').then(function (d) {
      var out = [];
      ((d && d['border-crossings']) || []).forEach(function (p) {
        var la = +p.lat, lo = +p.lon; if (!fin(la, lo)) return;
        var bb = BBOX[S]; if (bb && (la < bb[1] - 0.1 || la > bb[3] + 0.1 || lo < bb[0] - 0.1 || lo > bb[2] + 0.1)) return;
        var pm = p.passenger && p.passenger.standard, cm = p.commercial && p.commercial.standard;
        var pd = pm && typeof pm.delayMinutes === 'number' ? pm.delayMinutes : null, cd = cm && typeof cm.delayMinutes === 'number' ? cm.delayMinutes : null;
        out.push(pt(lo, la, { t: (p.portName || 'Border crossing') + (p.crossingName ? ' · ' + p.crossingName : ''), pd: pd == null ? -1 : pd, lab: pd == null ? '' : (pd + ' min'), d: 'Cars into the US: ' + (pd == null ? 'no report' : pd + ' min') + '. Trucks: ' + (cd == null ? 'no report' : cd + ' min') + '. US CBP.' }));
      });
      return out;
    });
  }
  function loadFires(S) {
    if (CANADA[S] || !BBOX[S]) { info.fire = 'No fire feed in ' + S; return Promise.resolve({ pts: [], per: [] }); }
    var b = BBOX[S], env = encodeURIComponent(JSON.stringify({ xmin: b[0], ymin: b[1], xmax: b[2], ymax: b[3], spatialReference: { wkid: 4326 } }));
    var base = 'https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/', q = '/FeatureServer/0/query?geometry=' + env + '&geometryType=esriGeometryEnvelope&spatialRel=esriSpatialRelIntersects&inSR=4326&outSR=4326&where=1%3D1&';
    return Promise.all([
      getJ(base + 'WFIGS_Incident_Locations_Current' + q + 'outFields=IncidentName,IncidentSize,PercentContained,IncidentTypeCategory,POOCounty&f=json&resultRecordCount=400'),
      getJ(base + 'WFIGS_Interagency_Perimeters_Current' + q + 'outFields=attr_IncidentName,attr_GISAcres,attr_PercentContained&f=geojson&resultRecordCount=100')
    ]).then(function (a) {
      var pts = [];
      ((a[0] && a[0].features) || []).forEach(function (x) {
        var t = x.attributes || {}, g = x.geometry || {}; if (g.y == null) return;
        var ac = t.IncidentSize || 0; if (ac <= 0 || t.IncidentTypeCategory === 'RX') return;
        pts.push(pt(g.x, g.y, { t: (t.IncidentName || 'Fire') + (t.IncidentTypeCategory === 'RX' ? ' (prescribed burn)' : ' Fire'), ac: ac, d: Math.round(ac).toLocaleString() + ' acres. ' + (t.PercentContained != null ? Math.round(t.PercentContained) + '% contained. ' : 'Containment not reported. ') + (t.POOCounty ? t.POOCounty + ' County. ' : '') + 'NIFC.' }));
      });
      var per = (((a[1] && a[1].features) || []).map(function (f) { var p = f.properties || {}; f.properties = { t: (p.attr_IncidentName || 'Burned area') + ' perimeter', d: (p.attr_GISAcres ? Math.round(p.attr_GISAcres).toLocaleString() + ' acres. ' : '') + 'NIFC.' }; return f; }));
      return { pts: pts, per: per };
    });
  }
  var WCOL = [[/tornado/i, '#dc2626'], [/severe thunderstorm/i, '#ea580c'], [/flood|surf|tsunami/i, '#15803d'], [/hurricane|tropical|storm surge/i, '#7e22ce'], [/winter|snow|blizzard|ice|freez/i, '#2563eb'], [/red flag|fire/i, '#db2777'], [/wind|dust|fog/i, '#a16207']];
  function loadWarn(S) {
    if (CANADA[S]) { info.warn = 'NWS warnings cover the US only'; return Promise.resolve([]); }
    return getJ('https://api.weather.gov/alerts/active?area=' + S).then(function (d) {
      var out = [], zones = [], seen = {};
      ((d && d.features) || []).forEach(function (f) {
        var p = f.properties || {}; if (!/Warning$/.test(p.event || '')) return;
        var col = '#ca8a04'; for (var i = 0; i < WCOL.length; i++) if (WCOL[i][0].test(p.event)) { col = WCOL[i][1]; break; }
        var pr = { t: p.event, c: col, d: (p.areaDesc || '').slice(0, 160) + '. ' + (p.headline || '') + ' National Weather Service.' };
        if (f.geometry) out.push({ type: 'Feature', properties: pr, geometry: f.geometry });
        else (p.affectedZones || []).forEach(function (z) { if (!seen[z] && zones.length < 20) { seen[z] = 1; zones.push([z, pr]); } });
      });
      return Promise.all(zones.map(function (z) { return getJ(z[0]).then(function (j) { if (j && j.geometry) out.push({ type: 'Feature', properties: z[1], geometry: j.geometry }); }); })).then(function () { return out; });
    });
  }
  var SRC = { cam: 'live-cam', plow: 'live-plow', border: 'live-border', fire: 'live-fire', per: 'live-per', warn: 'live-warn' };
  function put(o) { Object.keys(o).forEach(function (k) { data[k] = o[k]; maps.forEach(function (m) { var s = m.getSource && m.getSource(SRC[k]); if (s) s.setData(fc(o[k])); }); }); }
  function makeFeeds(S) {
    var mk = function (label, k, load, read) { return MCFeed.feed({ label: label, keys: [k], get: function () { return load(S); }, onData: function (d) { put(read(d)); notes(); } }); };
    return [
      mk('cameras', 'cam', loadCams, function (d) { return { cam: d }; }), mk('snowplows', 'plow', loadPlows, function (d) { return { plow: d }; }),
      mk('border waits', 'border', loadBorder, function (d) { return { border: d }; }), mk('fires', 'fire', loadFires, function (d) { return { fire: d.pts, per: d.per }; }),
      mk('NWS warnings', 'warn', loadWarn, function (d) { return { warn: d }; })
    ];
  }
  var wanted = function (f) { return f.keys.some(function (k) { return on[k]; }); };

  /* ---------- map layers ---------- */
  var vis = function (k) { return on[k] ? 'visible' : 'none'; };
  function addTo(m, d) {
    var sc = function (id, data, extra) { if (!m.getSource(id)) m.addSource(id, Object.assign({ type: 'geojson', data: fc(data) }, extra || {})); };
    var ly = function (l) { if (!m.getLayer(l.id)) m.addLayer(l); };
    var firstSym = (m.getStyle().layers.filter(function (l) { return l.type === 'symbol'; })[0] || {}).id;
    // radar sits under labels
    if (!m.getSource('live-radar')) m.addSource('live-radar', { type: 'raster', tileSize: 256, maxzoom: 10, attribution: 'Radar: NOAA / Iowa Environmental Mesonet', tiles: ['https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/nexrad-n0q-900913/{z}/{x}/{y}.png'] });
    if (!m.getLayer('live-radar')) m.addLayer({ id: 'live-radar', type: 'raster', source: 'live-radar', layout: { visibility: vis('radar') }, paint: { 'raster-opacity': 0.6 } }, firstSym);
    sc('live-warn', d.warn);
    ly({ id: 'live-warn-f', type: 'fill', source: 'live-warn', layout: { visibility: vis('warn') }, paint: { 'fill-color': ['get', 'c'], 'fill-opacity': 0.14 } });
    ly({ id: 'live-warn-l', type: 'line', source: 'live-warn', layout: { visibility: vis('warn') }, paint: { 'line-color': ['get', 'c'], 'line-width': 2, 'line-opacity': 0.8 } });
    sc('live-per', d.per);
    ly({ id: 'live-per-f', type: 'fill', source: 'live-per', layout: { visibility: vis('fire') }, paint: { 'fill-color': '#ea580c', 'fill-opacity': 0.28 } });
    ly({ id: 'live-per-l', type: 'line', source: 'live-per', layout: { visibility: vis('fire') }, paint: { 'line-color': '#c2410c', 'line-width': 1.5 } });
    sc('live-cam', d.cam, { cluster: true, clusterMaxZoom: 13, clusterRadius: 60 });
    ly({ id: 'live-cam-c', type: 'circle', source: 'live-cam', minzoom: 9, filter: ['has', 'point_count'], layout: { visibility: vis('cam') }, paint: { 'circle-color': '#0e7490', 'circle-opacity': 0.8, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2, 'circle-radius': ['step', ['get', 'point_count'], 10, 25, 13, 100, 16, 400, 19] } });
    ly({ id: 'live-cam-n', type: 'symbol', source: 'live-cam', minzoom: 9, filter: ['has', 'point_count'], layout: { visibility: vis('cam'), 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['bold'], 'text-size': 11 }, paint: { 'text-color': '#fff' } });
    if (!m.hasImage('cam-pin')) m.addImage('cam-pin', camPin(), { pixelRatio: 2 });
    ly({ id: 'live-cam', type: 'symbol', source: 'live-cam', minzoom: 9, filter: ['!', ['has', 'point_count']], layout: { visibility: vis('cam'), 'icon-image': 'cam-pin', 'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.7, 13, 1], 'icon-allow-overlap': false, 'icon-ignore-placement': false } });
    sc('live-plow', d.plow);
    ly({ id: 'live-plow', type: 'circle', source: 'live-plow', layout: { visibility: vis('plow') }, paint: { 'circle-color': '#0369a1', 'circle-radius': 6, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    sc('live-border', d.border);
    ly({ id: 'live-border', type: 'circle', source: 'live-border', layout: { visibility: vis('border') }, paint: { 'circle-radius': 9, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2, 'circle-color': ['case', ['<', ['get', 'pd'], 0], '#9aa4ad', ['<', ['get', 'pd'], 15], '#0f7a4f', ['<', ['get', 'pd'], 45], '#b45309', '#dc2626'] } });
    ly({ id: 'live-border-l', type: 'symbol', source: 'live-border', minzoom: 7, layout: { visibility: vis('border'), 'text-field': ['concat', ['get', 't'], '\n', ['get', 'lab']], 'text-font': ['bold'], 'text-size': 11, 'text-offset': [0, 1.5], 'text-anchor': 'top' }, paint: { 'text-color': '#14532d', 'text-halo-color': '#fff', 'text-halo-width': 2 } });
    sc('live-fire', d.fire);
    ly({ id: 'live-fire', type: 'circle', source: 'live-fire', layout: { visibility: vis('fire') }, paint: { 'circle-color': '#ea580c', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2, 'circle-radius': ['interpolate', ['linear'], ['get', 'ac'], 1, 5, 1000, 8, 100000, 14] } });
    if (!m._liveClick) {
      m._liveClick = 1;
      m.on('click', function (e) {
        var q = ['live-cam-c', 'live-cam', 'live-border', 'live-fire', 'live-plow', 'live-per-f', 'live-warn-f'].filter(function (x) { return m.getLayer(x) && m.getLayoutProperty(x, 'visibility') === 'visible'; });
        var p = e.point, fs = m.queryRenderedFeatures([[p.x - 22, p.y - 22], [p.x + 22, p.y + 22]], { layers: q });
        if (!fs.length) return; var f = fs[0], pr = f.properties;
        if (f.layer.id === 'live-cam-c') { m.getSource('live-cam').getClusterExpansionZoom(pr.cluster_id).then(function (z) { m.easeTo({ center: f.geometry.coordinates, zoom: z + 0.5 }); }); return; }
        var h;
        if (f.layer.id === 'live-cam') h = MCPop.html({ chip: 'Camera', color: '#0e7490', title: pr.t, loc: pr.r, img: pr.img, source: 'Source: state DOT, via MileCheck' });
        else h = MCPop.fromTD(pr.t, pr.d, f.layer.id === 'live-fire' ? '#ea580c' : f.layer.id === 'live-border' ? '#0f7a4f' : '#b45309');
        new maplibregl.Popup({ maxWidth: '280px', focusAfterOpen: false }).setLngLat(e.lngLat).setHTML(h).addTo(m);
      });
    }
  }
  var GROUP = { cam: ['live-cam-c', 'live-cam-n', 'live-cam'], plow: ['live-plow'], border: ['live-border', 'live-border-l'], fire: ['live-fire', 'live-per-f', 'live-per-l'], warn: ['live-warn-f', 'live-warn-l'], radar: ['live-radar'] };
  function applyVis() { maps.forEach(function (m) { if (m._mcFeedBar) m._mcFeedBar.draw(); }); maps.forEach(function (m) { Object.keys(GROUP).forEach(function (k) { GROUP[k].forEach(function (id) { if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', vis(k)); }); }); }); }

  /* ---------- panel ---------- */
  function panel() {
    var box = document.getElementById('livelayers');
    if (!box) {
      var anchor = document.getElementById('ownlayers'); if (!anchor) return;
      box = document.createElement('div'); box.id = 'livelayers'; box.className = 'tools'; anchor.parentNode.insertBefore(box, anchor.nextSibling);
    }
    box.innerHTML = '<span class="tl">Live layers (both maps):</span>';
    L.forEach(function (l) {
      var k = l[0], lb = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = on[k]; cb.dataset.live = k;
      var sw = document.createElement('span'); sw.style.cssText = 'width:10px;height:10px;border-radius:50%;background:' + l[3] + ';display:inline-block';
      lb.appendChild(cb); lb.appendChild(sw); lb.appendChild(document.createTextNode(' ' + l[1])); lb.id = 'live-lab-' + k; box.appendChild(lb);
    });
    var note = document.createElement('span'); note.id = 'livenote'; note.style.cssText = 'font-size:14px;color:#5b675f;flex-basis:100%'; box.appendChild(note);
    box.onchange = function (e) { var k = e.target.dataset && e.target.dataset.live; if (!k) return; on[k] = e.target.checked; applyVis(); };
  }
  function notes() {
    var n = document.getElementById('livenote'); if (!n) return;
    n.textContent = [info.plow, info.border, info.fire, info.warn].filter(Boolean).join('. ');
    ['plow', 'border', 'fire', 'warn'].forEach(function (k) { var lb = document.getElementById('live-lab-' + k); if (lb) lb.style.opacity = info[k] ? 0.55 : 1; });
  }


  // Camera symbol (Leah 12/27, option A): white circle, 3 px #444 ring, dark camera outline. 52 px canvas at pixelRatio 2 = 26 px on screen.
  function camPin() {
    var S = 52, c = document.createElement('canvas'); c.width = c.height = S; var g = c.getContext('2d');
    g.beginPath(); g.arc(26, 26, 23, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#444'; g.stroke();
    g.lineWidth = 2.4; g.lineJoin = 'round'; g.strokeStyle = '#333';
    g.beginPath(); g.moveTo(20, 18.5); g.lineTo(22.5, 15); g.lineTo(29.5, 15); g.lineTo(32, 18.5); g.stroke();
    g.beginPath(); g.roundRect ? g.roundRect(14, 18.5, 24, 16, 3) : g.rect(14, 18.5, 24, 16); g.stroke();
    g.beginPath(); g.arc(26, 26.5, 4.6, 0, Math.PI * 2); g.stroke();
    return g.getImageData(0, 0, S, S);
  }
  window.MCLiveLayers = {
    set: function (k, v) { if (!(k in on)) return false; on[k] = !!v; panel(); notes(); applyVis(); return true; },
    add: function (m, st) {
      if (state !== st) { state = st; maps = []; cache = {}; info = {}; data = {}; feeds.forEach(function (f) { f.stop(); }); feeds = makeFeeds(st); }
      maps.push(m); panel(); notes(); MCFeed.bar(m, feeds, wanted);
      var go = function () { if (state !== st) return; try { addTo(m, data); } catch (e) { console.warn('live-layers add', e); } };
      if (m.isStyleLoaded()) go(); else m.once('idle', go);
      feeds.forEach(function (f) { f.start(); });
    }
  };
})();
