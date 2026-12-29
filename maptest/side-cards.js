/* Side-panel cards for MileCheck maps (Leah 12/26).
   A tapped pin's card shows in a panel beside the map, joined to the pin by a thin
   shadowed leader line, so the card never covers the map. Narrow screens put the panel
   under the map.

   Use on any page:  <script src="/maptest/side-cards.js"></script>
                     MCSideCards.attach(map)            // after new maplibregl.Map(...)
   Every maplibregl.Popup added to that map is routed into the panel. No other code changes. */
(function () {
  if (window.MCSideCards) return;
  var css = '' +
    '.sc-row{display:flex;gap:14px;align-items:stretch;position:relative}' +
    '.sc-row>.sc-map{flex:1;min-width:0}' +
    '.sc-panel{width:300px;flex:none;border:1px solid var(--line,#dde3df);border-radius:10px;background:#fbfcfb;padding:12px 14px;overflow:auto;font:14px/1.4 system-ui,-apple-system,sans-serif;position:relative}' +
    '.sc-panel .sc-empty{color:#7b857f;font-size:14px}' +
    '.sc-card{background:#fff;border-radius:12px;box-shadow:0 4px 18px rgba(20,30,25,.18);padding:12px 14px;position:relative}' +
    '.sc-card .sc-x{position:absolute;top:6px;right:6px;width:32px;height:32px;border:0;background:transparent;font-size:20px;color:#7b857f;cursor:pointer;border-radius:50%}' +
    '.sc-card img{max-width:100%;height:auto;border-radius:6px}' +
    '.sc-lead{position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:6}' +
    '.sc-lead line{stroke:#1f3d2b;stroke-width:1.5;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}' +
    '.sc-lead circle{fill:#fff;stroke:#1f3d2b;stroke-width:2;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}' +
    '@media(max-width:760px){.sc-row{flex-direction:column}.sc-panel{width:auto;max-height:40vh}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var NS = 'http://www.w3.org/2000/svg';
  function attach(map, opts) {
    opts = opts || {};
    var box = map.getContainer();
    var row = document.createElement('div'); row.className = 'sc-row';
    box.parentNode.insertBefore(row, box); row.appendChild(box); box.classList.add('sc-map');
    var panel = document.createElement('aside'); panel.className = 'sc-panel';
    panel.setAttribute('aria-live', 'polite');
    panel.innerHTML = '<div class="sc-empty">' + (opts.empty || 'Tap a pin to see it here.') + '</div>';
    row.appendChild(panel);
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'sc-lead'); row.appendChild(svg);
    var line = document.createElementNS(NS, 'line'), dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', 4); svg.appendChild(line); svg.appendChild(dot);
    var cur = null;

    function draw() {
      if (!cur) { svg.style.display = 'none'; return; }
      var rr = row.getBoundingClientRect(), mr = box.getBoundingClientRect(), card = panel.querySelector('.sc-card');
      if (!card) { svg.style.display = 'none'; return; }
      var p = map.project(cur), px = mr.left - rr.left + p.x, py = mr.top - rr.top + p.y;
      var inside = p.x >= 0 && p.y >= 0 && p.x <= mr.width && p.y <= mr.height;
      if (!inside) { svg.style.display = 'none'; return; }
      var cr = card.getBoundingClientRect(), stacked = cr.top >= mr.bottom - 1;
      var cx = stacked ? Math.min(Math.max(px, cr.left - rr.left + 16), cr.right - rr.left - 16) : cr.left - rr.left;
      var cy = stacked ? cr.top - rr.top : Math.min(Math.max(py, cr.top - rr.top + 16), cr.bottom - rr.top - 16);
      svg.style.display = '';
      line.setAttribute('x1', cx); line.setAttribute('y1', cy); line.setAttribute('x2', px); line.setAttribute('y2', py);
      dot.setAttribute('cx', px); dot.setAttribute('cy', py);
    }
    function clear() { cur = null; panel.innerHTML = '<div class="sc-empty">' + (opts.empty || 'Tap a pin to see it here.') + '</div>'; draw(); }
    function show(lngLat, node) {
      cur = lngLat;
      panel.innerHTML = '';
      var card = document.createElement('div'); card.className = 'sc-card';
      var x = document.createElement('button'); x.className = 'sc-x'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '×'; x.onclick = clear;
      card.appendChild(node); card.appendChild(x); panel.appendChild(card);
      card.querySelectorAll('img').forEach(function (im) { im.addEventListener('load', draw); });
      requestAnimationFrame(draw);
    }
    map.on('move', draw); map.on('resize', draw); window.addEventListener('resize', draw); panel.addEventListener('scroll', draw);
    window.addEventListener('scroll', draw, { passive: true });
    map._mcSide = { show: show, clear: clear, panel: panel };
    return map._mcSide;
  }

  // Route every Popup on an attached map into its side panel.
  function hook() {
    if (!window.maplibregl || maplibregl.Popup.prototype._mcHooked) return !!window.maplibregl;
    var P = maplibregl.Popup.prototype, addTo = P.addTo;
    P.addTo = function (m) {
      if (!m || !m._mcSide) return addTo.call(this, m);
      var src = this._content, node = document.createElement('div');
      if (src) { [].slice.call(src.childNodes).forEach(function (c) { if (!(c.classList && c.classList.contains('maplibregl-popup-close-button'))) node.appendChild(c); }); }
      m._mcSide.show(this._lngLat, node);
      this._map = null; return this;
    };
    P._mcHooked = true; return true;
  }
  if (!hook()) document.addEventListener('DOMContentLoaded', hook);

  window.MCSideCards = { attach: function (m, o) { hook(); return attach(m, o); } };
})();
