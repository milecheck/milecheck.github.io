/* icy-now.js: the "Is <place> icy right now?" answer block (Leah approved the mockup 2026-12-20).
   People ask Roy this more than anything else (docs/ask-roy-questions-2026-12-20.md). The page reads the same
   DOT condition feed the pass blocks read (api.milecheckapp.com/conditions), picks the reports near the point,
   and fills fixed sentences from the record. No AI call. It never says a road is safe.
   Yes = ice, snow, slush, frost, freezing or chains in the report. No = otherwise. The DOT's own words follow.
   Older than 2 hours = stale (grey). Feed read but nothing near = "No road report right now". Feed fails = feed down. */
(function () {
  var API = 'https://api.milecheckapp.com';
  var STALE_MS = 2 * 3600e3;
  var D = document;
  var WORDS = [['ice', /\bic(e|y)\b/i], ['snow', /\bsnow/i], ['slush', /\bslush/i], ['frost', /\bfrost/i], ['freezing', /\bfreez/i], ['chains', /\bchains?\b/i]];

  function clean(s) { return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function km(a, b, c, d) { var p = Math.PI / 180, x = Math.pow(Math.sin((c - a) * p / 2), 2) + Math.cos(a * p) * Math.cos(c * p) * Math.pow(Math.sin((d - b) * p / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function ago(t) {
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60); return h + (h === 1 ? ' hour ago' : ' hours ago');
  }
  function clock(t) { try { return new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
  function get(st) {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
    return fetch(API + '/conditions?state=' + encodeURIComponent(st), ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && Array.isArray(j['road-weather-reports']) && (!j.source_status || j.source_status === 'live') ? j : null; })
      .catch(function () { return null; })
      .then(function (j) { clearTimeout(to); return j; });
  }
  function set(box, cls, a, d, s) {
    box.className = 'mc-icy' + (cls ? ' ' + cls : '');
    box.querySelector('.mc-icy-a').textContent = a;
    box.querySelector('.mc-icy-d').textContent = d;
    box.querySelector('.mc-icy-s').textContent = s;
  }

  function run(box) {
    var P; try { P = JSON.parse(box.getAttribute('data-icy')); } catch (e) { return; }
    var dot = P.dot || 'The DOT', miles = Math.round(P.radiusKm / 1.609);
    var near = 'within ' + miles + ' miles of ' + (P.near || 'the summit');
    Promise.all(P.states.map(get)).then(function (res) {
      var ok = res.filter(Boolean);
      if (!ok.length) { set(box, 'stale', 'The ' + P.feed + ' feed isn\'t loading.', 'MileCheck can\'t read ' + P.feed + ' just now. Check the cameras' + (P.dotSite ? ' or ' + P.dotSite : '') + '.', 'Tried just now'); return; }
      var fetched = ok.map(function (j) { return Date.parse(j.fetched_at || ''); }).filter(isFinite);
      var checked = fetched.length ? Math.max.apply(null, fetched) : Date.now();
      var rnum = String(P.route || '').replace(/\D/g, '');
      var reps = [];
      ok.forEach(function (j) {
        j['road-weather-reports'].forEach(function (r) {
          var sl = r.location && r.location['start-location'];
          var lat = +(r.latitude != null ? r.latitude : sl && sl['start-lat']), lon = +(r.longitude != null ? r.longitude : sl && sl['start-long']);
          if (!isFinite(lat) || !isFinite(lon)) return;
          var d = km(P.lat, P.lon, lat, lon); if (d > P.radiusKm) return;
          var name = clean(r['location-name']) + ' ' + clean(r['route-id']);
          if (rnum && /\b(I|US|SR|WA|ID)[- ]?\d+/i.test(name) && !new RegExp('(^|\\D)' + rnum + '(\\D|$)').test(name)) return;
          var surf = clean(r['road-surface-condition']); if (!surf || /^(unknown|n\/a)$/i.test(surf)) return;
          reps.push({ r: r, d: d, surf: surf, upd: Date.parse(r['date-updated'] || '') });
        });
      });
      if (!reps.length) { set(box, 'none', 'No road report right now.', P.feed + ' has no report ' + near + '. Check the cameras before you go.', P.feed + ', checked ' + ago(checked)); return; }
      reps.sort(function (a, b) { return (isFinite(b.upd) ? b.upd : 0) - (isFinite(a.upd) ? a.upd : 0) || a.d - b.d; });
      var x = reps[0], r = x.r;
      var text = [x.surf, clean(r['weather-condition']), clean(r['restriction-one']), clean(r['restriction-two'])].filter(Boolean).join(' ');
      var hit = null; WORDS.some(function (w) { if (w[1].test(text) && !new RegExp('\\bno ' + w[0], 'i').test(text)) { hit = w[0]; return true; } return false; });
      var where = clean(r['location-name']).replace(/\s*[—-]\s*$/, '') || P.name;
      var extra = clean(r['restriction-one']); extra = extra && !/^no restrict/i.test(extra) ? ' ' + extra.replace(/[.\s]*$/, '.') : '';
      var detail = where + ': ' + x.surf.replace(/[.\s]*$/, '').toLowerCase() + '.' + extra;
      var when = isFinite(x.upd) ? ', updated ' + ago(x.upd) : ', checked ' + ago(checked);
      if (isFinite(x.upd) && Date.now() - x.upd > STALE_MS) {
        set(box, 'stale', 'Last report is ' + ago(x.upd).replace(' ago', ' old') + '.', detail + ' ' + P.feed + ' has not updated since ' + clock(x.upd) + ', so this may have changed.', P.feed + ', report from ' + ago(x.upd));
        return;
      }
      if (hit) set(box, 'warn', 'Yes, ' + dot + ' reports ' + hit + '.', detail, P.feed + when + ' · ' + near);
      else set(box, '', 'No ice reported.', detail, P.feed + when + ' · ' + near);
    });
  }
  function start() { Array.prototype.forEach.call(D.querySelectorAll('.mc-icy[data-icy]'), run); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
