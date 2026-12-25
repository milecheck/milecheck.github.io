/* caltrans-lanes.js: keeps a one-lane Caltrans closure from being shown as a closed highway (2026-12-25).
   The bug: Caltrans writes lanesClosed as a list of lane NUMBERS ("4, RShoulder" is lane 4 and the right shoulder). The
   road feed behind our pages reads the first number as a COUNT, so on a 4-lane road "lane 4" became "4 of 4 lanes closed",
   and the Grapevine page said I-5 was closed for roadwork that took one lane.
   A real full closure from Caltrans says "All". So a Caltrans record marked closed is put back to a lane closure only when
   its own lane list proves a lane is still open: numbers with no lane 1 in it, or a record the feed itself already calls a
   lane closure. "All", an empty list, a list with lane 1, or anything unfamiliar stays closed.
   In the browser it corrects /incidents answers as they are read, so every script on the page gets the same answer. Load it
   in <head> without defer, before anything that reads the feed. Node scripts call fix() on the payload.
   Remove it once the feed itself counts lanes correctly. Test: node --test assets/caltrans-lanes.test.cjs */
(function (root) {
  'use strict';
  // One entry of a Caltrans lane list: a lane number, or a named lane or shoulder.
  var PART = /^(\d{1,2}|[LR]?\s?Shoulder|(?:Left |Right )Shoulder|Auxiliary|Sidewalk|Bike(?: Lane)?|HOV|Express(?: Lane)?|Median|Gore|Turn(?: Lane)?|(?:Left|Right) Turn(?: Lane)?)$/i;

  // True only when the record itself shows that the road is not fully closed.
  function isLaneOnly(a) {
    if (!a || a['event-type-id'] !== 'CL' || String(a.id || '').indexOf('CA-LCS-') !== 0) return false;
    var list = String(a['impact-desc'] || '').trim();
    if (!list || /\ball\b/i.test(list)) return false;
    var parts = list.split(',').map(function (p) { return p.trim(); });
    if (!parts.every(function (p) { return PART.test(p); })) return false;
    if (/^Caltrans lane closure\b/i.test(String(a.headline || ''))) return true;
    return parts.every(function (p) { return +p !== 1; });
  }
  function fixReport(a) {
    if (!isLaneOnly(a)) return a;
    var b = {}, k;
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) b[k] = a[k];
    b['event-type-id'] = 'RW';
    b.headline = String(a.headline || '').replace(/^Caltrans full closure\b/i, 'Caltrans lane closure');
    b.description = String(a.description || '').replace('Roadway is closed.', 'Lanes closed: ' + String(a['impact-desc']).trim() + '.');
    return b;
  }
  // Takes a feed answer and returns it corrected. Anything unexpected comes back as it was.
  function fix(payload) {
    try {
      if (!payload || !Array.isArray(payload['incident-reports'])) return payload;
      payload['incident-reports'] = payload['incident-reports'].map(fixReport);
    } catch (e) { /* leave the answer as it came */ }
    return payload;
  }

  var FEED = /\/incidents\?(?:[^#]*&)?state=CA(?:[&#]|$)/i;
  // Wraps fetch so that .json() on a California /incidents answer is corrected. Every other request is untouched.
  function install(w) {
    if (!w || typeof w.fetch !== 'function' || w.fetch.mcLanes) return;
    var real = w.fetch;
    var wrapped = function (input) {
      var p = real.apply(w, arguments), url = '';
      try { url = typeof input === 'string' ? input : String((input && (input.url || input.href)) || ''); } catch (e) { url = ''; }
      if (!FEED.test(url)) return p;
      return p.then(function (res) {
        try {
          var read = res.json;
          res.json = function () { return read.call(res).then(fix); };
        } catch (e) { /* the page still gets the plain answer */ }
        return res;
      });
    };
    wrapped.mcLanes = true;
    w.fetch = wrapped;
  }

  var api = { fix: fix, isLaneOnly: isLaneOnly, install: install };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.MCCaltransLanes = api; install(root); }
})(typeof window !== 'undefined' ? window : this);
