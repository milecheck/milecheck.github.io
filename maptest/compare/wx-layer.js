/* Bad weather now (2026-12-26). One layer for the compare page (Map A) and the nav test.
   Off by default. Turn on with the "Bad weather now" checkbox or ?wx=1.
   Current conditions only, nothing forecast, government data only:
   - soft snow depth picture from NOAA NOHRSC (observed, public domain), under roads and labels
   - NWS active alerts for driving (warnings and advisories), calm translucent fills
   - trouble spots from the state DOT feeds (chains, snow and ice, closures, crashes near weather), one file built every
     10 minutes by the Worker: https://api.milecheckapp.com/wx/now.json
   window.MCWx = { attach(map), set(on), isOn() }  */
(function () {
  var URL_NOW = (new URLSearchParams(location.search).get('wxdata')) || 'https://api.milecheckapp.com/wx/now.json';
  var SNOW = 'https://mapservices.weather.noaa.gov/raster/rest/services/snow/NOHRSC_Snow_Analysis/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&format=png32&transparent=true&f=image&layers=show:3';
  var COL = { snow: '#6d5bd0', fog: '#8d98a1', wind: '#e6962a', dust: '#b08a55', flood: '#2a9d8f' };
  var KIND = { snow: 'Winter weather', fog: 'Fog', wind: 'Wind', dust: 'Dust', flood: 'Flooding' };
  var on = false, data = null, err = '', maps = [], timer = 0, agoTimer = 0, loading = null;
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ago = function (iso) {
    var m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago';
  };

  function css() {
    if (document.getElementById('wx-css')) return;
    var s = document.createElement('style'); s.id = 'wx-css';
    s.textContent = '.wxchip{position:absolute;left:8px;bottom:30px;z-index:3;max-width:min(260px,calc(100% - 70px));background:rgba(255,255,255,.93);color:#1d2b24;border:1px solid #d6ddd8;border-radius:8px;padding:5px 8px;font:12px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.12);pointer-events:auto}' +
      '.wxchip b{font-weight:700}.wxchip .ago{color:#5b675f;margin-left:4px}.wxchip .sw{display:inline-flex;align-items:center;gap:3px;margin-right:7px;white-space:nowrap}.wxchip .sw i{width:9px;height:9px;border-radius:3px;display:inline-block;border:1px solid rgba(0,0,0,.25)}.wxchip .sw i.dot{border-radius:50%}' +
      '.wxchip .cap{color:#4a574f;margin-top:2px}.wxchip .rw{margin-top:2px}.wxchip.bad{border-color:#e0b4b4}@media(max-width:520px){.wxchip{font-size:11px;bottom:34px;padding:4px 6px;max-width:calc(100% - 62px)}}';
    document.head.appendChild(s);
  }

  function chip(map) {
    var c = map.getContainer(), el = c.querySelector('.wxchip');
    if (!el) { css(); el = document.createElement('div'); el.className = 'wxchip'; el.setAttribute('role', 'status'); c.appendChild(el); }
    return el;
  }
  function paintChip(map) {
    var el = chip(map);
    el.style.display = on ? '' : 'none';
    if (!on) return;
    var head = '<b>Bad weather now</b>';
    if (data) {
      head += '<span class="ago">updated ' + esc(ago(data.updated)) + '</span>';
      var a = data.alertsAt && (Date.parse(data.updated) - Date.parse(data.alertsAt)) > 30 * 60000;
      el.classList.toggle('bad', !!a);
      var stale = a ? '<div class="rw" style="color:#9b2c2c">NWS alerts last read ' + esc(ago(data.alertsAt)) + '</div>' : '';
      el.innerHTML = head +
        '<div class="rw"><span class="sw"><i style="background:linear-gradient(90deg,#9fd3df,#6d5bd0)"></i>Snow on ground</span><span class="sw"><i style="background:' + COL.snow + ';opacity:.6"></i>Snow or ice alert</span><span class="sw"><i style="background:' + COL.fog + ';opacity:.6"></i>Fog</span><span class="sw"><i style="background:' + COL.wind + ';opacity:.6"></i>Wind</span><span class="sw"><i class="dot" style="background:#be123c"></i>Trouble spot</span></div>' +
        stale + '<div class="cap">Current alerts and reports. Not a forecast.</div>';
    } else {
      el.classList.add('bad');
      el.innerHTML = head + '<div class="rw">' + esc(err || 'Loading') + '</div><div class="cap">Current alerts and reports. Not a forecast.</div>';
    }
  }

  function fc(f) { return { type: 'FeatureCollection', features: f || [] }; }
  function roadBefore(map) {
    var L = map.getStyle().layers, i;
    for (i = 0; i < L.length; i++) if (L[i].type === 'line' && /road|hwy|highway|street|bridge|tunnel|motorway|trunk|primary|secondary|lane/i.test(L[i].id)) return L[i].id;
    for (i = 0; i < L.length; i++) if (L[i].type === 'symbol') return L[i].id;
    return undefined;
  }
  function addAll(map) {
    if (!map.getStyle() || map.getSource('wx-snow')) return;
    var before = roadBefore(map);
    var vis = on ? 'visible' : 'none';
    map.addSource('wx-snow', { type: 'raster', tiles: [SNOW], tileSize: 512, minzoom: 2, maxzoom: 9, attribution: 'Snow depth: NOAA NOHRSC' });
    map.addLayer({ id: 'wx-snow', type: 'raster', source: 'wx-snow', layout: { visibility: vis }, paint: { 'raster-opacity': 0.42, 'raster-fade-duration': 300 } }, before);
    map.addSource('wx-now', { type: 'geojson', data: fc(data && data.features) });
    var kc = ['match', ['get', 'k'], 'snow', COL.snow, 'fog', COL.fog, 'wind', COL.wind, 'dust', COL.dust, 'flood', COL.flood, '#8d98a1'];
    map.addLayer({ id: 'wx-a-f', type: 'fill', source: 'wx-now', filter: ['==', ['get', 't'], 'a'], layout: { visibility: vis }, paint: { 'fill-color': kc, 'fill-opacity': ['match', ['get', 's'], 4, 0.26, 3, 0.2, 0.13] } }, before);
    map.addLayer({ id: 'wx-a-l', type: 'line', source: 'wx-now', filter: ['==', ['get', 't'], 'a'], layout: { visibility: vis }, paint: { 'line-color': kc, 'line-width': 1, 'line-opacity': 0.55 } }, before);
    var tc = ['case', ['>=', ['get', 'lv'], 3], '#be123c', '#d97706'];
    var big = ['all', ['==', ['get', 't'], 'c'], ['any', ['>=', ['get', 'lv'], 3], ['>=', ['get', 'n'], 2]]];
    map.addLayer({ id: 'wx-c-halo', type: 'circle', source: 'wx-now', maxzoom: 8, filter: big, layout: { visibility: vis }, paint: { 'circle-color': tc, 'circle-opacity': 0.24, 'circle-blur': 0.9, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, ['+', 7, ['*', 1.8, ['sqrt', ['get', 'n']]]], 7, ['+', 18, ['*', 4.5, ['sqrt', ['get', 'n']]]]] } });
    map.addLayer({ id: 'wx-c-dot', type: 'circle', source: 'wx-now', maxzoom: 8, filter: big, layout: { visibility: vis }, paint: { 'circle-color': tc, 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5, 'circle-radius': ['step', ['get', 'n'], 3.5, 3, 5, 6, 7] } });
    map.addLayer({ id: 'wx-c-n', type: 'symbol', source: 'wx-now', maxzoom: 8, filter: ['all', ['==', ['get', 't'], 'c'], ['>=', ['get', 'n'], 3]], layout: { visibility: vis, 'text-field': ['to-string', ['get', 'n']], 'text-font': ['bold'], 'text-size': 9, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#fff' } });
    map.addLayer({ id: 'wx-i', type: 'circle', source: 'wx-now', minzoom: 8, filter: ['==', ['get', 't'], 'i'], layout: { visibility: vis }, paint: { 'circle-color': ['case', ['>=', ['get', 'lv'], 3], '#be123c', '#d97706'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 4, 14, 6] } });
    if (!map._wxClick) {
      map._wxClick = 1;
      map.on('click', function (e) { if (on) tap(map, e); });
      ['wx-c-dot', 'wx-i'].forEach(function (id) {
        map.on('mouseenter', id, function () { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', id, function () { map.getCanvas().style.cursor = ''; });
      });
    }
  }
  var GROUP = ['wx-snow', 'wx-a-f', 'wx-a-l', 'wx-c-halo', 'wx-c-dot', 'wx-c-n', 'wx-i'];
  function apply(map) {
    try {
      if (!map.getStyle()) return;
      addAll(map);
      GROUP.forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); });
      var so = map.getSource('wx-now'); if (so && data) so.setData(fc(data.features));
      paintChip(map);
    } catch (e) { console.warn('wx-layer', e && e.message); }
  }

  /* ---------- tap card ---------- */
  function when(iso) {
    if (!iso) return 'further notice';
    try { return new Date(iso).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return iso; }
  }
  function pop(map, ll, html) {
    var ch = map.getContainer().clientHeight;
    new maplibregl.Popup({ maxWidth: '280px', focusAfterOpen: false, anchor: ll.y > ch / 2 ? 'bottom' : 'top' }).setLngLat(ll.lngLat).setHTML(html).addTo(map);
  }
  function tap(map, e) {
    var p = e.point, box = [[p.x - 9, p.y - 9], [p.x + 9, p.y + 9]], ids = ['wx-i', 'wx-c-dot', 'wx-c-halo'].filter(function (x) { return map.getLayer(x); });
    var fs = map.queryRenderedFeatures(box, { layers: ids }), pr, h, upd = data ? 'Updated ' + ago(data.updated) + '.' : '';
    if (fs.length) {
      pr = fs[0].properties;
      if (fs[0].layer.id === 'wx-i') {
        var lab = { closure: 'Closure', crash: 'Crash', chain: 'Chains', snow: 'Snow or ice', weather: 'Weather', hazard: 'Hazard' }[pr.k] || 'Report';
        h = MCPop.html({ chip: lab, color: pr.lv >= 3 ? '#be123c' : '#d97706', title: pr.x, loc: pr.st ? 'State DOT report, ' + pr.st : '', source: 'Source: state DOT feed, via MileCheck. ' + upd });
      } else {
        h = MCPop.html({ chip: 'Trouble spot', color: pr.lv >= 3 ? '#be123c' : '#d97706', title: pr.sm, detail: 'Chains, snow and ice, closures and crashes reported by the state DOT within about 25 km. Zoom in to see each one.', source: 'Source: state DOT feeds, via MileCheck. ' + upd });
      }
      pop(map, e, h); return;
    }
    if (!map.getLayer('wx-a-f')) return;
    var as = map.queryRenderedFeatures(e.point, { layers: ['wx-a-f'] }), seen = {}, list = [];
    as.forEach(function (f) { var k = f.properties.e + '|' + f.properties.a; if (!seen[k]) { seen[k] = 1; list.push(f.properties); } });
    if (!list.length) return;
    list.sort(function (a, b) { return b.s - a.s; });
    var a = list[0], more = list.slice(1, 4).map(function (x) { return { h: x.e, t: 'Until ' + when(x.x) + '. ' + (x.o || '') }; });
    var url = 'https://forecast.weather.gov/MapClick.php?lat=' + e.lngLat.lat.toFixed(3) + '&lon=' + e.lngLat.lng.toFixed(3);
    h = MCPop.html({ chip: KIND[a.k] || 'Alert', color: COL[a.k] || '#475569', title: a.e, loc: a.a, detail: 'In effect until ' + when(a.x) + '.', lines: more, source: 'Issued by ' + (a.o || 'National Weather Service') + '. Source: National Weather Service.' }) +
      '<div class="mcp-s" style="font-style:normal"><a href="' + esc(url) + '" target="_blank" rel="noopener">Open the NWS page for this spot</a></div>';
    pop(map, e, h);
  }

  /* ---------- data ---------- */
  function load() {
    if (loading) return loading;
    loading = fetch(URL_NOW, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status === 503 ? 'Not ready yet. Try again in a few minutes.' : 'Weather data not available right now.'); return r.json(); })
      .then(function (j) { data = j; err = ''; }).catch(function (e) { err = e.message && /Not ready|not available/.test(e.message) ? e.message : 'Weather data not available right now.'; })
      .then(function () { loading = null; maps.forEach(apply); });
    return loading;
  }
  function tick() { if (on) load(); }
  function set(v) {
    on = !!v;
    document.querySelectorAll('input[data-wx]').forEach(function (c) { c.checked = on; });
    clearInterval(timer); clearInterval(agoTimer);
    if (on) { timer = setInterval(tick, 300000); agoTimer = setInterval(function () { maps.forEach(paintChip); }, 30000); if (!data) load(); }
    maps.forEach(apply);
  }
  function attach(map) {
    if (maps.indexOf(map) < 0) maps.push(map);
    apply(map);
  }
  // Nav test: its filter panel is built by the page, so add the one checkbox here. Own handler, so the page's filter saver never sees it.
  function navBox() {
    var f = document.getElementById('flt');
    if (!f || f.querySelector('input[data-wx]')) return;
    var lb = document.createElement('label'); lb.innerHTML = '<input type="checkbox" data-wx><span class="sw" style="background:' + COL.snow + '"></span>Bad weather now';
    var cb = lb.querySelector('input'); cb.checked = on;
    cb.addEventListener('change', function (e) { e.stopPropagation(); set(cb.checked); });
    f.appendChild(lb);
  }
  // Pages rebuild their maps (state change) or swap styles (looks). Keep the attached map current.
  function watch(getMap) {
    setInterval(function () {
      navBox();
      var m = getMap(); if (!m) return;
      maps = maps.filter(function (x) { return x === m || (x.getContainer && x.getContainer().isConnected); });
      if (maps.indexOf(m) < 0) maps = [m];
      try { if (m.getStyle() && (!m.getSource('wx-snow') || (m.isStyleLoaded() && !m.getLayer('wx-i')))) apply(m); } catch (e) { /* style mid-load */ }
    }, 1000);
  }
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.dataset && t.dataset.wx != null) set(t.checked); });
  window.MCWx = { attach: attach, set: set, isOn: function () { return on; }, watch: watch };
  watch(function () { return (window.__cmpMaps && window.__cmpMaps[0]) || window.__navMap; });
  var qs = new URLSearchParams(location.search); if (qs.get('wx') === '1' || (/\/compare\//.test(location.pathname) && qs.get('layers') === 'all' && qs.get('wx') !== '0')) { on = true; set(true); }
})();
