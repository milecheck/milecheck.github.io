/* Own-map compare page: state, province and territory capitals as low-zoom anchors.
   The city layers are cut by population, so Helena, Pierre, Montpelier, Juneau, Fredericton and Charlottetown had no name until z7 or later.
   This adds the 50 state capitals, DC and the 13 provincial and territorial capitals (public knowledge points, no data file) from z4.5 to z8.5.
   Follows the "City and town names" checkbox. Self-contained, re-adds itself when the style is rebuilt. ?caps=0 turns it off. */
(function () {
  var Q = new URLSearchParams(location.search);
  if (Q.get('caps') === '0') return;
  var C = [
    ['Montgomery', -86.30, 32.38], ['Juneau', -134.42, 58.30], ['Phoenix', -112.07, 33.45], ['Little Rock', -92.29, 34.75], ['Sacramento', -121.49, 38.58],
    ['Denver', -104.99, 39.74], ['Hartford', -72.68, 41.76], ['Dover', -75.52, 39.16], ['Tallahassee', -84.28, 30.44], ['Atlanta', -84.39, 33.75],
    ['Honolulu', -157.86, 21.31], ['Boise', -116.20, 43.62], ['Springfield', -89.65, 39.80], ['Indianapolis', -86.16, 39.77], ['Des Moines', -93.61, 41.59],
    ['Topeka', -95.69, 39.05], ['Frankfort', -84.87, 38.20], ['Baton Rouge', -91.15, 30.45], ['Augusta', -69.78, 44.31], ['Annapolis', -76.49, 38.98],
    ['Boston', -71.06, 42.36], ['Lansing', -84.56, 42.73], ['Saint Paul', -93.09, 44.95], ['Jackson', -90.18, 32.30], ['Jefferson City', -92.17, 38.58],
    ['Helena', -112.04, 46.59], ['Lincoln', -96.70, 40.81], ['Carson City', -119.77, 39.16], ['Concord', -71.54, 43.21], ['Trenton', -74.76, 40.22],
    ['Santa Fe', -105.94, 35.69], ['Albany', -73.76, 42.65], ['Raleigh', -78.64, 35.78], ['Bismarck', -100.78, 46.81], ['Columbus', -83.00, 39.96],
    ['Oklahoma City', -97.52, 35.47], ['Salem', -123.03, 44.94], ['Harrisburg', -76.88, 40.27], ['Providence', -71.41, 41.82], ['Columbia', -81.03, 34.00],
    ['Pierre', -100.35, 44.37], ['Nashville', -86.78, 36.16], ['Austin', -97.74, 30.27], ['Salt Lake City', -111.89, 40.76], ['Montpelier', -72.58, 44.26],
    ['Richmond', -77.44, 37.54], ['Olympia', -122.90, 47.04], ['Charleston', -81.63, 38.35], ['Madison', -89.40, 43.07], ['Cheyenne', -104.82, 41.14],
    ['Washington', -77.04, 38.91],
    ['Victoria', -123.37, 48.43], ['Edmonton', -113.49, 53.55], ['Regina', -104.62, 50.45], ['Winnipeg', -97.14, 49.90], ['Toronto', -79.38, 43.65],
    ['Ottawa', -75.70, 45.42], ['Quebec City', -71.21, 46.81], ['Fredericton', -66.64, 45.96], ['Halifax', -63.57, 44.65], ['Charlottetown', -63.13, 46.24],
    ["St. John's", -52.71, 47.56], ['Whitehorse', -135.06, 60.72], ['Yellowknife', -114.37, 62.45], ['Iqaluit', -68.52, 63.75]
  ];
  var DATA = { type: 'FeatureCollection', features: C.map(function (c, i) { return { type: 'Feature', id: i, properties: { n: c[0] }, geometry: { type: 'Point', coordinates: [c[1], c[2]] } }; }) };
  function dark(m) { try { return m.getPaintProperty('bg', 'background-color') === '#141b17'; } catch (e) { return false; } }
  function want() { var b = document.querySelector('#layers input[data-g="places"]'); return b ? b.checked : true; }
  function add(m) {
    if (!m.getStyle || !m.getStyle() || !m.getSource('b') || m.getSource('caps')) return;
    var d = dark(m), bf;
    var L = m.getStyle().layers || [], ids = { place: 1, 'cab-place-5': 1, 'cab-place-4': 1, 'cab-place-3': 1 };
    for (var i = 0; i < L.length; i++) if (ids[L[i].id]) { bf = L[i].id; break; }
    m.addSource('caps', { type: 'geojson', data: DATA });
    m.addLayer({
      id: 'caps-n', type: 'symbol', source: 'caps', minzoom: 4.5, maxzoom: 8.5,
      layout: {
        visibility: want() ? 'visible' : 'none', 'text-field': ['get', 'n'], 'text-font': ['bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 4.5, 10, 8, 12.5], 'text-letter-spacing': .04, 'text-max-width': 7, 'text-padding': 3, 'text-optional': true
      },
      paint: { 'text-color': d ? '#e6e8ea' : '#4a463b', 'text-halo-color': d ? '#0e1411' : '#ffffff', 'text-halo-width': 1.7, 'text-opacity': .95 }
    }, bf);
  }
  function tick() {
    (window.__cmpMaps || []).forEach(function (m) {
      try {
        add(m);
        if (m.getLayer && m.getLayer('caps-n')) {
          var w = want() ? 'visible' : 'none';
          if ((m.getLayoutProperty('caps-n', 'visibility') || 'visible') !== w) m.setLayoutProperty('caps-n', 'visibility', w);
        }
      } catch (e) {}
    });
  }
  setInterval(tick, 800);
  document.addEventListener('DOMContentLoaded', tick);
})();
