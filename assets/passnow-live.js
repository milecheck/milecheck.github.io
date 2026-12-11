/* passnow-live.js: keeps the "Is <pass> open today?" and "Chains and traction right now" blocks current (2026-12-11).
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

  function clean(s, n) { return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 140); }
  function useful(x) { var t = clean(x, 120); return t && !JUNK.test(t) ? t : ''; }
  function km(a, b, c, d) { var p = Math.PI / 180, x = Math.pow(Math.sin((c - a) * p / 2), 2) + Math.cos(a * p) * Math.cos(c * p) * Math.pow(Math.sin((d - b) * p / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function rnum(r) { var m = String(r || '').match(/(\d+)/); return m ? String(+m[1]) : ''; }
  function sameRoute(a, b) { return !rnum(b) || !rnum(a) || rnum(a) === rnum(b); }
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
      .then(function (j) { return j && (!j.source_status || j.source_status === 'live') ? j : null; })
      .catch(function () { return null; })
      .then(function (j) { clearTimeout(to); return j; });
  }
  function node(tag, css, kids) {
    var e = D.createElement(tag); if (css) e.style.cssText = css;
    (kids || []).forEach(function (k) { e.appendChild(typeof k === 'string' ? D.createTextNode(k) : k); });
    return e;
  }

  function read(P, conds, incs) {
    var reports = [], closures = [], other = 0, now = Date.now();
    conds.forEach(function (c) {
      ((c && c['road-weather-reports']) || []).forEach(function (r) {
        var sl = r.location && r.location['start-location'];
        var lat = +(r.latitude != null ? r.latitude : sl && sl['start-lat']), lon = +(r.longitude != null ? r.longitude : sl && sl['start-long']);
        if (!isFinite(lat) || !isFinite(lon)) return;
        var upd = Date.parse(r['date-updated'] || '');
        var onRoute = !rnum(P.route) || new RegExp('(^|\\D)' + rnum(P.route) + '(\\D|$)').test((r['location-name'] || '') + ' ' + (r['route-id'] || ''));
        var closedText = onRoute && /\bclosed\b|\bclosure\b/i.test([r['road-surface-condition'], r['weather-condition'], r['restriction-one'], r['restriction-two']].join(' ')) && !/\bno (road )?closure/i.test(String(r['road-surface-condition']));
        var hasTemp = r['air-temperature'] != null && r['air-temperature'] !== '' && isFinite(+r['air-temperature']);
        var fresh = isFinite(upd) ? now - upd <= FRESH_MS : hasTemp;
        if (!fresh && !closedText) return;
        var d = km(P.lat, P.lon, lat, lon); if (d <= P.radiusKm) reports.push({ r: r, d: d, closedText: closedText });
      });
    });
    incs.forEach(function (i) {
      ((i && i['incident-reports']) || []).forEach(function (a) {
        var sl = a.location && a.location['start-location']; if (!sl) return;
        var lat = +sl['start-lat'], lon = +sl['start-long']; if (!isFinite(lat) || !isFinite(lon)) return;
        if (km(P.lat, P.lon, lat, lon) > P.radiusKm) return;
        if (P.only && P.only.length && P.only.indexOf(a.location['route-id']) < 0) return;
        if (!(P.only && P.only.length) && !sameRoute(P.route, a.location['route-id'])) return;
        var t0 = Date.parse(a['start-time'] || ''); if (isFinite(t0) && t0 > now) return;
        var end = Date.parse(a['end-time'] || ''); if (isFinite(end) && end < now) return;
        if (a['event-type-id'] === 'CL' && !/rest area/i.test((a.headline || '') + ' ' + (a.description || ''))) closures.push(a); else other++;
      });
    });
    reports.sort(function (a, b) { return a.d - b.d; });
    return { reports: reports, closures: closures, other: other };
  }

  function rowsFor(s, dot, rMi, ca) {
    var rows = s.reports.filter(function (x) { return useful(x.r['road-surface-condition']) || useful(x.r['weather-condition']); })
      .sort(function (a, b) { return (b.closedText ? 1 : 0) - (a.closedText ? 1 : 0); }).slice(0, 4);
    if (!rows.length) return node('p', 'margin:8px 0 0', ['The ' + dot + ' feed has no current road-weather report within ' + rMi + ' mi of the pass, so there is no surface reading here.' + (ca ? ' MileCheck does not yet show Caltrans chain controls, so check QuickMap for the chain level.' : ' MileCheck has no chain reading here.') + ' Check the ' + dot + ' page linked below.']);
    var ul = node('ul', 'margin:8px 0 0 18px;padding:0');
    rows.forEach(function (x) {
      var r = x.r;
      var nm = clean(r['location-name'] || (r.location && r.location['location-name']) || 'Road report', 70);
      var surf = useful(r['road-surface-condition']).replace(/\.$/, ''), wx = useful(r['weather-condition']).replace(/\.$/, '');
      var t = r['air-temperature'] != null && r['air-temperature'] !== '' && isFinite(+r['air-temperature']) ? Math.round(+r['air-temperature']) + '°F' : '';
      var rs = rtext(r), upd = Date.parse(r['date-updated'] || '');
      var li = node('li', '', [node('strong', '', [nm]), ': ' + ([surf, wx, t].filter(Boolean).join(', ') || 'no surface reading') + (rs ? '. Chains and traction: ' + rs : '')]);
      if (isFinite(upd)) { li.appendChild(D.createTextNode(' ')); li.appendChild(node('span', 'color:#5b6670', ['(reported ' + when(upd) + ')'])); }
      ul.appendChild(li);
    });
    return ul;
  }

  function leadFor(s, q, dot, rMi) {
    var p = D.createElement('p'), closedRep = s.reports.some(function (x) { return x.closedText; });
    var head = s.closures.length ? 'Closure alert listed.' : closedRep ? 'Closure noted in a road report.' : 'No closure listed.';
    var text = s.closures.length === 0 && closedRep
      ? 'A road report below describes a closure on this highway. The ' + dot + ' incident list shows no separate closure.'
      : s.closures.length === 0
      ? 'No closure reports within ' + rMi + ' mi of ' + q + ' in the latest ' + dot + ' data MileCheck received.'
      : s.closures.length + ' closure-type alert' + (s.closures.length > 1 ? 's are' : ' is') + ' listed within ' + rMi + ' mi. These include lane closures, so read each one: ' +
        s.closures.slice(0, 2).map(function (a) { return ((a.location['route-id'] || '') + ' ' + (a.location.direction || '') + ': ' + clean(a.description || a.headline || a['impact-desc'], 130)).replace(/^\s*:?\s*/, '').replace(/\s+:/, ':'); }).join('; ') + '.';
    if (s.other) text += ' ' + s.other + ' other alert' + (s.other > 1 ? 's' : '') + ' (crashes, roadwork or hazards) ' + (s.other > 1 ? 'are' : 'is') + ' listed in the same area.';
    p.appendChild(node('strong', '', [head])); p.appendChild(D.createTextNode(' ' + text));
    return p;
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
    if (!P || !P.states || (isFinite(t) && Date.now() - t < SKIP_MS)) return;
    var q = sec.getAttribute('data-q') || 'the pass', dot = sec.getAttribute('data-dot') || 'DOT', chains = sec.getAttribute('data-kind') === 'chains';
    var rMi = Math.round(P.radiusKm / 1.609344), asof = sec.querySelector('.mc-pn-asof');
    // The feeds did not answer: keep the baked read and say plainly, in large orange type, when it was taken.
    function old() { if (asof && isFinite(t) && Date.now() - t > OLD_MS) asof.style.cssText = ASOF_OLD; }
    Promise.all(P.states.map(function (st) { return Promise.all([P.conds === false ? Promise.resolve(null) : get('conditions', st), get('incidents', st)]); })).then(function (res) {
      var conds = res.map(function (x) { return x[0]; }), incs = res.map(function (x) { return x[1]; });
      var condsOk = P.conds === false || conds.every(Boolean), incsOk = incs.every(Boolean);
      // Rewrite only when every feed answered, so a half read never mixes with the baked one.
      if (!condsOk || !incsOk) return old();
      var s = read(P, conds, incs), stamp = when(Date.now());
      var lead = sec.querySelector('.mc-pn-lead');
      if (chains) { if (lead) swap(lead, chainsLead(s, q, dot, rMi)); }
      else {
        if (lead) swap(lead, leadFor(s, q, dot, rMi));
        var rows = sec.querySelector('.mc-pn-rows');
        if (rows) {
          var box = node('div'); box.className = 'mc-pn-rows';
          box.appendChild(rowsFor(s, dot, rMi, P.states.indexOf('CA') >= 0));
          rows.parentNode.replaceChild(box, rows);
        }
      }
      var w = sec.querySelector('.mc-pn-when'); if (w) w.textContent = stamp;
      if (asof) { asof.textContent = 'Last updated ' + stamp + ', live from the ' + dot + ' feed'; asof.style.cssText = ASOF; }
      sec.setAttribute('data-live', '1');
    });
  }

  function start() { Array.prototype.forEach.call(D.querySelectorAll('section.mc-passnow[data-pass]'), run); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
