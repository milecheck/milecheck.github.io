/* map-switch.js: decides which base map a Leaflet page uses, and swaps in our own map when told to.
   Loaded by assets/map-kit.js. Config: /assets/map-switch.json. Docs: docs/own-map-switch-mechanism-2026-12-28.md
   (in the Developer repo). Plan rules: own-map-site-switchover-2026-12-27.md sections 8.1 and 8.2.

   DEFAULT: every group is "esri" (the map each page already draws). With the shipped config this file
   does nothing to the page except read the config.

   Precedence, first match wins:
     1. killSwitch true            -> old map. Beats everything, including ?map=own.
     2. ?map=esri                  -> old map (testing). ?map=own -> own map (testing, this tab only).
     3. group page is in pageOff   -> old map. A page rule can only turn a page off.
     4. group.states is a list and this page's state is not in it -> old map.
     5. group.engine is "own" and the visitor's bucket is under group.percent -> own map, else old map.
   Any failure reading the config keeps the old map.

   Start-up runs in steps (see STEPS). timeoutMs is how long any one step may stall while the page is on
   screen. Time in a background tab does not count: browsers pause drawing there, so our map cannot ask for
   a tile until the visitor looks at the tab. Found 12/29/2026, when pages opened in a background tab gave
   up after 8 s and stayed on the old map. A failure logs the step it stopped at, to the console and GA4.

   If the own map fails (no WebGL, library blocked, a step stalled for timeoutMs, repeated tile
   errors): groups with neverEsri (the default) show a plain notice and the page's markers keep working,
   and the Esri tiles are NOT brought back. Groups with neverEsri false get the old map back. */
(function (root) {
  'use strict';

  var VERSION = '20261230a';

  /* ---------- pure decision logic (also run by scripts/test-map-switch.js in node) ---------- */

  function findGroup(cfg, path) {
    var best = null, bestLen = -1;
    var groups = (cfg && cfg.groups) || {};
    Object.keys(groups).forEach(function (name) {
      (groups[name].paths || []).forEach(function (p) {
        if (path.indexOf(p) === 0 && p.length > bestLen) { best = name; bestLen = p.length; }
      });
    });
    return best;
  }

  // First path segment after the group prefix, e.g. /road-conditions/washington/ -> "washington".
  function pageSlug(group, path) {
    var out = '';
    (group.paths || []).forEach(function (p) {
      if (path.indexOf(p) === 0) out = path.slice(p.length).split('/')[0];
    });
    return out;
  }

  // ctx: { path, query (string, no '?'), override ('own'|'esri'|null), bucket (0..99), stateSlug }
  function decide(cfg, ctx) {
    var fail = function (reason, group) { return { engine: 'esri', reason: reason, group: group || null, neverEsri: true }; };
    if (!cfg || typeof cfg !== 'object' || !cfg.groups) return fail('no-config');
    if (cfg.killSwitch === true) return fail('kill-switch');
    var name = findGroup(cfg, ctx.path);
    var g = name ? cfg.groups[name] : null;
    var neverEsri = g ? g.neverEsri !== false : true;
    var res = function (engine, reason) { return { engine: engine, reason: reason, group: name, neverEsri: neverEsri, timeoutMs: cfg.timeoutMs || 5000 }; };
    if (ctx.override === 'esri') return res('esri', 'override-esri');
    if (g && (g.pageOff || []).indexOf(ctx.path) >= 0) return res('esri', 'page-off'); // beats ?map=own
    if (g && g.states && g.states.length) {
      var slug = ctx.stateSlug || pageSlug(g, ctx.path);
      if (g.states.indexOf(slug) < 0) return res('esri', 'state-off'); // beats ?map=own
    }
    if (ctx.override === 'own') return res('own', 'override-own');
    if (!g) return res('esri', 'no-group'); // a page outside every group never goes own
    if (g.engine !== 'own') return res('esri', 'group-esri');
    var pct = typeof g.percent === 'number' ? g.percent : 100;
    if (ctx.bucket == null || ctx.bucket >= pct) return res('esri', 'bucket-out');
    return res('own', 'group-own');
  }

  // Start-up steps, in order. The one named in a fallback report is the one that never finished.
  var STEPS = ['load-maplibre', 'load-pmtiles', 'load-leaflet-bridge', 'webgl', 'start-map', 'tile-file-header', 'first-tile', 'ready'];

  // Watches start-up. next(step) moves on and restarts the clock. tick(ms, hidden) adds time on screen and
  // calls onStall(step) once if a step takes longer than stepMs, or the whole start-up longer than 4 times that.
  function watcher(stepMs, onStall) {
    var w = { step: STEPS[0], inStep: 0, total: 0, hiddenMs: 0, over: false };
    w.next = function (step) { if (STEPS.indexOf(step) > STEPS.indexOf(w.step)) { w.step = step; w.inStep = 0; } };
    w.stop = function () { w.over = true; };
    w.tick = function (ms, hidden) {
      if (w.over) return;
      if (hidden) { w.hiddenMs += ms; return; }
      w.inStep += ms; w.total += ms;
      if (w.inStep >= stepMs || w.total >= stepMs * 4) { w.over = true; onStall(w.step); }
    };
    return w;
  }

  var api = { decide: decide, watcher: watcher, STEPS: STEPS, findGroup: findGroup, pageSlug: pageSlug, VERSION: VERSION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined' || root !== window) return;
  if (root.MCMapSwitch) return;
  root.MCMapSwitch = api;

  /* ---------- browser side ---------- */

  var CDN = {
    css: 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.css',
    gl: 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.js',
    pm: 'https://unpkg.com/pmtiles@3.2.1/dist/pmtiles.js',
    leaf: 'https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js'
  };
  var BASE_URL = /arcgisonline\.com|tile\.openstreetmap\.org/;
  var states = null;

  function qparam(name) {
    var m = new RegExp('(?:^|[?&])' + name + '=([^&]*)').exec(location.search);
    return m ? decodeURIComponent(m[1]) : null;
  }

  // ?map=own / ?map=esri sets this tab's override (sessionStorage). ?map=reset clears it.
  function readOverride() {
    var q = qparam('map'), v = null;
    try {
      if (q === 'reset') sessionStorage.removeItem('mcMap');
      else if (q === 'own' || q === 'esri') sessionStorage.setItem('mcMap', q);
      v = sessionStorage.getItem('mcMap');
    } catch (e) { v = (q === 'own' || q === 'esri') ? q : null; }
    return v === 'own' || v === 'esri' ? v : null;
  }

  // Stable 0..99 bucket from a random first-party id. Nothing personal, nothing sent anywhere.
  function bucket() {
    var id = null;
    try { id = localStorage.getItem('mcMapBucket'); } catch (e) {}
    if (id == null || isNaN(+id)) {
      id = String(Math.floor(Math.random() * 100));
      try { localStorage.setItem('mcMapBucket', id); } catch (e) {}
    }
    return +id;
  }

  function loadScript(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = src; s.async = false; s.onload = ok; s.onerror = function () { no(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }
  var libs = null, libStep = STEPS[0], libSubs = [];
  // onStep hears each library step, starting with the one under way (a second map on the page shares the load).
  function loadLibs(onStep) {
    libSubs.push(onStep); onStep(libStep);
    if (libs) return libs;
    var step = function (s) { libStep = s; libSubs.forEach(function (f) { f(s); }); };
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CDN.css; document.head.appendChild(l);
    libs = loadScript(CDN.gl).then(function () { step('load-pmtiles'); return loadScript(CDN.pm); }).then(function () { step('load-leaflet-bridge'); return loadScript(CDN.leaf); }).then(function () { return root.MCOwnStyle || loadScript('/assets/own-map-style.js?v=' + VERSION); }).then(function () {
      step('webgl');
      if (!root.__mtP) root.__mtP = new pmtiles.Protocol();
      if (!root.__mcSwitchProto) { maplibregl.addProtocol('pmtiles', root.__mtP.tile); root.__mcSwitchProto = 1; }
    });
    return libs;
  }

  function hasWebGL() {
    try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }

  function pickState(map, group, path) {
    var table = states || {}, slug = pageSlug(group || { paths: [] }, path), k, byName = null;
    if (group && group.stateMap && group.stateMap[path] && table[group.stateMap[path]]) return table[group.stateMap[path]]; // set in config where the page has no state in its path
    if (root.MC_MAP_STATE && table[String(root.MC_MAP_STATE).toLowerCase()]) return table[String(root.MC_MAP_STATE).toLowerCase()];
    var segs = path.split('/').filter(Boolean); segs.push(slug);
    for (k in table) if (segs.indexOf(table[k].n.toLowerCase().replace(/ /g, '-')) >= 0) byName = table[k];
    if (byName) return byName;
    if (group && group.paths.length && group.wide) return null; // a national page: no home state
    var c = map.getCenter(), best = null, bd = 1e9;
    for (k in table) {
      var dy = table[k].c[0] - c.lat, dx = (table[k].c[1] - c.lng) * Math.cos(c.lat * Math.PI / 180), d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = table[k]; }
    }
    return bd < 64 ? best : null; // more than about 8 degrees from every built state: not covered
  }

  function neuter(layer) { layer.onAdd = function () { return this; }; layer.onRemove = function () { return this; }; }
  function restore(layer) { delete layer.onAdd; delete layer.onRemove; }

  function notice(map, text) {
    var c = map.getContainer();
    if (c.querySelector('.mc-own-note')) return;
    var d = document.createElement('div');
    d.className = 'mc-own-note'; d.setAttribute('role', 'status');
    d.style.cssText = 'position:absolute;left:8px;right:8px;bottom:28px;z-index:1000;background:#fff;color:#1b2620;border:1px solid #d5dad6;border-radius:8px;padding:8px 12px;font:14px/1.35 system-ui,sans-serif;pointer-events:none';
    d.textContent = text;
    c.appendChild(d);
  }

  function report(kind, info) {
    try { root.dispatchEvent(new CustomEvent('mc-map-' + kind, { detail: info })); } catch (e) {}
    try { if (typeof console !== 'undefined') console.warn('[map-switch] ' + kind + ' ' + JSON.stringify(info)); } catch (e) {}
    try { if (info.step && typeof root.gtag === 'function') root.gtag('event', 'map_fallback', { page_path: location.pathname, reason: info.reason, step: info.step, engine: 'own' }); } catch (e) {}
  }

  // Map, Satellite and Dark under the map. Satellite is USGS imagery (public domain, US only), so the page's Esri choices go.
  var LOOKS = { map: 'Map', satellite: 'Satellite', dark: 'Dark' };
  function look() { try { var v = localStorage.getItem('mcMapStyle'); return LOOKS[v] ? v : 'map'; } catch (e) { return 'map'; } }
  function ready(map, gl, glLayer) {
    var photo = null, now = look(), bar = null;
    // The page's own style picker may still add an Esri layer when the page finishes loading.
    var clean = function (e) { var l = e.layer; if (l && l._url && BASE_URL.test(l._url) && !/nexrad|mesonet/.test(l._url)) setTimeout(function () { if (map.hasLayer(l)) map.removeLayer(l); }, 0); };
    map.on('layeradd', clean);
    var paint = function (k) {
      if (photo) { map.removeLayer(photo); photo = null; }
      if (k === 'satellite') photo = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 16, attribution: 'Imagery: USGS' }).addTo(map);
      if ((k === 'dark') !== (now === 'dark')) gl.setStyle(MCOwnStyle.style(k === 'dark'));
      now = k;
      if (bar) bar.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-look') === k; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.style.fontWeight = on ? '700' : '400'; b.style.color = on ? '#0f7a4f' : 'inherit'; });
    };
    var tries = 0, put = setInterval(function () {
      var old = document.querySelector('.mc-style');
      if (old && !document.querySelector('.mc-look')) {
        bar = document.createElement('span'); bar.className = 'mc-look'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Map style');
        bar.innerHTML = Object.keys(LOOKS).map(function (k) { return '<button type="button" data-look="' + k + '" style="background:none;border:0;font:inherit;color:inherit;cursor:pointer;padding:0 8px;min-height:44px">' + LOOKS[k] + '</button>'; }).join('<span aria-hidden="true">\u00b7</span>');
        old.parentNode.insertBefore(bar, old);
        bar.addEventListener('click', function (e) { var b = e.target.closest('[data-look]'); if (!b) return; var k = b.getAttribute('data-look'); try { localStorage.setItem('mcMapStyle', k); } catch (x) {} paint(k); });
      }
      if (bar || ++tries > 300) { clearInterval(put); paint(now); }
    }, 200);
    if (now === 'satellite') paint(now);
    return function () { map.off('layeradd', clean); clearInterval(put); if (photo) map.removeLayer(photo); if (bar && bar.parentNode) bar.parentNode.removeChild(bar); };
  }

  var applied = [];
  function applyOwn(map, dec, group) {
    if (applied.indexOf(map) >= 0) return;
    var old = [];
    map.eachLayer(function (l) { if (root.L && l instanceof L.TileLayer && BASE_URL.test(l._url || '') && !/nexrad|mesonet/.test(l._url)) old.push(l); });
    if (!old.length) { // base layer not added yet: try again when a base tile layer arrives
      if (!map.__mcWait) { map.__mcWait = 1; map.on('layeradd', function h(e) { if (e.layer && e.layer._url && BASE_URL.test(e.layer._url) && !/nexrad|mesonet/.test(e.layer._url)) { map.off('layeradd', h); map.__mcWait = 0; applyOwn(map, dec, group); } }); }
      return;
    }
    applied.push(map);
    var st = pickState(map, group, location.pathname);
    if (!st && !(group && group.wide)) { report('skip', { reason: 'state-not-built', path: location.pathname }); return; }
    var home = st ? st.code : null;
    var watch = watcher(dec.timeoutMs || 5000, function () { fail('timeout'); });
    var done = false, tileOk = false, errs = 0, late = 0, glLayer = null, timer = null, undo = null;
    var fail = function (reason) {
      if (done) return; done = true; watch.stop(); clearInterval(timer);
      report('fallback', { reason: reason, step: watch.step, onScreenMs: watch.total, hiddenMs: watch.hiddenMs, path: location.pathname, neverEsri: dec.neverEsri });
      try { if (glLayer) map.removeLayer(glLayer); } catch (e) {}
      if (undo) undo();
      if (dec.neverEsri) { notice(map, 'The base map did not load. The alerts and cameras on this page still work.'); return; }
      old.forEach(function (l) { restore(l); if (!map.hasLayer(l)) l.addTo(map); });
      try { if (style.parentNode) style.parentNode.removeChild(style); } catch (e) {}
    };
    if (dec.neverEsri) old.forEach(function (l) { map.removeLayer(l); neuter(l); });
    var style = document.createElement('style');
    style.textContent = '.mc-style{display:none!important}'; // these are Esri tiles; ready() puts our own choices in their place
    document.head.appendChild(style);
    timer = setInterval(function () { watch.tick(250, document.hidden); }, 250); // covers library load too
    loadLibs(watch.next).then(function () {
      if (done) return;
      if (!hasWebGL()) { fail('no-webgl'); return; }
      watch.next('start-map');
      glLayer = L.maplibreGL({ padding: 0.3, style: MCOwnStyle.style(look() === 'dark'), attribution: MCOwnStyle.CREDIT });
      glLayer.addTo(map);
      var gl = glLayer.getMaplibreMap();
      MCOwnStyle.follow(gl, states, home, function () { return look() === 'dark'; });
      gl.on('error', function (e) { try { console.warn('[map-switch] gl error ' + (e && e.error && e.error.message)); } catch (x) {} if (e && e.sourceId && e.sourceId !== 'nb') return; if (!tileOk) { if (++errs >= 3) fail('tile-errors'); } else if (++late >= 8) { done = false; fail('late-tile-errors'); } });
      try { gl.getCanvas().addEventListener('webglcontextlost', function () { if (tileOk) done = false; fail('webgl-lost'); }); } catch (x) {}
      gl.on('style.load', function () { watch.next('tile-file-header'); });
      gl.on('data', function (e) {
        if (tileOk || done || e.dataType !== 'source') return;
        if (e.sourceId === 'nb' && e.sourceDataType === 'metadata') watch.next('first-tile');
        if (!e.tile || e.sourceId !== 'nb') return; // the roads file, not the water one, or the old map comes off with no roads under it
        tileOk = true; watch.next('ready'); watch.stop(); clearInterval(timer);
        if (!dec.neverEsri) old.forEach(function (l) { if (map.hasLayer(l)) map.removeLayer(l); });
        undo = ready(map, gl, glLayer);
        root.dispatchEvent(new CustomEvent('mc-map-own-ready', { detail: { state: home } }));
      });
    }).catch(function () { fail('library-load'); });
  }

  // Radar starts OFF on the page groups listed in cfg.radarOff (path prefixes). map-kit turns it on for
  // ski and pass pages; the visitor still turns it on in Map layers or with the Radar button. This clicks
  // the same checkbox a visitor would, so the layer, the tile and the label stay in step. Runs once, only
  // while the box is still checked, and gives up after about 8 seconds.
  function radarOff(cfg, path) {
    var prefixes = (cfg && cfg.radarOff) || [];
    if (!prefixes.some(function (p) { return path.indexOf(p) === 0; })) return;
    var tries = 0, t = setInterval(function () {
      tries++;
      var boxes = document.querySelectorAll('.cm-opts-panel input[type=checkbox], .co-layers input[type=checkbox]');
      for (var i = 0; i < boxes.length; i++) {
        var lab = boxes[i].closest('label');
        if (lab && /weather radar/i.test(lab.textContent)) {
          clearInterval(t);
          if (boxes[i].checked) { boxes[i].checked = false; boxes[i].dispatchEvent(new Event('change', { bubbles: true })); }
          return;
        }
      }
      if (tries > 32) clearInterval(t);
    }, 250);
  }

  function start(cfg) {
    var path = location.pathname.replace(/index\.html$/, '');
    try { radarOff(cfg, path); } catch (e) {}
    var group = cfg && cfg.groups && cfg.groups[findGroup(cfg, path)];
    var dec = decide(cfg, { path: path, override: readOverride(), bucket: bucket() });
    root.MCMapSwitch.last = dec;
    if (dec.engine !== 'own') return;
    document.documentElement.setAttribute('data-map-engine', 'own');
    var go = function () {
      var run = function () { if (root.MCMaps) root.MCMaps.each(function (m) { applyOwn(m, dec, group || { paths: [] }); }); };
      run();
    };
    fetch('/assets/own-map-states.json?v=' + VERSION).then(function (r) { return r.json(); }).then(function (d) { states = d.states; go(); }).catch(function () { report('skip', { reason: 'states-unavailable', step: 'state-list', path: path }); });
  }

  // Config read. Cached by the browser for about 10 minutes (GitHub Pages), so a rollback reaches visitors
  // within that window. A failed read keeps the old map.
  fetch('/assets/map-switch.json?v=' + Math.floor(Date.now() / 300000), { credentials: 'omit' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function () { root.MCMapSwitch.last = { engine: 'esri', reason: 'config-unreadable' }; report('skip', { reason: 'config-unreadable', step: 'config', path: location.pathname }); });
})(typeof window !== 'undefined' ? window : this);
