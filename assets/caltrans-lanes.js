/* caltrans-lanes.js: keeps a one-lane Caltrans closure from being shown as a closed highway (2026-12-25).
   The bug: Caltrans writes lanesClosed as a list of lane NUMBERS ("4, RShoulder" is lane 4 and the right shoulder). The
   road feed behind our pages reads the first number as a COUNT, so on a 4-lane road "lane 4" became "4 of 4 lanes closed",
   and the Grapevine page said I-5 was closed for roadwork that took one lane.
   A closed road shown as open is worse than that bug, so this corrects a record only when two things hold (2026-12-25, second look):
   1. The answer comes from the feed that still has the bug. That feed writes "1 of 4 lanes closed." for ordinary lane work and
      the corrected feed never does, so once the corrected feed is live this file changes nothing, whichever goes live first.
   2. The record's own text shows a lane is open. The old feed calls a road fully closed for one of two reasons: Caltrans typed it
      Full, or the FIRST lane number is at least as big as the road's lane count. If the list starts with a word, or names a lane
      above the first number, the second reason is impossible, so Caltrans said Full and it stays closed. For an open-ended lane
      closure the text gives the lane count, so a list that names every lane stays closed too.
   "All", an empty list, lane 1 on a full closure, and anything unfamiliar stay closed.
   What it can't tell apart: a Full closure listed only as the road's highest lanes ("4", or "4, 3") reads exactly like those lanes
   closed. Caltrans wrote "All" on all 1,566 Full closures in its files on 2026-12-25. Only the corrected feed settles that one.
   In the browser it corrects /incidents answers as they are read, so every script on the page gets the same answer. Load it
   in <head> without defer, before anything that reads the feed. Node scripts call fix() on the payload.
   Remove it once the corrected feed is live. Test: node --test assets/caltrans-lanes.test.cjs */
(function (root) {
  'use strict';
  // One entry of a Caltrans lane list: a lane number, or a named lane or shoulder.
  var PART = /^(\d{1,2}|[LR]?\s?Shoulder|(?:Left |Right )Shoulder|Auxiliary|Sidewalk|Bike(?: Lane)?|HOV|Express(?: Lane)?|Median|Gore|Turn(?: Lane)?|(?:Left|Right) Turn(?: Lane)?)$/i;

  // Does this answer still carry the bug? The corrected feed never writes "1 of" or "2 of" for a Caltrans closure.
  function countsWrong(reports) {
    return reports.some(function (a) {
      return !!a && String(a.id || '').indexOf('CA-LCS-') === 0 && /(?:^|\s)[12] of \d+ lanes closed\./.test(String(a.description || ''));
    });
  }
  // True only when the record itself shows that the road is not fully closed.
  function isLaneOnly(a) {
    if (!a || a['event-type-id'] !== 'CL' || String(a.id || '').indexOf('CA-LCS-') !== 0) return false;
    var list = String(a['impact-desc'] || '').trim(), head = String(a.headline || '');
    if (!list || /\ball\b/i.test(list)) return false;
    var parts = list.split(',').map(function (p) { return p.trim(); });
    if (!parts.every(function (p) { return PART.test(p); })) return false;
    var nums = parts.filter(function (p) { return /^\d+$/.test(p); }).map(Number), one = nums.indexOf(1) >= 0;
    if (/^Caltrans lane closure\b/i.test(head)) {
      var m = /(?:^|\s)\d+ of (\d+) lanes closed\./.exec(String(a.description || ''));
      if (!m) return !one;
      var lanes = parts.filter(function (p, i) { return /^\d+$|HOV|Express/i.test(p) && parts.indexOf(p) === i; });
      return lanes.length < +m[1];
    }
    if (!/^Caltrans full closure\b/i.test(head) || one || !/^\d+$/.test(parts[0])) return false;
    return Math.max.apply(null, nums) === nums[0];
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
      if (!countsWrong(payload['incident-reports'])) return payload;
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

  var api = { fix: fix, isLaneOnly: isLaneOnly, countsWrong: countsWrong, install: install };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.MCCaltransLanes = api; install(root); }
})(typeof window !== 'undefined' ? window : this);
