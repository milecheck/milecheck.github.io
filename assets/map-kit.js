/* map-kit.js: phone behavior for the live map (#comap). Pairs with map-kit.css.
   Leah, 2026-10-03: "the camera maps are clunky on mobile view".
   1. Layers panel pops out from a small icon button in the left control column
      (option C on design-options/map-layers.html, Leah 10-03). The button alone opens
      and closes it; nothing inside the panel closes it (an x read as "taking the
      layers away"). The panel opens level with the button with a pointer to it, and
      on phones, where it starts closed, the button pulses three times so people
      know it opens. The map (on phones) and Esc also close it. Leah, 10-03: the "Map layers" pill "is still
      huge ... we should be able to pop out and/or collapse".
   2. The credit line is one line on phones; tap it to read all of it.
   3. A near-me button under the zoom control, every width. A statewide map is 900
      dots; someone searching "odot cameras" on a phone wants the ones around them.
      The position stays in the browser. Nothing is sent anywhere.
   Each page declares `const map` in its own inline script, which runs before this
   deferred file. If a page has no map, this does nothing. */
var SNOWY = /^\/(es\/|pt\/)?(ski|passes)\/[^/]+\//.test(location.pathname);

/* 0. Every Leaflet map on the page, for the sections that work on any map (full screen).
   Most pages declare `map` where this file can read it. The road-conditions, closures,
   corridor, ferry and Canada pages build theirs inside a function of their own, where no
   other script can see it (Leah, 2026-10-16: full screen was missing there). Leaflet
   answers a window resize by calling invalidateSize on every map it made, so one resize
   names them all (pinned to leaflet@1.9.4, which every page loads). Maps made later, after
   a page's own fetch, are caught as they are created. No page has to change. */
(function () {
  if (typeof L === 'undefined' || !L.Map || window.MCMaps) return;
  var maps = [], subs = [];
  function add(m) {
    if (!m || maps.indexOf(m) >= 0) return;
    maps.push(m);
    subs.forEach(function (f) { try { f(m); } catch (e) {} });
  }
  window.MCMaps = { each: function (f) { subs.push(f); maps.slice().forEach(function (m) { try { f(m); } catch (e) {} }); } };
  try { if (typeof map !== 'undefined' && map instanceof L.Map) add(map); } catch (e) {}
  L.Map.addInitHook(function () { var m = this; setTimeout(function () { add(m); }, 0); });
  var P = L.Map.prototype, size = P.invalidateSize;
  P.invalidateSize = function () { add(this); return size.apply(this, arguments); };
  if (document.querySelectorAll('.leaflet-container').length > maps.length) window.dispatchEvent(new Event('resize'));
})();

/* 0a. The app's map icons (Leah, 2026-12-29: "can we just match the icons to the app icons on the
   map?"). Every camera, closure, crash, work zone, weather, hazard, fire and bridge pin is drawn with
   the app's own symbol, color and size. Pages keep adding plain circleMarkers. This changes how a
   circle is painted, so all the maps change here and a page's own clicks keep working.
   Which icon: options.mi if set (a kind below, or a feed code like CL or RW), else the page's color.
   Cameras that would pile up: the first one keeps the full pin, one close by is a small dot, and one
   hidden under a pin waits until you zoom in. From zoom 14 every camera has its pin. */
(function () {
  if (typeof L === 'undefined' || !L.CircleMarker || window.MCIcons) return;
  /* map-icons:start */
  var ICONS = {
    camera: { c: '#3B82F6', s: 24, d: 'M32.3 36.0L32.3 36.0Q32.9 35.9 42.1 35.9Q51.3 35.9 52.0 36.0L52.0 36.0Q54.2 36.3 55.7 37.8L55.7 37.8Q57.0 39.1 57.6 40.9L57.6 40.9L57.8 41.5L57.8 50Q57.8 57.1 57.7 58.2Q57.6 59.3 57.0 60.4L57.0 60.4Q56.6 61.3 55.8 62.1Q55.0 62.9 54.2 63.3L54.2 63.3Q52.9 63.9 51.8 64.0Q50.6 64.1 42.0 64.1L42.0 64.1L32.1 64.1L31.3 63.8Q27.9 62.7 26.8 59.3L26.8 59.3L26.6 58.6L26.6 50L26.6 41.4L26.8 40.7Q27.4 38.8 28.9 37.5Q30.3 36.2 32.3 36.0ZM69.3 37.6L69.3 37.6Q69.3 37.6 69.3 37.6L69.3 37.6Q70.5 37.2 71.5 37.8L71.5 37.8Q72.6 38.2 73.1 39.3L73.1 39.3Q73.1 39.3 73.3 39.7L73.3 39.7L73.4 49.9Q73.4 60.0 73.2 60.4L73.2 60.4Q72.6 61.9 71.2 62.4L71.2 62.4Q70.2 62.7 69.2 62.3L69.2 62.3Q68.9 62.2 64.9 59.4Q60.9 56.6 60.4 56.2L60.4 56.2Q59.5 55.5 59.3 54.3L59.3 54.3Q59.3 53.8 59.3 50Q59.3 46.2 59.3 45.7L59.3 45.7Q59.5 44.6 60.2 43.9L60.2 43.9Q60.6 43.6 64.8 40.6Q69.0 37.7 69.3 37.6Z' },
    closure: { c: '#DC2626', s: 28, d: 'M48.4 26.9L48.4 26.9Q56.2 26.3 62.7 30.6L62.7 30.6Q64.6 31.9 66.4 33.7L66.4 33.7Q72.0 39.2 73.1 47.3L73.1 47.3Q73.2 48.1 73.2 50.0Q73.2 51.9 73.1 52.7L73.1 52.7Q72.0 60.8 66.4 66.4Q60.8 72.0 52.7 73.1L52.7 73.1Q51.9 73.2 50.0 73.2Q48.1 73.2 47.3 73.1L47.3 73.1Q39.2 72.0 33.6 66.4L33.6 66.4Q28.0 60.8 27.0 52.8L27.0 52.8Q25.9 44.4 30.6 37.3L30.6 37.3Q33.7 32.7 38.3 29.9Q43.0 27.2 48.4 26.9ZM43.6 41.3L43.6 41.3Q43.6 41.3 43.6 41.3L43.6 41.3Q43.0 40.9 42.2 41.3L42.2 41.3Q41.5 41.5 41.3 42.2L41.3 42.2Q41.0 42.9 41.3 43.6L41.3 43.6Q41.4 43.9 44.4 47.0L44.4 47.0Q44.4 47.0 47.4 50.0L47.4 50.0L44.4 53.0Q41.4 56.0 41.3 56.3L41.3 56.3Q41.0 57.0 41.3 57.8L41.3 57.8Q41.5 58.5 42.2 58.7L42.2 58.7Q42.9 59.0 43.6 58.7L43.6 58.7Q43.9 58.7 46.9 55.6L46.9 55.6Q46.9 55.6 50.0 52.5L50.0 52.5L53.1 55.6Q55.6 58.1 56.2 58.6Q56.8 59.0 57.4 58.9L57.4 58.9Q58.3 58.8 58.7 58.0Q59.1 57.2 58.8 56.4L58.8 56.4Q58.7 56.1 55.6 53.1L55.6 53.1Q55.6 53.1 52.6 50.0L52.6 50.0L55.6 47.0Q58.6 43.9 58.7 43.6L58.7 43.6Q59.0 42.9 58.7 42.2L58.7 42.2Q58.5 41.5 57.8 41.3L57.8 41.3Q57.0 40.9 56.4 41.3L56.4 41.3Q56.0 41.4 53.0 44.4L53.0 44.4Q53.0 44.4 50.0 47.4L50.0 47.4L47.0 44.4Q44.0 41.4 43.6 41.3Z' },
    partial: { c: '#F59E0B', s: 28, d: 'M48.4 26.9L48.4 26.9Q56.2 26.3 62.7 30.6L62.7 30.6Q64.6 31.9 66.4 33.7L66.4 33.7Q72.0 39.2 73.1 47.3L73.1 47.3Q73.2 48.1 73.2 50.0Q73.2 51.9 73.1 52.7L73.1 52.7Q72.0 60.8 66.4 66.4Q60.8 72.0 52.7 73.1L52.7 73.1Q51.9 73.2 50.0 73.2Q48.1 73.2 47.3 73.1L47.3 73.1Q39.2 72.0 33.6 66.4L33.6 66.4Q28.0 60.8 27.0 52.8L27.0 52.8Q25.9 44.4 30.6 37.3L30.6 37.3Q33.7 32.7 38.3 29.9Q43.0 27.2 48.4 26.9ZM43.6 41.3L43.6 41.3Q43.6 41.3 43.6 41.3L43.6 41.3Q43.0 40.9 42.2 41.3L42.2 41.3Q41.5 41.5 41.3 42.2L41.3 42.2Q41.0 42.9 41.3 43.6L41.3 43.6Q41.4 43.9 44.4 47.0L44.4 47.0Q44.4 47.0 47.4 50.0L47.4 50.0L44.4 53.0Q41.4 56.0 41.3 56.3L41.3 56.3Q41.0 57.0 41.3 57.8L41.3 57.8Q41.5 58.5 42.2 58.7L42.2 58.7Q42.9 59.0 43.6 58.7L43.6 58.7Q43.9 58.7 46.9 55.6L46.9 55.6Q46.9 55.6 50.0 52.5L50.0 52.5L53.1 55.6Q55.6 58.1 56.2 58.6Q56.8 59.0 57.4 58.9L57.4 58.9Q58.3 58.8 58.7 58.0Q59.1 57.2 58.8 56.4L58.8 56.4Q58.7 56.1 55.6 53.1L55.6 53.1Q55.6 53.1 52.6 50.0L52.6 50.0L55.6 47.0Q58.6 43.9 58.7 43.6L58.7 43.6Q59.0 42.9 58.7 42.2L58.7 42.2Q58.5 41.5 57.8 41.3L57.8 41.3Q57.0 40.9 56.4 41.3L56.4 41.3Q56.0 41.4 53.0 44.4L53.0 44.4Q53.0 44.4 50.0 47.4L50.0 47.4L47.0 44.4Q44.0 41.4 43.6 41.3Z' },
    crash: { c: '#EF4444', s: 28, d: 'M49.1 28.9L49.1 28.9Q50.3 28.6 51.5 29.1L51.5 29.1Q51.6 29.1 51.6 29.2L51.6 29.2Q52.4 29.6 53.6 31.6Q54.8 33.6 61.2 45.5L61.2 45.5Q62.1 47.3 62.7 48.2L62.7 48.2Q72.4 66.3 72.5 66.9L72.5 66.9Q72.7 67.9 72.3 69.0L72.3 69.0Q71.8 70.4 70.4 71.0L70.4 71.0L69.8 71.2L50.0 71.2L30.2 71.2L29.6 71.0Q28.2 70.4 27.6 69.0L27.6 69.0Q27.3 67.9 27.5 66.9L27.5 66.9Q27.6 66.3 37.1 48.8Q46.5 31.4 46.8 30.8L46.8 30.8Q47.7 29.2 49.1 28.9ZM51.0 41.0L51.0 41.0Q50.0 40.6 48.9 41.1Q47.9 41.5 47.7 42.6L47.7 42.6Q47.5 43.0 47.9 50.2Q48.3 57.4 48.4 57.7L48.4 57.7Q49.1 59.0 50.5 58.6L50.5 58.6Q51.2 58.4 51.6 57.7L51.6 57.7Q51.7 57.4 52.1 50.2Q52.4 43.0 52.4 42.8L52.4 42.8Q52.1 41.5 51.0 41.0ZM50.8 61.5L50.8 61.5Q50.8 61.5 50.8 61.5L50.8 61.5Q50.5 61.4 50.0 61.4Q49.4 61.4 49.2 61.5L49.2 61.5Q47.8 62.1 47.8 63.5L47.8 63.5Q47.8 64.5 48.6 65.2L48.6 65.2Q49.3 65.9 50.0 65.9Q50.7 65.9 51.4 65.2L51.4 65.2Q52.2 64.5 52.2 63.5L52.2 63.5Q52.2 62.1 50.8 61.5Z' },
    work: { c: '#F59E0B', s: 28, d: 'M48.0 25.2L48.0 25.2Q50.5 24.7 53.3 25.3L53.3 25.3Q56.5 26.0 60.3 28.3Q64.1 30.6 66.5 33.3L66.5 33.3Q68.1 34.9 68.6 35.8Q69.0 36.6 69.0 37.6L69.0 37.6L69.1 38.5L69.5 38.4Q69.9 38.2 70.5 38.2L70.5 38.2Q71.3 38.2 71.8 38.6Q72.4 39.0 74.3 40.8L74.3 40.8Q76.1 42.6 76.4 43.2Q76.7 43.8 76.7 44.5L76.7 44.5Q76.6 45.1 76.5 45.4L76.5 45.4Q76.3 45.8 72.9 49.1Q69.6 52.3 69.3 52.6L69.3 52.6Q68.4 53.0 67.5 52.7L67.5 52.7Q66.8 52.6 64.6 50.3Q62.4 48.1 62.2 47.8Q62.0 47.5 61.9 47.1L61.9 47.1Q61.8 46.1 62.4 45.1L62.4 45.1Q62.8 44.6 62.7 44.5Q62.6 44.4 61.9 44.4Q61.3 44.3 60.5 44.6L60.5 44.6Q59.8 45.1 57.6 46.9L57.6 46.9Q56.5 47.9 56.2 48.1L56.2 48.1Q55.5 48.4 54.6 48.0L54.6 48.0Q54.3 47.8 52.2 45.7Q50.2 43.6 49.9 43.3L49.9 43.3Q49.6 42.5 50.1 41.7L50.1 41.7Q50.3 41.4 51.0 40.3Q51.7 39.3 52.1 38.6Q52.4 37.8 52.3 37.1Q52.3 36.4 52.1 35.7L52.1 35.7Q51.4 33.1 48.3 32.0L48.3 32.0Q46.0 31.3 44.0 31.8L44.0 31.8Q42.8 32.3 42.2 32.1L42.2 32.1Q41.4 31.8 41.1 31.0Q40.8 30.1 41.4 29.4L41.4 29.4Q42.4 27.9 43.7 27.0L43.7 27.0Q45.6 25.7 48.0 25.2ZM46.4 44.6L46.4 44.6Q46.4 44.6 46.4 44.6L46.4 44.6Q46.7 44.5 47.4 44.6L47.4 44.6Q48.4 44.6 48.9 45.0Q49.5 45.4 51.2 47.1L51.2 47.1Q53.0 48.9 53.3 49.4Q53.6 50.0 53.6 51.0L53.6 51.0Q53.6 52.2 52.6 53.5Q51.6 54.7 43.8 62.9L43.8 62.9Q34.7 72.8 33.9 73.7L33.9 73.7Q32.2 75.2 30.5 75.0L30.5 75.0Q29.7 74.8 29.1 74.3Q28.5 73.9 26.4 71.8L26.4 71.8Q24.2 69.4 23.7 68.8Q23.3 68.2 23.3 67.1L23.3 67.1Q23.3 66.2 23.5 65.6Q23.7 65.1 24.0 64.7Q24.3 64.4 33.5 55.9L33.5 55.9Q43.8 46.4 43.9 46.3L43.9 46.3Q45.5 44.9 46.4 44.6Z' },
    weather: { c: '#3B82F6', s: 28, d: 'M47.9 30.5L47.9 30.5Q47.9 30.5 47.9 30.5L47.9 30.5Q48.7 30.4 50.4 30.5Q52.2 30.5 53.0 30.6L53.0 30.6Q60.4 32.0 64.5 38.3L64.5 38.3Q66.3 41.0 67.5 45.6L67.5 45.6Q67.7 46.6 69.2 46.9L69.2 46.9Q73.5 48.1 75.9 50.9Q78.3 53.6 78.6 57.5L78.6 57.5Q78.7 60.8 77.3 63.4L77.3 63.4Q75.1 68.1 69.0 69.3L69.0 69.3Q69.0 69.3 67.9 69.6L67.9 69.6L51.2 69.6L34.5 69.6L33.5 69.3Q30.2 68.8 27.7 67.0L27.7 67.0Q22.9 63.9 21.6 58.2L21.6 58.2Q21.5 57.2 21.4 55.4L21.4 55.4Q21.4 52.8 22.1 50.9L22.1 50.9Q23.2 47.5 26.1 45.0Q28.9 42.6 32.9 41.6L32.9 41.6Q33.9 41.3 34.2 41.1Q34.5 40.8 35.0 39.8L35.0 39.8Q37.8 34.6 42.5 32.2L42.5 32.2Q45.0 31.0 47.9 30.5Z' },
    hazard: { c: '#F97316', s: 28, d: 'M49.1 28.7L49.1 28.7Q49.9 28.5 50.8 28.7L50.8 28.7Q52.8 29.0 53.4 31.0L53.4 31.0Q53.6 31.6 53.2 45.2L53.2 45.2Q52.7 56.7 52.6 57.0Q52.5 57.3 52.2 57.9L52.2 57.9Q51.4 58.9 50.0 58.9Q48.7 58.9 47.9 57.8L47.9 57.8Q47.6 57.3 47.5 56.9Q47.4 56.6 46.9 44.3Q46.5 32.1 46.5 31.5Q46.6 30.9 46.8 30.7L46.8 30.7Q47.6 29.0 49.1 28.7ZM49.1 64.4L49.1 64.4Q49.1 64.4 49.1 64.4L49.1 64.4Q50.0 64.3 50.8 64.4L50.8 64.4Q52.0 64.6 52.8 65.6L52.8 65.6Q53.7 66.8 53.5 68.4Q53.3 69.9 51.9 70.8L51.9 70.8Q51.2 71.4 50.0 71.4Q48.9 71.4 48.1 70.8L48.1 70.8Q47.0 70.2 46.6 68.9Q46.2 67.7 46.7 66.6L46.7 66.6Q47.4 64.8 49.1 64.4Z' },
    chains: { c: '#DC2626', s: 28, d: 'M35.3 36.8L35.3 36.8Q35.9 36.7 40.2 36.7L40.2 36.7L44.3 36.7L44.9 36.9Q46.4 37.6 46.4 39.2L46.4 39.2Q46.4 40.9 44.8 41.7L44.8 41.7Q44.2 41.9 40.1 42.0Q35.9 42.0 35.3 42.2L35.3 42.2Q33.2 42.8 31.6 44.5Q30.1 46.1 29.7 48.2L29.7 48.2Q29.4 49.9 29.7 51.7L29.7 51.7Q30.5 55.4 33.9 57.2L33.9 57.2Q35.7 58.1 41.2 58.1L41.2 58.1Q44.5 58.1 44.9 58.2L44.9 58.2Q45.8 58.6 46.2 59.5L46.2 59.5Q46.4 59.9 46.4 60.7Q46.4 61.4 46.2 61.8L46.2 61.8Q45.8 62.7 44.9 63.1L44.9 63.1Q44.4 63.3 40.3 63.3L40.3 63.3Q35.4 63.3 33.6 62.8L33.6 62.8Q30.0 61.7 27.5 58.8L27.5 58.8Q23.6 54.5 24.2 48.8L24.2 48.8Q24.7 43.5 28.7 39.9L28.7 39.9Q31.5 37.4 35.3 36.8ZM55.1 36.9L55.1 36.9L55.7 36.7L59.7 36.7Q64.5 36.7 66.3 37.1L66.3 37.1Q69.2 38.0 71.3 39.9L71.3 39.9Q75.3 43.5 75.8 48.8L75.8 48.8Q76.2 52.7 74.3 56.1L74.3 56.1Q71.2 61.9 64.7 63.1L64.7 63.1Q63.8 63.3 59.7 63.3Q55.6 63.3 55.1 63.1L55.1 63.1Q54.2 62.7 53.8 61.8L53.8 61.8Q53.6 61.4 53.6 60.7Q53.6 59.9 53.8 59.5L53.8 59.5Q54.2 58.6 55.1 58.2L55.1 58.2Q55.5 58.1 58.8 58.1L58.8 58.1Q63.6 58.1 64.9 57.6L64.9 57.6Q68.3 56.6 69.8 53.3L69.8 53.3Q70.4 51.8 70.4 49.9L70.4 49.9Q70.4 48.9 70.3 48.2L70.3 48.2Q69.9 46.1 68.4 44.5Q66.9 42.8 64.7 42.2L64.7 42.2Q64.1 42.0 59.9 42.0Q55.8 41.9 55.3 41.7L55.3 41.7Q53.6 40.9 53.6 39.2L53.6 39.2Q53.6 37.6 55.1 36.9ZM39.6 47.4L39.6 47.4Q39.6 47.4 39.6 47.4L39.6 47.4Q39.9 47.3 50.1 47.3Q60.4 47.3 60.8 47.5L60.8 47.5Q62.6 48.0 62.6 49.9Q62.6 51.8 60.8 52.4L60.8 52.4Q60.4 52.6 50.1 52.6L50.1 52.6Q41.5 52.6 40.4 52.6Q39.2 52.5 38.5 52.0L38.5 52.0Q37.6 51.2 37.6 49.9L37.6 49.9Q37.6 49.3 37.8 48.8L37.8 48.8Q38.5 47.7 39.6 47.4Z' },
    delay: { c: '#F97316', s: 28, d: 'M48.4 26.9L48.4 26.9Q50.8 26.7 53.0 27.0L53.0 27.0Q57.6 27.6 61.6 29.9Q65.7 32.2 68.4 35.9L68.4 35.9Q74.6 44.1 72.9 54.0L72.9 54.0Q71.8 59.5 68.4 64.1L68.4 64.1Q66.6 66.6 64.0 68.4L64.0 68.4Q59.1 72.1 53.1 73.0L53.1 73.0Q51.9 73.2 50.0 73.2Q48.1 73.2 46.8 73.0L46.8 73.0Q40.8 72.1 35.9 68.4L35.9 68.4Q33.3 66.6 31.6 64.1L31.6 64.1Q27.9 59.1 27.0 53.1L27.0 53.1Q26.5 50.0 27.0 46.9L27.0 46.9Q27.8 41.6 30.6 37.2Q33.5 32.8 38.0 30.1L38.0 30.1Q42.8 27.2 48.4 26.9ZM51.0 34.3L51.0 34.3Q51.0 34.3 51.0 34.3L51.0 34.3Q49.4 33.2 48.4 34.8L48.4 34.8Q48.4 34.8 48.2 35.1L48.2 35.1L48.2 43.7L48.2 52.2L48.4 52.7Q48.7 53.1 49.1 53.3L49.1 53.3Q49.1 53.3 49.5 53.6L49.5 53.6L55.0 53.6Q61.2 53.7 61.8 53.1L61.8 53.1Q62.5 52.6 62.4 51.6Q62.4 50.5 61.5 50.2L61.5 50.2Q61.0 50.0 56.4 50.0L56.4 50.0Q56.4 50.0 51.8 50.0L51.8 50.0L51.8 42.6L51.8 35.1L51.5 34.8Q51.3 34.5 51.0 34.3Z' },
    fire: { c: '#EA580C', s: 28, d: 'M44.2 26.8L44.2 26.8Q45.4 26.2 48.5 27.2L48.5 27.2Q53.1 28.7 57.3 33.0L57.3 33.0Q64.6 40.2 66.3 51.2L66.3 51.2Q67.1 56.4 66.4 60.0L66.4 60.0Q65.1 66.1 60.1 70.0L60.1 70.0Q54.2 74.6 46.7 73.1L46.7 73.1Q41.2 72.0 37.5 67.7Q33.8 63.5 33.3 58.0L33.3 58.0Q33.0 55.1 34.1 52.1L34.1 52.1Q35.0 49.3 38.4 44.0L38.4 44.0Q39.7 42.0 40.4 40.8L40.4 40.8Q44.4 34.3 43.5 29.3L43.5 29.3Q43.2 28.0 43.4 27.5Q43.7 27.0 44.2 26.8ZM49.4 51.3L49.4 51.3Q49.4 51.3 49.4 51.3L49.4 51.3Q48.8 50.8 48.4 51.3L48.4 51.3Q48.2 51.5 47.9 52.4Q47.6 53.4 46.7 55.2L46.7 55.2Q44.9 59.1 44.9 61.7L44.9 61.7Q44.9 65.4 46.7 67.1L46.7 67.1Q48.0 68.4 50.0 68.4L50.0 68.4Q53.6 68.4 54.7 64.4L54.7 64.4Q54.9 63.5 54.9 61.9Q54.9 60.4 54.7 59.4L54.7 59.4Q54.1 56.9 52.5 54.5L52.5 54.5Q50.9 52.2 49.4 51.3Z' },
    rxfire: { c: '#F59E0B', s: 28, d: 'M44.2 26.8L44.2 26.8Q45.4 26.2 48.5 27.2L48.5 27.2Q53.1 28.7 57.3 33.0L57.3 33.0Q64.6 40.2 66.3 51.2L66.3 51.2Q67.1 56.4 66.4 60.0L66.4 60.0Q65.1 66.1 60.1 70.0L60.1 70.0Q54.2 74.6 46.7 73.1L46.7 73.1Q41.2 72.0 37.5 67.7Q33.8 63.5 33.3 58.0L33.3 58.0Q33.0 55.1 34.1 52.1L34.1 52.1Q35.0 49.3 38.4 44.0L38.4 44.0Q39.7 42.0 40.4 40.8L40.4 40.8Q44.4 34.3 43.5 29.3L43.5 29.3Q43.2 28.0 43.4 27.5Q43.7 27.0 44.2 26.8ZM49.4 51.3L49.4 51.3Q49.4 51.3 49.4 51.3L49.4 51.3Q48.8 50.8 48.4 51.3L48.4 51.3Q48.2 51.5 47.9 52.4Q47.6 53.4 46.7 55.2L46.7 55.2Q44.9 59.1 44.9 61.7L44.9 61.7Q44.9 65.4 46.7 67.1L46.7 67.1Q48.0 68.4 50.0 68.4L50.0 68.4Q53.6 68.4 54.7 64.4L54.7 64.4Q54.9 63.5 54.9 61.9Q54.9 60.4 54.7 59.4L54.7 59.4Q54.1 56.9 52.5 54.5L52.5 54.5Q50.9 52.2 49.4 51.3Z' },
    bridge: { c: '#7C3AED', s: 26, d: 'M34.4 53.4L38.8 53.4L38.8 46.5Q36.4 45.3 34.4 43.8L34.4 43.8L34.4 53.4ZM34.4 57.8L34.4 62.3L29.9 62.3L29.9 57.8L25.4 57.8L25.4 53.4L29.9 53.4L29.9 37.7L34.4 37.7L34.4 40.9Q37.4 43.7 41.5 45.2Q45.5 46.7 50 46.7Q54.5 46.7 58.5 45.2Q62.6 43.7 65.6 40.9L65.6 40.9L65.6 37.7L70.1 37.7L70.1 53.4L74.6 53.4L74.6 57.8L70.1 57.8L70.1 62.3L65.6 62.3L65.6 57.8L34.4 57.8ZM61.2 46.5L61.2 46.5L61.2 53.4L65.6 53.4L65.6 43.8Q63.6 45.3 61.2 46.5ZM54.5 53.4L58.9 53.4L58.9 47.3Q56.9 48.2 54.5 48.6L54.5 48.6L54.5 53.4ZM47.8 53.4L52.2 53.4L52.2 48.8L50 48.9L47.8 48.8L47.8 53.4ZM41.1 53.4L45.5 53.4L45.5 48.6Q43.1 48.2 41.1 47.3L41.1 47.3L41.1 53.4Z' },
    bridgeup: { c: '#DC2626', s: 26, d: 'M34.4 53.4L38.8 53.4L38.8 46.5Q36.4 45.3 34.4 43.8L34.4 43.8L34.4 53.4ZM34.4 57.8L34.4 62.3L29.9 62.3L29.9 57.8L25.4 57.8L25.4 53.4L29.9 53.4L29.9 37.7L34.4 37.7L34.4 40.9Q37.4 43.7 41.5 45.2Q45.5 46.7 50 46.7Q54.5 46.7 58.5 45.2Q62.6 43.7 65.6 40.9L65.6 40.9L65.6 37.7L70.1 37.7L70.1 53.4L74.6 53.4L74.6 57.8L70.1 57.8L70.1 62.3L65.6 62.3L65.6 57.8L34.4 57.8ZM61.2 46.5L61.2 46.5L61.2 53.4L65.6 53.4L65.6 43.8Q63.6 45.3 61.2 46.5ZM54.5 53.4L58.9 53.4L58.9 47.3Q56.9 48.2 54.5 48.6L54.5 48.6L54.5 53.4ZM47.8 53.4L52.2 53.4L52.2 48.8L50 48.9L47.8 48.8L47.8 53.4ZM41.1 53.4L45.5 53.4L45.5 48.6Q43.1 48.2 41.1 47.3L41.1 47.3L41.1 53.4Z' },
    other: { c: '#6B7280', s: 28, d: 'M48.4 26.9L48.4 26.9Q56.2 26.3 62.7 30.6L62.7 30.6Q64.6 31.9 66.4 33.7L66.4 33.7Q72.0 39.2 73.1 47.3L73.1 47.3Q73.2 48.1 73.2 50.0Q73.2 51.9 73.1 52.7L73.1 52.7Q72.0 60.8 66.4 66.4Q60.8 72.0 52.7 73.1L52.7 73.1Q51.9 73.2 50.0 73.2Q48.1 73.2 47.3 73.1L47.3 73.1Q39.2 72.0 33.6 66.4L33.6 66.4Q28.0 60.8 27.0 52.8L27.0 52.8Q25.9 44.4 30.6 37.3L30.6 37.3Q33.7 32.7 38.3 29.9Q43.0 27.2 48.4 26.9ZM51.1 37.8L51.1 37.8Q50.2 37.3 49.3 37.6L49.3 37.6Q48.2 37.9 47.8 39.0L47.8 39.0Q47.5 39.5 47.9 47.0L47.9 47.0Q48.2 54.1 48.4 54.4L48.4 54.4Q48.9 55.4 50.0 55.4L50.0 55.4Q50.7 55.4 51.2 55.0L51.2 55.0Q51.6 54.6 51.7 53.8Q51.8 53.1 52.0 48.6L52.0 48.6Q52.5 39.5 52.2 38.9L52.2 38.9Q51.9 38.3 51.1 37.8ZM50.7 58.1L50.7 58.1Q50.7 58.1 50.7 58.1L50.7 58.1Q50.0 57.9 49.3 58.1L49.3 58.1Q47.8 58.6 47.8 60.2L47.8 60.2Q47.8 61.2 48.5 61.9L48.5 61.9Q50.0 63.3 51.4 61.9L51.4 61.9Q52.2 61.2 52.2 60.2L52.2 60.2Q52.2 58.6 50.7 58.1Z' },
    vfire: { c: '#DC2626', s: 28, d: 'M44.2 26.8L44.2 26.8Q45.4 26.2 48.5 27.2L48.5 27.2Q53.1 28.7 57.3 33.0L57.3 33.0Q64.6 40.2 66.3 51.2L66.3 51.2Q67.1 56.4 66.4 60.0L66.4 60.0Q65.1 66.1 60.1 70.0L60.1 70.0Q54.2 74.6 46.7 73.1L46.7 73.1Q41.2 72.0 37.5 67.7Q33.8 63.5 33.3 58.0L33.3 58.0Q33.0 55.1 34.1 52.1L34.1 52.1Q35.0 49.3 38.4 44.0L38.4 44.0Q39.7 42.0 40.4 40.8L40.4 40.8Q44.4 34.3 43.5 29.3L43.5 29.3Q43.2 28.0 43.4 27.5Q43.7 27.0 44.2 26.8ZM49.4 51.3L49.4 51.3Q49.4 51.3 49.4 51.3L49.4 51.3Q48.8 50.8 48.4 51.3L48.4 51.3Q48.2 51.5 47.9 52.4Q47.6 53.4 46.7 55.2L46.7 55.2Q44.9 59.1 44.9 61.7L44.9 61.7Q44.9 65.4 46.7 67.1L46.7 67.1Q48.0 68.4 50.0 68.4L50.0 68.4Q53.6 68.4 54.7 64.4L54.7 64.4Q54.9 63.5 54.9 61.9Q54.9 60.4 54.7 59.4L54.7 59.4Q54.1 56.9 52.5 54.5L52.5 54.5Q50.9 52.2 49.4 51.3Z' },
    road: { c: '#3B82F6', s: 22, d: 'M47.9 30.5L47.9 30.5Q47.9 30.5 47.9 30.5L47.9 30.5Q48.7 30.4 50.4 30.5Q52.2 30.5 53.0 30.6L53.0 30.6Q60.4 32.0 64.5 38.3L64.5 38.3Q66.3 41.0 67.5 45.6L67.5 45.6Q67.7 46.6 69.2 46.9L69.2 46.9Q73.5 48.1 75.9 50.9Q78.3 53.6 78.6 57.5L78.6 57.5Q78.7 60.8 77.3 63.4L77.3 63.4Q75.1 68.1 69.0 69.3L69.0 69.3Q69.0 69.3 67.9 69.6L67.9 69.6L51.2 69.6L34.5 69.6L33.5 69.3Q30.2 68.8 27.7 67.0L27.7 67.0Q22.9 63.9 21.6 58.2L21.6 58.2Q21.5 57.2 21.4 55.4L21.4 55.4Q21.4 52.8 22.1 50.9L22.1 50.9Q23.2 47.5 26.1 45.0Q28.9 42.6 32.9 41.6L32.9 41.6Q33.9 41.3 34.2 41.1Q34.5 40.8 35.0 39.8L35.0 39.8Q37.8 34.6 42.5 32.2L42.5 32.2Q45.0 31.0 47.9 30.5Z' }
  };
/* map-icons:end */
  var CODE = { CL: 'closure', AC: 'crash', IN: 'crash', RW: 'work', WE: 'weather', HZ: 'hazard', OT: 'other' };
  var BRIDGES = /\/(bridges|seattle-drawbridges|drawbridges)\//.test(location.pathname);
  var PLAIN = /^\/truck-restrictions\//.test(location.pathname); // its colors mean height, weight and so on
  function kindOf(l) {
    if (l._mcKind !== undefined) return l._mcKind;
    var o = l.options, f = String(o.fillColor || '').toLowerCase(), k = null;
    if (PLAIN || (L.Circle && l instanceof L.Circle)) k = null;
    else if (o.mi !== undefined) k = ICONS[o.mi] ? o.mi : CODE[o.mi] || (o.mi ? 'other' : null);
    else if (f === '#5b7083' || f === '#0f7a4f' || f === '#1d6fd1' || f === '#c2410c') k = 'camera';
    else if (f === '#7c3aed') k = o.color === '#4c1d95' || BRIDGES ? 'bridge' : 'camera';
    else if (f === '#dc2626' && o.color === '#4c1d95') k = 'bridgeup';
    else if (f === '#ea580c' || (f === '#b91c1c' && o.color === '#7f1d1d')) k = 'fire';
    else if (f === '#9ca3af') k = 'rxfire';
    return (l._mcKind = k);
  }
  // Pin radius in pixels at this zoom, or 0 for a circle that is not one of ours.
  function pinR(l) {
    var k = kindOf(l), z;
    if (!k || !l._map) return 0;
    // Tell the map key (end of this file) that this map draws app symbols.
    z = l._map._container;
    if (z && !z.__mcSym) { z.__mcSym = true; z.dispatchEvent(new Event('mcsym')); }
    z = l._map.getZoom();
    if (k === 'fire') return Math.max(9, Math.min(15, l._radius || 9));
    return ICONS[k].s / 2 * (z >= 10 ? 1 : z >= 7 ? 0.82 : 0.68) * (l._mcPicked ? 1.25 : 1);
  }
  var CM = L.CircleMarker.prototype, bounds0 = CM._updateBounds, hit0 = CM._containsPoint, style0 = CM.setStyle;
  CM.setStyle = function (s) {
    // A page marks the open camera by changing its border. The pin grows, as in the app.
    kindOf(this);
    if (s && s.color) this._mcPicked = !!this._mcKind && !/^#fff(fff)?$/i.test(s.color);
    return style0.apply(this, arguments);
  };
  CM._updateBounds = function () {
    var r = pinR(this);
    if (!r) return bounds0.apply(this, arguments);
    r += 6; this._pxBounds = new L.Bounds(this._point.subtract([r, r]), this._point.add([r, r]));
  };
  CM._containsPoint = function (p) {
    var r = pinR(this);
    if (!r) return hit0.apply(this, arguments);
    return this._mcMode !== 2 && p.distanceTo(this._point) <= (this._mcMode === 1 ? 5 : r) + Math.min(8, this._clickTolerance());
  };

  // Who gets a pin. Runs once per zoom or change, over the circles one renderer holds.
  function arrange(rd) {
    var z = rd._map.getZoom(), cells = {}, C = 32, changed = [];
    Object.keys(rd._layers).forEach(function (id) {
      var l = rd._layers[id], r = pinR(l), mode = 0, p = l._point;
      if (!r || !p) return;
      if (l._mcKind !== 'fire' && z < 14) {
        var cam = l._mcKind === 'camera', cx = Math.floor(p.x / C), cy = Math.floor(p.y / C), near = Infinity;
        for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) (cells[(cx + i) + ',' + (cy + j)] || []).forEach(function (q) {
          if (q.cam === cam) near = Math.min(near, p.distanceTo(q.p));
        });
        // Only cameras are ever held back. An alert that overlaps another still shows as a dot.
        if (near < r * 2) mode = cam && near < r + 3 ? 2 : 1;
        if (!mode) (cells[cx + ',' + cy] = cells[cx + ',' + cy] || []).push({ p: p, cam: cam });
      }
      if (l._mcPicked) mode = 0;
      if ((l._mcMode || 0) !== mode) changed.push(l);
      l._mcMode = mode;
    });
    rd._mcZoom = z; rd._mcDirty = false;
    return changed;
  }
  function stale(rd) { return rd._map && (rd._mcDirty || rd._mcZoom !== rd._map.getZoom()); }

  var CV = L.Canvas && L.Canvas.prototype, SV = L.SVG && L.SVG.prototype;
  if (CV) {
    ['_addPath', '_removePath'].forEach(function (n) { var f = CV[n]; CV[n] = function () { this._mcDirty = true; return f.apply(this, arguments); }; });
    var draw0 = CV._draw, circ0 = CV._updateCircle, shapes = {};
    CV._draw = function () { if (stale(this)) arrange(this); return draw0.apply(this, arguments); };
    CV._updateCircle = function (l) {
      var r = pinR(l);
      if (!r) return circ0.apply(this, arguments);
      if (!this._drawing || l._empty() || l._mcMode === 2) return;
      var c = this._ctx, p = l._point, k = l._mcKind, ic = ICONS[k], o = l.options;
      c.save();
      if (c.setLineDash) c.setLineDash([]); // a dashed ring drawn before this one leaves its dashes on
      c.globalAlpha = o.fillOpacity < 0.6 ? 0.5 : k === 'road' || k === 'bridge' ? 0.8 : 1;
      c.translate(p.x, p.y);
      if (k === 'fire') {
        c.font = Math.round(r * 1.7) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText('\uD83D\uDD25', 0, 1);
        return c.restore();
      }
      var dot = l._mcMode === 1, R = dot ? 4 : r - 1;
      if (k === 'closure' && !dot && l._map.getZoom() >= 10) {
        c.save(); c.globalAlpha *= 0.5; c.beginPath(); c.arc(0, 0, r + 2, 0, 7); c.lineWidth = 2; c.strokeStyle = ic.c; c.stroke(); c.restore();
      }
      c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = ic.c; c.fill();
      c.lineWidth = dot ? 1.5 : 2; c.strokeStyle = l._mcPicked ? '#0E1116' : '#fff'; c.stroke();
      if (!dot && window.Path2D) {
        var s = r / 50; c.scale(s, s); c.translate(-50, -50);
        c.fillStyle = '#fff'; c.fill(shapes[k] || (shapes[k] = new Path2D(ic.d)));
      }
      c.restore();
    };
  }
  if (SV) {
    // Maps that draw with SVG paint the same pins through a fill pattern.
    var defs = function () {
      if (document.getElementById('mc-pins')) return;
      var d = document.createElement('div');
      d.id = 'mc-pins'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      d.innerHTML = '<svg width="0" height="0"><defs>' + Object.keys(ICONS).map(function (k) {
        return '<pattern id="mcp-' + k + '" width="1" height="1" viewBox="0 0 100 100">' + (k === 'fire'
          ? '<text x="50" y="82" font-size="84" text-anchor="middle">\uD83D\uDD25</text>'
          : '<rect width="100" height="100" fill="' + ICONS[k].c + '"/><path fill="#fff" d="' + ICONS[k].d + '"/>') + '</pattern>';
      }).join('') + '</defs></svg>';
      document.body.appendChild(d);
    };
    var later = function (rd) {
      rd._mcDirty = true;
      if (rd._mcRaf) return;
      rd._mcRaf = requestAnimationFrame(function () {
        rd._mcRaf = 0;
        if (rd._map && stale(rd)) arrange(rd).forEach(function (l) { rd._updateCircle(l); rd._updateStyle(l); });
      });
    };
    ['_addPath', '_removePath'].forEach(function (n) { var f = SV[n]; SV[n] = function () { var x = f.apply(this, arguments); later(this); return x; }; });
    var scirc0 = SV._updateCircle, sstyle0 = SV._updateStyle;
    SV._updateCircle = function (l) {
      var r = pinR(l), keep = l._radius;
      if (!r) return scirc0.apply(this, arguments);
      if (this._mcZoom !== this._map.getZoom()) later(this);
      if (l._mcMode === 2) return this._setPath(l, 'M0 0');
      l._radius = l._mcMode === 1 ? 4 : r - 1;
      scirc0.apply(this, arguments);
      l._radius = keep;
    };
    SV._updateStyle = function (l) {
      sstyle0.apply(this, arguments);
      if (!l._path || !(l instanceof L.CircleMarker) || !kindOf(l)) return;
      defs();
      var k = l._mcKind, p = l._path;
      p.setAttribute('fill', l._mcMode === 1 ? ICONS[k].c : 'url(#mcp-' + k + ')');
      p.setAttribute('fill-opacity', l.options.fillOpacity < 0.6 ? 0.5 : k === 'road' || k === 'bridge' ? 0.8 : 1);
      p.setAttribute('stroke', k === 'fire' ? 'none' : '#fff');
      p.setAttribute('stroke-width', l._mcMode === 1 ? 1.5 : 2);
    };
  }
  // HTML pins (.mi) shrink with the same zoom steps, in map-kit.css.
  function level(m) {
    var c = m.getContainer(), f = function () { var z = m.getZoom(); c.classList.toggle('mi-mid', z < 10); c.classList.toggle('mi-far', z < 7); };
    m.on('zoomend viewreset', f); if (m._loaded) f(); else m.whenReady(f);
  }
  if (window.MCMaps) MCMaps.each(level);
  window.MCIcons = ICONS;
})();

/* 0a. Own-map switch (default off). assets/map-switch.js reads assets/map-switch.json and, only for a
   page group set to "own" (or ?map=own for testing), swaps the base tiles for our own map. With the
   shipped config every page keeps its current map. Kill switch: "killSwitch": true in that file. */
(function () {
  if (window.MCMapSwitch || document.querySelector('script[src*="map-switch.js"]')) return;
  var s = document.createElement('script');
  s.src = '/assets/map-switch.js?v=20261230a';
  s.async = true;
  document.head.appendChild(s);
})();

/* 0b. Weather radar loop, shared by every map (window.MCRadar). Leah 12/19: "How can we
   creatively get the weather Doppler to be faster on both mobile and web?"
   What makes it faster, with no change to how it looks:
   - The frame you see ("Radar now") loads first. The five older frames wait until it is
     in, so they no longer queue ahead of it on a slow phone connection. Before this, the
     oldest frame was asked for first and "now" last.
   - The loop starts once every frame has loaded and skips any frame that is not ready,
     so it never flashes an empty frame while tiles are still arriving.
   - The connection to the radar server opens when someone reaches for the layers button,
     before they tick Weather radar.
   - The loop pauses while the tab is in the background.
   - Ready for an edge cache: set RADAR_EDGE (or window.MC_RADAR_EDGE) to the MileCheck
     Worker's radar address once it exists, and the site reads the same cache as the app.
     Any tile the Worker can't give falls back to the Iowa Environmental Mesonet on its
     own, tile by tile. Until then nothing changes: tiles come straight from the Mesonet. */
(function () {
  if (typeof L === 'undefined' || window.MCRadar) return;
  var IEM_HOST = 'https://mesonet.agron.iastate.edu';
  var IEM = IEM_HOST + '/cache/tile.py/1.0.0/nexrad-n0q-900913';
  // The Worker route the app side is building. Empty = not live yet; leave it empty
  // until the Worker answers /radar/... with tiles.
  var RADAR_EDGE = '';
  // Oldest to newest, 10 minutes apart; '' is the latest scan.
  var STEPS = ['-m50m', '-m40m', '-m30m', '-m20m', '-m10m', ''];

  function edge() { return (window.MC_RADAR_EDGE || RADAR_EDGE || '').replace(/\/+$/, ''); }
  function iemUrl(step) { return IEM + step + '/{z}/{x}/{y}.png'; }
  function edgeUrl(step) { return edge() + '/n0q' + (step || '') + '/{z}/{x}/{y}.png'; }

  var warmed = false;
  function warm() {
    if (warmed) return; warmed = true;
    [edge(), IEM_HOST].forEach(function (h) {
      if (!h) return;
      var l = document.createElement('link');
      l.rel = 'preconnect'; l.href = h.replace(/^(https?:\/\/[^/]+).*$/, '$1');
      document.head.appendChild(l);
    });
  }

  // A tile layer that, when it reads from the edge cache, tries the Mesonet for any tile
  // the edge can't give. Without an edge cache it is a plain Leaflet tile layer.
  var FallbackTiles = L.TileLayer.extend({
    createTile: function (coords, done) {
      var fb = this.options.fallbackUrl;
      if (!fb) return L.TileLayer.prototype.createTile.call(this, coords, done);
      var t = document.createElement('img'), tried = false;
      t.alt = ''; t.setAttribute('role', 'presentation');
      var z = this._getZoomForUrl();
      t.onload = function () { done(null, t); };
      t.onerror = function (e) {
        if (tried) return done(e, t);
        tried = true;
        t.src = L.Util.template(fb, { x: coords.x, y: coords.y, z: z });
      };
      t.src = this.getTileUrl(coords);
      return t;
    }
  });

  function frameLayer(step, opts) {
    var e = edge();
    return new FallbackTiles(e ? edgeUrl(step) : iemUrl(step), L.extend({
      fallbackUrl: e ? iemUrl(step) : null,
      maxNativeZoom: 8, updateWhenZooming: false, opacity: 0, className: 'mc-rad'
    }, opts || {}));
  }

  // Smooth radar (Leah 12/27). Frames fade into each other instead of cutting, and the
  // blocky edges are softened once the map is closer than the radar's own detail (zoom 8).
  // The softening stays under one radar pixel wide, so heavy cells keep their place and color.
  var FADE = 350;
  function smoothCss() {
    if (document.getElementById('mc-rad-css')) return;
    var s = document.createElement('style'); s.id = 'mc-rad-css';
    s.textContent = '.mc-rad{transition:opacity ' + FADE + 'ms linear}@media (prefers-reduced-motion:reduce){.mc-rad{transition:none}}';
    document.head.appendChild(s);
  }
  function soften(map, layer) {
    var c = layer.getContainer && layer.getContainer(); if (!c) return;
    var over = map.getZoom() - 8;
    c.style.filter = over > 0 ? 'blur(' + Math.min(10, 0.6 * Math.pow(2, over)).toFixed(1) + 'px)' : '';
  }

  // The loop. Same colors as before: 55% opacity, a small "Radar now" / "Radar 20 min ago"
  // tag at the bottom right, "now" held a little longer than the older frames.
  function loop(map, o) {
    o = o || {};
    var OP = o.opacity || 0.55, N = STEPS.length - 1;
    var frames = STEPS.map(function (st, i) {
      return frameLayer(st, { zIndex: 300 + i, attribution: i === N ? (o.attribution || 'Radar: NWS NEXRAD via Iowa Environmental Mesonet') : '' });
    });
    var ready = frames.map(function () { return false; });
    var g = L.layerGroup(), timer = null, tag = null, k = N, on = false, started = false;
    frames.forEach(function (f, i) {
      // A frame counts as ready when its tiles for the current view are in. After a pan
      // or zoom it is ready again once the new tiles arrive.
      f.on('loading', function () { if (i !== N) ready[i] = false; });
      f.on('load', function () { ready[i] = true; if (i === N && on) older(); maybeStart(); });
    });
    function softenAll() { frames.forEach(function (f) { soften(map, f); }); }
    function show(n) {
      frames.forEach(function (f, i) { f.setOpacity(i === n ? OP : 0); });
      if (tag) tag.textContent = n === N ? 'Radar now' : 'Radar ' + (50 - n * 10) + ' min ago';
    }
    function older() {
      // Newest first, so the loop fills in from the end you look at.
      for (var i = N - 1; i >= 0; i--) if (!g.hasLayer(frames[i])) g.addLayer(frames[i]);
      softenAll();
    }
    function tick() {
      timer = setTimeout(function () {
        if (!on) return;
        if (document.hidden) return tick();
        var n = k;
        for (var s = 0; s <= N; s++) { n = (n + 1) % (N + 1); if (ready[n]) break; }
        k = n; show(k); tick();
      }, k === N ? 1800 : 700);
    }
    function maybeStart() {
      if (started || !on) return;
      if (!ready.every(Boolean)) return;
      started = true;
      setTimeout(function () { if (on) tick(); }, 1500);
    }
    g.on('add', function () {
      on = true; warm(); smoothCss();
      if (!g.hasLayer(frames[N])) g.addLayer(frames[N]);
      softenAll(); map.on('zoomend', softenAll);
      if (ready[N]) older();
      if (o.tag !== false) {
        var c = map.getContainer();
        tag = document.createElement('div');
        tag.style.cssText = 'position:absolute;right:8px;bottom:22px;z-index:800;background:rgba(255,255,255,.92);border-radius:6px;padding:2px 8px;font:600 12px/1.6 system-ui,sans-serif;color:#1d1f1c;pointer-events:none';
        c.appendChild(tag);
      }
      k = N; show(N);
    });
    g.on('remove', function () {
      on = false; started = false; clearTimeout(timer); map.off('zoomend', softenAll);
      if (tag) tag.remove(); tag = null; k = N;
      frames.forEach(function (f, i) { g.removeLayer(f); ready[i] = false; });
    });
    g.mcRadar = true;
    return g;
  }

  // One frame, no loop (the weather page's own Radar button).
  function latest(o) {
    o = o || {};
    var f = frameLayer('', { opacity: o.opacity || 0.55, attribution: o.attribution || 'Radar: NWS NEXRAD via Iowa Environmental Mesonet' });
    f.on('add', function () {
      warm(); smoothCss();
      var m = f._map, s = function () { soften(m, f); };
      s(); m.on('zoomend', s); f.once('remove', function () { m.off('zoomend', s); });
    });
    return f;
  }

  // Open the connection when someone reaches for a layers control, before they tick radar.
  ['pointerdown', 'pointerover', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (!warmed && e.target && e.target.closest && e.target.closest('.cm-layers-btn,.cm-opts,.co-layers,[data-mc-radar]')) warm();
    }, { passive: true, capture: true });
  });

  window.MCRadar = { loop: loop, latest: latest, warm: warm, steps: STEPS };
})();

(function () {
  // 2. Credit line, on every Leaflet map on the page (any template): tap to read all of
  // it. Delegated, so maps created after this file runs are covered too.


  // ---- Any Leaflet map whose page declares `const map` (all templates) ----------------
  var gm = (typeof map !== 'undefined' && typeof L !== 'undefined' && map instanceof L.Map) ? map : null;
  var phoneQ = window.matchMedia('(max-width:600px)');

  // 4. Popups stay open. Several maps (closures, chains, grades, weather, fire) reload
  // their markers on every map move. A popup's own pan, or the fly-to on tap, counted as
  // a move, and the reload wiped the marker and its popup within half a second (Leah,
  // 10-03: "the flash up of the detail ... is too short"). While a popup is open, the
  // page's own move/zoom handlers wait, and run once when it closes. Leaflet's internal
  // handlers (tiles, renderers, controls) are never held: they carry a context or are
  // L.Map methods. Pinned to leaflet@1.9.4's _events layout, which every page loads.
  if (gm && gm._events && !gm._mcHold) {
    gm._mcHold = true;
    var held = [];
    var internal = function (fn) { for (var k in L.Map.prototype) { if (L.Map.prototype[k] === fn) return true; } return false; };
    var popupOpen = function () { return !!(gm._popup && gm.hasLayer(gm._popup)); };
    var hold = function () {
      ['moveend', 'zoomend'].forEach(function (type) {
        (gm._events[type] || []).forEach(function (h) {
          if (h.ctx || h.fn._mcHeld || internal(h.fn)) return;
          var fn = h.fn;
          h.fn = function (e) { if (popupOpen()) { if (held.indexOf(fn) < 0) held.push(fn); return; } return fn.call(this, e); };
          h.fn._mcHeld = true;
        });
      });
    };
    hold();
    window.addEventListener('load', hold);
    // Holding handlers is not enough on its own (review, 10-03): a reload already queued
    // on a timer, a fetch already in flight, or a refresh interval can still finish and
    // clear the layer. Clearing a layer removes the marker, and Leaflet closes the popup
    // bound to it. So when a popup closes because its marker left the map (not because
    // someone closed it: then the marker is still there), the same popup is reopened on
    // its own at the same spot. Closing that one is the person's choice and sticks.
    gm.on('popupclose', function (e) {
      var p = e.popup, src = p && p._source;
      if (src && !gm.hasLayer(src) && p.getLatLng && p.getLatLng()) {
        var ll = p.getLatLng(), content = p.getContent(), opts = L.extend({}, p.options, { autoPan: false });
        setTimeout(function () {
          if (popupOpen()) return;
          L.popup(opts).setLatLng(ll).setContent(content).openOn(gm);
        }, 0);
        return;
      }
      setTimeout(function () {
        if (popupOpen() || !held.length) return;
        var run = held; held = [];
        run.forEach(function (fn) { fn.call(gm, { type: 'moveend', target: gm }); });
      }, 0);
    });
  }

  // 5. Map options, for maps that declare them before the window load event:
  //   window.mcMapOptions = { position:'bottomright',
  //     layers:[{label:'Road closures', color:'#DC2626', layer:clLayer}],
  //     bases:{'Terrain':baseTerrain, 'Satellite':baseSat} }
  // One button (the layers icon) opens a panel with layer switches and the map style,
  // the same option C as the camera maps: the button alone opens and closes it, a pointer
  // joins them, it starts closed on phones and pulses three times there. It replaces
  // Leaflet's own basemap control (Leah, 10-03: "I don't see a map options. Just the
  // satellite etc options").
  // Shared layers (Leah, 10-30: "every map should have the same filters"). Every map with
  // the Map layers card gets the same tiles: Alerts, Closures and crashes, Road weather,
  // Cameras, Mile markers, Wildfires. Data loads the first time a tile is switched on,
  // for the states and provinces in view (up to four, so a whole-country view asks you to
  // zoom in), and more load as you pan. A page can pin one state and open with its own
  // topic on:  window.mcExtraLayers = { state:'CO', on:['cameras'] }
  // `<name>:false` drops a tile, `window.mcExtraLayers = false` drops them all. A tile the
  // page already has under its own name (its own closures, cameras, roadwork) is left out
  // so nothing shows twice; camera pages leave out Cameras for the same reason.
  var SAME = { alerts: /restriction|roadwork|work zone|alert/i, closures: /closure|crash/i, weather: /road weather|road condition|surface/i,
    cameras: /camera/i, mileposts: /mile ?(marker|post)/i, fires: /fire/i, exits: /\bexits?\b/i, warnings: /warning/i, temps: /temperature/i, wind: /\bwind\b/i };
  var BOXES = {WA:[45.54,49,-124.85,-116.91],OR:[41.99,46.29,-124.57,-116.46],ID:[42,49,-117.24,-111.04],MT:[44.36,49,-116.05,-104.04],AZ:[31.33,36.999,-114.82,-109.04],UT:[37,42,-114.05,-109.04],CO:[37.001,41,-109.05,-102.04],NM:[31.33,37,-109.05,-103],AK:[54.5,71.5,-165,-129.5],SD:[42.48,45.94,-104.06,-96.43],ND:[45.94,49,-104.05,-96.55],NE:[40,43,-104.05,-95.31],KS:[37,40,-102.05,-94.59],WI:[42.49,47.08,-92.89,-86.8],MN:[43.5,49,-97.21,-89.6],IA:[40.37,43.5,-96.64,-90.14],IL:[36.97,42.51,-91.52,-87.02],WY:[40.99,45.01,-111.06,-104.05],ME:[43.06,47.46,-71.08,-66.95],RI:[41.15,42.02,-71.86,-71.12],MI:[41.7,48.3,-90.42,-82.12],NV:[35,42,-120.01,-114.04],NJ:[38.92,41.36,-75.56,-73.89],DE:[38.45,39.84,-75.79,-75.04],MD:[37.91,39.73,-79.49,-75.04],VA:[36.54,39.47,-83.68,-75.24],WV:[37.2,40.64,-82.65,-77.72],OH:[38.4,42,-84.82,-80.52],PA:[39.72,42.27,-80.52,-74.69],MA:[41.18,42.89,-73.51,-69.93],VT:[42.73,45.02,-73.43,-71.46],NH:[42.7,45.31,-72.56,-70.7],CT:[40.98,42.05,-73.73,-71.79],NY:[40.48,45.02,-79.77,-71.86],FL:[24.4,31,-87.63,-80.03],GA:[30.36,35,-85.61,-80.84],NC:[33.84,36.59,-84.32,-75.46],SC:[32.03,35.22,-83.35,-78.54],MS:[30.17,35,-91.66,-88.1],AL:[30.22,35.01,-88.47,-84.89],AR:[33,36.5,-94.62,-89.64],LA:[28.93,33.02,-94.04,-88.82],OK:[33.62,37,-103,-94.43],TN:[34.98,36.68,-90.31,-81.65],KY:[36.5,39.15,-89.57,-81.96],IN:[37.77,41.76,-88.1,-84.78],MO:[36,40.61,-95.77,-89.1],CA:[32.5,42,-124.5,-114.1],HI:[18.5,22.5,-160.5,-154.5],TX:[25.8,36.5,-106.7,-93.5],ON:[41.66,56.9,-95.16,-74.32],QC:[44.99,62.6,-79.77,-57.1],BC:[48.3,60.02,-139.06,-114.03],AB:[48.99,60,-120.01,-109.95],MB:[48.99,60,-102.11,-88.9]};
  // The agency each state's feed comes from, named and linked in every popup (10-30).
  var DOTS = {"WA":["WSDOT","https://wsdot.wa.gov/travel/real-time/map"],"BC":["DriveBC","https://www.drivebc.ca"],"AB":["511 Alberta","https://511.alberta.ca"],"MB":["Manitoba 511","https://www.manitoba511.ca"],"OR":["TripCheck","https://tripcheck.com"],"AZ":["AZ511","https://az511.gov"],"MT":["MDT","https://www.511mt.net"],"UT":["UDOT","https://udottraffic.utah.gov"],"ID":["ITD 511","https://511.idaho.gov"],"AK":["AK 511","https://511.alaska.gov"],"CO":["COtrip","https://www.cotrip.org"],"ND":["NDRoads","https://travel.dot.nd.gov/"],"SD":["SD511","https://www.sd511.org/"],"WI":["511WI","https://511wi.gov/"],"WY":["WYDOT","https://wyoroad.info"],"ME":["New England 511","https://newengland511.org/"],"RI":["RIDOT","https://www.dot.ri.gov/"],"MI":["Mi Drive","https://mdotjboss.state.mi.us/MiDrive"],"NV":["NVRoads","https://www.nvroads.com"],"PA":["511PA","https://www.511pa.com"],"MA":["MassDOT","https://www.mass511.com"],"VT":["VTrans","https://newengland511.org/"],"NH":["NHDOT","https://newengland511.org/"],"CT":["CTDOT","https://portal.ct.gov/dot"],"NJ":["511NJ","https://www.511nj.org/"],"NY":["511NY","https://511ny.org"],"MN":["511MN","https://511mn.org/"],"OH":["OHGO","https://www.ohgo.com/"],"IA":["511IA","https://511ia.org/"],"NE":["NE 511","https://www.511.nebraska.gov/"],"NM":["NMRoads","https://nmroads.com/"],"VA":["VA 511","https://511.vdot.virginia.gov/"],"WV":["WV 511","https://wv511.org/"],"DE":["DelDOT","https://deldot.gov/traffic"],"MD":["MD 511","https://chart.maryland.gov/"],"IL":["IDOT","https://www.gettingaroundillinois.com/"],"AL":["ALGO","https://algotraffic.com"],"AR":["IDrive","https://www.idrivearkansas.com"],"IN":["INDOT","https://indot.carsprogram.org/"],"KY":["goKY","https://goky.ky.gov/"],"LA":["511LA","https://www.511la.org/"],"OK":["OK 511","https://www.oktraffic.org/"],"TN":["SmartWay","https://smartway.tn.gov/traffic"],"FL":["FL511","https://fl511.com"],"GA":["511GA","https://511ga.org"],"KS":["KanDrive","https://www.kandrive.gov/"],"MO":["MoDOT","https://traveler.modot.org/"],"MS":["MDOTtraffic","https://www.mdottraffic.com/"],"NC":["NCDOT","https://www.ncdot.gov/travel-maps/traffic-travel/Pages/default.aspx"],"SC":["511SC","https://www.511sc.org/"],"CA":["QuickMap","https://quickmap.dot.ca.gov/"],"HI":["HI DOT","https://hidot.hawaii.gov/"],"TX":["DriveTexas","https://drivetexas.org/"]};
  var codeBox = null;
  function plainText(t) {
    t = String(t || '');
    for (var i = 0; i < 4 && /&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/i.test(t); i++) { codeBox = codeBox || document.createElement('textarea'); codeBox.innerHTML = t; if (codeBox.value === t) break; t = codeBox.value; }
    return t;
  }
  function extraLayers(own) {
    own = own || [];
    var X = window.mcExtraLayers;
    if (X === false || !gm) return [];
    X = X || {};
    var W = 'https://api.milecheckapp.com', pinned = X.state && X.state !== 'ALL' ? X.state : null, all = X.state === 'ALL';
    var e = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var src = function (st, what) {
      var a = DOTS[st], name = a ? a[0] : what || 'state DOT';
      return '<br><span style="color:#8A939B">Source: ' + (a ? '<a href="' + e(a[1]) + '" target="_blank" rel="noopener" style="color:inherit">' + e(name) + '</a>' : e(name)) + (what && a ? ' ' + e(what) : '') + '</span>';
    };
    var get = function (path) { return fetch(W + path, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    var dot = function (la, lo, fill, r, rend, mi) { return L.circleMarker([la, lo], { renderer: rend, mi: mi, radius: r || 7, color: '#fff', weight: 1.5, fillColor: fill, fillOpacity: .95 }); };
    var ok = function (la, lo) { return isFinite(la) && isFinite(lo) && !(!la && !lo); };
    // DOT text can carry web codes ("Seattle&#39;s"). Turned back into plain characters, then tags go, as in the app.
    var clean = function (t) { return plainText(t).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
    var canvas = L.canvas({ padding: 0.3 });
    var G = { alerts: L.layerGroup(), closures: L.layerGroup(), weather: L.layerGroup(), cameras: L.layerGroup(), mileposts: L.layerGroup(), fires: L.layerGroup(), exits: L.layerGroup(), warnings: L.layerGroup(), temps: L.layerGroup(), wind: L.layerGroup() };

    // Which states to load: the pinned one, or the ones in view.
    // light: small feeds (cameras, road weather), so more places can load at once.
    function inView(light) {
      if (pinned) return [pinned];
      var b = gm.getBounds(), hits = [], home = X.near;
      Object.keys(BOXES).forEach(function (k) {
        var x = BOXES[k];
        var la = Math.min(b.getNorth(), x[1]) - Math.max(b.getSouth(), x[0]), lo = Math.min(b.getEast(), x[3]) - Math.max(b.getWest(), x[2]);
        if (la > 0 && lo > 0) hits.push(k);
      });
      // A page about one place (near:'CO') always has that place, plus the ones around it once close enough.
      if (home) {
        if (gm.getZoom() < 5.5 || (!light && hits.length > 4)) return [home];
        var c = gm.getCenter(), far = function (k) { var x = BOXES[k]; return Math.pow((x[0] + x[1]) / 2 - c.lat, 2) + Math.pow((x[2] + x[3]) / 2 - c.lng, 2); };
        return [home].concat(hits.filter(function (k) { return k !== home; }).sort(function (a, b) { return far(a) - far(b); }).slice(0, light ? 8 : 4));
      }
      return hits.length > 4 ? null : hits;
    }
    var note = null, noteT = null;
    function zoomNote(txt) {
      if (!note) {
        note = document.createElement('div');
        note.style.cssText = 'position:absolute;left:50%;bottom:28px;transform:translateX(-50%);z-index:800;background:rgba(14,17,22,.86);color:#fff;border-radius:8px;padding:6px 12px;font:600 12.5px/1.4 system-ui,sans-serif;pointer-events:none;white-space:nowrap';
        gm.getContainer().appendChild(note);
      }
      note.textContent = typeof txt === 'string' ? txt : 'Zoom in to load this layer';
      note.hidden = false;
      clearTimeout(noteT);
      noteT = setTimeout(function () { note.hidden = true; }, 2600);
    }

    // Feed names as people write them: "MT BACHELOR" to "Mt Bachelor", "I5" to "I-5". Oregon's HWY372 is
    // the state's own highway number, not always the number on the sign, so it is left out.
    function nice(t) { return /[a-z]/.test(t) ? t : t.toLowerCase().replace(/\b[a-z]/g, function (x) { return x.toUpperCase(); }).replace(/\b(nb|sb|eb|wb|mp|us|sr|nw|ne|sw|se|i-?\d+)\b/gi, function (x) { return x.toUpperCase(); }); }
    function road(t) { t = clean(t); return /^HWY ?\d/i.test(t) ? '' : t.replace(/^(I|[A-Z]{2})[ -]?(\d+[A-Z]?)$/, '$1-$2'); }
    // One fetch per state per feed, shared by the tiles that read it.
    var cache = {};
    function normPosts(d) {
      if (d && d._mcNorm) return d._mcNorm;
      var arr = [];
      var push = function (p, k) { if (!p) return; var lo = p.lon != null ? p.lon : p.lng; arr.push({ highway: p.highway || p.route || k, milepost: p.milepost != null ? p.milepost : p.mile, lat: p.lat, lon: lo }); };
      if (Array.isArray(d)) d.forEach(function (p) { push(p); });
      else if (d && typeof d === 'object') Object.keys(d).forEach(function (k) { if (Array.isArray(d[k])) d[k].forEach(function (p) { push(p, k); }); });
      if (d && typeof d === 'object') try { Object.defineProperty(d, '_mcNorm', { value: arr }); } catch (er) {}
      return arr;
    }
    // wx:start
    function known(t) { t = clean(t); return /^(unknown|none|other|null|n\/?a|no data|no report|not available|unavailable|no current information available)?\.?$/i.test(t) ? '' : t; }
    function surfaceText(surface, sky) {
      var t = known(surface).replace(/(^|, )forecast text included(, )?/i, '$1').replace(/, $/, '')
        .replace(/(^|, )\d[\ds]*(?:-\d+)*\s+(?:- )?(?=[a-z])(?!(?:mph|inch|in\b|ft|feet|mi|percent|degree|hour|lane))/g, '$1'); // Colorado's own code numbers
      if (/^road ?(work|maintenance)\b/i.test(t) || (!/\s/.test(t) && /work|maint|construct|lane|ramp|exit|shoulder|paving|crack|mil+ing|marking|traffic|detour|closed|control/i.test(t))) return '';
      // No road report, but rain, snow or fog is reported there: say that.
      if (!t) { t = known(sky); return /snow|sleet|ice|hail|rain|shower|drizzle|fog|smoke|dust|wind|storm|blizzard/i.test(t) ? t : ''; }
      return /^(bare|dry|normal|no report)/i.test(t) && !/wet|ic[ey]|snow|slush|frost|freez/i.test(t) ? '' : t;
    }
    // wx:end
    function feed(path, st) { var k = path + st; if (!cache[k]) cache[k] = get('/' + path + '?state=' + st); return cache[k]; }
    var drawn = {}, held = { alerts: {}, closures: {} }, shown = {}, parsed = 0, nShown = 0, viewT = null;
    window.mcAlertStats = function () { return { parsed: parsed, drawn: nShown }; };
    function drawView(key) {
      if (!gm.hasLayer(G[key]) || gm.getZoom() < 8) return;
      var b = gm.getBounds().pad(0.25), col = key === 'closures' ? '#DC2626' : null;
      Object.keys(held[key]).forEach(function (st) {
        held[key][st].forEach(function (x, i) {
          var id = key + st + i;
          if (shown[id] || !b.contains([x.la, x.lo])) return;
          shown[id] = 1; nShown++;
          place(x, col || (x.hi ? '#B91C1C' : '#F59E0B'), key === 'closures' ? 7 : x.hi ? 8 : 6, G[key], st);
        });
      });
    }
    gm.on('moveend', function () { clearTimeout(viewT); viewT = setTimeout(function () { drawView('alerts'); drawView('closures'); }, 250); });
    var DRAW = {
      // Alerts and closures (12/29, Leah: "loads alerts in other states which slows it down"): parsed once per
      // state, but only drawn (and only snapped to the road) inside the view plus 25 percent, and not at all
      // zoomed out past about state level. Panning draws the rest, debounced; nothing is drawn twice.
      closures: function (st) { return feed('incidents', st).then(function (d) { held.closures[st] = incidents(d, true, st); parsed += held.closures[st].length; drawView('closures'); }); },
      alerts: function (st) { return feed('incidents', st).then(function (d) { held.alerts[st] = incidents(d, false, st); parsed += held.alerts[st].length; drawView('alerts'); }); },
      // Road weather: reported road surface conditions. Bare, dry and normal are left out.
      // So is a station with nothing to report ("Unknown"), and roadwork some states file here (Arizona sends
      // "constructionWork", Montana "Road Work"). Roadwork has its own layer. (Leah, 2026-12-31: "unknown?")
      weather: function (st) {
        return feed('conditions', st).then(function (d) {
          ((d && d['road-weather-reports']) || []).forEach(function (r) {
            var loc = r.location || {}, sl = loc['start-location'] || {};
            var la = +(r.latitude || sl['start-lat']), lo = +(r.longitude || sl['start-long']), cond = surfaceText(r['road-surface-condition'], r['weather-condition']);
            if (!ok(la, lo) || !cond) return;
            var name = nice(clean(r['location-name'] || loc['location-name'])), rid = road(r['route-id']), air = parseFloat(r['air-temperature']), sky = known(r['weather-condition']);
            if (sky === cond) sky = '';
            var more = [isFinite(air) && air > -60 && air < 130 && !/^(BC|AB|SK|MB|ON|QC|NB|NS|PE|NL|YT|NT)$/.test(st) ? Math.round(air) + '\u00B0F' : '', sky].filter(Boolean).join(', ');
            dot(la, lo, '#3B82F6', 6, undefined, 'road').bindPopup('<b>Road weather' + (rid ? ' · ' + e(rid) : '') + '</b><br>' + (name ? e(name.slice(0, 140)) + '<br>' : '') + e(cond.slice(0, 200)) + (more ? '<br>' + e(more.slice(0, 120)) : '') + src(st)).addTo(G.weather);
          });
        });
      },
      // Cameras: a pin per camera on a canvas (a state can have thousands); the still
      // loads only when its popup opens.
      cameras: function (st) {
        return feed('cameras', st).then(function (d) {
          ((d && d.cameras) || []).forEach(function (c) {
            if (!ok(+c.lat, +c.lon) || c.isActive === false) return;
            dot(+c.lat, +c.lon, '#3B82F6', 5, canvas, 'camera').bindPopup(function () {
              return '<b>' + e(c.title || 'Camera') + '</b>' + (c.imageUrl ? '<br><a href="' + e(c.imageUrl) + '" target="_blank" rel="noopener"><img src="' + e(c.imageUrl) + '" alt="' + e(c.title || 'Traffic camera') + '" loading="lazy" style="display:block;width:240px;max-width:100%;margin-top:6px;border-radius:6px"></a>' : '') + src(st);
            }, { maxWidth: 260 }).addTo(G.cameras);
          });
        });
      },
      mileposts: function (st) {
        return feed('mileposts', st).then(function (d) {
          normPosts(d).forEach(function (p) { if (ok(+p.lat, +p.lon)) { var q = Object.assign({}, p); q.st = st; posts.push(q); } });
          drawPosts();
        });
      }
    };
    var ICON_OF = { RW: 'work', WE: 'weather', HZ: 'hazard' };
    function when(v) { return typeof v === 'number' ? (v < 1e12 ? v * 1000 : v) : Date.parse(v || ''); }
    function incidents(d, wantClos, st) {
      var out = [];
      ((d && d['incident-reports']) || []).forEach(function (r) {
        var t = r['event-type-id'], loc = r.location || {}, sl = loc['start-location'] || {}, el = loc['end-location'] || {};
        var txt = clean(r.headline || r.description || r['impact-desc']), la = +sl['start-lat'], lo = +sl['start-long'];
        if (!ok(la, lo)) return;
        var isClos = (t === 'CL' || t === 'AC' || /\b(closed|closure|crash)\b/i.test(txt)) && !/\b(ramp|exit|rest area|shoulder)\b/i.test(txt);
        // A closure that has not started is not closed now: it shows with the alerts, with its start time, as in
        // the app. A report whose own end passed over a day ago is a leftover and is not drawn.
        var starts = when(r['start-time']), ends = when(r['end-time']), planned = isClos && t !== 'AC' && starts > Date.now();
        if (ends < Date.now() - 864e5) return;
        if (planned) isClos = false;
        if (isClos !== wantClos) return;
        var rt = (loc['route-id'] || '').trim(), m1 = parseFloat(sl['start-mile-marker']), m2 = parseFloat(el['end-mile-marker']);
        // Vehicle fires are a high hazard, as in app build 107 (classifyAlert.ts): red, larger dot.
        var vfire = !isClos && /\b(vehicle|car|truck|semi|rv|bus|auto)\s+fire\b/i.test(txt);
        var kind = planned ? 'Planned closure' : isClos ? (t === 'AC' ? 'Crash' : 'Closure') : vfire ? 'Vehicle fire' : (t === 'RW' ? 'Work zone' : t === 'WE' ? 'Weather' : t === 'HZ' ? 'Hazard' : 'Alert');
        var span = m1 > 0 && m2 > 0 && Math.abs(m2 - m1) >= 0.3 ? 'Mile ' + mpLabel(Math.min(m1, m2)) + ' to ' + mpLabel(Math.max(m1, m2)) : '';
        out.push({ mi: isClos ? (t === 'AC' || !/\b(closed|closure)\b/i.test(txt) && t !== 'CL' ? 'crash' : 'closure') : vfire ? 'vfire' : planned ? 'work' : (ICON_OF[t] || 'other'), hi: vfire, la: la, lo: lo, la2: +el['end-lat'], lo2: +el['end-long'], rt: rt, m1: m1, m2: m2,
          html: '<b>' + e(kind) + (rt ? ' · ' + e(rt) : '') + '</b>' + (span ? '<br><span style="font-weight:600">' + e(span) + '</span>' : '') + (planned ? '<br><b>Starts ' + e(new Date(starts).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + '</b>' : '') + '<br>' + e(txt.slice(0, 280)) + src(st) });
      });
      return out;
    }
    // A closure or work zone with a start and end draws as a line along the road from
    // its first mile marker to its last (Leah, 10-30), with a dot at the start. The road
    // shape comes from the state's mile marker posts; without them, a straight line
    // between the two ends if they are close, otherwise just the dot.
    var rkey = function (r) { return String(r || '').toUpperCase().replace(/^(SR|WA|OR|ID|CO|UT|STATE ROUTE)\s*/, 'S').replace(/[^A-Z0-9]/g, ''); };
    function place(x, color, r, group, st) {
      var m = dot(x.la, x.lo, color, r, undefined, x.mi).bindPopup(x.html).addTo(group);
      var hasEnd = ok(x.la2, x.lo2) && (Math.abs(x.la2 - x.la) > 0.002 || Math.abs(x.lo2 - x.lo) > 0.002);
      if (!hasEnd && !(isFinite(x.m1) && isFinite(x.m2) && Math.abs(x.m2 - x.m1) >= 0.3)) return;
      // Long stretches (a whole highway's restriction) stay a dot; a 150-mile line paints
      // the map without saying where the work actually is.
      if (isFinite(x.m1) && isFinite(x.m2) && Math.abs(x.m2 - x.m1) > 30) return;
      if (hasEnd && gm.distance([x.la, x.lo], [x.la2, x.lo2]) > 50000) return;
      var line = function (pts) {
        L.polyline(pts, { color: '#fff', weight: 8, opacity: .9, interactive: false }).addTo(group);
        L.polyline(pts, { color: color, weight: 5, opacity: .9 }).bindPopup(x.html).addTo(group);
        m.bringToFront();
      };
      var straight = function () { if (hasEnd && gm.distance([x.la, x.lo], [x.la2, x.lo2]) < 40000) line([[x.la, x.lo], [x.la2, x.lo2]]); };
      if (!(isFinite(x.m1) && isFinite(x.m2) && x.rt)) return straight();
      feed('mileposts', st).then(function (d) {
        var arr = normPosts(d), lo = Math.min(x.m1, x.m2), hi = Math.max(x.m1, x.m2), k = rkey(x.rt), seen = {};
        var pts = arr.filter(function (p) { return rkey(p.highway) === k && +p.milepost >= lo - 0.5 && +p.milepost <= hi + 0.5 && ok(+p.lat, +p.lon); })
          .sort(function (a, b) { return a.milepost - b.milepost; })
          .filter(function (p) { var q = Math.round(+p.milepost * 10); if (seen[q]) return false; seen[q] = 1; return true; });
        // Posts must sit near the reported start, and no gap may be wider than 8 km,
        // or the match is the wrong road and we fall back.
        var good = pts.length >= 2 && gm.distance([x.la, x.lo], [pts[0].lat, pts[0].lon]) < 15000 || pts.length >= 2 && gm.distance([x.la, x.lo], [pts[pts.length - 1].lat, pts[pts.length - 1].lon]) < 15000;
        for (var i = 1; good && i < pts.length; i++) if (gm.distance([pts[i - 1].lat, pts[i - 1].lon], [pts[i].lat, pts[i].lon]) > 8000) good = false;
        if (good) line(pts.map(function (p) { return [+p.lat, +p.lon]; })); else straight();
      });
    }
    function sync(key, fromTap) {
      if (!gm.hasLayer(G[key])) return;
      var sts = inView(key === 'cameras' || key === 'weather');
      if (sts && X.near && fromTap && sts.length === 1 && (key === 'cameras' || key === 'weather')) zoomNote('Zoom in to add nearby states');
      if (!sts) { if (fromTap) zoomNote(); return; }
      sts.forEach(function (st) { var k = key + st; if (drawn[k]) return; drawn[k] = 1; DRAW[key](st); });
    }
    Object.keys(DRAW).forEach(function (key) { G[key].on('add', function () { sync(key, true); if (held[key]) { if (gm.getZoom() < 8) zoomNote(); else drawView(key); } }); });
    if (!pinned) gm.on('moveend', function () { Object.keys(DRAW).forEach(function (k) { sync(k, false); }); });

    // Mile markers: little green signs with the number on them, like the app (Leah, 10-30:
    // plain green dots looked like the page's camera dots). Drawn only for the area in view
    // once zoomed in, and thinned as you zoom out, so a state's 15,000 posts stay fast.
    var posts = [];
    var MMAIN = /^\/(maps\/mile-markers|what-mile-marker-am-i-at|what-km-marker-am-i-at)\//.test(location.pathname);
    if (MMAIN) document.documentElement.classList.add('mc-mm-main');
    // Signs sit above road lines and just to the right of the post, so they do not hide camera or closure dots.
    function mpPane() { if (!gm.getPane('mcMp')) { var pn = gm.createPane('mcMp'); pn.style.zIndex = 450; } return 'mcMp'; }
    function mpLabel(v) { var n = +v; return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1); }
    function drawPosts() {
      var pop = gm._popup;
      if (pop && gm.hasLayer(pop) && pop._source && G.mileposts.hasLayer(pop._source)) return;
      G.mileposts.clearLayers();
      if (!gm.hasLayer(G.mileposts)) return;
      var z = gm.getZoom();
      if (z < 6) return;
      var step = z >= 12 ? 1 : z >= 11 ? 2 : z >= 10 ? 5 : z >= 9 ? 10 : z >= 8 ? 25 : 50, b = gm.getBounds().pad(0.1), n = 0, seen = {};
      for (var i = 0; i < posts.length && n < 400; i++) {
        var p = posts[i], mi = Math.round(+p.milepost);
        if (mi % step || (!mi && step > 1) || !b.contains([p.lat, p.lon])) continue;
        // One sign per road, number and spot. Some feeds list each side of the road separately, about 20 m apart, and those
        // share a sign. The same number farther away is another post (Georgia and California restart at the county line).
        var k = p.highway + '|' + mpLabel(p.milepost), at = seen[k] || (seen[k] = []);
        if (at.some(function (q) { return Math.abs(q.lat - p.lat) < 0.0025 && Math.abs(q.lon - p.lon) < 0.0035; })) continue;
        at.push(p);
        n++;
        L.marker([p.lat, p.lon], { pane: mpPane(), icon: L.divIcon({ className: 'cm-mp', html: '<span>' + (MMAIN ? 'Mile ' : '') + e(mpLabel(p.milepost)) + '</span>', iconSize: [0, 0] }), keyboard: false })
          .bindPopup('<b>' + e(p.highway) + ' · mile ' + e(mpLabel(p.milepost)) + '</b>' + src(p.st, 'mile marker data'))
          .addTo(G.mileposts);
      }
    }
    G.mileposts.on('add', function () { drawPosts(); gm.on('moveend', drawPosts); if (gm.getZoom() < 6) zoomNote(); });
    // Exits (11/16): exit numbers and cross streets for the states we have them (WSDOT, ADOT, and exits derived from
    // Census TIGER ramps for OR and WI). Static files on this site; drawn once zoomed in, for the area in view.
    var EXIT_STATES = ['AL', 'AR', 'AZ', 'CO', 'CT', 'FL', 'GA', 'IA', 'ID', 'IL', 'IN', 'KS', 'KY', 'LA', 'MA', 'MD', 'ME', 'MI', 'MN', 'MO', 'MS', 'MT', 'NC', 'ND', 'NE', 'NJ', 'NM', 'NV', 'NY', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VA', 'WA', 'WI', 'WV', 'WY'], exitData = {}, exitNoteEl = null, exitNoteT = null;
    function exitNote(txt) {
      if (!exitNoteEl) {
        exitNoteEl = document.createElement('div');
        exitNoteEl.style.cssText = 'position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:800;background:rgba(14,17,22,.86);color:#fff;border-radius:8px;padding:6px 12px;font:600 12.5px/1.4 system-ui,sans-serif;pointer-events:none;max-width:86%;text-align:center';
        gm.getContainer().appendChild(exitNoteEl);
      }
      exitNoteEl.textContent = txt; exitNoteEl.style.display = 'block';
      clearTimeout(exitNoteT); exitNoteT = setTimeout(function () { exitNoteEl.style.display = 'none'; }, 4000);
    }
    function drawExits() {
      var pop = gm._popup;
      if (pop && gm.hasLayer(pop) && pop._source && G.exits.hasLayer(pop._source)) return;
      G.exits.clearLayers();
      if (!gm.hasLayer(G.exits)) return;
      if (gm.getZoom() < 10) { zoomNote(); return; }
      var all = inView() || [];
      var b = gm.getBounds().pad(0.1), states = all.filter(function (k) { return EXIT_STATES.indexOf(k) >= 0; }), n = 0;
      // Say so instead of showing a blank map where we have no exits yet (Leah 11/16: "not yet in this state").
      if (all.length && !states.length) { exitNote('Exits aren\u2019t in this state yet. They\u2019re in 41 states so far.'); return; }
      states.forEach(function (st) {
        if (exitData[st] === undefined) {
          exitData[st] = null;
          fetch('/data/exits/' + st + '.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { exitData[st] = j || false; drawExits(); }).catch(function () { exitData[st] = false; });
          return;
        }
        var d = exitData[st];
        if (!d) return;
        d.exits.forEach(function (x) {
          if (n >= 300 || !b.contains([x.la, x.lo])) return;
          n++;
          L.marker([x.la, x.lo], { pane: mpPane(), icon: L.divIcon({ className: 'cm-exit', html: '<span>' + (MMAIN ? 'Exit ' : '') + e(x.x) + '</span>', iconSize: [0, 0] }), keyboard: false })
            .bindPopup('<b>' + e(x.r) + ' · Exit ' + e(x.x) + '</b>' + (x.n ? '<br>' + e(x.n) : '') + '<div style="font-size:12px;color:#5b6670;margin-top:4px">Source: ' + e(d.source) + '</div>')
            .addTo(G.exits);
        });
      });
    }
    G.exits.on('add', function () { drawExits(); gm.on('moveend', drawExits); });
    G.exits.on('remove', function () { gm.off('moveend', drawExits); });

    G.mileposts.on('remove', function () { gm.off('moveend', drawPosts); });

    // Wildfires: one national feed. A pinned state shows only its fires; otherwise all
    // of them, prescribed burns left out.
    G.fires.on('add', function () {
      if (drawn.fires) return;
      drawn.fires = 1;
      get('/fires').then(function (d) {
        ((d && d.fires) || []).forEach(function (x) {
          if ((pinned ? x.state !== 'US-' + pinned : all && !/^US-/.test(x.state || '')) || x.isRx || !isFinite(x.lat)) return;
          L.circleMarker([x.lat, x.lon], { radius: Math.min(14, 5 + Math.log10((x.acres || 1) + 1) * 2), color: '#9a3412', weight: 1, fillColor: '#EA580C', fillOpacity: .8 })
            .bindPopup('<b>' + e(x.name || 'Fire') + '</b><br>' + (x.acres != null ? Math.round(x.acres).toLocaleString() + ' acres' : 'Size not reported') + (x.containedPct != null ? ' · ' + x.containedPct + '% contained' : '') + '<br><span style="color:#8A939B">Source: NIFC</span>')
            .addTo(G.fires);
        });
      });
    });

    // The search box below goes over the top of every map, where some pages already keep a button
    // or a status line ("Cameras near me", "Loading..."), and it hid them (found Dec 28 2026).
    // Whatever it would cover now drops just under it.
    // Anything the box does not reach (a wide map) stays where the page put it.
    // A new page button or status line on a map: add its class here. Test: scripts/tests/map-top-stack.test.cjs
    // stack:start
    var TOP_ITEMS = '.nearme,.km-nearme,.km-count,.bigstatus,.rc-status,.wk-status,.co-bs,.sk-bs,.cl-legend';
    // The top edge at which box r no longer touches any of the boxes already placed.
    function stackBelow(r, placed) {
      var top = r.top, h = r.bottom - r.top, moved = true;
      while (moved) {
        moved = false;
        placed.forEach(function (p) {
          if (r.left < p.right && p.left < r.right && top < p.bottom && p.top < top + h) { top = p.bottom + 6; moved = true; }
        });
      }
      return top;
    }
    // stack:end
    function stackTop(box) {
      var c = gm.getContainer(), wrap = c.parentElement, tr = c.querySelector('.leaflet-top.leaflet-right');
      var items = wrap ? [].slice.call(wrap.querySelectorAll(TOP_ITEMS)) : [];
      function place() {
        // The search box is closed until someone taps its button, and then it lies over the map for a moment.
        var search = box.querySelector('input').getBoundingClientRect(), placed = search.width ? [search] : [], top0 = search.width ? 54 : 0;
        function put(i) {
          i.style.removeProperty('top'); i.style.removeProperty('left');
          var r = i.getBoundingClientRect();
          if (!r.width || getComputedStyle(i).position !== 'absolute') return;
          var top = stackBelow(r, placed);
          // Dropped off the top row, a line that starts at the map's edge would sit behind the zoom and layers buttons.
          if (!isHint(i) && top !== r.top && r.left < search.left) i.style.setProperty('left', Math.round(i.offsetLeft + search.left - r.left) + 'px', 'important');
          if (top !== r.top) i.style.setProperty('top', Math.round(i.offsetTop + top - r.top) + 'px', 'important');
          placed.push(i.getBoundingClientRect());
        }
        function isHint(i) { return i.classList.contains('hint'); }
        items.filter(function (i) { return !isHint(i); }).forEach(put);
        if (tr) {
          tr.style.top = top0 + 'px';
          var t = tr.getBoundingClientRect();
          if (t.width && t.height) {
            tr.style.top = Math.round(top0 + stackBelow(t, placed) - t.top) + 'px';
            placed.push(tr.getBoundingClientRect());
          }
        }
        // "Pick a state or zoom in" sits mid-map, so it goes last and only moves on the smallest phones.
        items.filter(isHint).forEach(put);
      }
      place();
      gm.on('resize', place);
      window.addEventListener('load', place);
      // A status line changes its words, and hides or shows, as the page loads.
      items.forEach(function (i) { new MutationObserver(place).observe(i, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] }); });
    }

    // Jump-to search (Leah 11/14: "the one search box"). Highways and mile markers come from
    // the mile marker file of the states in view; towns from OpenStreetMap's Nominatim, asked
    // only on Enter or a pause, US and Canada only.
    (function searchBox() {
      if (gm._mcSearch || X.search === false) return;
      gm._mcSearch = true;
      var box = L.DomUtil.create('div', 'mc-search');
      box.style.cssText = 'position:absolute;left:58px;right:10px;top:10px;z-index:1001;max-width:360px;font:15px/1.3 system-ui,sans-serif;display:none';
      box.innerHTML = '<input type="search" aria-label="Jump to a highway, town or mile marker" placeholder="Highway, town or I-17 mile 252" style="width:100%;box-sizing:border-box;height:40px;border:1px solid #cfd6d1;border-radius:10px;padding:0 12px;font:16px system-ui,sans-serif;background:#fff;color:#0E1116;box-shadow:0 1px 4px rgba(0,0,0,.18)"><div class="mc-sr" style="display:none;margin-top:4px;background:#fff;color:#0E1116;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.2);overflow:hidden;max-height:260px;overflow-y:auto"></div>';
      gm.getContainer().appendChild(box);
      stackTop(box);
      L.DomEvent.disableClickPropagation(box); L.DomEvent.disableScrollPropagation(box);
      var inp = box.querySelector('input'), list = box.querySelector('.mc-sr'), timer, townReq = 0;
      // A button like the others, not a bar across the map (Leah, 2026-12-31: "i still dont like the huge search bar").
      var btn, Find = L.Control.extend({ options: { position: 'topleft' }, onAdd: function () {
        var w = L.DomUtil.create('div', 'leaflet-bar leaflet-control cm-find');
        btn = L.DomUtil.create('a', '', w); btn.href = '#'; btn.title = 'Search this map';
        btn.setAttribute('role', 'button'); btn.setAttribute('aria-label', 'Search this map'); btn.setAttribute('aria-expanded', 'false');
        btn.style.cssText = 'display:flex;align-items:center;justify-content:center;color:#0E1116';
        btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
        L.DomEvent.disableClickPropagation(w);
        L.DomEvent.on(btn, 'click', function (ev) { L.DomEvent.preventDefault(ev); openBox(box.style.display === 'none'); });
        return w;
      } });
      gm.addControl(new Find());
      function openBox(on) {
        box.style.display = on ? '' : 'none'; box.style.visibility = '';
        btn.setAttribute('aria-expanded', on ? 'true' : 'false');
        if (on) inp.focus(); else { clearTimeout(timer); townReq++; inp.value = ''; show([]); }
      }
      gm.on('click', function () { if (box.style.display !== 'none') openBox(false); });
      // WSDOT's file calls every road "SR". People type I-90 and US-2.
      var waName = function (h) { var n = (/^SR\s*(\d+)$/.exec(h) || [])[1]; return !n ? h : /^(5|82|90|182|205|405|705)$/.test(n) ? 'I-' + n : /^(2|12|97|101|195|197|395|730)$/.test(n) ? 'US-' + n : h; };
      var norm = function (t) { return String(t || '').toUpperCase().replace(/[\s_-]+/g, ''); };
      var loaded = function () { return Promise.all(inView().slice(0, 4).map(function (st) { return feed('mileposts', st).then(function (d) { return normPosts(d).map(function (p) { return { h: st === 'WA' ? waName(p.highway) : p.highway, m: +p.milepost, lat: +p.lat, lon: +p.lon, st: st }; }).filter(function (p) { return ok(p.lat, p.lon); }); }); })).then(function (a) { return [].concat.apply([], a); }); };
      function show(rows) {
        list.innerHTML = '';
        if (!rows.length) { list.style.display = 'none'; return; }
        rows.slice(0, 8).forEach(function (r) {
          var b = document.createElement('button'); b.type = 'button';
          b.style.cssText = 'display:block;width:100%;text-align:left;border:0;border-top:1px solid #eef1ee;background:#fff;color:#0E1116;padding:10px 12px;min-height:44px;font:15px system-ui,sans-serif;cursor:pointer';
          b.innerHTML = '<b>' + e(r.title) + '</b>' + (r.sub ? '<br><span style="color:#5b6670;font-size:13px">' + e(r.sub) + '</span>' : '');
          b.onclick = function () { inp.blur(); openBox(false); r.go(); };
          list.appendChild(b);
        });
        list.style.display = 'block';
      }
      function posts() { if (!gm.hasLayer(G.mileposts)) G.mileposts.addTo(gm); }
      function local(q) {
        var m = q.match(/^(.*?)(?:\s+(?:mile|mi|mp|mm))?\s+(\d+(?:\.\d+)?)$/i);
        var road = norm(m ? m[1] : q), mile = m ? +m[2] : null;
        if (road.length < 2) return Promise.resolve([]);
        return loaded().then(function (all) {
          var by = {};
          all.forEach(function (p) { var k = norm(p.h); if (k.indexOf(road) === 0 || k === road) { (by[p.h + '|' + p.st] = by[p.h + '|' + p.st] || []).push(p); } });
          var rows = [];
          Object.keys(by).sort(function (a, b) { return by[b].length - by[a].length; }).forEach(function (k) {
            var ps = by[k], h = ps[0].h, st = ps[0].st;
            if (mile != null) {
              var best = null; ps.forEach(function (p) { if (!best || Math.abs(p.m - mile) < Math.abs(best.m - mile)) best = p; });
              if (best && Math.abs(best.m - mile) <= 2) rows.push({ title: h + ' mile ' + mpLabel(best.m), sub: st, go: function () { posts(); gm.setView([best.lat, best.lon], 13); } });
            } else {
              rows.push({ title: h, sub: st + ' · ' + ps.length + ' mile markers', go: function () { posts(); gm.fitBounds(L.latLngBounds(ps.map(function (p) { return [p.lat, p.lon]; })).pad(0.05)); } });
            }
          });
          return rows;
        });
      }
      function towns(q) {
        var id = ++townReq;
        return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=us,ca&featuretype=settlement&q=' + encodeURIComponent(q))
          .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
          .then(function (a) { if (id !== townReq) return null; return (a || []).map(function (t) { var parts = String(t.display_name || '').split(','); return { title: parts[0], sub: parts.slice(1, 3).join(',').trim(), go: function () { gm.setView([+t.lat, +t.lon], 12); } }; }); });
      }
      function run(withTowns) {
        var q = inp.value.trim();
        if (q.length < 2) { show([]); return; }
        local(q).then(function (rows) {
          show(rows);
          if (withTowns && q.length >= 3 && !/\d/.test(q.replace(/^\D+/, '').slice(0, 1))) towns(q).then(function (t) { if (t && inp.value.trim() === q) show(rows.concat(t)); });
        });
      }
      inp.addEventListener('input', function () { clearTimeout(timer); run(false); timer = setTimeout(function () { run(true); }, 700); });
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); run(true); } if (ev.key === 'Escape') { openBox(false); btn.focus(); } });
    })();

    // Warnings, Temperature and Wind, as in the app's Map Options. The file loads the first time one is turned on.
    function pane(name, z) { if (!gm.getPane(name)) gm.createPane(name).style.zIndex = z; return name; }
    ['warnings', 'temps', 'wind'].forEach(function (key) {
      var begun = false;
      G[key].on('add', function () {
        if (begun) return;
        begun = true;
        loadWeather().then(function (W) { W.start(key, { map: gm, group: G[key], say: zoomNote, pane: function () { return pane('mcWx', 460); }, areaPane: function () { return pane('mcWarn', 350); } }); })
          .catch(function () { begun = false; zoomNote('This layer did not load'); });
      });
    });
    var ca = pinned && /^(BC|AB|SK|MB|ON|QC|NB|NS|PE|NL|YT|NT|NU)$/.test(pinned) || /^\/canada\//.test(location.pathname);

    var camPage = /^\/(es\/|pt\/)?cameras\//.test(location.pathname);
    var rows = [
      // Cameras first, as in app build 107's Map Options (Leah 11/21: cameras drive growth).
      { key: 'cameras', label: 'Cameras', color: '#3B82F6', skip: all || camPage },
      { key: 'alerts', label: 'Alerts', color: '#F59E0B', skip: all },
      { key: 'closures', label: 'Closures and crashes', color: '#DC2626', skip: all },
      { key: 'weather', label: 'Road weather', color: '#3B82F6', skip: all },
      { key: 'mileposts', label: 'Mile markers', color: '#0f7a4f', skip: all },
      { key: 'exits', label: 'Exits', color: '#1d4ed8', skip: all },
      { key: 'fires', label: 'Wildfires', color: '#EA580C' },
      { key: 'warnings', label: 'Warnings', color: '#7C3AED', skip: ca },
      { key: 'temps', label: 'Temperature', color: '#1D5FA8', skip: ca },
      { key: 'wind', label: 'Wind', color: '#0F5C5C', skip: ca }
    ];
    var on = (X.on || []).concat(SNOWY ? ['weather'] : []);
    var dup = function (r) { return own.some(function (t) { return SAME[r.key].test(t); }); };
    return rows.filter(function (r) { return !r.skip && X[r.key] !== false && !dup(r); }).map(function (r) {
      r.layer = G[r.key];
      if (on.indexOf(r.key) >= 0) r.layer.addTo(gm);
      return r;
    });
  }

  // The app's own Map Options icons (2026-12-30), one per layer, picked from its label so a page's own
  // layers (snowplows, drawbridges, chain controls) get one too. Shapes: scripts/tile-icons.json, from the
  // app's icon fonts. Ferries, trains and border waits keep line icons. Unknown labels get a dot.
  var TILE_ICONS = [
    [/radar/i, 'M11.4 2Q12 1.9 12.8 2.1Q15.6 2.5 17.1 5.2Q17.3 5.5 17.4 5.6Q17.5 5.7 17.9 5.8Q19.4 6.2 20.3 7.1Q21.3 8.1 21.6 9.5Q21.8 10.4 21.6 11.4Q21.3 12.8 20.3 13.8Q19 15.1 17 15.3Q16.6 15.3 11.3 15.3Q6 15.3 5.7 15.2Q4.6 15 3.9 14.6Q3.4 14.2 3 13.7Q2.4 12.8 2.3 11.6Q2.3 10.5 2.8 9.5Q3 9.1 3.4 8.7Q4.1 8 5.3 7.6Q5.8 7.5 5.9 7.4Q6 7.2 6.2 6.7Q6.8 4.2 8.8 2.9Q9.9 2.2 11.4 2ZM7.1 16.7Q7.6 16.5 7.9 17Q8.1 17.3 7.9 17.6Q7.8 17.8 7.1 18.8Q6.5 19.7 6.4 19.8Q6.1 20.1 5.7 19.9Q5.2 19.7 5.3 19.2Q5.4 19.1 6.1 18Q6.8 16.9 6.9 16.8Q7 16.7 7.1 16.7ZM10.4 16.7Q10.6 16.6 10.8 16.7Q11.1 16.8 11.3 17.1Q11.3 17.2 11.3 17.4Q11.3 17.6 9.9 19.7Q8.4 21.8 8.3 21.9Q7.9 22.1 7.5 21.8Q7.1 21.5 7.4 21Q7.5 20.9 8.8 18.9Q10.1 16.9 10.2 16.8Q10.3 16.7 10.4 16.7ZM13.8 16.7Q14.2 16.6 14.4 16.9Q14.8 17.2 14.6 17.6Q14.5 17.7 13.8 18.7Q13.1 19.7 13.1 19.8Q12.8 20.1 12.4 20Q12.1 19.8 12 19.5Q11.9 19.3 12 19.1Q12.1 19 12.8 17.9Q13.5 16.8 13.6 16.8Q13.7 16.7 13.8 16.7ZM17.2 16.7Q17.2 16.7 17.2 16.7Q17.4 16.6 17.7 16.7Q18.1 17 18 17.5Q17.9 17.6 16.6 19.6Q15.2 21.7 15.1 21.8Q14.9 22 14.7 22Q14.2 22 14 21.6Q13.9 21.3 14 21.1Q14.2 20.9 15.5 18.9Q16.9 16.9 16.9 16.8Q17 16.7 17.2 16.7Z', 1],
    [/warnings?$/i, 'M11.6 2.7Q12.1 2.5 12.7 2.8Q12.7 2.8 12.7 2.8Q13.1 3 13.6 3.8Q14.1 4.7 17 10Q17.4 10.8 17.6 11.2Q21.9 19.2 22 19.5Q22.1 19.9 21.9 20.4Q21.7 21.1 21 21.3L20.8 21.4H12H3.2L3 21.3Q2.3 21.1 2.1 20.4Q1.9 19.9 2 19.5Q2.1 19.2 6.3 11.5Q10.4 3.7 10.6 3.5Q11 2.8 11.6 2.7ZM12.4 8Q12 7.8 11.5 8Q11.1 8.2 11 8.7Q10.9 8.9 11.1 12.1Q11.2 15.3 11.3 15.4Q11.6 16 12.2 15.8Q12.5 15.7 12.7 15.4Q12.8 15.3 12.9 12.1Q13.1 8.9 13.1 8.8Q12.9 8.2 12.4 8ZM12.4 17.1Q12.4 17.1 12.4 17.1Q12.2 17 12 17Q11.7 17 11.6 17.1Q11 17.3 11 18Q11 18.4 11.4 18.7Q11.7 19 12 19Q12.3 19 12.6 18.7Q13 18.4 13 18Q13 17.3 12.4 17.1Z', 1],
    [/temperature/i, 'M11.5 2.1Q12.3 1.9 13.1 2.2Q14.1 2.7 14.5 3.7Q14.7 4.1 14.7 4.7Q14.7 5.3 14.7 8.9Q14.7 13.4 14.8 13.5Q14.8 13.6 15.1 13.8Q16 14.6 16.4 15.7Q16.7 16.4 16.7 17.4Q16.7 18.1 16.6 18.4Q16.2 19.7 15.3 20.7Q14.4 21.6 13.1 21.9Q12.7 22 12 22Q11.3 22 10.9 21.9Q9.6 21.6 8.7 20.7Q7.8 19.7 7.5 18.4Q7.3 17.6 7.4 16.6Q7.7 14.9 9 13.8Q9.2 13.6 9.3 13.5Q9.4 13.4 9.4 8.9Q9.4 5.2 9.4 4.6Q9.4 4 9.6 3.7Q10.1 2.4 11.5 2.1ZM12.4 5.4Q12.4 5.4 12.4 5.4Q12 5.2 11.8 5.4Q11.5 5.5 11.4 5.7Q11.4 5.8 11.4 10.6Q11.4 10.6 11.3 15.3L11.2 15.4Q11.1 15.5 10.9 15.7Q10.1 16.2 10 17.2Q10 18.2 10.7 18.9Q11.3 19.4 12 19.4Q12.9 19.4 13.4 18.8Q14.1 18.1 14 17.2Q13.9 16.2 13.1 15.7Q12.9 15.5 12.8 15.4Q12.8 15.4 12.7 15.3L12.7 10.6V5.8L12.6 5.7Q12.5 5.5 12.4 5.4Z', 1],
    [/^wind/i, 'M6.5 2Q6.5 2 6.5 2Q6.7 2 7.7 2Q8.9 2 10.2 2.4Q10.9 2.5 13.7 3.5Q15.7 4.1 16.7 4.1Q17.9 4 19 3.6Q19.7 3.3 20 3.4Q20.3 3.5 20.5 3.8Q20.5 3.8 20.6 3.9V9Q20.6 13.3 20.6 13.9Q20.5 14.4 20.3 14.6Q20.1 14.8 19.6 15Q18.4 15.4 17.1 15.5Q15.6 15.6 12.4 14.9Q9.6 14.3 8.2 14.2Q6.3 14 5.2 14.4Q5.2 14.4 4.9 14.5L4.8 18Q4.8 21.5 4.8 21.6Q4.6 21.9 4.4 21.9Q4.2 22 4.2 22Q4 22 3.7 21.8Q3.5 21.7 3.5 21.6Q3.4 21.4 3.4 12.4Q3.4 11.7 3.4 10.5Q3.4 5 3.4 4Q3.5 3.1 3.6 2.9Q3.6 2.9 3.7 2.9Q4.2 2.3 6.1 2Q6.1 2 6.3 2Q6.4 2 6.4 2Q6.5 2 6.5 2Z', 1],
    [/restriction|low bridge|limit/i, 'M11.6 2.7Q12.1 2.5 12.7 2.8Q12.7 2.8 12.7 2.8Q13.1 3 13.6 3.8Q14.1 4.7 17 10Q17.4 10.8 17.6 11.2Q21.9 19.2 22 19.5Q22.1 19.9 21.9 20.4Q21.7 21.1 21 21.3L20.8 21.4H12H3.2L3 21.3Q2.3 21.1 2.1 20.4Q1.9 19.9 2 19.5Q2.1 19.2 6.3 11.5Q10.4 3.7 10.6 3.5Q11 2.8 11.6 2.7ZM12.4 8Q12 7.8 11.5 8Q11.1 8.2 11 8.7Q10.9 8.9 11.1 12.1Q11.2 15.3 11.3 15.4Q11.6 16 12.2 15.8Q12.5 15.7 12.7 15.4Q12.8 15.3 12.9 12.1Q13.1 8.9 13.1 8.8Q12.9 8.2 12.4 8ZM12.4 17.1Q12.4 17.1 12.4 17.1Q12.2 17 12 17Q11.7 17 11.6 17.1Q11 17.3 11 18Q11 18.4 11.4 18.7Q11.7 19 12 19Q12.3 19 12.6 18.7Q13 18.4 13 18Q13 17.3 12.4 17.1Z', 1],
    [/roadwork|work zone|construction/i, 'M9.7 3.9Q10.1 3.9 10.5 3.9Q11.1 3.9 11.7 4.2Q12.1 4.4 12.5 4.8Q12.8 5.1 12.8 5.3Q13 5.5 12.9 5.8Q12.8 6 12.6 6.1Q12.4 6.2 12.3 6.2Q12.2 6.2 11.9 6.1Q11.2 5.9 10.4 6.3Q9.9 6.5 9.7 6.9Q9.6 7.1 9.6 7.5Q9.6 7.7 9.7 7.9Q9.7 8.1 10.2 8.7L10.7 9.4L11 9.5Q11.4 9.6 11.5 9.8Q11.6 9.8 11.3 10.1Q11 10.3 10.4 10.9Q9.2 12 9.1 12.1L9 12.2L8.8 12Q8.7 11.8 8.7 11.5L8.7 11.3L8.3 10.9Q7.1 9.8 6.7 9.8Q6.6 9.8 6.6 9.8Q6.5 9.8 6.5 9.9Q6.5 10 6.6 10.1Q6.7 10.5 6.5 10.8Q6.4 10.9 5.8 11.6Q5.1 12.2 5 12.3Q4.6 12.4 4.3 12.2Q4.2 12.2 3.2 11.2Q2.3 10.3 2.2 10.1Q2 9.9 2 9.6Q2 9.4 2.1 9.3Q2.2 9.1 2.8 8.5Q3.5 7.9 3.6 7.8Q3.8 7.8 4 7.8Q4.3 7.8 4.3 7.4Q4.4 7.2 4.7 6.7Q5.9 5.3 7.9 4.4Q8.8 3.9 9.7 3.9ZM16.9 3.9Q17.4 3.8 18.1 3.9Q18.8 4 19.1 4.2Q19.5 4.5 19.3 5Q19.2 5.1 18.1 6.2Q17.1 7.3 17 7.5Q17 7.7 17.6 8.3Q18 8.7 18.1 8.8Q18.2 8.9 18.4 8.9Q18.5 8.9 19.6 7.8Q20.7 6.7 20.8 6.6Q21.3 6.4 21.6 6.7Q21.8 6.9 21.9 7.5Q22 7.9 22 8.5Q22 9.1 22 9.4Q21.6 10.8 20.8 11.6Q19.3 13.1 16.8 12.6Q16.3 12.5 16.2 12.5Q16.1 12.5 12.9 15.9Q9.7 19.3 9.5 19.5Q8.8 20.1 8 20.1Q7.5 20.1 7 19.9Q6.7 19.7 6.4 19.5Q6.2 19.3 6.1 19.1Q5.7 18.5 5.8 17.8Q5.8 17.1 6.2 16.5Q6.4 16.4 9.8 13.1Q13.3 9.9 13.4 9.8Q13.4 9.7 13.3 9.2Q12.8 7.1 13.9 5.6Q14.9 4.1 16.9 3.9ZM14.9 15.6Q16.2 14.2 16.3 14.2Q16.3 14.3 16.9 14.8Q18.3 16.1 18.9 16.6Q19.6 17.2 19.5 17.7Q19.5 18.1 19.3 18.3Q19.2 18.5 18.6 19.2Q17.9 19.8 17.7 19.9Q17.5 20.1 17.2 20.1Q17 20.2 16.8 20.1Q16.6 20 16.4 19.9Q16.3 19.9 15.8 19.3Q15.4 18.8 14.7 18.1Q14.3 17.6 13.8 17.2Q13.8 17.2 13.6 17Z', 1],
    [/closure|closed/i, 'M3.2 2.1Q3.2 2.1 3.2 2.1Q3.8 1.9 4.5 2.2Q4.7 2.3 8.4 5.9Q8.4 5.9 12 9.5L15.7 5.9Q18.7 2.8 19.2 2.4Q19.7 2 20.3 2Q20.7 2.1 21 2.2Q21.6 2.5 21.8 3.1Q22.1 3.9 21.8 4.5Q21.7 4.7 18.1 8.4Q18.1 8.4 14.5 12L18.1 15.6Q21 18.5 21.5 19.1Q22 19.6 22 20.2Q22 21 21.5 21.5Q21 22 20.2 22Q19.6 22 19.1 21.5Q18.5 21 15.6 18.1Q15.6 18.1 12 14.5L8.4 18.1Q5.5 21 4.9 21.5Q4.4 22 3.8 22Q3 22 2.5 21.5Q2 21 2 20.2Q2 19.6 2.5 19.1Q3 18.5 5.9 15.6Q5.9 15.6 9.5 12L5.9 8.4Q3 5.4 2.5 4.9Q2 4.4 2 3.8Q2 2.5 3.2 2.1Z', 1],
    [/crash/i, 'M6 3.8Q6.3 3.7 12 3.7Q17.6 3.7 18 3.8Q19.1 4.1 19.7 5Q19.9 5.2 21 7.7L22 10.2V14.9Q22 19.6 21.9 19.9Q21.7 20.2 21.3 20.3Q21.1 20.3 20.3 20.3Q19.6 20.3 19.3 20.3Q18.9 20.2 18.8 19.9Q18.7 19.6 18.7 19.2V18.7H12H5.3V19.2Q5.3 19.6 5.2 19.9Q5.1 20.2 4.7 20.3Q4.4 20.3 3.7 20.3Q2.9 20.3 2.7 20.3Q2.3 20.2 2.1 19.9Q2 19.6 2 14.9V10.2L3 7.7Q4.1 5.2 4.3 5Q4.9 4.1 6 3.8ZM17.8 5.5 17.5 5.3H12.1Q6.6 5.3 6.4 5.4Q6 5.5 5.7 5.8Q5.6 5.9 4.9 7.7L4.1 9.5H8Q12 9.5 16 9.5H19.9L19.1 7.7Q18.4 5.9 18.2 5.8Q18.1 5.6 17.8 5.5ZM6.8 12.1Q5.8 11.6 5 12.5Q4.5 13 4.5 13.7Q4.6 14.4 5 14.9Q5.6 15.4 6.4 15.3Q7.2 15.2 7.6 14.5Q7.8 14.1 7.8 13.5Q7.7 12.6 6.8 12.1ZM18.5 12.1Q18.5 12.1 18.5 12.1Q18 11.9 17.5 12Q16.6 12.3 16.3 13.1Q16 13.9 16.4 14.5Q16.8 15.2 17.6 15.3Q18.4 15.4 19 14.9Q19.6 14.3 19.4 13.4Q19.3 12.5 18.5 12.1Z', 1],
    [/road weather|condition|surface|plow/i, 'M11.6 2.1Q11.6 2.1 11.6 2.1Q12.2 1.8 12.7 2.3Q12.9 2.6 12.9 3.5Q12.9 4.3 12.9 4.3Q13.1 4.3 13.8 4Q14.3 3.7 14.7 3.8Q15.3 4 15.3 4.7Q15.3 5 15 5.3Q14.7 5.6 14.1 5.8Q13.7 6 13.3 6.1Q13.3 6.1 12.9 6.2V8.3Q12.9 8.9 12.9 9.4Q12.9 9.8 12.9 10.1Q12.9 10.4 12.9 10.4Q13.1 10.3 14.8 9.3Q16.5 8.3 16.5 8.3Q16.6 8.3 16.5 8Q16 6.6 16.3 6Q16.5 5.3 17.2 5.3Q17.5 5.3 17.8 5.7Q18.1 5.9 18.1 6.5Q18.1 6.7 18.1 7Q18.2 7.2 18.2 7.3Q18.2 7.3 18.2 7.3Q18.3 7.3 19 6.9Q19.8 6.5 20 6.4Q20.4 6.4 20.7 6.7Q21 6.9 21 7.3Q21 7.7 20.7 8Q20.6 8.1 19.9 8.5Q19.2 8.9 19.1 8.9Q19.1 9 19.3 9.1Q19.6 9.3 19.8 9.5Q20.2 9.8 20.4 10Q20.5 10.4 20.4 10.8Q20.1 11.3 19.5 11.3Q19.3 11.3 19.1 11.2Q18.4 10.9 17.8 10.2Q17.5 9.9 17.5 9.9Q17.4 9.9 15.7 10.9Q13.9 12 13.9 12Q13.9 12 13.9 12.1Q14 12.1 14.2 12.2Q14.4 12.4 14.8 12.6Q15.2 12.7 15.7 13.1Q15.7 13.1 17.5 14.1L17.9 13.7Q18.7 12.8 19.3 12.7Q19.9 12.5 20.3 13.1Q20.7 13.6 20.2 14.2Q20.2 14.3 19.8 14.5Q19.7 14.6 19.5 14.7Q19.3 14.9 19.2 15Q19.1 15 19.1 15.1Q19.2 15.1 19.9 15.5Q20.9 16.1 21 16.4Q21.1 16.8 20.9 17.1Q20.7 17.4 20.4 17.6Q20 17.7 19 17.1Q18.2 16.7 18.2 16.7Q18.1 16.7 18.1 17.5Q18 18.3 17.5 18.6Q17.2 18.7 16.8 18.6Q16.4 18.4 16.3 18Q16 17.4 16.5 16Q16.6 15.7 16.6 15.7Q16.5 15.7 14.8 14.7Q13.2 13.7 13 13.7Q13 13.7 12.9 13.6V15.7V17.8L13.3 17.9Q14.4 18.2 15 18.7Q15.5 19.1 15.2 19.7Q15 20.3 14.3 20.2Q14.2 20.2 13.8 20Q13.1 19.7 12.9 19.7Q12.9 19.7 12.9 20.4Q12.9 21.1 12.9 21.3Q12.8 21.5 12.6 21.7Q12 22.3 11.4 21.7Q11.2 21.6 11.1 21.4Q11.1 21.2 11.1 20.5Q11.1 19.7 11 19.7Q10.9 19.7 10.2 20Q9.7 20.3 9.3 20.2Q8.8 20 8.7 19.5Q8.6 19 9 18.7Q9.5 18.2 10.7 17.9Q10.7 17.9 11.1 17.8V15.7V13.6L11 13.7Q10.8 13.7 9.1 14.7Q7.5 15.7 7.4 15.7Q7.4 15.7 7.5 16Q8 17.4 7.7 18Q7.6 18.4 7.2 18.6Q6.6 18.9 6.2 18.4Q5.9 18.1 5.9 17.6Q5.9 16.8 5.8 16.7Q5.8 16.7 5 17.1Q4.2 17.5 4 17.6Q3.3 17.6 3.1 17Q2.8 16.5 3.2 16Q3.4 15.9 4.1 15.5Q4.8 15.1 4.8 15.1Q4.9 15 4.8 14.9Q4.7 14.8 4.5 14.7Q4.3 14.6 4.2 14.5Q3.7 14.2 3.6 14Q3.4 13.5 3.7 13.1Q4 12.7 4.5 12.7Q4.7 12.7 4.9 12.8Q5.5 13.1 6.1 13.7Q6.5 14.1 6.5 14.1Q6.5 14.1 8.3 13Q8.9 12.7 9.2 12.6Q9.5 12.4 9.7 12.2Q10 12.1 10 12.1Q10.1 12 10.1 12Q10.1 12 8.3 10.9Q6.5 9.9 6.5 9.9Q6.5 9.9 6.2 10.2Q5.6 10.9 4.9 11.2Q4.7 11.3 4.5 11.3Q4 11.3 3.7 10.9Q3.4 10.5 3.6 10Q3.7 9.8 4.1 9.5Q4.4 9.3 4.6 9.1Q4.9 9 4.8 8.9Q4.8 8.9 4.1 8.5Q3.4 8.1 3.3 8Q3 7.7 3 7.3Q3 7 3.2 6.7Q3.5 6.5 3.8 6.4Q4.1 6.4 5.1 7Q5.7 7.3 5.7 7.3Q5.9 7.4 5.9 6.5Q6 5.9 6.2 5.6Q6.5 5.3 6.8 5.3Q7.5 5.3 7.7 6Q8 6.6 7.5 8Q7.4 8.3 7.5 8.3Q7.5 8.3 9.2 9.3Q10.9 10.3 11 10.4Q11 10.4 11.1 10.1Q11.1 9.8 11.1 9.4Q11.1 8.9 11.1 8.3Q11.1 8.3 11.1 6.2L10.9 6.1Q10.4 6 9.8 5.8Q9.2 5.5 9 5.3Q8.5 4.9 8.8 4.2Q9 3.9 9.3 3.8Q9.7 3.7 10.2 4Q10.9 4.3 11 4.3Q11.1 4.3 11.1 3.5Q11.1 2.7 11.2 2.5Q11.3 2.2 11.6 2.1Z', 1],
    [/alert/i, 'M11.6 2Q12 2 12.4 2Q13.3 2.2 13.6 3.1Q13.7 3.4 13.5 9.7Q13.3 15.1 13.2 15.3Q13.2 15.4 13 15.7Q12.6 16.2 12 16.2Q11.4 16.2 11 15.6Q10.9 15.4 10.8 15.2Q10.8 15.1 10.6 9.4Q10.4 3.6 10.4 3.4Q10.4 3.1 10.5 3Q10.9 2.2 11.6 2ZM11.6 18.7Q11.6 18.7 11.6 18.7Q12 18.7 12.4 18.7Q13 18.8 13.3 19.3Q13.7 19.9 13.6 20.6Q13.5 21.3 12.9 21.7Q12.5 22 12 22Q11.5 22 11.1 21.7Q10.6 21.4 10.4 20.9Q10.2 20.3 10.5 19.8Q10.8 18.9 11.6 18.7Z', 1],
    [/camera/i, 'M4.4 6Q4.7 6 8.6 6Q12.6 6 12.9 6Q13.8 6.2 14.4 6.8Q15 7.3 15.2 8.1L15.3 8.4V12Q15.3 15 15.3 15.5Q15.2 16 15 16.5Q14.8 16.8 14.5 17.2Q14.2 17.5 13.8 17.7Q13.2 17.9 12.8 18Q12.3 18 8.6 18H4.3L4 17.9Q2.5 17.4 2.1 16L2 15.7V12V8.3L2.1 8Q2.3 7.2 3 6.7Q3.6 6.1 4.4 6ZM20.2 6.7Q20.2 6.7 20.2 6.7Q20.7 6.5 21.2 6.8Q21.7 6.9 21.9 7.4Q21.9 7.4 22 7.6L22 12Q22 16.3 21.9 16.5Q21.7 17.1 21.1 17.3Q20.6 17.4 20.2 17.3Q20.1 17.2 18.4 16Q16.7 14.8 16.4 14.6Q16.1 14.3 16 13.8Q16 13.6 16 12Q16 10.4 16 10.2Q16.1 9.7 16.4 9.4Q16.5 9.2 18.3 8Q20.1 6.7 20.2 6.7Z', 1],
    [/mile ?(marker|post)/i, 'M10.9 2Q11.3 2 12 2Q12.6 2 13 2Q16.3 2.5 18.1 5.2Q19.5 7.4 19 10Q18.4 13.7 14.7 19.3Q13.3 21.3 13 21.6Q12.5 22 12 22Q11.5 22 11.1 21.6Q10.6 21.2 8.9 18.5Q5.1 12.7 4.9 9.2Q4.7 6.6 6.4 4.5Q8.2 2.4 10.9 2ZM12.7 6.3Q12.1 6.2 11.5 6.3Q10.1 6.6 9.4 7.9Q9.1 8.5 9.1 9.1Q9.1 9.7 9.4 10.3Q9.9 11.4 11 11.8Q12.1 12.2 13.1 11.8Q13.9 11.4 14.4 10.7Q14.9 10 14.9 9.1Q14.9 7.8 13.8 6.9Q13.3 6.5 12.7 6.3ZM11.5 7.8Q11.5 7.8 11.5 7.8Q12.1 7.5 12.6 7.8Q13.3 8.1 13.4 8.9Q13.5 9.6 13 10.1Q12.4 10.7 11.6 10.5Q10.8 10.2 10.6 9.3Q10.5 8.8 10.8 8.4Q11.1 8 11.5 7.8Z', 1],
    [/fire/i, 'M9.5 2.1Q10 1.8 11.4 2.3Q13.3 2.9 15.1 4.7Q18.2 7.8 18.9 12.5Q19.3 14.7 19 16.2Q18.5 18.9 16.3 20.5Q13.8 22.5 10.6 21.8Q8.2 21.4 6.7 19.6Q5.1 17.7 4.9 15.4Q4.8 14.2 5.2 12.9Q5.6 11.7 7 9.5Q7.6 8.6 7.9 8.1Q9.6 5.3 9.2 3.2Q9.1 2.6 9.2 2.4Q9.3 2.2 9.5 2.1ZM11.8 12.5Q11.8 12.5 11.8 12.5Q11.5 12.4 11.3 12.5Q11.2 12.6 11.1 13Q11 13.4 10.6 14.2Q9.8 15.9 9.8 17Q9.8 18.6 10.6 19.3Q11.1 19.8 12 19.8Q13.5 19.8 14 18.1Q14.1 17.7 14.1 17.1Q14.1 16.4 14 16Q13.7 14.9 13.1 13.9Q12.4 12.9 11.8 12.5Z', 1],
    [/bridge/i, 'M7.4 13.4V10.6Q6.5 10.1 5.7 9.5V13.4ZM5.7 17H3.8V15.2H2V13.4H3.8V7H5.7V8.3Q6.9 9.4 8.5 10Q10.2 10.7 12 10.7Q13.8 10.7 15.5 10Q17.1 9.4 18.3 8.3V7H20.2V13.4H22V15.2H20.2V17H18.3V15.2H5.7ZM16.6 10.6V13.4H18.3V9.5Q17.5 10.1 16.6 10.6ZM15.6 13.4V10.9Q14.8 11.3 13.8 11.4V13.4ZM12.9 13.4V11.5L12 11.6L11.1 11.5V13.4ZM10.2 13.4V11.4Q9.2 11.3 8.4 10.9V13.4Z', 1],
    [/chain/i, 'M19.7 9.7 19.3 8.7 21.2 8Q20.5 6.4 19.3 5.2Q18.1 3.9 16.6 3.1L15.8 4.9L14.8 4.5L15.6 2.7Q13.8 2 12 2Q10.7 2 8.9 2.5L9.7 4.3L8.7 4.7L8 2.8Q6.4 3.5 5.2 4.7Q3.9 5.9 3.1 7.4L4.9 8.2L4.5 9.2L2.7 8.4Q2 10.2 2 12Q2 13.3 2.5 15.1L4.3 14.3L4.7 15.3L2.8 16Q3.5 17.6 4.7 18.8Q5.9 20.1 7.4 20.9L8.2 19.1L9.2 19.5L8.4 21.3Q10.2 22 12 22Q13.3 22 15.1 21.5L14.3 19.7L15.3 19.3L16 21.2Q17.6 20.5 18.8 19.3Q20.1 18.1 20.9 16.6L19.1 15.8L19.5 14.8L21.3 15.6Q22 13.8 22 12Q22 10.7 21.5 8.9ZM14.3 17.5Q12.8 18.2 11.2 17.9Q9.6 17.7 8.3 16.8Q7.1 15.8 6.5 14.3Q5.8 12.8 6.1 11.2Q6.3 9.6 7.2 8.3Q8.2 7.1 9.7 6.5Q11.2 5.8 12.8 6.1Q14.4 6.3 15.7 7.2Q16.9 8.2 17.6 9.7Q18.2 11.2 18 12.8Q17.7 14.4 16.8 15.7Q15.8 16.9 14.3 17.5Z', 1],
    [/ferr|boat/i, 'M3 17l2 3h14l2-3zM6 17V10h12v7M10 10V6h4v4'],
    [/rail|train/i, 'M7 4h10v11H7zM7 11h10M9 19l-2 2M15 19l2 2M9 15v.5M15 15v.5'],
    [/border|wait/i, 'M12 3v18M5 7h7M12 12h7M5 17h7']
  ];
  function tileIcon(label) {
    var d = 'M12 12m-4 0a4 4 0 108 0 4 4 0 10-8 0', solid = 0;
    for (var i = 0; i < TILE_ICONS.length; i++) if (TILE_ICONS[i][0].test(label)) { d = TILE_ICONS[i][1]; solid = TILE_ICONS[i][2]; break; }
    return '<svg viewBox="0 0 24 24" ' + (solid ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') + ' aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  // Weather sits together under its own heading, like the app's one Weather row (2026-12-30).
  function groupWeather(grid) {
    var wx = [].filter.call(grid.children, function (t) { return /radar|^road weather|^warnings$|^temperature$|^wind$/i.test(t.textContent.trim()); });
    if (wx.length < 3) return;
    wx.sort(function (a, b) { var o = ['radar', 'warnings', 'road weather', 'temperature', 'wind'], n = function (t) { var x = t.textContent.trim().toLowerCase().replace('weather radar', 'radar'); return o.indexOf(x); }; return n(a) - n(b); });
    var h = document.createElement('div'), g = document.createElement('div');
    h.className = 'cm-opts-sub'; h.textContent = 'Weather'; g.className = 'cm-tiles cm-wx';
    wx.forEach(function (t) { g.appendChild(t); });
    grid.parentNode.insertBefore(h, grid.nextSibling); grid.parentNode.insertBefore(g, h.nextSibling);
  }
  // The search box steps aside while an open layers panel would sit under it (it hid the first row and the X).
  function clearSearch(map, panel, open) {
    var box = map.getContainer().querySelector('.mc-search');
    if (!box) return;
    var a = box.getBoundingClientRect(), b = panel.getBoundingClientRect();
    box.style.visibility = open && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom ? 'hidden' : '';
  }
  var wxJob = null;
  function loadWeather() {
    if (window.MCWeather) return Promise.resolve(window.MCWeather);
    return wxJob = wxJob || new Promise(function (yes, no) {
      var t = document.createElement('script');
      t.src = '/assets/map-weather.js?v=20261230a';
      t.onload = function () { yes(window.MCWeather); };
      t.onerror = function () { wxJob = null; t.remove(); no(new Error('map-weather')); };
      document.head.appendChild(t);
    });
  }

  // The pass, ski, corridor and mountain pages build their own layer box (.co-layers)
  // with switch rows. Turn those rows into the same icon tiles as the shared card, so
  // every map looks alike (Leah, 10-30). Each page's own checkboxes stay, so its code
  // that listens to them keeps working.
  var X_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function tileBox(box) {
    var rows = [].slice.call(box.querySelectorAll('label.co-layer'));
    if (!rows.length || box.querySelector('.cm-tiles')) return;
    var grid = document.createElement('div');
    grid.className = 'cm-tiles';
    var lt = box.querySelector('.lt');
    box.insertBefore(grid, lt ? lt.nextSibling : box.firstChild);
    rows.forEach(function (r) {
      var inp = r.querySelector('input'), dotEl = r.querySelector('.co-dot');
      var text = r.textContent.trim();
      var c = (dotEl && dotEl.style.background) || '#0f7a4f';
      r.innerHTML = '';
      r.className = 'cm-tile' + (inp && inp.checked ? ' cm-on' : '');
      r.style.setProperty('--c', c);
      if (inp) r.appendChild(inp);
      r.insertAdjacentHTML('beforeend', '<span class="cm-ic">' + tileIcon(text) + '</span><span class="cm-tl">' + text.replace(/ and /g, ' & ').replace(/[<>"]/g, '') + '</span>');
      grid.appendChild(r);
    });
    groupWeather(grid);
    box.classList.add('cm-tiled');
    // Close X, top right (Leah, 10-30). It presses the layers button, which closes the box.
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'cm-x'; x.setAttribute('aria-label', 'Close map layers'); x.innerHTML = X_SVG;
    box.insertBefore(x, box.firstChild);
    x.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var host = box.parentNode, lb = host && host.querySelector('.cm-layers-btn a');
      if (lb) { lb.click(); if (ev.detail === 0) lb.focus(); } else box.classList.add('cm-closed');
    });
    box.addEventListener('change', function (ev) { var t = ev.target.closest('.cm-tile'); if (t) t.classList.toggle('cm-on', ev.target.checked); });
  }

  function buildOptions() {
    // Pages that build their map inside a function (the closure pages) have no global
    // `map`; take the first map on the page from the registry in section 1 instead.
    if (!gm) {
      if (window.MCMaps) MCMaps.each(function (m) { if (!gm) { gm = m; buildOptions(); } });
      // A resize makes Leaflet re-measure, which registers a map made before this file ran.
      if (!gm && document.querySelector('.leaflet-container')) window.dispatchEvent(new Event('resize'));
      return;
    }
    var O = window.mcMapOptions || {};
    if (!gm || gm._mcOpts) return;
    // A page with Leaflet's own layers control and no options keeps that control alone.
    if (!window.mcMapOptions && gm.getContainer().querySelector('.leaflet-control-layers')) return;
    gm._mcOpts = true;
    // Pages with their own layer box (.co-layers, the pass pages) get radar as one more
    // row in that box, so the map keeps a single layers button (Leah, 10-25).
    // Radar as a loop of the last 50 minutes in 10-minute steps, so you can see which way
    // the weather is moving (Leah, 10-25). The loop itself lives in section 0b (MCRadar).
    function radarLayer() { return MCRadar.loop(gm); }
    var own = !window.mcMapOptions && document.querySelector('.co-layers');
    if (own) {
      var rl = radarLayer();
      var lab = document.createElement('label');
      lab.className = 'co-layer';
      lab.innerHTML = '<input type="checkbox"><span class="co-sw"></span><span class="co-dot" style="background:#0891B2"></span>Weather radar';
      var first = own.querySelector('.co-layer');
      own.insertBefore(lab, first || null);
      lab.querySelector('input').onchange = function (e) { if (e.target.checked) rl.addTo(gm); else gm.removeLayer(rl); };
      if (SNOWY) { lab.querySelector('input').checked = true; rl.addTo(gm); }
      var ownLabels = [].map.call(own.querySelectorAll('.co-layer'), function (l) { return l.textContent; });
      extraLayers(ownLabels).forEach(function (x) {
        var l2 = document.createElement('label');
        l2.className = 'co-layer';
        l2.innerHTML = '<input type="checkbox"' + (gm.hasLayer(x.layer) ? ' checked' : '') + '><span class="co-sw"></span><span class="co-dot" style="background:' + x.color + '"></span>' + x.label;
        own.appendChild(l2);
        l2.querySelector('input').onchange = function (e) { if (e.target.checked) x.layer.addTo(gm); else gm.removeLayer(x.layer); };
      });
      tileBox(own);
      return;
    }
    var layers = (O.layers || []).concat(extraLayers((O.layers || []).map(function (l) { return l && l.label || ''; }))).filter(function (l) { return l && l.layer; });
    // Cameras lead the list, matching app build 107.
    layers = layers.filter(function (l) { return /camera/i.test(l.label); }).concat(layers.filter(function (l) { return !/camera/i.test(l.label); }));
    // Weather radar on every map, off by default (Leah, 10-24). Same NEXRAD composite the
    // app's map uses (Iowa State Mesonet, refreshed about every 5 minutes upstream).
    layers.unshift({ label: 'Weather radar', color: '#0891B2', layer: radarLayer() });
    // Ski resorts and mountain passes open with radar and road weather on (Leah 12/18).
    if (SNOWY) layers[0].layer.addTo(gm);
    var bases = O.bases || {};
    var baseNames = Object.keys(bases);
    var Opts = L.Control.extend({
      options: { position: O.position || 'topleft' },
      onAdd: function () {
        var wrap = L.DomUtil.create('div', 'leaflet-control cm-opts');
        var bar = L.DomUtil.create('div', 'leaflet-bar cm-layers-btn', wrap);
        var btn = L.DomUtil.create('a', '', bar);
        btn.href = '#';
        btn.title = 'Map options';
        btn.setAttribute('role', 'button');
        btn.setAttribute('aria-label', 'Map options');
        // Pulse until the visitor opens the layers once (Leah 12/18), remembered per browser.
        try { if (!localStorage.getItem('mc.layers.seen')) bar.classList.add('cm-pulse'); } catch (e) {}
        btn.addEventListener('click', function () { bar.classList.remove('cm-pulse'); try { localStorage.setItem('mc.layers.seen', '1'); } catch (e) {} });
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="M2 13l10 5 10-5"/></svg>';
        var panel = L.DomUtil.create('div', 'cm-opts-panel', wrap);
        panel.setAttribute('role', 'group');
        panel.setAttribute('aria-label', 'Map options');
        var html = '<button type="button" class="cm-x" aria-label="Close map layers">' + X_SVG + '</button><div class="lt">Map layers</div>';
        // Tiles, three across, each with an icon (option B, Leah 10-30). Grey icon = off.
        html += '<div class="cm-tiles">';
        layers.forEach(function (l, i) {
          var on = gm.hasLayer(l.layer);
          html += '<label class="cm-tile' + (on ? ' cm-on' : '') + '" style="--c:' + (l.color || '#0f7a4f') + '"><input type="checkbox" data-i="' + i + '"' + (on ? ' checked' : '') + '><span class="cm-ic">' + tileIcon(l.label) + '</span><span class="cm-tl">' + l.label.replace(/ and /g, ' & ') + '</span></label>';
        });
        html += '</div>';
        if (baseNames.length > 1) {
          html += '<div class="cm-opts-sub">Map style</div><div class="cm-opts-bases">' + baseNames.map(function (n) {
            return '<button type="button" data-b="' + n + '"' + (gm.hasLayer(bases[n]) ? ' class="cm-on"' : '') + '>' + n + '</button>';
          }).join('') + '</div>';
        }
        panel.innerHTML = html;
        groupWeather(panel.querySelector('.cm-tiles'));
        L.DomEvent.disableClickPropagation(wrap);
        L.DomEvent.disableScrollPropagation(wrap);
        panel.addEventListener('change', function (e) {
          var l = layers[+e.target.dataset.i];
          if (!l) return;
          if (e.target.checked) gm.addLayer(l.layer); else gm.removeLayer(l.layer);
          var t = e.target.closest('.cm-tile');
          if (t) t.classList.toggle('cm-on', e.target.checked);
        });
        panel.addEventListener('click', function (e) {
          if (e.target.closest('.cm-x')) { set(false); if (e.detail === 0) btn.focus(); return; }
          var b = e.target.closest('button[data-b]');
          if (!b) return;
          baseNames.forEach(function (n) { if (gm.hasLayer(bases[n])) gm.removeLayer(bases[n]); });
          gm.addLayer(bases[b.dataset.b]);
          if (bases[b.dataset.b].bringToBack) bases[b.dataset.b].bringToBack();
          panel.querySelectorAll('button[data-b]').forEach(function (x) { x.classList.toggle('cm-on', x === b); });
        });
        // The panel never runs past the bottom of the map: it gets the room that is left
        // below its top edge and scrolls inside that (Leah, 10-30: "cant scroll it").
        var fit = function () {
          if (panel.classList.contains('cm-closed')) return;
          panel.style.maxHeight = panel.style.top = panel.style.width = '';
          panel.classList.remove('cm-side');
          var bottomCtl = /bottom/.test(O.position || '');
          var mb = gm.getContainer().getBoundingClientRect(), pb = panel.getBoundingClientRect();
          var room = bottomCtl ? pb.bottom - mb.top - 8 : mb.bottom - pb.top - 8;
          // Not enough room below the buttons (a short map, or a phone turned sideways):
          // open beside the layers button instead, from the top of the map, as wide as fits.
          if (!bottomCtl && pb.height > room) {
            var wr = wrap.getBoundingClientRect(), across = mb.right - wr.right - 18;
            if (across >= 220) {
              panel.classList.add('cm-side');
              panel.style.top = Math.round(mb.top - wr.top + 8) + 'px';
              if (across < pb.width) panel.style.width = Math.floor(across) + 'px';
              pb = panel.getBoundingClientRect();
              room = mb.bottom - pb.top - 8;
            }
          }
          if (pb.height > room) panel.style.maxHeight = Math.max(110, room) + 'px';
          clearSearch(gm, panel, true);
        };
        gm.on('resize', fit);
        var set = function (open) {
          panel.classList.toggle('cm-closed', !open);
          if (open) setTimeout(fit, 0); else clearSearch(gm, panel, false);
          btn.classList.toggle('cm-on', open);
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        L.DomEvent.on(btn, 'click', function (e) {
          L.DomEvent.preventDefault(e);
          bar.classList.remove('cm-pulse');
          set(panel.classList.contains('cm-closed'));
        });
        // Starts closed at every width; the button pulses so people know to tap it
        // (Leah, 10-30: the panel popping open on arrival was "kind of annoying").
        set(false);
        bar.classList.add('cm-pulse');
        gm.on('click', function () { set(false); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
        return wrap;
      }
    });
    gm.addControl(new Opts());
  }
  // Built on window load: some pages add their layers in a load handler of their own.
  if (document.readyState === 'complete') buildOptions(); else window.addEventListener('load', buildOptions);

  // 6. App card after a few camera views (Leah, 10-26; moved from the third to the second camera 11-6): after someone opens a second
  // different camera, a small card offers the app. It never blocks the page, closes
  // with ×, and does not come back for 14 days. Page views are what the site earns
  // on, so this is a nudge, not a wall.
  (function appCard() {
    // Off (Leah 12/18: one app prompt per page). The page's app row is that prompt.
    return;
    // Ski pages have one permanent, route-specific store card below the map.
    if (window.mcCameraPilot || document.querySelector('[data-ski-app]')) return;
    var KEY = 'mcAppCard', seen = {}, n = 0;
    function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
    var last = +store(KEY) || 0;
    if (Date.now() - last < 14 * 864e5) return;
    function slug() { return (location.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home').slice(0, 40); }
    function link() {
      var ua = navigator.userAgent || '';
      if (/iPhone|iPad|iPod/.test(ua)) return 'https://apps.apple.com/app/apple-store/id6759212851?pt=128447811&ct=appcard-' + slug() + '&mt=8';
      if (/Android/.test(ua)) return 'https://play.google.com/store/apps/details?id=app.milecheck.mobile&referrer=utm_source%3Dmilecheckapp.com%26utm_medium%3Dweb%26utm_campaign%3Dappcard-' + slug();
      return '/get/';
    }
    function label() {
      var ua = navigator.userAgent || '';
      if (/iPhone|iPad|iPod/.test(ua)) return 'Get it on the App Store';
      if (/Android/.test(ua)) return 'Get it on Google Play';
      return 'Get the app';
    }
    // Page-tied headline (Leah 11-18 plan item 3): name the pass, road or state the page is about.
    function alertArea() {
      var path = location.pathname, m, h;
      var title = function (x) { return x.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }); };
      if ((m = path.match(/^\/corridors\/(i-\d+[a-z]?)\/?$/i))) return m[1].toUpperCase() + ' alerts';
      if (/^\/passes\/[^/]+\/?$/.test(path) && (h = document.querySelector('h1'))) {
        var t = h.textContent.replace(/\s+/g, ' ').trim().split(/:| right now| weather| road conditions| cameras| conditions/i)[0].trim();
        if (t && t.length < 40) return t + ' alerts';
      }
      if ((m = path.match(/^\/cameras\/([a-z-]+)\/?$/))) return title(m[1]) + ' road alerts';
      return '';
    }
    function show(inline) {
      if (document.getElementById('mcAppCard')) return;
      var where = alertArea();
      var d = document.createElement('div');
      d.id = 'mcAppCard';
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-label', 'Get the MileCheck app');
      d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:3000;max-width:420px;margin:0 auto;background:#fff;color:#1d1f1c;border:1px solid #d6ddd8;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:14px 44px 14px 16px;font:15px/1.4 system-ui,-apple-system,sans-serif';
      d.innerHTML = '<div style="font-weight:700;margin-bottom:4px;padding-right:36px">' + (where ? 'Get ' + where + ' on your phone' : inline ? 'See the highway cameras nearest you.' : 'Seen enough cameras? The app shows the ones nearest you.') + '</div>'
        + '<div style="color:#5b6670;font-size:14px;margin-bottom:10px">' + (inline ? 'Plus live DOT alerts on your road in the MileCheck app.' : 'Your mile marker on CarPlay and Android Auto · 2-week trial') + '</div>'
        + '<a href="' + link() + '" target="_blank" rel="noopener" style="display:inline-block;background:#0f7a4f;color:#fff;font-weight:700;text-decoration:none;border-radius:8px;padding:12px 18px;min-height:44px;box-sizing:border-box">' + label() + '</a>'
        + '<button type="button" aria-label="Close" style="position:absolute;top:6px;right:6px;width:40px;height:40px;border:0;background:none;font-size:24px;line-height:1;color:#5b6670;cursor:pointer">×</button>';
      d.querySelector('button').onclick = function () { d.remove(); if (inline) store(KEY, String(Date.now())); };
      d.querySelector('a').onclick = function () { if (window.gtag) gtag('event', 'app_card_click', { page_path: location.pathname }); };
      document.body.appendChild(d);
      if (!inline) store(KEY, String(Date.now()));
      if (window.gtag) gtag('event', 'app_card_shown', { page_path: location.pathname });
    }
    // California cameras and Siskiyou Pass (11-21): the card showed about 2% taps (CA 2,182
    // shown / 46 taps, Siskiyou 575 / 10). On these pages it sits inline directly under the
    // map, on load, on phone and desktop. Same app_card_shown / app_card_click events.
    if (/^\/(es\/|pt\/)?(cameras\/california|passes\/siskiyou)\/?$/.test(location.pathname)) {
      var under = function () {
        var m = document.getElementById('comap') || document.querySelector('.leaflet-container');
        if (!m || document.getElementById('mcAppCard')) return;
        var box = (m.closest && m.closest('.co-wrap')) || m;
        show(true);
        var d = document.getElementById('mcAppCard');
        d.style.cssText = 'position:relative;margin:12px 0;max-width:none;background:#fff;color:#1d1f1c;border:1px solid #d6ddd8;border-radius:12px;padding:14px 44px 14px 16px;font:15px/1.4 system-ui,-apple-system,sans-serif';
        d.removeAttribute('role');
        var w = document.createElement('div');
        w.className = 'co-wrap mc-appcard-under';
        w.style.display = 'block';
        w.appendChild(d);
        box.parentNode.insertBefore(w, box.nextSibling);
        d.querySelector('button').addEventListener('click', function () { w.remove(); });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', under); else under();
      return;
    }
    // Phone (Leah "card go", 11-16): the card sits inline above the map on load, on the
    // first phone screen, instead of sliding up after the second camera. Placement only.
    if (window.matchMedia && matchMedia('(max-width: 767px)').matches) {
      var place = function () {
        var m = document.querySelector('.leaflet-container');
        if (!m || document.getElementById('mcAppCard')) return;
        var box = m.parentElement && /mapbox|map-wrap|rc-mapbox/.test(m.parentElement.className) ? m.parentElement : m;
        show(true);
        var d = document.getElementById('mcAppCard');
        d.style.cssText = 'position:relative;margin:0 0 12px;max-width:none;background:#fff;color:#1d1f1c;border:1px solid #d6ddd8;border-radius:12px;padding:14px 44px 14px 16px;font:15px/1.4 system-ui,-apple-system,sans-serif';
        d.removeAttribute('role');
        box.parentNode.insertBefore(d, box);
        document.querySelectorAll('.mc-app-block').forEach(function (b) { b.style.display = 'none'; });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place); else place();
      return;
    }
    document.addEventListener('load', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'IMG' || !t.classList || !t.classList.contains('cc-img')) return;
      var base = String(t.currentSrc || t.src || '').replace(/[?&]t=\d+/, '');
      if (!base || seen[base]) return;
      seen[base] = 1;
      if (++n === 2) setTimeout(show, 1000);
    }, true);
  })();


  // 5b. Feedback line under every map. Leah, 10-25.
  function addFeedback() {
    document.querySelectorAll('.leaflet-container').forEach(function (m) {
      var box = m.parentElement && /mapbox|map-wrap|rc-mapbox/.test(m.parentElement.className) ? m.parentElement : m;
      if (box.nextElementSibling && box.nextElementSibling.classList.contains('mc-fb')) return;
      var p = document.createElement('div');
      p.className = 'mc-fb';
      p.style.cssText = 'display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:4px 12px;margin:4px 2px 0;font-size:14px;color:#6b7280';
      var fb = '<span style="font-style:italic;margin-left:auto">See any issues? <a href="mailto:feedback@milecheckapp.com?subject=Map%20issue%3A%20' + encodeURIComponent(location.pathname) + '&body=' + encodeURIComponent('Page: ' + location.href + '\n\nWhat looks wrong:\n') + '" style="color:inherit;text-decoration:underline;display:inline-flex;align-items:center;min-height:44px;padding:0 4px">Tell us</a></span>';
      p.innerHTML = (gm && m === gm.getContainer() ? stylePicker() : '') + fb;
      box.insertAdjacentElement('afterend', p);
      wirePicker(p);
    });
  }
  // Map style picker under the map, bottom left (Leah, 10-25). Esri tiles need no key.
  var STYLES = {
    map: { label: 'Map', url: null },
    satellite: { label: 'Satellite', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', att: 'Imagery: Esri, Maxar, Earthstar Geographics' },
    terrain: { label: 'Terrain', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', att: 'Esri, USGS' },
    dark: { label: 'Dark', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', att: 'Esri' }
  };
  var baseLayer = null, styleLayer = null;
  function stylePicker() {
    return '<span class="mc-style" role="group" aria-label="Map style">' + Object.keys(STYLES).map(function (k) {
      return '<a href="#" data-style="' + k + '" style="color:inherit;text-decoration:none;padding:0 8px;display:inline-flex;align-items:center;min-height:44px">' + STYLES[k].label + '</a>';
    }).join('<span aria-hidden="true">·</span>') + '</span>';
  }
  function setStyle(k, wrap) {
    if (!STYLES[k]) k = 'map';
    if (!baseLayer) gm.eachLayer(function (l) { if (!baseLayer && l instanceof L.TileLayer && !/nexrad/.test(l._url || '')) baseLayer = l; });
    if (styleLayer) { gm.removeLayer(styleLayer); styleLayer = null; }
    if (STYLES[k].url) {
      styleLayer = L.tileLayer(STYLES[k].url, { maxZoom: 19, maxNativeZoom: k === 'dark' ? 16 : 19, attribution: STYLES[k].att, zIndex: 2 }).addTo(gm);
      if (baseLayer && gm.hasLayer(baseLayer)) gm.removeLayer(baseLayer);
    } else if (baseLayer && !gm.hasLayer(baseLayer)) baseLayer.addTo(gm);
    if (wrap) wrap.querySelectorAll('[data-style]').forEach(function (a) {
      var on = a.getAttribute('data-style') === k;
      a.style.fontWeight = on ? '700' : '400';
      a.style.color = on ? '#0f7a4f' : 'inherit';
      a.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function wirePicker(p) {
    var w = p.querySelector('.mc-style');
    if (!w) return;
    var saved = 'map';
    try { saved = localStorage.getItem('mcMapStyle') || 'map'; } catch (e) {}
    setStyle(saved, w);
    w.addEventListener('click', function (e) {
      var a = e.target.closest('[data-style]');
      if (!a) return;
      e.preventDefault();
      var k = a.getAttribute('data-style');
      setStyle(k, w);
      try { localStorage.setItem('mcMapStyle', k); } catch (e2) {}
    });
  }
  if (document.readyState === 'complete') addFeedback(); else window.addEventListener('load', addFeedback);

  // 6. Long camera lists fold to three. Leah, 10-03: "cameras should collapse to like
  // showing 3 or so bc then you never get to the other info" (Cajon listed 43 before the
  // closures and work zones). The page's own "Show every camera" (load every frame) also
  // unfolds it. Pass, mountain-roads and Enchantments pages (#lstCams).
  // Same fold on the ski pages' camera boxes (#camList, #camStatic), with "See more" and
  // "See less" (Leah, 10-30: show 3 so you can get to the closures).
  function foldList(lul, sel, box) {
    var unfolded = false, more = null;
    var fold = function () {
      var items = [].slice.call(lul.querySelectorAll(sel)).filter(function (li) { return !li.classList.contains('none'); });
      if (items.length <= 4) {
        items.forEach(function (li) { li.hidden = false; });
        if (more) more.hidden = true;
        return;
      }
      items.forEach(function (li, i) { li.hidden = !unfolded && i >= 3; });
      if (!more) {
        more = document.createElement('button');
        more.type = 'button';
        more.className = 'cm-more';
        more.addEventListener('click', function () {
          unfolded = !unfolded;
          fold();
          if (!unfolded && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' });
        });
        lul.parentNode.insertBefore(more, lul.nextSibling);
      }
      more.hidden = false;
      more.textContent = unfolded ? 'See less' : 'See more (' + (items.length - 3) + ')';
      more.setAttribute('aria-expanded', unfolded ? 'true' : 'false');
    };
    new MutationObserver(fold).observe(lul, { childList: true });
    fold();
    return function () { unfolded = true; fold(); };
  }
  var lst = document.getElementById('lstCams');
  var lul = lst && lst.querySelector('ul');
  if (lul) {
    var openAll = foldList(lul, 'li[data-i]', lst);
    var allBtn = document.getElementById('btnAllCams');
    if (allBtn) allBtn.addEventListener('click', openAll);
  }
  ['camList', 'camStatic'].forEach(function (id) {
    var ul = document.getElementById(id);
    if (ul && ul.tagName === 'UL') foldList(ul, ':scope > li', ul.closest('.sk-box') || ul.parentNode);
  });

  // ---- The live #comap map (cameras, passes, corridors, mountain roads) --------------
  var el = document.getElementById('comap');
  if (!el) return;
  var phone = window.matchMedia('(max-width:600px)');
  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  var T = {
    en: { layers: 'Map layers', close: 'Hide', here: 'Show where I am', none: 'Nothing on this map is near you.', all: 'All camera maps', denied: 'Location is turned off for this site.', fail: 'Your location did not come through. Try again.' },
    es: { layers: 'Capas del mapa', close: 'Ocultar', here: 'Mostrar dónde estoy', none: 'No hay nada en este mapa cerca de ti.', all: 'Todos los mapas de cámaras', denied: 'La ubicación está desactivada para este sitio.', fail: 'No se pudo obtener tu ubicación. Inténtalo de nuevo.' },
    pt: { layers: 'Camadas do mapa', close: 'Ocultar', here: 'Mostrar onde estou', none: 'Não há nada neste mapa perto de você.', all: 'Todos os mapas de câmeras', denied: 'A localização está desativada para este site.', fail: 'Não foi possível obter sua localização. Tente de novo.' }
  }[lang] || null;
  if (!T) T = { layers: 'Map layers', close: 'Hide', here: 'Show where I am', none: 'Nothing on this map is near you.', all: 'All camera maps', denied: 'Location is turned off for this site.', fail: 'Your location did not come through. Try again.' };

  var m = (typeof map !== 'undefined') ? map : null;
  if (!m || typeof L === 'undefined') return;
  var panel = document.querySelector('.co-layers');

  // On a phone the card covers the bottom of the map, so a pan made while it is open
  // (the pass pages' Prev/Next centre the next camera) aims the point at the strip
  // above the card instead of the middle, where the card would hide it.
  var card = document.getElementById('coCard');
  // Once a frame arrives, drop the reserved 4:3 box (map-kit.css) for the image's
  // own shape. The card only gets shorter, so a dot lifted above it stays visible.
  if (card) card.addEventListener('load', function (e) {
    if (e.target.classList && e.target.classList.contains('cc-img')) e.target.classList.add('cm-loaded');
  }, true);
  // A dead or blocked camera host left a broken-image icon in the card. Swap it for
  // a plain box with the same words the alt text already used.
  if (card) card.addEventListener('error', function (e) {
    var im = e.target;
    if (!im || im.tagName !== 'IMG' || !im.classList.contains('cc-img')) return;
    im.style.display = 'none';
    var nx = im.nextSibling;
    if (nx && nx.className === 'cc-img-off') return;
    var d = document.createElement('div');
    d.className = 'cc-img-off'; d.setAttribute('role', 'status');
    d.textContent = 'image unavailable';
    im.parentNode.insertBefore(d, im.nextSibling);
  }, true);
  var panTo = m.panTo;
  m.panTo = function (ll, opts) {
    if (!phone.matches || !card || card.style.display !== 'block') return panTo.call(m, ll, opts);
    var z = m.getZoom(), p = m.project(L.latLng(ll), z);
    var lift = (card.offsetHeight + 24) / 2; // centre of the strip, not of the map
    return panTo.call(m, m.unproject(p.add([0, lift]), z), opts);
  };

  // 3. Near-me button (added first so it sits right under the zoom control)
  var host = el.parentNode;
  var toastTimer = null;
  function toast(html) {
    var t = host.querySelector('.cm-toast');
    if (!t) { t = document.createElement('div'); t.className = 'cm-toast'; t.setAttribute('role', 'status'); host.appendChild(t); }
    t.innerHTML = html;
    t.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.display = 'none'; }, 6000);
  }
  var me = null;
  var Locate = L.Control.extend({
    options: { position: 'topleft' },
    onAdd: function () {
      var box = L.DomUtil.create('div', 'leaflet-bar leaflet-control cm-locate');
      var a = L.DomUtil.create('a', '', box);
      a.href = '#';
      a.title = T.here;
      a.setAttribute('role', 'button');
      a.setAttribute('aria-label', T.here);
      a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
      L.DomEvent.disableClickPropagation(box);
      L.DomEvent.on(a, 'click', function (e) {
        L.DomEvent.preventDefault(e);
        if (a.classList.contains('cm-busy')) return;
        a.classList.add('cm-busy');
        try { if (!sessionStorage.getItem('mcLocOk')) { if (!confirm('Use your location to center this? It stays in your browser. MileCheck does not store it and ad partners never get it.')) { a.classList.remove('cm-busy'); return; } sessionStorage.setItem('mcLocOk', '1'); } } catch (e) { if (!confirm('Use your location to center this? It stays in your browser. MileCheck does not store it and ad partners never get it.')) { a.classList.remove('cm-busy'); return; } }
        navigator.geolocation.getCurrentPosition(function (pos) {
          a.classList.remove('cm-busy');
          var ll = [pos.coords.latitude, pos.coords.longitude];
          if (me) m.removeLayer(me);
          me = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563EB', fillOpacity: 1, interactive: false }).addTo(m);
          m.once('moveend', function () {
            // The page redraws its markers ~200 ms after a move. Then look for any
            // marker in view other than the blue dot.
            setTimeout(function () {
              var b = m.getBounds(), hit = false;
              m.eachLayer(function (l) {
                if (hit || l === me || !(l instanceof L.CircleMarker)) return;
                if (b.contains(l.getLatLng())) hit = true;
              });
              if (!hit) toast(T.none + ' <a href="/cameras/">' + T.all + '</a>');
            }, 600);
          });
          m.setView(ll, Math.max(m.getZoom(), 11));
        }, function (err) {
          a.classList.remove('cm-busy');
          toast(err && err.code === 1 ? T.denied : T.fail);
        }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
      });
      return box;
    }
  });
  if (navigator.geolocation) m.addControl(new Locate());

  // 1. Layers panel, behind an icon button under the near-me button.
  if (panel) {
    var lbtn = null;
    var place = function () {
      if (!lbtn) return;
      var op = panel.offsetParent.getBoundingClientRect(), mb = m.getContainer().getBoundingClientRect();
      var top = lbtn.getBoundingClientRect().top - op.top - 6;
      panel.style.maxHeight = '';
      // Short map (a phone turned sideways): start the box at the top of the map so the
      // tiles fit beside the buttons, and let it scroll if it still does not (10-30).
      var mapTop = mb.top - op.top + 8, mapBottom = mb.bottom - op.top - 8;
      if (top + panel.offsetHeight > mapBottom) top = Math.max(mapTop, mapBottom - panel.offsetHeight);
      panel.style.top = Math.round(top) + 'px';
      if (top + panel.offsetHeight > mapBottom) panel.style.maxHeight = Math.round(mapBottom - top) + 'px';
    };
    var set = function (open) {
      panel.classList.toggle('cm-closed', !open);
      if (open) place();
      clearSearch(m, panel, open);
      if (lbtn) { lbtn.setAttribute('aria-expanded', open ? 'true' : 'false'); lbtn.classList.toggle('cm-on', open); }
    };
    var Layers = L.Control.extend({
      options: { position: 'topleft' },
      onAdd: function () {
        var box = L.DomUtil.create('div', 'leaflet-bar leaflet-control cm-layers-btn');
        lbtn = L.DomUtil.create('a', '', box);
        lbtn.href = '#';
        lbtn.title = T.layers;
        lbtn.setAttribute('role', 'button');
        lbtn.setAttribute('aria-label', T.layers);
        lbtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="M2 13l10 5 10-5"/></svg>';
        L.DomEvent.disableClickPropagation(box);
        L.DomEvent.on(lbtn, 'click', function (e) { L.DomEvent.preventDefault(e); box.classList.remove('cm-pulse'); set(panel.classList.contains('cm-closed')); });
        return box;
      }
    });
    m.addControl(new Layers());
    L.DomEvent.disableClickPropagation(panel);
    // A phone turned sideways is wider than 600px but under 520px tall (map-kit.css section 7).
    // There the open panel covered the left third of the map, so it starts closed there too.
    var compact = window.matchMedia('(max-width:600px), (max-height:520px)');
    // Closed on arrival at every width, with a pulsing button (Leah, 10-30).
    var fit = function () { set(false); };
    fit();
    if (lbtn) lbtn.parentNode.classList.add('cm-pulse');
    window.addEventListener('resize', function () { if (!panel.classList.contains('cm-closed')) place(); });
    if (compact.addEventListener) compact.addEventListener('change', fit);
    // A tap on the map closes the box, at every width (Leah, 10-30).
    m.on('click', function () { set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.classList.contains('cm-closed')) set(false); });
  }
})();

/* 5. Camera card arrows (Leah, 2026-10-16: "want arrows to skip thru cams" and "need this fix on
   many pages if its not right here and make rule in future"). RULE: camera-card behaviour lives
   HERE, once, not in a page generator. Every camera map (state, city, pass, corridor, ski,
   es/pt) loads this file, so a change here reaches all of them without regenerating a page.
   How it finds the cameras: a page may register window.MCCamMap = { list: fn -> cameras,
   open: fn(camera, pan) } (the ski pages do, because they group cameras per pole); otherwise
   the page conventions are used as they are: `let CAMS` (objects with lat, lon, title, route,
   mp, img, stream), `function showCard`, `function camCard`, optional `function playStream`,
   and the page-level `map`. The card is `.co-card` or `.sk-card`.
   Order: the cameras on the same route as the open one, by mile marker (a driver steps along
   the road); a camera with no route or no mile falls back to nearest-first from the open one.
   ‹ › buttons at the top of the card and the keyboard arrows while the card is open. The map
   pans to each camera as you step. */
(function () {
  var card = document.querySelector('.co-card, .sk-card');
  if (!card) return;
  function pageMap() { try { return (typeof map !== 'undefined' && map && map.panTo) ? map : null; } catch (e) { return null; } }
  function api() {
    if (window.MCCamMap && typeof window.MCCamMap.list === 'function' && typeof window.MCCamMap.open === 'function') return window.MCCamMap;
    try {
      if (typeof CAMS !== 'undefined' && Array.isArray(CAMS) && typeof showCard === 'function' && typeof camCard === 'function') {
        return { list: function () { return CAMS; }, open: function (c, pan) { showCard(camCard(c)); if (c.stream && typeof playStream === 'function') playStream(c.stream); var m = pageMap(); if (pan && m) m.panTo([c.lat, c.lon]); } };
      }
    } catch (e) {}
    return null;
  }
  // Some feeds send CITY or CNTY where the road name goes. That is not a road.
  function routeKey(c) { var r = String(c.route || '').toUpperCase().replace(/\s+/g, ' ').trim(); return /^(CITY|CNTY|COUNTY|LOCAL)$/.test(r) ? '' : r; }
  function dist(a, b) { var p = Math.PI / 180, x = (b.lat - a.lat) * p, y = (b.lon - a.lon) * p, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a.lat * p) * Math.cos(b.lat * p) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * 6371 * Math.asin(Math.sqrt(h)); }
  // The sequence the arrows walk, and where the open camera sits in it.
  function sequence(all, cur) {
    var r = routeKey(cur), list = [], label;
    if (r && isFinite(+cur.mp) && +cur.mp > 0) {
      list = all.filter(function (c) { return routeKey(c) === r && isFinite(+c.mp) && +c.mp > 0; });
      list.sort(function (a, b) { return (+a.mp - +b.mp) || String(a.title).localeCompare(String(b.title)); });
      label = 'on ' + cur.route + ' by mile';
    }
    if (list.length < 2) {
      list = all.slice().sort(function (a, b) { return dist(cur, a) - dist(cur, b); });
      label = 'nearest first';
    }
    return { list: list, i: list.indexOf(cur), label: label };
  }
  // Which camera is the card showing? Match the image (before the cache-buster), then the title.
  function current(all) {
    var img = card.querySelector('img.cc-img'), title = card.querySelector('.cc-title');
    var src = img ? String(img.getAttribute('src') || '').replace(/[?&]t=\d+$/, '') : '';
    var t = title ? title.textContent.replace(/^\d+ cameras at this spot/, '').trim() : '';
    var hit = null;
    if (src) hit = all.filter(function (c) { return c.img && String(c.img).replace(/[?&]t=\d+$/, '') === src; })[0];
    if (!hit && t) hit = all.filter(function (c) { return String(c.title || '').trim() === t; })[0];
    return hit || null;
  }
  var busy = false, curSeq = null;
  function step(d) {
    if (!curSeq || curSeq.i < 0) return;
    var A = api(); if (!A) return;
    var n = curSeq.list.length, j = ((curSeq.i + d) % n + n) % n;
    busy = true; A.open(curSeq.list[j], true); busy = false;
    decorate();
  }
  // Tidy the open card: drop a CITY or CNTY road name, and number pictures that share one title.
  function tidy() {
    [].forEach.call(card.querySelectorAll('.cc-meta'), function (el) {
      var n = el.firstChild;
      if (n && n.nodeType === 3 && /^\s*(city|cnty|county|local)\b/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/^\s*(city|cnty|county|local)( \u00B7 (MP|km) [\d.]+)?( \u00B7 )?/i, '');
    });
    var b = [].filter.call(card.querySelectorAll('.cc-meta > b:first-child'), function (x) { return !x._mcN; }), by = {};
    b.forEach(function (x) { var t = x.textContent.trim(); (by[t] = by[t] || []).push(x); });
    Object.keys(by).forEach(function (t) { if (by[t].length > 1) by[t].forEach(function (x, i) { x._mcN = 1; x.textContent = t + ', view ' + (i + 1); }); });
  }
  function decorate() {
    if (card.style.display !== 'none') tidy();
    if (card.style.display === 'none' || card.querySelector('.cm-camnav')) return;
    var A = api(); if (!A) return;
    var all = A.list(); if (!all || all.length < 2) return;
    var cur = current(all); if (!cur) { curSeq = null; return; }
    curSeq = sequence(all, cur); if (curSeq.i < 0) { curSeq = null; return; }
    var nav = document.createElement('div'); nav.className = 'cm-camnav';
    nav.innerHTML = '<button type="button" class="cm-prev" aria-label="Previous camera">‹</button><span title="Camera ' + (curSeq.i + 1) + ' of ' + curSeq.list.length + ', ' + curSeq.label + '">' + (curSeq.i + 1) + ' of ' + curSeq.list.length + ' \u00B7 ' + curSeq.label.replace(/^on /, '') + '</span><button type="button" class="cm-next" aria-label="Next camera">›</button>';
    nav.querySelector('.cm-prev').addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
    nav.querySelector('.cm-next').addEventListener('click', function (e) { e.stopPropagation(); step(1); });
    var title = card.querySelector('.cc-title');
    if (title) card.insertBefore(nav, title); else card.appendChild(nav);
  }
  new MutationObserver(function () { if (!busy) decorate(); }).observe(card, { childList: true });
  document.addEventListener('keydown', function (e) {
    if (card.style.display === 'none' || !card.querySelector('.cm-camnav')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });
})();

/* 6. Full screen (Leah, 2026-10-16: "can we pop out or full screen a map?"). One button on every
   map that loads this kit, under the zoom control. Native full screen where the browser offers
   it (desktop, Android); on iPhone Safari, which has no requestFullscreen for a div, the map's
   box is pinned over the page instead. The button, Esc, or the browser's own exit leaves it.
   The box that goes full screen is the map's wrapper when the page has one (the camera card,
   the status pill and the layers panel sit inside it, so they come along), else the map itself.
   Every map section 0 finds gets the button, including maps a page keeps inside a function. */
(function () {
  if (!window.MCMaps) return;
  MCMaps.each(function (m) {
  if (m._mcFs || !m.getContainer) return;
  m._mcFs = true;
  var el = m.getContainer(), wrap = el.parentElement;
  var target = (wrap && wrap !== document.body && getComputedStyle(wrap).position === 'relative') ? wrap : el;
  var native = !!(target.requestFullscreen && document.exitFullscreen);
  var btn = null;
  var ICON_IN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var ICON_OUT = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  function isOn() { return document.fullscreenElement === target || target.classList.contains('cm-fs'); }
  function settle() {
    var on = isOn();
    target.classList.toggle('cm-fs-on', on);
    document.documentElement.classList.toggle('cm-fs-doc', on);
    if (btn) { btn.innerHTML = on ? ICON_OUT : ICON_IN; btn.title = on ? 'Exit full screen' : 'Full screen'; btn.setAttribute('aria-label', btn.title); }
    setTimeout(function () { m.invalidateSize(); }, 80);
    setTimeout(function () { m.invalidateSize(); }, 400);
  }
  function pin() { if (!isOn()) { target.classList.add('cm-fs'); settle(); } }
  function enter() {
    if (!native) return pin();
    // Some embedders leave the native request pending with no answer; after 700 ms the pinned mode takes over.
    var t = setTimeout(pin, 700);
    var p; try { p = target.requestFullscreen(); } catch (e) { clearTimeout(t); return pin(); }
    if (p && p.then) p.then(function () { clearTimeout(t); settle(); }, function () { clearTimeout(t); pin(); });
  }
  function exit() {
    if (document.fullscreenElement === target) { document.exitFullscreen().catch(function () {}); }
    target.classList.remove('cm-fs'); settle();
  }
  var Ctl = L.Control.extend({ options: { position: 'topleft' }, onAdd: function () {
    var box = L.DomUtil.create('div', 'leaflet-bar leaflet-control cm-fs-btn');
    btn = L.DomUtil.create('a', '', box); btn.href = '#'; btn.setAttribute('role', 'button');
    L.DomEvent.on(btn, 'click', function (e) { L.DomEvent.stop(e); if (isOn()) exit(); else enter(); });
    L.DomEvent.disableClickPropagation(box);
    settle();
    return box;
  } });
  m.addControl(new Ctl());
  document.addEventListener('fullscreenchange', settle);
  document.addEventListener('fullscreenerror', function () { pin(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && target.classList.contains('cm-fs')) exit(); });
  });
})();

/* 8. The status pill on the map (Leah, 2026-10-16: "you have the live cam count twice. remove from
   map. it clutters it."). The stat cards under the hero already carry the counts, so the pill
   (.co-bs on the camera, pass, corridor and ski maps) is hidden whenever it is showing numbers,
   and shown only for a message with none: "Loading…", "cameras unavailable", "plow feed
   unavailable", "Live cameras are busy right now". Each page keeps writing the pill as before. */
(function () {
  var pills = document.querySelectorAll('.co-bs');
  if (!pills.length) return;
  function apply(p) { var t = (p.textContent || '').trim(); p.classList.toggle('cm-hide', /\d/.test(t)); }
  pills.forEach(function (p) {
    apply(p);
    new MutationObserver(function () { apply(p); }).observe(p, { childList: true, characterData: true, subtree: true });
  });
})();

/* 9. 511 Alberta's "No live camera feed at this time" card (Leah, 2026-10-16). When an Alberta
   camera has no feed, 511 Alberta answers with its own 540 x 330 picture saying so, and a camera
   card showed it as if it were the road. Any camera image on any page that loads as exactly that
   picture is replaced with a line saying what it is. The ski pages found it first. */
(function () {
  document.addEventListener('load', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !/state=AB/.test(img.src || '')) return;
    if (img.naturalWidth !== 540 || img.naturalHeight !== 330) return;
    var d = document.createElement('div');
    d.className = 'cc-meta cm-nofeed';
    d.textContent = '511 Alberta has no live feed from this camera right now.';
    var a = img.closest('a');
    (a || img).replaceWith(d);
  }, true);
})();

/* 10. A camera the DOT files under the wrong road (Leah, 2026-10-16: UDOT lists "I-215 W SB @ 450 N" under
   I-80). data/camera-route-notes.json holds only cameras whose own name names another road, that sit within
   half a mile of that road and well off the one they are filed under (scripts/check-camera-routes.mjs).
   The open card gets one line saying so. The list loads once, the first time a card opens. */
(function () {
  var card = document.querySelector('.co-card, .sk-card');
  if (!card) return;
  var notes = null, asked = false;
  function idOf() {
    var img = card.querySelector('img.cc-img');
    var m = img && String(img.getAttribute('src') || '').match(/[?&]id=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function apply() {
    if (!notes || card.querySelector('.cm-routenote')) return;
    var n = notes[idOf()];
    if (!n) return;
    var d = document.createElement('div');
    d.className = 'cm-routenote';
    d.textContent = 'This camera appears to be on ' + n.on + ', not ' + n.listed + ' as the DOT feed lists it.';
    card.appendChild(d);
  }
  function load() {
    if (asked) return apply();
    asked = true;
    fetch('/data/camera-route-notes.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { notes = (j && j.cameras) || {}; apply(); }).catch(function () { notes = {}; });
  }
  new MutationObserver(function () { if (card.style.display !== 'none' && card.querySelector('img.cc-img')) load(); }).observe(card, { childList: true, subtree: true });
})();

/* 11. Credits: one small muted line directly below the map, bottom left, outside the map (Leah 12/29/2026:
   "right below the map", no more credits than needed). The Leaflet control inside the map is hidden by CSS
   (shown again only in full screen, where nothing sits below the map). The line is built from the control's
   own list, so each credit appears only while its layer is on: Esri only when Esri tiles are showing, radar
   only when radar is on. The "Leaflet" prefix is removed. Wording rules are in docs/map-credits-2026-12-29.md. */
(function () {
  if (!window.MCMaps || typeof L === 'undefined') return;
  function clean(list) {
    var out = [];
    list.forEach(function (t) {
      t = String(t || '').replace(/\s+/g, ' ').trim();
      if (!t) return;
      // Our own map (Census, USGS and FHWA data are public domain): one short credit.
      if (/\(MileCheck map\)\s*$/.test(t) || /^(Roads, water, places|Data):/.test(t)) t = 'MileCheck map';
      // Page-supplied text trails the Esri credit ("Esri, USGS · DOT and TRAFFIC"). Keep the Esri part.
      else if (/^Esri\b/.test(t)) t = t.split(' \u00b7 ')[0];
      else if (/^Radar:/.test(t)) t = 'Radar: NWS via Iowa Environmental Mesonet';
      if (out.indexOf(t) < 0) out.push(t);
    });
    return out;
  }
  window.MCMaps.each(function (m) {
    if (m.__mcCredit) return;
    var c = m.getContainer(), ctl = m.attributionControl;
    if (!ctl) return;
    m.__mcCredit = 1;
    try { ctl.setPrefix(false); } catch (e) {}
    // Directly after the map container, before the style picker and feedback row.
    var host = c, hp = c.parentElement;
    // Same box rule as the feedback row (5b): a clipped map box is climbed out of, so the line is not cut off.
    if (hp && (/mapbox|map-wrap|rc-mapbox/.test(hp.className) || getComputedStyle(hp).overflow !== 'visible')) host = hp;
    var line = document.createElement('p');
    line.className = 'mc-credit';
    line.setAttribute('aria-label', 'Map credits');
    // In a grid or flex row the line would become a cell of its own, so the map and its line share a wrapper there.
    if (/grid|flex/.test(getComputedStyle(host.parentNode).display)) {
      var cell = document.createElement('div');
      cell.className = 'mc-credit-cell';
      cell.style.cssText = 'min-width:0;grid-column:' + getComputedStyle(host).gridColumnStart + ';';
      host.parentNode.insertBefore(cell, host);
      cell.appendChild(host);
    }
    host.parentNode.insertBefore(line, host.nextSibling);
    function sync() {
      var list = [];
      try { Object.keys(ctl._attributions || {}).forEach(function (k) { if (ctl._attributions[k] > 0) list.push(k); }); } catch (e) {}
      var html = clean(list).join(' \u00b7 ');
      if (line.textContent !== html) line.textContent = html;
    }
    // Other scripts add rows after the map (style picker, "See any issues?"). The credit stays first, right under the map.
    function park() { if (host.nextSibling !== line && host.parentNode) host.parentNode.insertBefore(line, host.nextSibling); }
    new MutationObserver(park).observe(host.parentNode, { childList: true });
    sync();
    new MutationObserver(sync).observe(ctl.getContainer(), { childList: true, subtree: true, characterData: true });
    m.on('layeradd layerremove', function () { setTimeout(sync, 0); });
  });
})();

// ---- Pulse on the open pin (Leah, 10-30: "it doesn't pulse on the dot where the camera is
// that I have pulled up"). Whatever pin you open, by tapping it or with a page's Next/Prev
// or list buttons, gets a green ring that pulses until its card or popup closes.
(function () {
  if (typeof L === 'undefined' || !L.Evented) return;
  var ring = null, ringMap = null, lastPinClick = null;
  function clear() { if (ring && ringMap) ringMap.removeLayer(ring); ring = ringMap = null; }
  function pulseAt(m, ll) {
    if (!m || !ll) return;
    clear();
    if (!m.getPane('mcPulse')) { var p = m.createPane('mcPulse'); p.style.zIndex = 640; p.style.pointerEvents = 'none'; }
    ring = L.marker(ll, { pane: 'mcPulse', interactive: false, keyboard: false, icon: L.divIcon({ className: 'cm-ring', html: '<span></span>', iconSize: [0, 0] }) }).addTo(m);
    ringMap = m;
  }
  // Every marker and dot click, whenever the pin was made.
  var fire = L.Evented.prototype.fire;
  L.Evented.prototype.fire = function (type) {
    if (type === 'click' && this._map && (this instanceof L.CircleMarker || (L.Marker && this instanceof L.Marker)) && this.options && this.options.interactive !== false) {
      try { pulseAt(this._map, this.getLatLng()); lastPinClick = arguments[1] && arguments[1].originalEvent; } catch (e) {}
    }
    return fire.apply(this, arguments);
  };
  // Pages that open a camera from a list or Next/Prev centre the map on it and show
  // #coCard; ring the centre when that happens, clear it when the card hides.
  function cardShown() { var c = document.getElementById('coCard'); return c && c.style.display === 'block' && c.offsetParent !== null; }
  if (window.MCMaps) MCMaps.each(function (m) {
    ['setView', 'panTo', 'flyTo'].forEach(function (fn) {
      var orig = m[fn];
      if (!orig) return;
      m[fn] = function (ll) {
        var r = orig.apply(m, arguments), target = L.latLng(ll);
        setTimeout(function () { if (cardShown() && (!ring || !ring.getLatLng().equals(target, 1e-5))) pulseAt(m, target); }, 60);
        return r;
      };
    });
    // A tap on a dot also reaches the map behind it; clear only on a tap on bare map.
    m.on('click', function (e) { if (!lastPinClick || e.originalEvent !== lastPinClick) clear(); });
    m.on('popupclose', function () { setTimeout(function () { if (!cardShown() && !(m._popup && m.hasLayer(m._popup))) clear(); }, 0); });
  });
  var card = document.getElementById('coCard');
  if (card && window.MutationObserver) new MutationObserver(function () { if (!cardShown() && !(ringMap && ringMap._popup && ringMap.hasLayer(ringMap._popup))) clear(); }).observe(card, { attributes: true, attributeFilter: ['style', 'class'] });
})();

// Popups open clear of the button column on the left of every map (10-30).
if (typeof L !== 'undefined' && L.Popup) L.Popup.prototype.options.autoPanPaddingTopLeft = L.point(60, 12);

/* 8. Camera pictures: when each was taken, a Refresh button, and a new picture every 30 seconds
   while one is on screen. Every camera page shares this file, so every state, city, corridor,
   pass and ski page gets it with no page edit.
   Why (11-02): a visitor on /cameras/arizona/ wrote "Do you have to clear your web browser cache
   to get a new updated photo? Refresh does not seem to help." The page added t=Date.now() to the
   picture, but the Worker ignored it and kept one copy for up to 150 seconds, so the same picture
   came back. The Worker now treats t= or fresh=1 as "get a new one" (one DOT read per camera per
   15 s at most) and sends X-Camera-Captured-At, plus X-Camera-Source-Time when the DOT gives a
   picture time of its own. This reads them with fetch, shows them under the picture, and
   swaps the new picture in. Video cards and plow photos are left alone (no /camera-image URL). */
(function () {
  var PROXY = /\/camera-image\?/;
  var EVERY = 30000;
  var tracked = [];

  function ago(s) {
    s = Math.max(0, Math.round(s));
    if (s < 5) return 'just now';
    if (s < 90) return s + ' s ago';
    var m = Math.round(s / 60);
    return m < 90 ? m + ' min ago' : Math.round(m / 60) + ' h ago';
  }
  function clock(sec) {
    try { return new Date(sec * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
  }
  function label(st) {
    var now = Date.now() / 1000;
    if (st.failed && !st.captured) return 'Could not load this picture. Try Refresh.';
    var t;
    if (st.stale) t = 'The DOT is not answering. Showing the last picture, taken ' + clock(st.captured) + ' (' + ago(now - st.captured) + ').';
    else if (st.source) t = 'Picture time from the DOT: ' + clock(st.source) + ' (' + ago(now - st.source) + ').';
    else t = 'Fetched from the DOT at ' + clock(st.captured) + ' (' + ago(now - st.captured) + ').';
    if (st.failed) t = 'Could not refresh just now. ' + t;
    return t;
  }
  function render(st) { st.text.textContent = label(st); }

  function load(st) {
    if (st.busy) return;
    st.busy = true;
    st.btn.disabled = true;
    st.btn.classList.add('is-busy');
    var u = st.base + (st.base.indexOf('?') < 0 ? '?' : '&') + 'fresh=1&t=' + Date.now();
    fetch(u, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var cap = parseInt(r.headers.get('X-Camera-Captured-At') || '0', 10);
      var src = parseInt(r.headers.get('X-Camera-Source-Time') || '0', 10);
      st.captured = cap || Math.floor(Date.now() / 1000);
      st.source = src || 0;
      st.stale = r.headers.get('X-Camera-Stale') === 'true';
      return r.blob();
    }).then(function (b) {
      var obj = URL.createObjectURL(b);
      var old = st.obj;
      st.img.src = obj;
      st.obj = obj;
      if (old) setTimeout(function () { URL.revokeObjectURL(old); }, 3000);
      st.failed = false;
    }).catch(function () {
      st.failed = true;
    }).then(function () {
      st.busy = false;
      st.last = Date.now();
      st.btn.disabled = false;
      st.btn.classList.remove('is-busy');
      render(st);
    });
  }

  function enhance(img) {
    if (img.getAttribute('data-mc-cam') || !PROXY.test(img.src || '')) return;
    img.setAttribute('data-mc-cam', '1');
    var u;
    try { u = new URL(img.src, location.href); } catch (e) { return; }
    u.searchParams.delete('t');
    u.searchParams.delete('fresh');
    var row = document.createElement('div');
    row.className = 'cc-meta cc-age';
    var text = document.createElement('span');
    text.className = 'cc-age-t';
    text.textContent = 'Loading the latest picture…';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cc-refresh';
    btn.textContent = '\u21BB'; btn.setAttribute('aria-label', 'Refresh picture'); btn.title = 'Refresh picture';
    row.appendChild(text);
    row.appendChild(btn);
    var a = img.closest ? img.closest('a') : null;
    var anchor = a || img;
    anchor.parentNode.insertBefore(row, anchor.nextSibling);
    var st = { img: img, base: u.href, text: text, btn: btn, captured: 0, source: 0, stale: false, failed: false, busy: false, last: 0, obj: null };
    btn.addEventListener('click', function () { load(st); });
    // "Open full image" must open a new picture too, not a copy the browser or Worker kept.
    if (a) a.addEventListener('click', function () { a.href = st.base + (st.base.indexOf('?') < 0 ? '?' : '&') + 'fresh=1&t=' + Date.now(); }, true);
    tracked.push(st);
    load(st);
  }
  function scan(root) {
    var list = (root.querySelectorAll ? root.querySelectorAll('img.cc-img') : []);
    for (var i = 0; i < list.length; i++) enhance(list[i]);
    if (root.matches && root.matches('img.cc-img')) enhance(root);
  }

  function onScreen(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < (window.innerHeight || 800);
  }
  setInterval(function () {
    tracked = tracked.filter(function (st) { return st.img.isConnected; });
    tracked.forEach(function (st) {
      render(st);
      if (document.visibilityState === 'visible' && !st.busy && Date.now() - st.last >= EVERY && onScreen(st.img)) load(st);
    });
  }, 5000);

  function start() {
    scan(document.body);
    if (window.MutationObserver) new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) for (var j = 0; j < muts[i].addedNodes.length; j++) {
        var n = muts[i].addedNodes[j];
        if (n.nodeType === 1) scan(n);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

// 12. Live video in camera cards, one player for every page (2026-11-18). A card that
// carries <video class="cc-img" data-hls="URL" data-img="SNAPSHOT"> plays here. hls.js
// loads from cdnjs only when the first such card opens; iPhone Safari plays the playlist
// itself. If the stream fails, the card falls back to the snapshot, or to the usual
// "image unavailable" box. Removing the card stops the stream. State camera pages keep
// their own player (data-hls is absent there), so nothing plays twice.
(function () {
  var loading = null, live = [];
  function loadHls() {
    if (window.Hls) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.15/hls.min.js';
      sc.onload = res; sc.onerror = rej; document.head.appendChild(sc);
    }).catch(function (e) { loading = null; throw e; });
    return loading;
  }
  function fallback(v) {
    if (!v.isConnected || v.getAttribute('data-done')) return;
    v.setAttribute('data-done', '1');
    stop(v);
    var src = v.getAttribute('data-img');
    var el;
    if (src) {
      el = document.createElement('img');
      el.className = 'cc-img';
      el.alt = v.getAttribute('aria-label') || 'Traffic camera';
      el.src = src + (src.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now();
      el.onerror = function () { var d = document.createElement('div'); d.className = 'cc-meta'; d.textContent = 'Image unavailable right now.'; if (el.isConnected) el.replaceWith(d); };
    } else {
      el = document.createElement('div');
      el.className = 'cc-meta';
      el.textContent = 'This camera is offline right now. Some state DOTs switch streams off for stretches.';
    }
    v.replaceWith(el);
  }
  function stop(v) {
    if (v._mcHls) { try { v._mcHls.destroy(); } catch (e) {} v._mcHls = null; }
    try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
  }
  function play(v) {
    if (v._mcStarted) return;
    v._mcStarted = true;
    var url = v.getAttribute('data-hls');
    var go = function () { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} };
    var native = function () {
      if (!v.canPlayType('application/vnd.apple.mpegurl')) { fallback(v); return; }
      v.addEventListener('error', function () { fallback(v); }, { once: true });
      v.addEventListener('loadedmetadata', go, { once: true });
      v.src = url; go();
    };
    // A stream that never starts within 12 s counts as offline.
    setTimeout(function () { if (v.isConnected && !v.getAttribute('data-done') && v.readyState < 2) fallback(v); }, 12000);
    live.push(v);
    loadHls().then(function () {
      if (!v.isConnected) return;
      if (window.Hls && Hls.isSupported()) {
        var h = new Hls({ liveSyncDurationCount: 3 });
        v._mcHls = h;
        h.loadSource(url); h.attachMedia(v);
        h.on(Hls.Events.MANIFEST_PARSED, go);
        h.on(Hls.Events.ERROR, function (ev, d) { if (d && d.fatal) fallback(v); });
      } else native();
    }).catch(native);
  }
  function scan(root) {
    var list = root.querySelectorAll ? root.querySelectorAll('video[data-hls]') : [];
    for (var i = 0; i < list.length; i++) play(list[i]);
    if (root.matches && root.matches('video[data-hls]')) play(root);
  }
  function start() {
    scan(document.body);
    if (!window.MutationObserver) return;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) for (var j = 0; j < muts[i].addedNodes.length; j++) {
        var n = muts[i].addedNodes[j]; if (n.nodeType === 1) scan(n);
      }
      live = live.filter(function (v) { if (v.isConnected && v.offsetParent !== null) return true; stop(v); return false; });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  }
  /* MapLibre-only pages (compare, nav) have no Leaflet, so section 1 never made MCMaps.each. Give it a no-op so
     the `if (window.MCMaps) MCMaps.each(...)` guards above do not throw. */
  window.MCMaps = window.MCMaps || { each: function () {} };
  if (typeof window.MCMaps.each !== 'function') window.MCMaps.each = function () {};
  window.MCMaps.videoTag = function (url, img, label) {
    var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    return '<video class="cc-img" controls muted playsinline autoplay preload="none" data-hls="' + esc(url) + '"' + (img ? ' data-img="' + esc(img) + '" poster="' + esc(img) + '"' : '') + ' aria-label="' + esc(label || 'Live video') + '"></video>';
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

/* Gesture handling (Leah 12/18: "when you're scrolling down, it scrolls out on the map").
   Computer: the wheel scrolls the page; hold Ctrl or Cmd to zoom the map.
   Phone: one finger scrolls the page; two fingers move and zoom the map.
   In full screen the map takes every gesture, as before. */
(function () {
  if (typeof L === 'undefined') return;
  var touch = window.matchMedia('(pointer:coarse)').matches;
  var mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  function full(el) {
    return !!(document.fullscreenElement && document.fullscreenElement.contains(el)) || !!el.closest('.cm-fs-on,.cm-fs');
  }
  function apply(m) {
    if (!m || m._mcGest || !m.getContainer) return;
    m._mcGest = true;
    var el = m.getContainer(), hint = document.createElement('div'), t = 0;
    hint.className = 'cm-gest-hint';
    hint.textContent = touch ? 'Use two fingers to move the map' : 'Use ' + (mac ? '\u2318' : 'Ctrl') + ' + scroll to zoom the map';
    el.appendChild(hint);
    // Leah's recording, 12/29: it covered the map and open cards, stayed up while pinching, and kept
    // coming back. Now it is a small tag at the top, shown at most twice per page, never over a card.
    var shown = 0, up = false;
    function hide() { clearTimeout(t); up = false; hint.classList.remove('on'); }
    function show() {
      if (up || shown >= 2 || document.documentElement.classList.contains('mc-sheet-open')) return;
      up = true; shown++; hint.classList.add('on'); t = setTimeout(hide, 1600);
    }
    function sync() {
      var f = full(el);
      el.classList.toggle('cm-gest', !f && touch);
      if (touch && m.dragging) { if (f) m.dragging.enable(); else m.dragging.disable(); }
    }
    el.addEventListener('wheel', function (e) {
      if (full(el) || e.ctrlKey || e.metaKey) return;
      e.stopPropagation(); show();
    }, { capture: true, passive: true });
    el.addEventListener('touchmove', function (e) {
      if (e.touches.length > 1) { shown = 2; hide(); return; }
      if (!full(el)) show();
    }, { passive: true });
    document.addEventListener('fullscreenchange', sync);
    new MutationObserver(sync).observe(el.parentElement || el, { attributes: true, attributeFilter: ['class'], subtree: true });
    sync();
  }
  function scan() {
    if (window.MCMaps && MCMaps.each) MCMaps.each(apply);
    if (typeof map !== 'undefined' && map instanceof L.Map) apply(map);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(); setTimeout(scan, 1500); });
  else { scan(); setTimeout(scan, 1500); }
})();

/* 12. Phone map sheets (Leah, 2026-12-19). On a phone a Leaflet popup was a white box over most of
   the map: it covered the search box, ran off the right edge, clipped its text and sat on the map
   credit. On screens up to 600px wide or 520px high, the popup's content now moves into one sheet
   at the bottom of the map (map-kit.css section 12), with a close button on the prev/next row.
   The content node itself moves, so buttons inside it (prev/next, links) keep working; it goes back
   into the popup when the popup closes. While a sheet or camera card is open, <html> carries
   mc-sheet-open, which support-card.js reads to hide its Support tab and Roy. */
(function () {
  if (typeof L === 'undefined' || !L.Popup || L.Popup.prototype._mcSheet) return;
  var mq = window.matchMedia ? window.matchMedia('(max-width:600px),(max-height:520px)') : { matches: false };
  var root = document.documentElement;
  function cardOpen() {
    var c = document.querySelectorAll('.co-card,.sk-card');
    for (var i = 0; i < c.length; i++) if (c[i].offsetParent !== null && getComputedStyle(c[i]).display !== 'none') return true;
    return false;
  }
  // A card's box can include rows under the map (the layers list on phones), so 60% of the box is more
  // than 60% of the map. Cap it at 60% of the map itself.
  function capCards() {
    if (!mq.matches) return;
    var wide = window.innerHeight <= 520;
    Array.prototype.forEach.call(document.querySelectorAll('.co-card,.sk-card'), function (c) {
      var m = c.parentNode && c.parentNode.querySelector('.leaflet-container');
      if (!m) return;
      var mr = m.getBoundingClientRect(), pr = c.parentNode.getBoundingClientRect();
      var cap = Math.floor(mr.height * 0.6) - 1, v = cap + 'px', bt = Math.max(0, Math.round(pr.bottom - mr.bottom)) + 22 + 'px';
      if (c.style.maxHeight !== v) c.style.maxHeight = v;
      if (c.style.bottom !== bt) c.style.bottom = bt;
      if (c.offsetParent !== null) fitImage(c, cap);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.mc-sheet.mc-on'), function (s) {
      var m = s.parentNode; if (m) fitImage(s, Math.floor(m.getBoundingClientRect().height * 0.6) - 1);
    });
  }
  // The camera picture gets whatever height is left after the title, nav, caption and time, so the
  // whole card fits inside the cap without scrolling (12-19: the picture was cut off at 375-430).
  function fitImage(c, cap) {
    var img = c.querySelector('.cc-img') || c.querySelector('img');
    if (!img) return;
    // Two or more views on one pole: each is a readable size and the card scrolls. Fitting them all
    // without scrolling left the first one a thumbnail (Leah's recording, 12/29).
    var many = c.querySelectorAll('.cc-img');
    if (many.length > 1) { [].forEach.call(many, function (x) { x.style.maxHeight = Math.max(150, Math.floor(cap * 0.62)) + 'px'; }); return; }
    img.style.maxHeight = '';
    var cs = getComputedStyle(c), padB = parseFloat(cs.borderBottomWidth) || 0;
    var ih = img.getBoundingClientRect().height;
    var t = c.querySelector('.cc-title'), side = t && t.getBoundingClientRect().left > img.getBoundingClientRect().right - 1;
    var other = side ? (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + padB + (parseFloat(cs.borderTopWidth) || 0) : c.scrollHeight + padB - ih;
    var v = Math.max(60, Math.floor(cap - other - 2)) + 'px';
    img.style.maxHeight = v;
  }
  function sync() { capCards(); root.classList.toggle('mc-sheet-open', !!(document.querySelector('.mc-sheet.mc-on') || cardOpen())); }
  var P = L.Popup.prototype, onAdd = P.onAdd, onRemove = P.onRemove, adjust = P._adjustPan;
  P._mcSheet = true;
  P._adjustPan = function () { if (this._mcInSheet) return; return adjust.apply(this, arguments); };
  P.onAdd = function (map) {
    var r = onAdd.apply(this, arguments);
    if (!mq.matches || !this._contentNode || !this._container) return r;
    var box = map.getContainer(), sheet = box.querySelector(':scope > .mc-sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'mc-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Map details');
      sheet.innerHTML = '<button type="button" class="mc-sheet-x" aria-label="Close">\u00d7</button>';
      L.DomEvent.disableClickPropagation(sheet); L.DomEvent.disableScrollPropagation(sheet);
      box.appendChild(sheet);
    }
    var self = this;
    sheet.querySelector('.mc-sheet-x').onclick = function () { map.closePopup(self); };
    Array.prototype.slice.call(sheet.querySelectorAll('.leaflet-popup-content')).forEach(function (n) { n.parentNode.removeChild(n); });
    sheet.appendChild(this._contentNode);
    sheet.scrollTop = 0;
    sheet.classList.add('mc-on');
    L.DomUtil.addClass(this._container, 'mc-hidden');
    this._mcInSheet = sheet;
    sync();
    return r;
  };
  P.onRemove = function (map) {
    var sheet = this._mcInSheet;
    if (sheet) {
      this._mcInSheet = null;
      if (this._contentNode && this._contentNode.parentNode === sheet && this._wrapper) this._wrapper.appendChild(this._contentNode);
      L.DomUtil.removeClass(this._container, 'mc-hidden');
      if (!sheet.querySelector('.leaflet-popup-content')) sheet.classList.remove('mc-on');
    }
    var r = onRemove.apply(this, arguments);
    setTimeout(sync, 0);
    return r;
  };
  // Camera cards are plain divs the page shows and hides with style.display; watch them too.
  function watch() {
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(sync);
    Array.prototype.forEach.call(document.querySelectorAll('.co-card,.sk-card'), function (c) { mo.observe(c, { attributes: true, attributeFilter: ['style', 'class'] }); });
    // New card content and late-loading pictures change the heights, so fit again.
    var mo2 = new MutationObserver(function () { requestAnimationFrame(sync); });
    Array.prototype.forEach.call(document.querySelectorAll('.co-card,.sk-card,.leaflet-container'), function (c) { mo2.observe(c, { childList: true, subtree: true }); });
    document.addEventListener('load', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.closest && t.closest('.co-card,.sk-card,.mc-sheet')) sync(); }, true);
    window.addEventListener('resize', function () { requestAnimationFrame(sync); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();

/* ---- Map key (Leah, 2026-12-31) ---------------------------------------------------------
   A "?" button under the layers button. It opens a plain list of what the symbols mean and has
   no switches: the layers button turns things on and off, this one only explains. It appears on
   a map once that map draws one of the shared symbols (an .mi pin or a circle painted in section 0a), so maps without them do not get it. */
(function () {
  if (typeof L === 'undefined' || !window.MutationObserver) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  var ROWS = [['closure', 'Road closed', 'Carretera cerrada', 'Estrada fechada'], ['crash', 'Crash', 'Choque', 'Acidente'],
    ['chains', 'Chain controls', 'Control de cadenas', 'Controle de correntes'], ['partial', 'Ramp or lane closed', 'Rampa o carril cerrado', 'Rampa ou faixa fechada'],
    ['work', 'Road work', 'Obras', 'Obras'], ['weather', 'Road weather', 'Clima en la carretera', 'Clima na estrada'],
    ['camera', 'Traffic camera', 'Cámara de tráfico', 'Câmera de trânsito'], ['hazard', 'Hazard', 'Peligro', 'Perigo'],
    ['fire', 'Wildfire', 'Incendio forestal', 'Incêndio florestal'], ['bridge', 'Drawbridge', 'Puente levadizo', 'Ponte móvel'],
    ['other', 'Other report', 'Otro reporte', 'Outro relato'], ['#0369A1', 'Snowplow', 'Quitanieves', 'Limpa-neve'], ['#fff', 'Mile marker', 'Marcador de milla', 'Marco de milha']];
  var at = lang === 'es' ? 2 : lang === 'pt' ? 3 : 1;
  var W = [null, ['Map key', 'Faded markers are scheduled, not active.', 'Close map key'], ['Qué significan los símbolos', 'Los marcadores tenues están programados, no activos.', 'Cerrar'],
    ['O que os símbolos significam', 'Marcadores esmaecidos estão programados, não ativos.', 'Fechar']][at];
  var X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var SYM = '.leaflet-marker-pane .mi, .leaflet-marker-pane .cl-ic';
  var n = 0;

  function add(box) {
    var col = box.querySelector('.leaflet-top.leaflet-left');
    if (!col || box.querySelector('.cm-key-btn')) return;
    var id = 'cm-key-' + (++n);
    var ctl = document.createElement('div');
    ctl.className = 'leaflet-bar leaflet-control cm-key-btn';
    ctl.innerHTML = '<a href="#" role="button" aria-expanded="false" aria-controls="' + id + '" title="' + W[0] + '" aria-label="' + W[0] + '">?</a>';
    var lb = col.querySelector('.cm-layers-btn'), after = lb && lb.closest('.leaflet-control');
    if (after && after.parentNode === col) col.insertBefore(ctl, after.nextSibling); else col.appendChild(ctl);
    var p = document.createElement('div');
    p.className = 'cm-key cm-closed'; p.id = id;
    p.setAttribute('role', 'region'); p.setAttribute('aria-label', W[0]); p.tabIndex = -1;
    p.innerHTML = '<button type="button" class="cm-x" aria-label="' + W[2] + '">' + X + '</button><b>' + W[0] + '</b><p>' + W[1] + '</p><ul>' + ROWS.map(function (r) {
      return '<li>' + (r[0].charAt(0) === '#' ? '<i class="cm-key-dot" style="background:' + r[0] + (r[0] === '#fff' ? ';box-shadow:0 0 0 1.5px #1d1f1c' : '') + '"></i>' : '<i class="mi mi-' + r[0] + '"></i>') + '<span>' + r[at] + '</span></li>';
    }).join('') + '</ul>';
    box.appendChild(p);
    box.classList.add('cm-glass');
    var a = ctl.firstChild;
    function open() { return !p.classList.contains('cm-closed'); }
    function set(on) {
      if (on) {
        // One panel at a time: an open layers box closes first.
        [].forEach.call(box.parentNode.querySelectorAll('.cm-opts-panel:not(.cm-closed) .cm-x,.co-layers:not(.cm-closed) .cm-x'), function (x) { x.click(); });
        var b = box.getBoundingClientRect(), r = ctl.getBoundingClientRect();
        p.style.left = Math.round(r.right - b.left + 10) + 'px';
        p.style.maxHeight = Math.max(120, Math.round(b.height - 24)) + 'px';
      }
      p.classList.toggle('cm-closed', !on);
      a.classList.toggle('cm-on', on);
      a.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    L.DomEvent.disableClickPropagation(ctl); L.DomEvent.disableClickPropagation(p); L.DomEvent.disableScrollPropagation(p);
    a.addEventListener('click', function (e) { e.preventDefault(); set(!open()); if (open() && e.detail === 0) p.focus(); });
    a.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); a.click(); } });
    p.querySelector('.cm-x').addEventListener('click', function (e) { set(false); if (e.detail === 0) a.focus(); });
    document.addEventListener('click', function (e) { if (open() && !p.contains(e.target) && !ctl.contains(e.target)) set(false); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open()) { set(false); a.focus(); } });
    window.addEventListener('resize', function () { if (open()) set(true); });
  }
  function watch(box) {
    if (box.__mcKey) return; box.__mcKey = true;
    var ready = document.readyState === 'complete', done = false, ob;
    function look() { if (ready && !done && (box.__mcSym || box.querySelector(SYM))) { done = true; ob.disconnect(); setTimeout(function () { add(box); }, 60); } }
    ob = new MutationObserver(look);
    ob.observe(box, { childList: true, subtree: true });
    box.addEventListener('mcsym', look);
    if (!ready) window.addEventListener('load', function () { ready = true; look(); });
    look();
  }
  function all() { [].forEach.call(document.querySelectorAll('.leaflet-container'), watch); }
  all();
  window.addEventListener('load', all);
  if (L.Map && L.Map.addInitHook) L.Map.addInitHook(function () { watch(this.getContainer()); });
})();
