/* map-weather.js: Warnings, Temperature and Wind for every live map, the same three layers as the app's
   Map Options (app builds 147 to 151). Leah, 2026-12-30: "make sure recent upgrades to the app were also
   made to the website". map-kit.js loads this file the first time someone turns one of them on.
   Numbers are the National Weather Service forecast for this hour, from the same address the app reads
   (/temps and /wind). They are never shown once they are more than 6 hours old. US only.
   Label layout and colors come from the app: src/services/mapTemps.ts, src/services/weatherLayer.ts and
   src/components/WindLayer.tsx. */
(function (root) {
  var HOUR = 3600e3, MAX_AGE = 6 * HOUR, API = 'https://api.milecheckapp.com';
  var CHIP_W = 36, CHIP_H = 22, NAME_H = 13, RING = 46;
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function tempColors(f) {
    if (f <= 32) return ['#1D5FA8', '#fff'];
    if (f < 50) return ['#BFE3F7', '#17202A'];
    if (f < 70) return ['#FBE7A1', '#17202A'];
    if (f < 85) return ['#F9B871', '#17202A'];
    return ['#C2410C', '#fff'];
  }
  function warningColor(event) {
    var e = event.toLowerCase();
    if (/winter|blizzard|ice|snow|freez|cold|avalanche/.test(e)) return '#7C3AED';
    if (/wind|dust/.test(e)) return '#F59E0B';
    if (/fog|smoke/.test(e)) return '#6B7280';
    if (/tornado|thunderstorm|hurricane|tropical/.test(e)) return '#DC2626';
    if (/heat|red flag/.test(e)) return '#EA580C';
    return '#3B82F6';
  }
  function isRoadEvent(e) {
    return /winter|blizzard|ice|snow|freez|wind|fog|flood|dust|smoke|tornado|thunderstorm|hurricane|tropical|extreme cold|heat|red flag|avalanche/i.test(e)
      && !/marine|surf|rip current|beach|small craft|gale/i.test(e);
  }
  function shortName(p) { return p.pass && p.n.length > 14 ? p.n.replace(/ Pass$/, '') : p.n; }

  // Labels for one zoom and hour, none touching another. Worked out over every place at once, so a pan
  // never makes one pop in or out. Earlier places in the list win: big cities, then passes, then towns.
  function layout(d, key, zoom, now, w) {
    var i = d ? d.hours.indexOf(Math.floor(now / HOUR) * HOUR) : -1;
    if (i < 0 || !(now - d.made < MAX_AGE)) return [];
    var world = 256 * Math.pow(2, zoom), named = zoom >= 6, grid = {}, out = [];
    var tiles = function (b) { var o = []; for (var x = Math.floor(b[0] / 160); x <= Math.floor(b[2] / 160); x++) for (var y = Math.floor(b[1] / 160); y <= Math.floor(b[3] / 160); y++) o.push(x + ',' + y); return o; };
    var clear = function (b) { return tiles(b).every(function (k) { return !(grid[k] || []).some(function (o) { return b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]; }); }); };
    var take = function (b) { tiles(b).forEach(function (k) { (grid[k] = grid[k] || []).push(b); }); };
    d.places.forEach(function (p) {
      var v = (p[key] || [])[i];
      if (typeof v !== 'number' || !isFinite(v) || typeof p.from === 'number' && now - p.from >= MAX_AGE - HOUR) return;
      var s = Math.sin(p.lat * Math.PI / 180), x = (p.lon + 180) / 360 * world, y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
      var h = key === 'g' ? RING : CHIP_H, g = named ? 1 : 4, box = [x - w / 2 - g, y - h / 2 - g, x + w / 2 + g, y + h / 2 + g];
      if (!clear(box)) return;
      var name = shortName(p), n = name.length * 3.2 + 3, below = [x - n, y + h / 2, x + n, y + h / 2 + NAME_H], show = named && clear(below);
      take(box); if (show) take(below);
      out.push({ lat: p.lat, lon: p.lon, name: name, full: p.n, v: v, from: p.d ? p.d[i] : null, show: show });
    });
    return out;
  }
  // One shape per area. Two notices over the same area share it, the more serious one first, so the fill
  // never doubles up. Ended notices and marine ones are left out.
  var SIG = { W: 3, A: 2, Y: 1 };
  function shapes(features, now) {
    var by = {}, out = [];
    features.forEach(function (f) {
      var r = f.attributes || {}, g = f.geometry && f.geometry.rings, end = Date.parse(r.ends);
      if (!isFinite(end)) end = Date.parse(r.expiration);
      if (!g || !g.length || !isRoadEvent(r.prod_type || '') || end <= now) return;
      var key = g.length + ':' + g[0].slice(0, 6).join(';'), h = by[key];
      if (!h) { h = by[key] = { rings: g.map(function (ring) { return ring.map(function (p) { return [p[1], p[0]]; }); }), all: [] }; out.push(h); }
      if (!h.all.some(function (x) { return x.prod_type === r.prod_type && x.ends === r.ends; })) h.all.push(r);
    });
    out.forEach(function (h) { h.all.sort(function (a, b) { return (SIG[b.sig] || 0) - (SIG[a.sig] || 0); }); });
    return out.sort(function (a, b) { return (SIG[a.all[0].sig] || 0) - (SIG[b.all[0].sig] || 0); });
  }
  // Even-odd over every ring, so a hole in an area counts as outside.
  function inside(rings, lat, lon) {
    var yes = false;
    rings.forEach(function (g) { for (var i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i][0] > lat) !== (g[j][0] > lat) && lon < (g[j][1] - g[i][1]) * (lat - g[i][0]) / (g[j][0] - g[i][0]) + g[i][1]) yes = !yes; });
    return yes;
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { layout: layout, tempColors: tempColors, warningColor: warningColor, isRoadEvent: isRoadEvent, shapes: shapes, inside: inside }; return; }

  var feeds = {};
  function feed(path) {
    var f = feeds[path];
    if (f && Date.now() - f.at < 20 * 60e3) return f.p;
    var p = fetch(API + path).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      var made = Date.parse(d.fetched_at);
      if (!Array.isArray(d.hours) || !Array.isArray(d.places) || !isFinite(made)) throw new Error('shape');
      return { hours: d.hours, places: d.places, made: made };
    });
    feeds[path] = { at: Date.now(), p: p };
    p.catch(function () { delete feeds[path]; });
    return p;
  }
  var hourText = function () { return new Date(Math.floor(Date.now() / HOUR) * HOUR).toLocaleTimeString([], { hour: 'numeric' }); };
  var SRC = '<br><span style="color:#5b6670">National Weather Service forecast for ';
  var DIRS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];

  function places(o, path, key, draw) {
    var map = o.map, group = o.group, run = 0;
    return function () {
      if (!map.hasLayer(group)) return;
      var me = ++run;
      feed(path).then(function (d) {
        if (me !== run || !map.hasLayer(group)) return;
        // An open pop-up stays put until it is closed.
        if (map._popup && map.hasLayer(map._popup) && map._popup._source && group.hasLayer(map._popup._source)) return;
        var b = map.getBounds().pad(0.15), rows = layout(d, key, Math.round(map.getZoom()), Date.now(), key === 'g' ? RING : CHIP_W);
        group.clearLayers();
        if (!rows.length) { o.say('No forecast for this hour'); return; }
        rows.filter(function (r) { return b.contains([r.lat, r.lon]); }).slice(0, 80).forEach(function (r) { draw(r).addTo(group); });
      }).catch(function () { if (me === run) { group.clearLayers(); o.say(key === 'g' ? 'Wind did not load' : 'Temperatures did not load'); } });
    };
  }
  function pin(o, r, cls, html) {
    return L.marker([r.lat, r.lon], { pane: o.pane(), keyboard: false, icon: L.divIcon({ className: cls, html: html, iconSize: [0, 0] }) });
  }

  // Warnings: the Weather Service's own map of every watch, warning and advisory in force, one request for the
  // whole view. Asked for as f=json: with f=geojson a failed query comes back as an empty list, which would
  // read as "no warnings". An error, or a list cut short, is always said on the map.
  var WWA = 'https://mapservices.weather.noaa.gov/eventdriven/rest/services/WWA/watch_warn_adv/MapServer/1/query?where=1%3D1&geometryType=esriGeometryEnvelope&inSR=102100&outSR=4326&spatialRel=esriSpatialRelEnvelopeIntersects&outFields=prod_type,sig,ends,expiration&f=json';
  var TOTAL = 'https://mapservices.weather.noaa.gov/eventdriven/rest/services/WWA/watch_warn_adv/MapServer/1/query?where=1%3D1&returnCountOnly=true&f=json';
  function warnings(o) {
    var map = o.map, group = o.group, run = 0, got = null;
    var until = function (r) { var t = Date.parse(r.ends); return isFinite(t) ? t : Date.parse(r.expiration); };
    var areas = [];
    function draw(rows, partial) {
      group.clearLayers();
      areas = shapes(rows, Date.now()).map(function (sh) {
        var c = warningColor(sh.all[0].prod_type);
        L.polygon(sh.rings, { pane: o.areaPane(), interactive: false, smoothFactor: 1.5, color: c, weight: 1.5, opacity: .8, fillColor: c, fillOpacity: .18 }).addTo(group);
        return sh;
      });
      var here = map.getBounds(), any = group.getLayers().some(function (l) { return here.intersects(l.getBounds()); });
      if (partial) o.say('Zoom in to load every warning'); else if (!any) o.say('No weather warnings here right now');
    }
    // A tap on the map, not on a pin: every notice for that spot, warnings first. Asked of the map, because on
    // pages that draw their dots on a canvas the canvas sits on top and takes the tap.
    function tap(ev) {
      if (ev.sourceTarget && ev.sourceTarget !== map || ev.propagatedFrom && ev.propagatedFrom !== map) return;
      var hit = {}, list = [];
      areas.forEach(function (sh) { if (inside(sh.rings, ev.latlng.lat, ev.latlng.lng)) sh.all.forEach(function (r) { var k = r.prod_type + r.ends; if (!hit[k]) { hit[k] = 1; list.push(r); } }); });
      if (!list.length) return;
      list.sort(function (a, b) { return (SIG[b.sig] || 0) - (SIG[a.sig] || 0); });
      L.popup({ maxWidth: 260, maxHeight: 220 }).setLatLng(ev.latlng).setContent(list.map(function (r) {
        var end = until(r);
        return '<b>' + esc(r.prod_type) + '</b>' + (isFinite(end) ? '<br>Until ' + esc(new Date(end).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })) : '');
      }).join('<br><br>') + '<br><a href="https://forecast.weather.gov/MapClick.php?lat=' + ev.latlng.lat.toFixed(4) + '&amp;lon=' + ev.latlng.lng.toFixed(4) + '" target="_blank" rel="noopener">Read the full notice</a><br><span style="color:#5b6670">Source: National Weather Service</span>').openOn(map);
    }
    group.on('add', function () { map.on('click', tap); });
    group.on('remove', function () { map.off('click', tap); });
    if (map.hasLayer(group)) map.on('click', tap);
    return function () {
      if (!map.hasLayer(group)) return;
      var z = map.getZoom(), tier = z <= 5 ? 0 : z <= 7 ? 1 : z <= 9 ? 2 : 3, view = map.getBounds();
      if (got && got.tier === tier && got.box.contains(view) && Date.now() - got.at < 4.5 * 60e3) return;
      var me = ++run, box = view.pad(0.25), sw = L.CRS.EPSG3857.project(box.getSouthWest()), ne = L.CRS.EPSG3857.project(box.getNorthEast());
      if (!got || !got.box.contains(view)) o.say('Loading weather warnings');
      var url = WWA + '&maxAllowableOffset=' + [0.08, 0.03, 0.008, 0.0015][tier] + '&geometryPrecision=' + [2, 3, 3, 4][tier] + '&geometry=' + [sw.x, sw.y, ne.x, ne.y].map(Math.round).join(',');
      var ask = function () {
        var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 15000);
        return fetch(url, { signal: c.signal }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
          if (d.error || !Array.isArray(d.features)) throw new Error('query');
          // While the service reloads its list, it answers "success" with nothing in it, or with only part of
          // it. The country always has notices in force somewhere, so a short view is checked against the
          // national total before the map says there are none.
          if (d.features.length) return d;
          return fetch(TOTAL, { signal: c.signal }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (n) {
            if (!(n.count >= 100)) throw new Error('reloading');
            return d;
          });
        }).finally(function () { clearTimeout(t); });
      };
      // Its list goes empty for 10 to 13 seconds at each reload (watched 2026-12-30), so it is asked up to five
      // times over about 15 seconds.
      var tries = function (n) {
        return ask().catch(function (err) {
          if (n >= 5 || me !== run) throw err;
          o.say('Loading weather warnings');
          return new Promise(function (go) { setTimeout(go, 1000 + n * 1000); }).then(function () { return tries(n + 1); });
        });
      };
      tries(1).then(function (d) {
        if (me !== run || !map.hasLayer(group)) return;
        got = { tier: tier, box: box, at: Date.now() };
        draw(d.features, d.exceededTransferLimit);
      }).catch(function () {
        if (me !== run) return;
        // Areas already drawn stay if they cover this view and are under 15 minutes old. Otherwise say so.
        if (got && got.box.contains(map.getBounds()) && Date.now() - got.at < 15 * 60e3) return;
        got = null; areas = []; group.clearLayers(); o.say('Weather warnings did not load');
      });
    };
  }

  root.MCWeather = {
    start: function (key, o) {
      var paint = key === 'warnings' ? warnings(o)
        : key === 'temps' ? places(o, '/temps', 't', function (r) {
          var c = tempColors(r.v);
          return pin(o, r, 'cm-temp', '<span style="background:' + c[0] + ';color:' + c[1] + '">' + Math.round(r.v) + '°</span>' + (r.show ? '<i>' + esc(r.name) + '</i>' : ''))
            .bindPopup('<b>' + esc(r.full) + '</b><br>' + Math.round(r.v) + '°F' + (r.v <= 32 ? '. At or below freezing.' : '') + SRC + hourText() + '</span>');
        })
        : places(o, '/wind', 'g', function (r) {
          var dir = typeof r.from === 'number' ? r.from : null;
          return pin(o, r, 'cm-wind', (dir != null && r.v > 0 ? '<b style="transform:rotate(' + (dir + 180) % 360 + 'deg)"></b>' : '') + '<span>' + Math.round(r.v) + '</span>' + (r.show ? '<i>' + esc(r.name) + '</i>' : ''))
            .bindPopup('<b>' + esc(r.full) + '</b><br>Gusts ' + Math.round(r.v) + ' mph' + (dir != null ? ', from the ' + DIRS[Math.round(dir / 45) % 8] : '') + SRC + hourText() + '</span>');
        });
      var t = null, soon = function () { clearTimeout(t); t = setTimeout(paint, 200); }, every = null;
      var on = function () { o.map.on('moveend', soon); clearInterval(every); every = setInterval(function () { if (!document.hidden) paint(); }, 5 * 60e3); paint(); };
      o.group.on('add', on);
      o.group.on('remove', function () { o.map.off('moveend', soon); clearInterval(every); clearTimeout(t); });
      if (o.map.hasLayer(o.group)) on();
    }
  };
})(typeof window !== 'undefined' ? window : this);
