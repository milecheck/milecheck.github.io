// Temperatures on a Leaflet map (Leah 2026-12-29): this hour's National Weather Service forecast for
// US cities and passes, from the MileCheck API's /temps. Same data and spacing rule as the app
// (src/services/mapTemps.ts): the earlier place in the list wins, and no two labels touch.
// Use: MCTemps.attach(map, { url }) returns { show(), hide() }. Labels take no taps.
(function () {
  var HOUR = 3600e3, W = 36, H = 22, NH = 12;
  var css = '.mc-t{pointer-events:none!important;background:none;border:0}.mc-t b{position:absolute;left:-18px;top:-11px;width:36px;height:22px;box-sizing:border-box;border-radius:6px;border:1px solid #8a939c;background:#fff;color:#17202a;font:700 13px/20px Inter,sans-serif;text-align:center}.mc-t.c b{background:#1d5fa8;border-color:#fff;color:#fff}.mc-t i{position:absolute;top:11px;left:0;transform:translateX(-50%);font:700 10px/12px Inter,sans-serif;color:#17202a;white-space:nowrap;text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 3px #fff}.mc-t.u i{top:-23px}';
  function hit(a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; }
  function attach(map, opt) {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var pane = map.createPane('mcTemps'); pane.style.zIndex = 590; pane.style.pointerEvents = 'none';
    var group = L.layerGroup(), data = null, at = 0, on = false, busy = false, laid = null, laidKey = '';
    function layout(z, i) {
      var key = z + '|' + data.hours[i] + '|' + at; if (key === laidKey) return laid;
      var named = z >= 5.25, gap = named ? 1 : 4, taken = [], out = [];
      var free = function (b) { return !taken.some(function (o) { return hit(b, o); }); };
      data.places.forEach(function (p) {
        var t = p.t[i]; if (typeof t !== 'number' || !isFinite(t)) return;
        var q = map.project([p.lat, p.lon], z), chip = [q.x - W / 2 - gap, q.y - H / 2 - gap, q.x + W / 2 + gap, q.y + H / 2 + gap];
        if (!free(chip)) return;
        var n = p.pass && p.n.length > 14 ? p.n.replace(/ Pass$/, '') : p.n, spot = '';
        if (named) {
          var w = (n.length * 5.6 + 4) / 2, lo = [q.x - w, q.y + H / 2, q.x + w, q.y + H / 2 + NH], hi = [q.x - w, q.y - H / 2 - NH, q.x + w, q.y - H / 2];
          if (free(lo)) { spot = 'd'; taken.push(lo); } else if (free(hi)) { spot = 'u'; taken.push(hi); }
        }
        taken.push(chip); out.push({ p: p, t: t, n: n, spot: spot });
      });
      laidKey = key; laid = out; return out;
    }
    function draw() {
      group.clearLayers(); if (!on || !data) return;
      var i = data.hours.indexOf(Math.floor(Date.now() / HOUR) * HOUR); if (i < 0) return; // never an old hour
      var b = map.getBounds().pad(0.1);
      layout(map.getZoom(), i).forEach(function (l) {
        if (!b.contains([l.p.lat, l.p.lon])) return;
        var el = document.createElement('div'), chip = document.createElement('b'); chip.textContent = l.t + '°'; el.appendChild(chip);
        if (l.spot) { var nm = document.createElement('i'); nm.textContent = l.n; el.appendChild(nm); }
        L.marker([l.p.lat, l.p.lon], { pane: 'mcTemps', interactive: false, keyboard: false, icon: L.divIcon({ className: 'mc-t' + (l.t <= 32 ? ' c' : '') + (l.spot === 'u' ? ' u' : ''), iconSize: [0, 0], html: el }) }).addTo(group);
      });
    }
    function load() {
      if (!on) return; if (busy || (data && Date.now() - at < 20 * 60e3)) { draw(); return; }
      busy = true;
      fetch(opt.url).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && Array.isArray(d.hours) && Array.isArray(d.places)) { data = d; at = Date.now(); }
      }).catch(function () {}).then(function () { busy = false; draw(); });
    }
    map.on('moveend zoomend', draw); setInterval(load, 60e3);
    return { show: function () { on = true; group.addTo(map); load(); }, hide: function () { on = false; map.removeLayer(group); } };
  }
  window.MCTemps = { attach: attach };
})();
