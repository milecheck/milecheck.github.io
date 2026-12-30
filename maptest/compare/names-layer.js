/* Own-map compare page: park, airport, lake and river NAME labels (all 50 states and 10 provinces).
   Tiles: names-v1.pmtiles (layer nm = points, layer rv = river lines). Built by tools/own-map/names/build-names.py.
   Sources: USGS PAD-US, Census TIGER, USGS 1:1M hydrography, Natural Earth (public domain);
   Geographical Names Board of Canada CGNDB (Open Government Licence - Canada). Checkbox "Park, airport and water names", on by default, ?names=0 turns it off.
   Self-contained: it adds its own sources and layers to each map that has the base source 'b', and re-adds them when the style is rebuilt. */
(function () {
  var Q = new URLSearchParams(location.search);
  var URL_ = Q.get('namestiles') || 'https://api.milecheckapp.com/basemap/names-v1.pmtiles';
  var on = Q.get('names') !== '0' && Q.get('names') !== 'off';
  var ATTR = 'Names: USGS PAD-US, Census TIGER, USGS hydrography, Natural Earth, Geographical Names Board of Canada (Open Government Licence - Canada)';
  // minzoom per class 1..5 and text size at z5, z9, z13 (class 1 is the biggest feature)
  var MZ = { l: [4, 5.5, 7, 8.5, 11], r: [4.5, 6, 7.5, 9, 10.5], p: [5, 7, 9, 11, 12.5], a: [6, 8.5, 10.5, 11.5, 12.5] };
  var SZ = { 1: [11, 13, 15], 2: [10, 12, 14], 3: [9.5, 11, 13], 4: [9, 10.5, 12], 5: [9, 10, 11.5] };
  var IDS = [];
  function box() {
    var g = document.querySelector('#layers input[data-g="names"]');
    if (g) return g;
    var places = document.querySelector('#layers input[data-g="places"]');
    if (!places || !places.parentNode) return null;
    var lab = document.createElement('label');
    lab.innerHTML = '<input type="checkbox" data-g="names"> Park, airport and water names';
    places.parentNode.insertAdjacentElement('afterend', lab);
    return lab.querySelector('input');
  }
  function dark(m) { try { return m.getPaintProperty('bg', 'background-color') === '#141b17'; } catch (e) { return false; } }
  function before(m) {
    var L = (m.getStyle() || {}).layers || [], want = { stn: 1, rdn: 1, tunl: 1, mpl: 1, rdname: 1, ref: 1, place: 1, 'cab-place-0': 1, 'cab-place-1': 1, 'cab-place-2': 1, 'cab-place-3': 1, 'cab-place-4': 1, 'cab-place-5': 1, 'cab-place-5o': 1, 'bnd-place': 1 };
    for (var i = 0; i < L.length; i++) if (want[L[i].id]) return L[i].id;
    return undefined;
  }
  function add(m) {
    if (!m.getSource || !m.getStyle() || !m.getSource('b') || m.getSource('nms')) return;
    var d = dark(m), bf = before(m), halo = d ? '#0e1411' : '#ffffff';
    var col = { l: d ? '#7fb5d6' : '#2f6f99', p: d ? '#a9d2a3' : '#2d6a35', a: d ? '#b6b09a' : '#5a5f66' };
    m.addSource('nms', { type: 'vector', url: 'pmtiles://' + URL_, attribution: ATTR });
    var vis = on ? 'visible' : 'none';
    function lay(id, kind, c, extra) {
      var s = SZ[c];
      var l = {
        id: id, type: 'symbol', source: 'nms', 'source-layer': extra.sl, minzoom: MZ[kind][c - 1],
        filter: extra.filter,
        layout: Object.assign({
          visibility: vis, 'text-field': ['get', 'n'], 'text-font': ['bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 5, s[0], 9, s[1], 13, s[2]],
          'text-letter-spacing': kind === 'l' || kind === 'r' ? .08 : .04, 'text-max-width': 7, 'text-padding': 3, 'text-optional': true
        }, extra.layout || {}),
        paint: { 'text-color': col[kind === 'r' ? 'l' : kind], 'text-halo-color': halo, 'text-halo-width': 1.6, 'text-opacity': kind === 'a' ? .92 : 1 }
      };
      m.addLayer(l, bf); IDS.push(id);
    }
    // lowest classes first so class 1 ends up on top and wins label collisions
    [5, 4, 3, 2, 1].forEach(function (c) {
      var us = ['any', ['!=', ['get', 'u'], 1], ['<', ['zoom'], 10]];
      lay('nm-l' + c, 'l', c, { sl: 'nm', filter: ['all', ['==', ['get', 'k'], 'l'], ['==', ['get', 'c'], c], us] });
      lay('nm-p' + c, 'p', c, { sl: 'nm', filter: ['all', ['==', ['get', 'k'], 'p'], ['==', ['get', 'c'], c]] });
      lay('nm-a' + c, 'a', c, { sl: 'nm', filter: ['all', ['==', ['get', 'k'], 'a'], ['==', ['get', 'c'], c]] });
      lay('nm-r' + c, 'r', c, { sl: 'rv', filter: ['==', ['get', 'c'], c], layout: { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-max-angle': 30, 'text-padding': 4 } });
    });
  }
  // The base water layer (wlab) also names the big lakes our tiles name. Where both draw, hide the base one by name.
  function dedupe(m) {
    try {
      if (!m.getLayer('wlab') || !m.getSource('nms')) return;
      if (!m._wlab0) m._wlab0 = m.getFilter('wlab') || ['all'];
      var seen = {}, list = [];
      if (on && m.getZoom() >= 7) {
        m.querySourceFeatures('nms', { sourceLayer: 'nm', filter: ['all', ['==', ['get', 'k'], 'l'], ['!=', ['get', 'u'], 1]] }).forEach(function (f) {
          var n = f.properties && f.properties.n, c = (f.properties && f.properties.c) || 5; if (n && m.getZoom() >= MZ.l[c - 1] && !seen[n]) { seen[n] = 1; list.push(n); }
        });
      }
      list.sort();
      var key = list.join('|');
      if (m._wlabKey === key) return;
      m._wlabKey = key;
      m.setFilter('wlab', list.length ? ['all', m._wlab0, ['!', ['in', ['get', 'n'], ['literal', list]]]] : m._wlab0);
    } catch (e) {}
  }
  function apply(m) {
    try {
      if (!m.getSource('nms')) return;
      var w = on ? 'visible' : 'none';
      (m.getStyle().layers || []).forEach(function (l) {
        if (/^nm-[lpar][1-5]$/.test(l.id) && (m.getLayoutProperty(l.id, 'visibility') || 'visible') !== w) m.setLayoutProperty(l.id, 'visibility', w);
      });
    } catch (e) {}
  }
  function tick() {
    var b = box(); if (b && !b._nm) { b._nm = 1; b.checked = on; b.addEventListener('change', function () { on = b.checked; tickMaps(); }); }
    tickMaps();
  }
  function tickMaps() {
    var list = window.__cmpMaps || [];
    list.forEach(function (m) { try { add(m); apply(m); if (!m._nmDd && m.getSource('nms')) { m._nmDd = 1; var t; var go = function () { clearTimeout(t); t = setTimeout(function () { dedupe(m); }, 400); }; m.on('moveend', go); m.on('sourcedata', go); go(); } } catch (e) {} });
  }
  setInterval(tick, 800);
  document.addEventListener('DOMContentLoaded', tick);
})();
