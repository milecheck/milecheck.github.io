/* corridor-answer.js: the "Is I-5 closed right now?" answer on the interstate pages (2026-12-31).
   One set of rules for the bake (scripts/bake-answers.mjs, so the answer is in the HTML) and the browser (kept current).
   Google's crawler cannot read /incidents, so the saved HTML is the only copy of this answer it can quote.
   A closure counts when it is on the interstate, has started, has not ended, and is the main road: rest areas, ramps and
   "will close" notices go in the other alerts.
   A notice that started over 14 days ago is counted apart and never leads: Missouri still lists "I-70 Closed" rows from 2005. It never says a road is open. A feed that fails is named as unknown. */
(function (root) {
  var DIRS = { NB: 'Northbound', SB: 'Southbound', EB: 'Eastbound', WB: 'Westbound', N: 'Northbound', S: 'Southbound', E: 'Eastbound', W: 'Westbound', NORTHBOUND: 'Northbound', SOUTHBOUND: 'Southbound', EASTBOUND: 'Eastbound', WESTBOUND: 'Westbound' };
  var NAMES = { CA: 'California', OR: 'Oregon', WA: 'Washington', UT: 'Utah', CO: 'Colorado', KS: 'Kansas', MO: 'Missouri', IL: 'Illinois', IN: 'Indiana', OH: 'Ohio', WV: 'West Virginia', PA: 'Pennsylvania', MD: 'Maryland', ID: 'Idaho', NY: 'New York', CT: 'Connecticut', MA: 'Massachusetts', TN: 'Tennessee', NC: 'North Carolina', SC: 'South Carolina', VA: 'Virginia' };
  var DOTS = { CA: 'Caltrans', OR: 'ODOT', WA: 'WSDOT', TN: 'TDOT', NC: 'NCDOT', SC: 'SCDOT' };
  var ASIDE = /rest area|welcome center|weigh station|scenic (?:overlook|view)|parking area/i, RAMP = /\bramps?\b/i, MAIN = /mainline/i, LONG = 14 * 864e5, LATER = /\bwill (?:be )?clos|\bto close\b|\bscheduled to\b/i;
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function clean(s, n) { var t = String(s || '').replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); n = n || 140; return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:\s]+$/, ''); }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  // WSDOT files interstates as "SR 5". No Washington state route shares a number with an interstate.
  function onRoute(route, st, rid) {
    var n = +String(route).replace(/\D/g, ''), r = String(rid || '').toUpperCase().trim();
    var m = r.match(/^I[\s-]?0*(\d+)/) || r.match(/^0*(\d+)$/) || (st === 'WA' ? r.match(/^SR[\s-]?0*(\d+)$/) : null);
    return !!m && +m[1] === n;
  }
  function usable(j) { var a = j && j['incident-reports']; if (!Array.isArray(a)) return false; var s = j.source_status; return !s || s === 'live' || (s === 'partial' && a.length > 0); }
  function model(route, states, feeds, now) {
    var m = { route: route, states: states, closures: [], old: 0, other: 0, down: [], part: [], full: [], read: [], at: now };
    states.forEach(function (st) {
      if (!usable(feeds[st])) { m.down.push(st); return; }
      m.read.push(st); (feeds[st].source_status === 'partial' ? m.part : m.full).push(st); // a partial read can be missing closures, so it never counts as none listed
      feeds[st]['incident-reports'].forEach(function (a) {
        var L = a.location || {}; if (!onRoute(route, st, L['route-id'])) return;
        var t0 = Date.parse(a['start-time'] || ''), t1 = Date.parse(a['end-time'] || '');
        if (t0 > now || t1 < now) return;
        var txt = (a.headline || '') + ' ' + (a.description || '');
        if (ASIDE.test(txt)) return;
        if (a['event-type-id'] !== 'CL' || LATER.test(txt) || (RAMP.test(txt) && !MAIN.test(txt))) { m.other++; return; }
        if (now - t0 > LONG) { m.old++; return; }
        m.closures.push({ st: st, t0: isFinite(t0) ? t0 : 0, dir: DIRS[String(L.direction || '').toUpperCase()] || '', mile: (L['start-location'] || {})['start-mile-marker'], text: clean(a.description || a.headline, 120) });
      });
    });
    m.closures.sort(function (a, b) { return b.t0 - a.t0; });
    m.state = m.closures.length ? 'closed' : !m.full.length ? 'unknown' : m.down.length || m.part.length ? 'partial' : 'none';
    return m;
  }
  function who(states) { return states.length <= 3 && states.every(function (s) { return DOTS[s]; }) ? list(states.map(function (s) { return DOTS[s]; })) : states.length === 1 ? NAMES[states[0]] + '’s DOT' : 'The ' + states.length + ' state DOTs on this route'; }
  function stamp(t) { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(t)) + ' PT'; }
  function words(m) {
    var head, sub, names = function (a) { return list(a.map(function (s) { return NAMES[s] || s; })); };
    var others = m.other ? ' ' + who(m.read) + ' list' + (m.read.length === 1 ? 's ' : ' ') + m.other + ' other alert' + (m.other > 1 ? 's' : '') + ' on ' + m.route + ', such as crashes, roadwork and lane or ramp closures.' : '';
    var old = m.old ? ' ' + m.old + ' closure notice' + (m.old > 1 ? 's' : '') + ' on ' + m.route + (m.old > 1 ? ' are' : ' is') + ' more than two weeks old. See the map for where.' : '', fresh = m.old ? 'No new road closure' : 'No road closure';
    var gap = m.down.length ? ' MileCheck could not read the road feed for ' + names(m.down) + ', so closures there are unknown.' : '';
    if (m.part.length) gap += ' The road feed for ' + names(m.part) + ' loaded only in part, so closures there may be missing.';
    if (m.state === 'closed') {
      var c = m.closures[0], mm = parseFloat(c.mile), more = m.closures.length - 1;
      var at = [c.dir, isFinite(mm) && mm > 0 ? (c.dir ? 'near mile ' : 'Near mile ') + Math.round(mm) : ''].filter(Boolean).join(' ');
      head = 'A closure is reported on ' + m.route + ' in ' + (NAMES[c.st] || c.st) + '.';
      sub = (at ? at + '. ' : '') + c.text.replace(/[.\s]*$/, '.') + (more ? ' ' + more + ' more closure' + (more > 1 ? 's are' : ' is') + ' listed on ' + m.route + '.' : '') + old + gap;
    } else if (m.state === 'unknown') { head = 'Closures on ' + m.route + ' are unknown right now.'; sub = m.part.length ? gap.trim() : 'MileCheck could not read the state road feeds.'; }
    else if (m.state === 'partial') { head = fresh + ' is listed on ' + m.route + ' in ' + (m.full.length > 4 ? m.full.length + ' of ' + m.states.length + ' states' : names(m.full)) + '.'; sub = (gap + old + others).trim(); }
    else { head = fresh + ' is listed on ' + m.route + '.'; sub = (old + others).trim(); }
    return { head: head, sub: sub };
  }
  var COLOR = { closed: '#b91c1c', none: '#3b4650', partial: '#3b4650', unknown: '#b45309' };
  function html(m) {
    var w = words(m), src = m.states.length <= 3 && m.states.every(function (s) { return DOTS[s]; }) ? list(m.states.map(function (s) { return DOTS[s]; })) : 'the state DOT road feeds for ' + list(m.states.map(function (s) { return NAMES[s] || s; }));
    return '<h2 style="font-size:17px;margin:0 0 4px;color:#5b6670;font-weight:600">Is ' + esc(m.route) + ' closed right now?</h2>' +
      '<p class="mc-ca-head" data-state="' + m.state + '" style="margin:0;font-size:22px;line-height:1.3;font-weight:800;color:' + COLOR[m.state] + '">' + esc(w.head) + '</p>' +
      '<p class="mc-ca-sub" style="margin:6px 0 0;font-size:15px">' + esc(w.sub + ' ').replace(/^ $/, '') + 'Updated ' + esc(stamp(m.at)) + '.</p>' +
      '<p style="margin:8px 0 0;font-size:14px;color:#5b6670">Source ' + esc(src) + '. No closure listed does not mean the road is open or clear. Check the state DOT before you leave. <a href="/closures/" target="_blank" rel="noopener" style="color:#0f7a4f;font-weight:700;display:inline-block;padding:12px 0">See the closures map</a></p>';
  }
  var api = { onRoute: onRoute, usable: usable, model: model, words: words, html: html, stamp: stamp, NAMES: NAMES };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.MCCorridorAnswer = api;
  var D = document, API = 'https://api.milecheckapp.com', SKIP = 10 * 60e3, OLD = 6 * 3600e3;
  function get(st) {
    var c = 'AbortController' in root ? new AbortController() : null, to = setTimeout(function () { if (c) c.abort(); }, 9000);
    return fetch(API + '/incidents?state=' + st, c ? { signal: c.signal } : {}).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) { clearTimeout(to); return j; });
  }
  function run() {
    var sec = D.querySelector('.mc-ca[data-route]'); if (!sec) return;
    var route = sec.getAttribute('data-route'), states = sec.getAttribute('data-states').split(','), t = Date.parse(sec.getAttribute('data-read') || '');
    if (Date.now() - t < SKIP) return;
    Promise.all(states.map(get)).then(function (r) {
      var f = {}; states.forEach(function (s, i) { f[s] = r[i]; });
      var m = model(route, states, f, Date.now());
      // Nothing answered: keep the saved answer with its own time, unless it is too old to stand.
      if (m.state === 'unknown' && Date.now() - t < OLD) return;
      sec.innerHTML = html(m);
    });
  }
  if (D.readyState === 'complete') run(); else root.addEventListener('load', run);
})(typeof window !== 'undefined' ? window : globalThis);
