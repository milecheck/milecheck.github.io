/* near-states.js: a state road conditions map also shows alerts in every other state and province in view
   (Leah, 2026-12-31: "so that people don't have to click to the corridor one ... if they're going across a bunch").
   The page's own state still loads first, by the page itself. The cards above the map stay about that state only.
   Zoomed out: closures and crashes. From zoom 6: weather and hazards too. Work zones and lane closures follow the
   page's own "Restrictions and roadwork" switch, from zoom 7. A feed that does not load is named on the map. */
(function (root) {
  'use strict';
  var BOX = {WA:[45.54,-124.85,49,-116.91],OR:[41.99,-124.57,46.29,-116.46],ID:[42,-117.24,49,-111.04],MT:[44.36,-116.05,49,-104.04],AZ:[31.33,-114.82,37,-109.04],UT:[37,-114.05,42,-109.04],CO:[37,-109.05,41,-102.04],NM:[31.33,-109.05,37,-103],AK:[54.5,-170,71.5,-129.5],SD:[42.48,-104.06,45.94,-96.43],ND:[45.94,-104.05,49,-96.55],NE:[40,-104.05,43,-95.31],KS:[37,-102.05,40,-94.59],WI:[42.49,-92.89,47.08,-86.8],MN:[43.5,-97.21,49.4,-89.5],IA:[40.37,-96.64,43.5,-90.14],IL:[36.97,-91.52,42.51,-87.02],WY:[40.99,-111.06,45.01,-104.05],ME:[43.06,-71.08,47.46,-66.95],RI:[41.15,-71.86,42.02,-71.12],MI:[41.7,-90.42,48.3,-82.12],NV:[35,-120.01,42,-114.04],NJ:[38.92,-75.56,41.36,-73.89],DE:[38.45,-75.79,39.84,-75.04],MD:[37.91,-79.49,39.73,-75.04],VA:[36.54,-83.68,39.47,-75.24],WV:[37.2,-82.65,40.64,-77.72],OH:[38.4,-84.82,42,-80.52],PA:[39.72,-80.52,42.27,-74.69],MA:[41.18,-73.51,42.89,-69.93],VT:[42.73,-73.43,45.02,-71.46],NH:[42.7,-72.56,45.31,-70.7],CT:[40.98,-73.73,42.05,-71.79],NY:[40.48,-79.77,45.02,-71.86],FL:[24.4,-87.63,31,-80.03],GA:[30.36,-85.61,35,-80.84],NC:[33.84,-84.32,36.59,-75.46],SC:[32.03,-83.35,35.22,-78.54],MS:[30.17,-91.66,35,-88.1],AL:[30.22,-88.47,35.01,-84.89],AR:[33,-94.62,36.5,-89.64],LA:[28.93,-94.04,33.02,-88.82],OK:[33.62,-103,37,-94.43],TN:[34.98,-90.31,36.68,-81.65],KY:[36.5,-89.57,39.15,-81.96],IN:[37.77,-88.1,41.76,-84.78],MO:[36,-95.77,40.61,-89.1],CA:[32.5,-124.5,42,-114.1],HI:[18.5,-160.5,22.5,-154.5],TX:[25.8,-106.7,36.5,-93.5],BC:[48.3,-139.06,60,-114.03],AB:[48.99,-120,60,-110],MB:[49,-102,60,-89],QC:[45,-79.8,62,-57.1]};
  var NAMES = {AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',BC:'British Columbia',AB:'Alberta',MB:'Manitoba',QC:'Quebec'};
  var ACT = { closure: 7, crash: 7, weather: 6, hazard: 6 }, SWITCHED = { partial: 1, work: 1, other: 1 };
  function url(st) { return '/road-conditions/' + (st === 'QC' ? 'canada' : NAMES[st].toLowerCase().replace(/ /g, '-')) + '/'; }

  // o: map, home, worker, parse(report) -> alert, popup(alert) -> html, main and work (layer groups)
  root.MCNearStates = function (o) {
    var L = root.L, map = o.map, home = o.home, got = {}, bad = {}, busy = {}, queue = [], going = 0, timer = null;
    var draw = L.canvas({ padding: 0.3, tolerance: 'ontouchstart' in root ? 10 : 3 });
    var main = L.layerGroup().addTo(o.main), work = L.layerGroup().addTo(o.work);
    var note = L.DomUtil.create('div', 'mc-near-note', map.getContainer());
    note.setAttribute('role', 'status'); note.hidden = true;
    note.style.cssText = 'position:absolute;left:12px;right:12px;bottom:30px;z-index:800;width:fit-content;max-width:calc(100% - 24px);margin:0 auto;box-sizing:border-box;background:#fff;color:#7f1d1d;border:1px solid #fecaca;border-radius:10px;padding:6px 12px;font:600 14px/1.35 system-ui,-apple-system,sans-serif;pointer-events:none';

    function inView() {
      var b = map.getBounds(), c = map.getCenter();
      return Object.keys(BOX).filter(function (k) {
        var x = BOX[k];
        return k !== home && b.getSouth() < x[2] && b.getNorth() > x[0] && b.getWest() < x[3] && b.getEast() > x[1];
      }).sort(function (p, q) { return far(p, c) - far(q, c); });
    }
    function far(k, c) { var x = BOX[k]; return Math.pow((x[0] + x[2]) / 2 - c.lat, 2) + Math.pow((x[1] + x[3]) / 2 - c.lng, 2); }

    function next() {
      while (going < 6 && queue.length) (function (st) {
        going++;
        fetch(o.worker + '/incidents?state=' + st).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) {
          if (!Array.isArray(d['incident-reports'])) throw new Error('unexpected payload');
          var now = Date.now();
          got[st] = { at: now, list: d['incident-reports'].map(o.parse).filter(function (a) { return isFinite(a.lat) && isFinite(a.lon) && a.lat && !(a.end && a.end.getTime() < now - 864e5); }) };
          delete bad[st];
        }).catch(function () { bad[st] = Date.now(); }).then(function () { going--; delete busy[st]; paint(); next(); });
      })(queue.shift());
    }
    function load() {
      var now = Date.now();
      // A place that left the view before its turn is dropped, so a long pan does not load everything it crossed.
      queue.forEach(function (st) { delete busy[st]; }); queue = [];
      inView().forEach(function (st) {
        if (busy[st] || (got[st] && now - got[st].at < 300000) || (bad[st] && now - bad[st] < 20000)) return;
        busy[st] = 1; queue.push(st);
      });
      next(); paint();
    }
    function paint() {
      var open = map._popup, v = inView(), z = map.getZoom(), b = map.getBounds().pad(0.2);
      var down = v.filter(function (st) { return bad[st]; });
      note.hidden = !down.length;
      if (down.length) note.textContent = 'Alerts not loading for ' + (down.length > 4 ? down.length + ' places in view' : down.map(function (st) { return NAMES[st]; }).join(', ')) + '. This is not an all-clear.';
      // Leave the pins alone while someone reads one.
      if (open && map.hasLayer(open) && open._source && (main.hasLayer(open._source) || work.hasLayer(open._source))) return;
      main.clearLayers(); work.clearLayers();
      var switched = z >= 7 && map.hasLayer(o.work);
      v.forEach(function (st) {
        (got[st] ? got[st].list : []).forEach(function (a) {
          var sw = SWITCHED[a.k];
          if (sw ? !switched : z < 6 && a.k !== 'closure' && a.k !== 'crash') return;
          if (z < 6 && a.future) return;
          if (!b.contains([a.lat, a.lon])) return;
          L.circleMarker([a.lat, a.lon], { renderer: draw, mi: a.k, radius: ACT[a.k] || 6, color: '#fff', weight: 1.5, fillColor: '#6B7280', fillOpacity: a.future ? 0.5 : 0.95 })
            .bindPopup(function () { return o.popup(a) + '<div style="margin-top:8px"><a href="' + url(st) + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;min-height:44px;font-weight:600">' + NAMES[st] + (st === 'QC' ? ': Canada' : '') + ' road conditions</a></div>'; }, { maxHeight: 280, maxWidth: 320 })
            .addTo(sw ? work : main);
        });
      });
    }
    function soon() { clearTimeout(timer); timer = setTimeout(load, 350); }
    map.on('moveend', soon); map.on('popupclose', soon);
    map.on('layeradd', function (e) { if (e.layer === o.work) soon(); });
    setInterval(function () { if (!document.hidden) load(); }, 300000);
    load();
    return { load: load, got: got, bad: bad, inView: inView };
  };
})(typeof window !== 'undefined' ? window : globalThis);
