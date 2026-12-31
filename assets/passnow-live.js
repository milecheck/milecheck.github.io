/* passnow-live.js: keeps the "Is <pass> open today?" (via assets/pass-answer.js, 12/18) and "Chains and traction right now" blocks current (2026-12-11).
   scripts/bake-pass-status.mjs writes those blocks into the HTML from the DOT feeds, with the time it read them.
   GitHub runs that job far less often than it is set to (about twice a day, Dec 2026), so a baked block can be
   12 hours old. On Dec 10 Snoqualmie's block said "bare and dry" from that morning while WSDOT said snow and slush.
   This reads the same feeds in the browser, with the same rules as the bake, and rewrites the block in place.
   If the feeds don't answer, the baked block stays, and its "Last updated <time>" line turns large and orange once the
   bake is over an hour old (Leah, 12/10: no "out of date" box, "just say when last updated in larger like orange
   letters"). It never says a road is open. */
(function () {
  var API = 'https://api.milecheckapp.com';
  var FRESH_MS = 36 * 3600e3, SKIP_MS = 30 * 60e3, OLD_MS = 60 * 60e3;
  var ASOF = 'margin:0 0 6px;font-size:14px;color:#5b6670';
  var ASOF_OLD = 'margin:0 0 8px;font-size:18px;line-height:1.35;font-weight:700;color:#b45309';
  var JUNK = /^(unknown|n\/a|no current information available\.?)$/i;
  var D = document;
  var PA = window.MCPassAnswer; // assets/pass-answer.js, loaded first on every page that uses this file: one set of rules for the bake and the browser

  function clean(s, n) { return String(s || '').replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 140); }
  function useful(x) { var t = clean(x, 120); return t && !JUNK.test(t) ? t : ''; }
  function km(a, b, c, d) { var p = Math.PI / 180, x = Math.pow(Math.sin((c - a) * p / 2), 2) + Math.cos(a * p) * Math.cos(c * p) * Math.pow(Math.sin((d - b) * p / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function rnum(r) { var m = String(r || '').match(/(\d+)/); return m ? String(+m[1]) : ''; }
  function rtext(r) {
    var all = [r['restriction-one'], r['restriction-two']].map(function (x) { return clean(x, 120); }).filter(Boolean);
    var real = all.filter(function (x, i) { return !/^no restrict/i.test(x) && all.indexOf(x) === i; });
    return real.length ? real.join(' / ') : (all.length ? 'no restrictions posted' : '');
  }
  function when(t) {
    try { return new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }); }
    catch (e) { return new Date(t).toLocaleString(); }
  }
  function get(kind, st) {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
    return fetch(API + '/' + kind + '?state=' + encodeURIComponent(st), ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return PA.usable(kind, j); })
      .catch(function () { return null; })
      .then(function (j) { clearTimeout(to); return j; });
  }
  function node(tag, css, kids) {
    var e = D.createElement(tag); if (css) e.style.cssText = css;
    (kids || []).forEach(function (k) { e.appendChild(typeof k === 'string' ? D.createTextNode(k) : k); });
    return e;
  }

  function read(P, conds, incs, q) {
    var reports = [], closures = [], other = 0, now = Date.now();
    conds.forEach(function (c) {
      ((c && c['road-weather-reports']) || []).forEach(function (r) {
        var sl = r.location && r.location['start-location'];
        var lat = +(r.latitude != null ? r.latitude : sl && sl['start-lat']), lon = +(r.longitude != null ? r.longitude : sl && sl['start-long']);
        if (!isFinite(lat) || !isFinite(lon)) return;
        var upd = Date.parse(r['date-updated'] || '');
        var onRoute = !rnum(P.route) || new RegExp('(^|\\D)' + rnum(P.route) + '(\\D|$)').test((r['location-name'] || '') + ' ' + (r['route-id'] || ''));
        if (P.skip && new RegExp(P.skip, 'i').test(r['location-name'] || '')) return;
        var words = [r['road-surface-condition'], r['weather-condition'], r['restriction-one'], r['restriction-two']].join('\n');
        var closedText = onRoute && PA.closedNow(words);
        var hasTemp = r['air-temperature'] != null && r['air-temperature'] !== '' && isFinite(+r['air-temperature']);
        var fresh = isFinite(upd) ? now - upd <= FRESH_MS : hasTemp;
        if (!fresh && !closedText) return;
        var d = km(P.lat, P.lon, lat, lon); if (d <= P.radiusKm) reports.push({ r: r, d: d, closedText: closedText, notice: onRoute ? PA.notice(words) : '' });
      });
    });
    incs.forEach(function (i) {
      ((i && i['incident-reports']) || []).forEach(function (a) {
        var sl = a.location && a.location['start-location']; if (!sl) return;
        var lat = +sl['start-lat'], lon = +sl['start-long']; if (!isFinite(lat) || !isFinite(lon)) return;
        if (km(P.lat, P.lon, lat, lon) > P.radiusKm) return;
        if (!PA.onRoad(P, q, a)) return;
        var t0 = Date.parse(a['start-time'] || ''); if (isFinite(t0) && t0 > now) return;
        var end = Date.parse(a['end-time'] || ''); if (isFinite(end) && end < now) return;
        if (a['event-type-id'] === 'CL' && !/rest area/i.test((a.headline || '') + ' ' + (a.description || ''))) closures.push(a); else other++;
      });
    });
    reports.sort(function (a, b) { return a.d - b.d; });
    return { reports: reports, closures: closures, other: other };
  }

  function chainsLead(s, q, dot, rMi) {
    var trusted = function (r) { return useful(r['road-surface-condition']) || useful(r['weather-condition']) || (rtext(r) && !/^no restrict/i.test(rtext(r))); };
    var top = null;
    s.reports.some(function (x) { var rs = rtext(x.r); if (trusted(x.r) && rs) { top = { r: x.r, rs: rs }; return true; } return false; });
    var p = D.createElement('p');
    if (top) {
      var nm = clean(top.r['location-name'] || (top.r.location && top.r.location['location-name']) || 'the pass', 70), upd = Date.parse(top.r['date-updated'] || '');
      p.appendChild(node('strong', '', [dot + '’s last restriction line for ' + nm + ':']));
      p.appendChild(D.createTextNode(' ' + top.rs + (isFinite(upd) ? ' (reported ' + when(upd) + ')' : '') + '.'));
    } else {
      p.appendChild(node('strong', '', ['No current restriction reading.']));
      p.appendChild(D.createTextNode(' The ' + dot + ' feed has no restriction line for ' + q + ' within ' + rMi + ' mi right now.'));
    }
    if (s.closures.length) p.appendChild(D.createTextNode(' ' + s.closures.length + ' closure' + (s.closures.length > 1 ? 's are' : ' is') + ' listed within ' + rMi + ' mi, so check the ' + dot + ' page first.'));
    return p;
  }

  function swap(old, neu) { neu.className = old.className; neu.style.cssText = old.style.cssText || neu.style.cssText; old.parentNode.replaceChild(neu, old); }

  function run(sec) {
    var P; try { P = JSON.parse(sec.getAttribute('data-pass') || 'null'); } catch (e) { P = null; }
    var t = Date.parse(sec.getAttribute('data-read') || '');
    if (sec.querySelector('.mc-pa') && PA) PA.wire(sec);
    if (!PA || !P || !P.states || (isFinite(t) && Date.now() - t < SKIP_MS)) return;
    var q = sec.getAttribute('data-q') || 'the pass', dot = sec.getAttribute('data-dot') || 'DOT', chains = sec.getAttribute('data-kind') === 'chains';
    var rMi = Math.round(P.radiusKm / 1.609344), asof = sec.querySelector('.mc-pn-asof');
    // The feeds did not answer: keep the baked read and say plainly, in large orange type, when it was taken.
    var pa = sec.querySelector('.mc-pa');
    function old() {
      if (asof && isFinite(t) && Date.now() - t > OLD_MS) asof.style.cssText = ASOF_OLD;
      // The answer block: a read over 6 hours old with no live answer is "unknown", not a stale "no closures".
      if (pa && PA && isFinite(t) && Date.now() - t > 6 * OLD_MS) { pa.innerHTML = PA.html(PA.model(null, q, dot, sec.getAttribute('data-url') || '#', t)); PA.wire(sec); }
    }
    Promise.all(P.states.map(function (st) { return Promise.all([P.conds === false ? Promise.resolve(null) : get('conditions', st), get('incidents', st)]); })).then(function (res) {
      var conds = res.map(function (x) { return x[0]; }), incs = res.map(function (x) { return x[1]; });
      var condsOk = P.conds === false || conds.every(Boolean), incsOk = incs.every(Boolean);
      // Rewrite only when every feed answered, so a half read never mixes with the baked one.
      if (!condsOk || !incsOk) return old();
      var s = read(P, conds, incs, q), stamp = when(Date.now());
      var lead = sec.querySelector('.mc-pn-lead');
      if (chains) { if (lead) swap(lead, chainsLead(s, q, dot, rMi)); }
      else if (pa && PA) {
        var open = (pa.querySelector('.mc-pa-more') || {}).open;
        pa.innerHTML = PA.html(PA.model(s, q, dot, sec.getAttribute('data-url') || '#', Date.now()));
        PA.wire(sec); var d = pa.querySelector('.mc-pa-more'); if (d && open) d.open = true;
      }
      var w = sec.querySelector('.mc-pn-when'); if (w) w.textContent = stamp;
      if (asof) { asof.textContent = 'Last updated ' + stamp + ', live from the ' + dot + ' feed'; asof.style.cssText = ASOF; }
      sec.setAttribute('data-live', '1');
    });
  }

  function start() { Array.prototype.forEach.call(D.querySelectorAll('section.mc-passnow[data-pass]'), run); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
