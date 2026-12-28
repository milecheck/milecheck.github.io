/* Mile-marker search for the compare page. Type "I-90 mile 52" or "US-2 MP 120" and the map jumps there with a pin.
   Reuses what the mile-marker map uses: /mileposts?state=XX, MCRoutes.formatRouteName (assets/mc-routes.js) and MileMapContext.lookup (assets/mile-map-context.js).
   Searches the state picked in the State menu. */
(function () {
  'use strict';
  var form = document.getElementById('mpsearch'), input = document.getElementById('mpq'), msg = document.getElementById('mpmsg');
  if (!form || !input || !window.MileMapContext) return;
  var ctx = window.MileMapContext, cache = {}, pins = [], rev = 0;
  function num(v) { return typeof v === 'number' ? v : parseFloat(v); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(t, err) { msg.textContent = t; msg.className = err ? 'err' : ''; }
  function stateCode() { var s = document.getElementById('statesel'); return ((s && s.value) || new URLSearchParams(location.search).get('state') || 'wa').toUpperCase(); }
  function fmt(route, code) {
    var n = (window.MCRoutes && MCRoutes.formatRouteName) ? MCRoutes.formatRouteName(route, code) : route;
    return /\d/.test(n || '') ? n : '';
  }
  function posts(code) {
    if (cache[code]) return cache[code];
    cache[code] = fetch('https://api.milecheckapp.com/mileposts?state=' + code).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      var out = [];
      function add(p, key) {
        var lat = num(p.lat != null ? p.lat : p.latitude), lon = num(p.lon != null ? p.lon : (p.lng != null ? p.lng : p.longitude)), mile = num(p.milepost != null ? p.milepost : p.mile);
        if (!isFinite(lat) || !isFinite(lon) || !isFinite(mile) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
        out.push({ lat: lat, lon: lon, mile: mile, route: p.route || p.highway || p['route-id'] || key || '', code: code });
      }
      var arr = Array.isArray(d) ? d : (d.mileposts || d.data || null);
      if (Array.isArray(arr)) arr.forEach(function (p) { add(p); });
      else for (var k in d) if (Array.isArray(d[k])) d[k].forEach(function (p) { add(p, k); });
      return out;
    });
    cache[code].catch(function () { delete cache[code]; });
    return cache[code];
  }
  // "I-90 mile 52", "US 2 MP 120", "SR 20 milepost 63.5", "I90 52", "Interstate 5 mile marker 160"
  function parse(t) {
    t = String(t || '').trim().replace(/\binterstate\b/i, 'I').replace(/\b(highway|hwy|route|rt)\b/i, '').replace(/\s+/g, ' ');
    var m = t.match(/^(.*?\d[A-Za-z]?)\s*(?:,|\bat\b)?\s*(?:mile\s*marker|milepost|mile|mm|mp)?\s*[#:]?\s*(\d+(?:\.\d+)?)$/i);
    if (!m) return null;
    var route = m[1].trim(), mile = ctx.parseMile(m[2]);
    if (!ctx.routeKey(route) || mile === null) return null;
    return { route: route, mile: mile };
  }
  function clearPins() { pins.forEach(function (p) { p.remove(); }); pins = []; }
  function jump(p, label) {
    clearPins();
    var maps = window.__cmpMaps || [];
    maps.forEach(function (m, i) {
      var el = document.createElement('div');
      el.style.cssText = 'width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#b91c1c;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5)';
      var mk = new maplibregl.Marker({ element: el, anchor: 'bottom-left', offset: [-6, 6] }).setLngLat([p.lon, p.lat]).setPopup(new maplibregl.Popup({ offset: 16 }).setHTML('<b>' + esc(label) + '</b>')).addTo(m);
      pins.push(mk);
      if (i === 0) mk.togglePopup();
      m.flyTo({ center: [p.lon, p.lat], zoom: Math.max(m.getZoom(), 14), duration: 900 });
    });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = parse(input.value), code = stateCode(), my = ++rev;
    if (!q) { say('Type a highway and a mile, like I-90 mile 52 or US-2 MP 120.', true); return; }
    say('Looking up ' + q.route + ' mile ' + q.mile + '...');
    posts(code).then(function (list) {
      if (my !== rev) return;
      var r = ctx.lookup(list, q.route, q.mile, fmt);
      if (r.kind === 'route-missing') return say('No mile markers for ' + q.route + ' in ' + code + ' in our data. Change the State menu if the road is in another state.', true);
      if (r.kind === 'outside-range') return say(q.route + ' mile markers in ' + code + ' run from ' + r.min + ' to ' + r.max + '.', true);
      if (r.kind === 'missing') return say('We have no marker near ' + q.route + ' mile ' + q.mile + ' in ' + code + '. Posts there run from ' + r.min + ' to ' + r.max + '.', true);
      if (r.kind !== 'exact' && r.kind !== 'nearby') return say('Could not find that mile marker.', true);
      var name = fmt(r.post.route, code) || r.post.route, label = name + ', mile ' + r.post.mile + ', ' + code;
      jump(r.post, label);
      say(r.kind === 'exact' ? 'Showing ' + label + '.' : 'No post at mile ' + q.mile + '. Showing the nearest, ' + label + '.');
    }).catch(function () { if (my === rev) say('Mile marker data did not load. Try again.', true); });
  });
})();
