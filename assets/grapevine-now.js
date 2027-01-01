/* grapevine-now.js: the "Is the Grapevine closed right now?" answer block on /passes/grapevine/ (Leah approved the mockup 2026-12-21).
   Same pattern as assets/icy-now.js. Reads the Caltrans incident feed through api.milecheckapp.com/incidents?state=CA
   (CA has no conditions feed, so there is no road-surface line) and fills fixed sentences from the record. No AI call.
   A closure counts when it is on I-5, within 35 km of the summit, already started and not yet ended, and not a rest area.
   The closure text is the feed's own words. It never says the road is open, clear or safe.
   States: closed, no closure listed, no recent report (nothing on I-5 near the pass updated in 2 hours), feed down. */
(function () {
  var API = 'https://api.milecheckapp.com';
  var STALE_MS = 2 * 3600e3;
  var DIRS = { NB: 'northbound', SB: 'southbound', EB: 'eastbound', WB: 'westbound' };
  var D = typeof document === 'undefined' ? null : document;

  function clean(s, n) { return String(s || '').replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 140); }
  function km(a, b, c, d) { var p = Math.PI / 180, x = Math.pow(Math.sin((c - a) * p / 2), 2) + Math.cos(a * p) * Math.cos(c * p) * Math.pow(Math.sin((d - b) * p / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function rnum(r) { var m = String(r || '').match(/(\d+)/); return m ? String(+m[1]) : ''; }
  function ago(t) {
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60); return h + (h === 1 ? ' hour ago' : ' hours ago');
  }
  function clock(t) {
    try { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }).format(new Date(t)) + ' PT'; } catch (e) { return ''; }
  }
  function mile(m) { var n = +m; return m !== '' && m != null && isFinite(n) ? String(Math.round(n * 10) / 10) : ''; }
  // The CA feed reads one Caltrans district at a time and says 'partial' when any district came back thin. The pass sits in
  // districts 6 (Kern) and 7 (Los Angeles/Lebec), so 'partial' is fine as long as both of those returned rows and neither is in the error list.
  function usable(j, districts) {
    if (!j.source_status || j.source_status === 'live') return true;
    if (j.source_status !== 'partial') return false;
    var counts = j.source_counts || {}, errs = j.errors || [];
    return districts.every(function (n) {
      var dd = 'D' + (n < 10 ? '0' : '') + n;
      return counts['lcs ' + dd] > 0 && !errs.some(function (e) { return new RegExp('\\b' + dd + '\\b').test(String(e && e.source)); });
    });
  }
  function get(districts) {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
    return fetch(API + '/incidents?state=CA', ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && Array.isArray(j['incident-reports']) && usable(j, districts) ? j : null; })
      .catch(function () { return null; })
      .then(function (j) { clearTimeout(to); return j; });
  }
  function set(box, cls, color, a, d, c, s) {
    box.className = 'mc-gv' + (cls ? ' ' + cls : '');
    var A = box.querySelector('.mc-gv-a'); A.textContent = '';
    if (color) { var dot = D.createElement('span'); dot.className = 'mc-gv-dot'; dot.setAttribute('aria-hidden', 'true'); dot.style.background = color; A.appendChild(dot); }
    A.appendChild(D.createTextNode(a));
    box.querySelector('.mc-gv-d').textContent = d;
    var C = box.querySelector('.mc-gv-c'); C.textContent = c || ''; C.style.display = c ? '' : 'none';
    box.querySelector('.mc-gv-s').textContent = s;
  }

  function out(cls, color, a, d, c, s) { return { cls: cls, color: color, a: a, d: d, c: c, s: s }; }
  // The answer, from the feed as it came. The bake passes `when` so the saved copy has clock times instead of "3 min ago".
  // null = the feed is not usable.
  function answer(P, j, now, when) {
    if (!j || !Array.isArray(j['incident-reports']) || !usable(j, P.districts || [6, 7])) return null;
    var rn = rnum(P.route), miles = Math.round(P.radiusKm / 1.609);
    var fetched = Date.parse(j.fetched_at || ''), read = isFinite(fetched) ? fetched : now;
    var closures = [], other = 0, recent = 0, newest = NaN;
    j['incident-reports'].forEach(function (a) {
      var loc = a.location || {}, sl = loc['start-location']; if (!sl) return;
      var lat = +sl['start-lat'], lon = +sl['start-long']; if (!isFinite(lat) || !isFinite(lon)) return;
      if (km(P.lat, P.lon, lat, lon) > P.radiusKm) return;
      if (rnum(loc['route-id']) !== rn) return;
      var upd = Date.parse(a['last-updated'] || '');
      if (isFinite(upd) && now - upd <= STALE_MS) { recent++; if (!(newest >= upd)) newest = upd; }
      var t0 = Date.parse(a['start-time'] || ''); if (isFinite(t0) && t0 > now) return;
      var t1 = Date.parse(a['end-time'] || ''); if (isFinite(t1) && t1 < now) return;
      if (a['event-type-id'] === 'CL' && !/rest area/i.test((a.headline || '') + ' ' + (a.description || ''))) closures.push(a); else other++;
    });
    var stamp = 'Caltrans, read ' + (when ? when(read) : clock(read));
    if (!recent || now - read > STALE_MS) {
      return out('none', '', 'No recent Caltrans report.', 'MileCheck has received no Caltrans reports for ' + P.route + ' near Tejon Pass in the last 2 hours. Current conditions are unknown.', '', stamp);
    }
    var upd = isFinite(newest) ? newest : read;
    if (closures.length) {
      closures.sort(function (a, b) { return (/mainline/i.test(b.description || '') ? 1 : 0) - (/mainline/i.test(a.description || '') ? 1 : 0); });
      var c = closures[0], loc = c.location || {}, sl = loc['start-location'] || {};
      var dir = DIRS[String(loc.direction || '').toUpperCase()] || '', mm = mile(sl['start-mile-marker']);
      var where = P.route + (dir ? ' ' + dir : '') + (mm ? ', mile marker ' + mm : '');
      var place = clean(loc['location-name'], 60);
      var cu = Date.parse(c['last-updated'] || ''), said = isFinite(cu) ? ' Updated ' + (when ? when(cu) : ago(cu)) + '.' : '';
      var text = clean(c.description || c.headline, 140).replace(/[.\s]*$/, '.');
      var more = closures.length > 1 ? (closures.length - 1) + ' more closure' + (closures.length > 2 ? 's' : '') + ' listed near the pass. ' : '';
      return out('closed', '#b91c1c', 'Caltrans reports a closure on ' + P.route + (dir ? ' ' + dir : '') + ' near the Grapevine.',
        where + (place ? ' (' + place + ')' : '') + ': ' + text + said, more + 'Closures can change quickly.', stamp);
    }
    return out('', '#6b7280', 'No current closure listed by Caltrans on ' + P.route + ' near the Grapevine.',
      'Checked ' + P.route + ' within ' + miles + ' miles of the summit. ' + (other ? other + ' lane, ramp or incident report' + (other > 1 ? 's' : '') + ' listed nearby. ' : 'No other reports listed nearby. ') + 'Updated ' + (when ? when(upd) : ago(upd)) + '.',
      'No closure listed does not mean the road is open or clear. Check Caltrans for chain requirements.', stamp);
  }

  function run(box) {
    var P; try { P = JSON.parse(box.getAttribute('data-gv')); } catch (e) { return; }
    get(P.districts || [6, 7]).then(function (j) {
      var w = answer(P, j, Date.now());
      if (w) return set(box, w.cls, w.color, w.a, w.d, w.c, w.s);
      // No live answer: the saved one stays, with its own time, for up to 6 hours.
      if (Date.now() - Date.parse(box.getAttribute('data-read') || '') < 6 * 3600e3) return;
      set(box, 'down', '', 'MileCheck can\u2019t read Caltrans just now.', 'The Caltrans feed isn\u2019t loading. Check Caltrans QuickMap or the cameras below.', '', 'Tried just now');
    });
  }
  if (typeof module === 'object' && module.exports) { module.exports = { answer: answer }; return; }
  function start() { Array.prototype.forEach.call(D.querySelectorAll('.mc-gv[data-gv]'), run); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
