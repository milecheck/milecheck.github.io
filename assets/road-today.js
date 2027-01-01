/* road-today.js — "Road conditions today" pages, by state and by highway (2026-12-11).
   One file for the browser and for scripts/bake-road-today.mjs, so the saved reading and the live one are built the same way.
   In the browser it re-reads the DOT feeds (road weather reports, alerts, cameras) from MileCheck's Worker and rewrites the
   list. If the feeds don't answer, the saved reading stays and "Last updated <time>" turns large and orange (Leah, 12/10).
   Wording rules: it says what the DOT reports, at the time the DOT reported it. It never says a road is safe, clear or open.
   A stretch with no road report says "No road report", never "dry". */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RoadToday = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var api = {};
  var WORKER = 'https://api.milecheckapp.com';
  var FRESH_MS = 36 * 3600e3;      // older station reports are dropped (a "closed for the season" notice stays)
  var STALE_ORANGE_MS = 3600e3;    // a saved reading older than this turns the stamp orange when the live feed fails
  var BUF_REPORT = 3, BUF_ALERT = 5, BUF_CAM = 3; // km from the highway line

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(s, n) { return String(s || '').replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 200); }
  function num(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isFinite(n) ? n : null; }
  function plural(n, w, pl) { return n + ' ' + (n === 1 ? w : (pl || w + 's')); }
  api.esc = esc;

  // ---- Routes ---------------------------------------------------------------------------------------------
  // "I-84", "I 84", "IS84", "US-20", "US20", "OR82", "SR 82", "090" (WSDOT) -> { fam: 'I'|'US'|'S'|'', num: '84' }
  api.routeKey = function (s) {
    var t = String(s || '').toUpperCase().replace(/INTERSTATE/g, 'I').trim();
    var m = t.match(/^(I|IS|US|SR|OR|WA|ORE|HWY|STATE ROUTE|ROUTE)?[\s\-]*0*(\d{1,3})(?!\d)/);
    if (!m) return null;
    var f = m[1] || '', fam = f === 'I' || f === 'IS' ? 'I' : f === 'US' ? 'US' : f ? 'S' : '';
    return { fam: fam, num: String(+m[2]) };
  };
  api.sameRoute = function (a, b) {
    var x = typeof a === 'string' ? api.routeKey(a) : a, y = typeof b === 'string' ? api.routeKey(b) : b;
    if (!x || !y || x.num !== y.num) return false;
    return !x.fam || !y.fam || x.fam === y.fam;
  };
  // Route numbers written inside a report name ("Snoqualmie Pass I-90", "Chinook Pass SR 410").
  function namedRoutes(s) {
    var out = [], re = /\b(I|US|SR|OR|HWY)[\s\-]?(\d{1,3})\b/gi, m;
    while ((m = re.exec(String(s || '')))) out.push(api.routeKey(m[1] + '-' + m[2]));
    return out;
  }

  // ---- Geometry (equirectangular, fine at these distances) -------------------------------------------------
  function xy(lat, lon, lat0) { return [lon * 111.32 * Math.cos(lat0 * Math.PI / 180), lat * 110.574]; }
  api.project = function (lat, lon, pts) {
    var best = { d: Infinity, along: 0 }, run = 0, lat0 = lat;
    var p = xy(lat, lon, lat0);
    for (var i = 0; i < pts.length - 1; i++) {
      var a = xy(pts[i][0], pts[i][1], lat0), b = xy(pts[i + 1][0], pts[i + 1][1], lat0);
      var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, L = Math.sqrt(L2);
      var t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
      var qx = a[0] + t * dx - p[0], qy = a[1] + t * dy - p[1], d = Math.sqrt(qx * qx + qy * qy);
      if (d < best.d) best = { d: d, along: run + t * L };
      run += L;
    }
    return best;
  };
  api.place = function (hwy, lat, lon, buf) {
    if (lat == null || lon == null || !isFinite(lat) || !isFinite(lon)) return null;
    var best = null;
    hwy.segments.forEach(function (s, i) { var p = api.project(lat, lon, s.pts); if (p.d <= buf && (!best || p.d < best.d)) best = { seg: i, d: p.d, along: p.along }; });
    return best;
  };
  function reportLatLon(r) {
    var sl = r.location && r.location['start-location'];
    return [num(r.latitude != null ? r.latitude : sl && sl['start-lat']), num(r.longitude != null ? r.longitude : sl && sl['start-long'])];
  }

  // ---- Road surface wording -> one of six kinds ----------------------------------------------------------
  var KINDS = {
    closed: { rank: 6, label: 'Closed' }, ice: { rank: 5, label: 'Ice' }, snow: { rank: 4, label: 'Snow' },
    wet: { rank: 3, label: 'Wet' }, dry: { rank: 2, label: 'Bare and dry' }, other: { rank: 1, label: 'See report' }, none: { rank: 0, label: 'No report' }
  };
  api.KINDS = KINDS;
  // Whether the wording says closed now, or only plans a closure, is decided in assets/pass-answer.js (2026-12-23), the same
  // rule the pass pages use. These pages load that file first; without it the old, broader test stands.
  var PA = (typeof window !== 'undefined' && window.MCPassAnswer) || (typeof module === 'object' && module.exports && typeof require === 'function' ? require('./pass-answer.js') : null);
  function closedNow(x) { return PA && PA.closedNow ? PA.closedNow(x) : /\bclosed\b|\bclosure\b/i.test(x) && !/\bno (road )?closure/i.test(x); }
  api.classify = function (surface, extra) {
    var t = String(surface || '').toLowerCase();
    if (closedNow(String(surface || '') + '\n' + String(extra || ''))) return { k: 'closed', label: 'Closed' };
    if (/black ice/.test(t)) return { k: 'ice', label: 'Black ice' };
    if (/\bice\b|\bicy\b|frost/.test(t)) return { k: 'ice', label: /spot|patch|isolated/.test(t) ? 'Spots of ice' : 'Ice' };
    if (/snow|slush|packed/.test(t)) return { k: 'snow', label: /slush/.test(t) && !/snow/.test(t) ? 'Slush' : 'Snow' };
    if (/\bwet\b|moist|damp|rain/.test(t)) return { k: 'wet', label: 'Wet' };
    if (/\bbare\b|\bdry\b/.test(t)) return { k: 'dry', label: 'Bare and dry' };
    if (t.trim()) return { k: 'other', label: 'See report' };
    return { k: 'none', label: 'No report' };
  };
  var JUNK = /^(unknown|n\/a|no current information available\.?|no report\.?)$/i;
  function restrictions(r) {
    return [r['restriction-one'], r['restriction-two']].map(function (x) { return clean(x, 140); })
      .filter(function (x, i, a) { return x && !/^no restrict/i.test(x) && !JUNK.test(x) && a.indexOf(x) === i; });
  }
  function nameCase(s) {
    s = clean(s, 80);
    return s === s.toUpperCase() ? s.toLowerCase().replace(/\b([a-z])/g, function (c) { return c.toUpperCase(); }).replace(/\b(Eb|Wb|Nb|Sb)\b/g, function (d) { return d.toUpperCase(); }).replace(/\bSmt\b/g, 'Summit').replace(/\bJct\b/g, 'Junction').replace(/\b(I|Us|Sr|Or)( ?-?\d)/g, function (m0, a, b) { return a.toUpperCase() + b; }) : s;
  }

  // ---- Milepost lookup (optional; filled in when the state's posts have loaded) --------------------------
  // posts: [{lat, lon, mile, route}] as NearbyMileMarker.decode returns them.
  function nearestPost(posts, lat, lon, key) {
    var best = null, bd = Infinity, any = null, ad = Infinity;
    for (var i = 0; i < posts.length; i++) {
      var q = posts[i], dlat = (q.lat - lat) * 69, dlon = (q.lon - lon) * 69 * Math.cos(lat * Math.PI / 180);
      if (Math.abs(dlat) > 4 || Math.abs(dlon) > 4) continue;
      var d = Math.sqrt(dlat * dlat + dlon * dlon);
      if (d < ad) { ad = d; any = q; }
      if (key && d < bd && api.sameRoute(key, q.route)) { bd = d; best = q; }
    }
    return { mine: best, mineMi: bd, any: any, anyMi: ad };
  }

  // ---- Build one highway's reading -----------------------------------------------------------------------
  // feeds: { OR: { conditions: payload|null, incidents: payload|null, cameras: payload|null, posts: [..]|null }, ... }
  api.build = function (hwy, feeds, now) {
    now = now == null ? Date.now() : now;
    var key = api.routeKey(hwy.route);
    var segs = hwy.segments.map(function (s) { return { name: s.name, via: s.via, spots: [], closures: [], crashes: 0, work: 0, other: 0, chains: [], cams: [], hasCond: false }; });
    var states = hwy.feeds || [hwy.state], got = { conditions: false, incidents: false, cameras: false };
    var seen = {};
    states.forEach(function (st) {
      var f = feeds[st] || {}, posts = f.posts || null;
      if (f.conditions && Array.isArray(f.conditions['road-weather-reports'])) {
        got.conditions = true;
        f.conditions['road-weather-reports'].forEach(function (r) {
          var ll = reportLatLon(r), name = clean(r['location-name'] || (r.location && r.location['location-name']) || '', 80);
          var p = api.place(hwy, ll[0], ll[1], BUF_REPORT); if (!p) return;
          var other = namedRoutes(name + ' ' + (r['route-id'] || '')).filter(function (k) { return k && !api.sameRoute(k, key); });
          if (other.length && !namedRoutes(name).some(function (k) { return k && api.sameRoute(k, key); })) return;
          var surf = clean(r['road-surface-condition'], 220); if (JUNK.test(surf)) surf = '';
          var restr = restrictions(r), c = api.classify(surf, String(r['road-surface-condition'] || '') + '\n' + restr.join('\n'));
          var upd = Date.parse(r['date-updated'] || ''), temp = num(r['air-temperature']);
          var fresh = isFinite(upd) ? now - upd <= FRESH_MS : temp != null;
          if (!fresh && c.k !== 'closed') return;
          if (!surf && !restr.length && temp == null) return;
          var mp = null;
          if (posts && posts.length) {
            var np = nearestPost(posts, ll[0], ll[1], key);
            // A station whose nearest post is on another highway, with ours over 1.5 miles off, is not on this highway.
            if (np.any && np.anyMi < 0.6 && !api.sameRoute(key, np.any.route) && np.mineMi > 1.5) return;
            if (np.mine && np.mineMi <= 2) mp = np.mine.mile;
          }
          var id = st + name + ll.join(); if (seen[id]) return; seen[id] = 1;
          segs[p.seg].hasCond = true;
          segs[p.seg].spots.push({ name: nameCase(name) || hwy.name, k: c.k, label: c.label, surface: surf, wx: JUNK.test(clean(r['weather-condition'], 60)) ? '' : clean(r['weather-condition'], 60), temp: temp, restr: restr, updated: isFinite(upd) ? upd : null, along: p.along, mp: mp, st: st });
        });
      }
      if (f.incidents && Array.isArray(f.incidents['incident-reports'])) {
        got.incidents = true;
        f.incidents['incident-reports'].forEach(function (a) {
          var loc = a.location || {}, sl = loc['start-location'] || {};
          // Some feeds send a highway name, not a number, as route-id; then the alert text has to name our route.
          var rk = api.routeKey(loc['route-id']);
          if (rk ? !api.sameRoute(key, rk) : !namedRoutes((a.headline || '') + ' ' + (a.description || '')).some(function (k) { return k && api.sameRoute(k, key); })) return;
          var t0 = Date.parse(a['start-time'] || ''), t1 = Date.parse(a['end-time'] || '');
          if (isFinite(t0) && t0 > now) return; if (isFinite(t1) && t1 < now) return;
          var p = api.place(hwy, num(sl['start-lat']), num(sl['start-long']), BUF_ALERT); if (!p) return;
          var s = segs[p.seg], text = clean(a.description || a.headline || a['impact-desc'], 220), type = a['event-type-id'];
          var mile = num(sl['start-mile-marker']); if (!(mile > 0)) mile = null; // feeds send a missing milepost as "0"
          if (/\bchain|traction (tire|device)/i.test(text) && !/no chain/i.test(text)) s.chains.push({ text: text, mile: mile, along: p.along });
          if (type === 'CL' && !/rest area/i.test(text + ' ' + (a.headline || ''))) s.closures.push({ text: text, mile: mile, dir: clean(loc.direction, 20), along: p.along });
          else if (type === 'AC') s.crashes++; else if (type === 'RW') s.work++; else s.other++;
        });
      }
      if (f.cameras && Array.isArray(f.cameras.cameras)) {
        got.cameras = true;
        f.cameras.cameras.forEach(function (c) {
          if (!c || c.isActive === false || !/^https:\/\//.test(String(c.imageUrl || ''))) return;
          if (!api.sameRoute(key, c.route || '') && !namedRoutes(c.title).some(function (k) { return k && api.sameRoute(k, key); })) return;
          var p = api.place(hwy, num(c.lat), num(c.lon), BUF_CAM); if (!p) return;
          segs[p.seg].cams.push({ title: clean(c.title, 80), img: String(c.imageUrl), along: p.along });
        });
      }
    });
    segs.forEach(function (s) {
      s.spots.sort(function (a, b) { return a.along - b.along; });
      s.closures.sort(function (a, b) { return a.along - b.along; });
      // Up to three cameras, spread along the stretch.
      s.cams.sort(function (a, b) { return a.along - b.along; });
      if (s.cams.length > 3) { var n = s.cams.length; s.cams = [s.cams[0], s.cams[Math.floor(n / 2)], s.cams[n - 1]]; }
      var worst = s.spots.reduce(function (w, x) { return KINDS[x.k].rank > KINDS[w].rank ? x.k : w; }, 'none');
      s.worst = worst;
    });
    return { hwy: hwy, segs: segs, got: got, now: now };
  };

  // ---- Words ---------------------------------------------------------------------------------------------
  api.stamp = function (ms, tz, withDay) {
    var d = new Date(ms); if (!isFinite(d.getTime())) return '';
    try {
      var o = { timeZone: tz || 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' };
      if (withDay) { o.month = 'short'; o.day = 'numeric'; }
      return new Intl.DateTimeFormat('en-US', o).format(d).replace(/,(?= \d+:)/, ',');
    } catch (e) { return d.toUTCString(); }
  };
  function spotLine(x, tz, now) {
    var bits = [];
    if (x.surface) bits.push(x.surface.replace(/\.$/, ''));
    if (x.wx) bits.push(x.wx);
    if (x.temp != null) bits.push(Math.round(x.temp) + '°F');
    var when = x.updated ? 'reported ' + api.stamp(x.updated, tz, now - x.updated > 18 * 3600e3) : '';
    return { text: bits.join(', '), when: when };
  }
  function counts(m) {
    var c = { spots: 0, ice: [], snow: [], wet: 0, dry: 0, closedSpots: [], closures: [], crashes: 0, chains: [], restr: [] };
    m.segs.forEach(function (s) {
      s.spots.forEach(function (x) {
        c.spots++;
        if (x.k === 'ice') c.ice.push(x); else if (x.k === 'snow') c.snow.push(x); else if (x.k === 'wet') c.wet++; else if (x.k === 'dry') c.dry++; else if (x.k === 'closed') c.closedSpots.push(x);
        if (x.restr.length) c.restr.push(x);
      });
      c.closures = c.closures.concat(s.closures); c.crashes += s.crashes; c.chains = c.chains.concat(s.chains);
    });
    return c;
  }
  api.counts = counts;
  function where(x) { return x.name + (x.mp != null ? ' (MP ' + Math.round(x.mp) + ')' : ''); }
  function listWords(a, max) { var n = a.slice(0, max || 3).map(where); if (a.length > (max || 3)) n.push((a.length - (max || 3)) + ' more'); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || ''; }

  // The answer sentence at the top of a highway page. Plain text, the reader's question answered first.
  api.answer = function (m, st) {
    var h = m.hwy, c = counts(m), where0 = h.name + ' in ' + st.name, out = [];
    if (!m.got.conditions && !m.got.incidents) return st.dot + ' data for ' + where0 + ' did not load.';
    if (!c.spots) out.push(st.dot + ' has no road surface reports on ' + where0 + ' right now.');
    else if (c.ice.length || c.snow.length) {
      if (c.ice.length) out.push(st.dot + ' reports ice at ' + plural(c.ice.length, 'spot') + ' of ' + c.spots + ' on ' + where0 + ': ' + listWords(c.ice) + '.');
      if (c.snow.length) out.push((c.ice.length ? 'Snow or slush at ' : st.dot + ' reports snow or slush at ') + plural(c.snow.length, 'spot') + (c.ice.length ? '' : ' of ' + c.spots + ' on ' + where0) + ': ' + listWords(c.snow) + '.');
    } else out.push('No ice or snow at the ' + plural(c.spots, 'spot') + ' ' + st.dot + ' reports on ' + where0 + '. ' + [c.dry ? c.dry + ' read bare and dry' : '', c.wet ? c.wet + ' read wet' : ''].filter(Boolean).join(', ') + (c.dry || c.wet ? '.' : ''));
    if (c.closedSpots.length) out.push('Closed at ' + listWords(c.closedSpots) + '.');
    if (c.closures.length) out.push(plural(c.closures.length, 'closure') + ' listed, including lane closures.');
    var ch = c.restr.length + c.chains.length;
    if (ch) out.push('Chain or traction requirements are posted at ' + plural(ch, 'spot') + '.');
    return out.join(' ').replace(/\s+\./g, '.');
  };

  // "Roy answers": three questions a driver types, answered from the same reading.
  api.qa = function (m, st) {
    var h = m.hwy, c = counts(m), n = h.name, live = m.got.conditions;
    var ice = !live ? 'The ' + st.dot + ' road reports did not load, so this can’t say.' :
      c.ice.length ? 'Yes. ' + st.dot + ' reports ice at ' + listWords(c.ice, 4) + '.' + (c.snow.length ? ' Snow or slush at ' + listWords(c.snow, 3) + '.' : '') :
      c.spots ? 'Not at the ' + plural(c.spots, 'spot') + ' ' + st.dot + ' reports on ' + n + '.' + (c.snow.length ? ' Snow or slush at ' + listWords(c.snow, 3) + '.' : '') + ' Black ice can form between sensors, mostly on bridges, in shade and after dark.' :
      st.dot + ' has no road surface reports on ' + n + ' right now, so this can’t say. Check the cameras below.';
    var rs = c.restr.map(function (x) { return x.name + ': ' + x.restr.join(' / '); }).concat(c.chains.map(function (x) { return x.text; }));
    var chains = rs.length ? 'Yes, at ' + plural(rs.length, 'spot') + '. ' + rs.slice(0, 3).join('. ').replace(/\.\./g, '.') + '.' :
      'None listed in the ' + st.dot + ' feed right now. Requirements change by the hour in a storm and are posted on signs and on ' + st.dotPageName + '.';
    var cl = c.closures.length + c.closedSpots.length;
    var closed = !m.got.incidents ? 'The ' + st.dot + ' alert feed did not load, so this can’t say.' :
      cl ? plural(cl, 'closure') + ' listed. ' + c.closures.concat(c.closedSpots.map(function (x) { return { text: x.name + ': ' + x.surface }; })).slice(0, 3).map(function (x) { return (x.mile != null ? 'MP ' + Math.round(x.mile) + ': ' : '') + x.text; }).join(' ') :
      'No closure is listed on ' + n + ' in ' + st.name + ' in the ' + st.dot + ' feed right now. That is not a promise the road is open.';
    return [
      { q: 'Is there ice on ' + n + ' today?', a: ice },
      { q: 'Are chains required on ' + n + ' right now?', a: chains },
      { q: 'Is ' + n + ' closed today?', a: closed }
    ];
  };

  // ---- HTML ----------------------------------------------------------------------------------------------
  function badge(k, label) { return '<span class="rt-b rt-' + k + '">' + esc(label || KINDS[k].label) + '</span>'; }
  api.badge = badge;
  function segAlerts(s) {
    var bits = [];
    if (s.closures.length) bits.push(plural(s.closures.length, 'closure'));
    if (s.crashes) bits.push(plural(s.crashes, 'crash', 'crashes'));
    if (s.work) bits.push(plural(s.work, 'roadwork alert'));
    return bits;
  }
  // A highway page: every stretch with its reporting spots, alerts and cameras.
  api.highwayHtml = function (m, st) {
    var tz = st.tz, out = '<ol class="rt-segs">';
    m.segs.forEach(function (s) {
      out += '<li class="rt-seg"><div class="rt-sh">' + badge(s.worst) + '<div><h3>' + esc(s.name) + '</h3>' + (s.via ? '<p class="rt-via">' + esc(s.via) + '</p>' : '') + '</div></div>';
      if (s.spots.length) {
        out += '<ul class="rt-spots">' + s.spots.map(function (x) {
          var l = spotLine(x, tz, m.now);
          return '<li>' + badge(x.k, x.label) + '<div><b>' + esc(x.name) + '</b>' + (x.mp != null ? ' <span class="rt-mp">MP ' + Math.round(x.mp) + '</span>' : '') +
            '<span class="rt-d">' + esc(l.text) + (x.restr.length ? ' <strong class="rt-chain">' + esc(x.restr.join(' / ')) + '</strong>' : '') + (l.when ? ' <span class="rt-when">' + esc(l.when) + '</span>' : '') + '</span></div></li>';
        }).join('') + '</ul>';
      } else out += '<p class="rt-none">No road surface report from ' + esc(st.dot) + ' on this stretch.' + (s.cams.length ? ' The cameras below show it now.' : '') + '</p>';
      var al = segAlerts(s);
      if (al.length || s.chains.length) {
        out += '<p class="rt-al"><b>Alerts:</b> ' + esc(al.join(', ') || 'none') + '.' +
          s.closures.slice(0, 2).map(function (x) { return ' <span>' + (x.mile != null ? 'MP ' + Math.round(x.mile) + ' ' : '') + esc((x.dir ? x.dir + ': ' : '') + x.text) + '</span>'; }).join('') +
          s.chains.slice(0, 2).map(function (x) { return ' <strong class="rt-chain">' + esc(x.text) + '</strong>'; }).join('') + '</p>';
      }
      if (s.cams.length) out += '<div class="rt-cams">' + s.cams.map(function (c) { return '<figure><img loading="lazy" decoding="async" src="' + esc(c.img) + '" alt="' + esc(c.title) + ' camera" width="320" height="180"><figcaption>' + esc(c.title) + '</figcaption></figure>'; }).join('') + '</div>';
      out += '</li>';
    });
    return out + '</ol>';
  };
  // A state page: one row per stretch, grouped by highway, the way a morning road report reads.
  // Worst first: black ice over ice over spots of ice, then snow, wet, dry.
  function sev(x) { return KINDS[x.k].rank * 10 + (/black/i.test(x.label) ? 3 : /spots/i.test(x.label) ? 1 : 2); }
  api.stateHtml = function (models, st, base) {
    return models.map(function (m) {
      var h = m.hwy;
      return '<section class="rt-hw"><h3><a href="' + esc(base + h.slug + '/') + '">' + esc(h.name) + '</a> <span>' + esc(h.span) + '</span></h3><ul class="rt-rows">' +
        m.segs.map(function (s) {
          var top = s.spots.slice().sort(function (a, b) { return sev(b) - sev(a); })[0];
          var al = segAlerts(s);
          return '<li>' + badge(s.worst, s.worst === 'none' ? 'No report' : top && top.label) + '<div><b>' + esc(s.name) + '</b><span class="rt-d">' +
            (top ? esc(top.name + ': ' + spotLine(top, st.tz, m.now).text) + (s.spots.length > 1 ? ' (' + plural(s.spots.length, 'spot') + ')' : '') : 'No road surface report from ' + esc(st.dot) + '.') +
            (top && top.restr.length ? ' <strong class="rt-chain">' + esc(top.restr.join(' / ')) + '</strong>' : '') +
            (al.length ? ' <span class="rt-alc">' + esc(al.join(', ')) + '</span>' : '') + '</span></div></li>';
        }).join('') + '</ul></section>';
    }).join('');
  };
  api.qaHtml = function (items) {
    return items.map(function (x) { return '<div class="rt-qa"><h3>' + esc(x.q) + '</h3><p>' + esc(x.a) + '</p></div>'; }).join('');
  };
  api.stateAnswer = function (models, st) {
    var ice = [], snow = [], spots = 0, closures = 0, none = 0, segN = 0;
    // One phrase per highway: "I-84 at Meacham EB (MP 234) and Ladd Canyon (MP 270)".
    var byHwy = function (m, xs) { return xs.length ? m.hwy.name + ' at ' + listWords(xs, 3) : null; };
    models.forEach(function (m) { var c = counts(m); spots += c.spots; closures += c.closures.length + c.closedSpots.length; var i = byHwy(m, c.ice), n = byHwy(m, c.snow); if (i) ice.push(i); if (n) snow.push(n); m.segs.forEach(function (s) { segN++; if (!s.spots.length) none++; }); });
    var lw = function (a) { var b = a.slice(0, 4); if (a.length > 4) b.push((a.length - 4) + ' more highways'); return b.length > 1 ? b.slice(0, -1).join('; ') + (b.length > 2 ? ';' : '') + ' and ' + b[b.length - 1] : b[0]; };
    var out = [];
    if (!spots) out.push(st.dot + ' has no road surface reports on these highways right now.');
    else if (ice.length) out.push(st.dot + ' reports ice on ' + lw(ice) + '.');
    else out.push('No ice at the ' + plural(spots, 'spot') + ' ' + st.dot + ' reports on these highways.');
    if (snow.length) out.push('Snow or slush on ' + lw(snow) + '.');
    if (closures) out.push(plural(closures, 'closure') + ' listed.');
    if (none) out.push(none + ' of ' + segN + ' stretches have no road report.');
    return out.join(' ');
  };

  // ---- Browser ------------------------------------------------------------------------------------------
  api.start = function (doc, win) {
    var cfgEl = doc.getElementById('rt-config'); if (!cfgEl) return;
    var cfg; try { cfg = JSON.parse(cfgEl.textContent); } catch (e) { return; }
    var st = cfg.state, live = doc.getElementById('rt-live'), stampEl = doc.getElementById('rt-stamp'), ans = doc.getElementById('rt-answer'), qa = doc.getElementById('rt-qa');
    var codes = {}; cfg.highways.forEach(function (h) { (h.feeds || [h.state]).forEach(function (c) { codes[c] = 1; }); });
    codes = Object.keys(codes);
    var posts = {}, last = null;
    function get(path) {
      return win.fetch(WORKER + path, { credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(function (r) { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { if (j && (j.unavailable === true || j.supported === false || j.source_status === 'unsupported')) return null; return j; })
        .catch(function () { return null; });
    }
    function orange(saved) {
      if (!stampEl) return;
      var t = Date.parse(saved || '');
      if (isFinite(t) && Date.now() - t < STALE_ORANGE_MS) return;
      stampEl.className = 'rt-stamp rt-old';
      stampEl.textContent = isFinite(t) ? 'Last updated ' + api.stamp(t, st.tz, true) : 'Last updated: no saved reading yet';
      var n = doc.getElementById('rt-note'); if (n) n.textContent = 'The live ' + st.dot + ' feed did not answer. ' + (isFinite(t) ? 'This is the last saved reading. ' : '') + 'Check ' + st.dotPageName + ' before you leave.';
      if (!isFinite(t)) {
        if (live) live.innerHTML = '<p class="rt-none">No reading to show yet. <a href="' + esc(st.dotPage) + '" target="_blank" rel="noopener">Open ' + esc(st.dotPageName) + '</a>.</p>';
        if (ans) ans.textContent = 'The live ' + st.dot + ' feed did not answer, so there is no reading to show right now.';
      }
    }
    function render(feeds) {
      var models = cfg.highways.map(function (h) { return api.build(h, feeds); });
      var ok = models.some(function (m) { return m.got.conditions || m.got.incidents; });
      if (!ok) { orange(live && live.getAttribute('data-read')); return false; }
      if (cfg.kind === 'highway') {
        live.innerHTML = api.highwayHtml(models[0], st);
        if (ans) ans.textContent = api.answer(models[0], st);
        if (qa) qa.innerHTML = api.qaHtml(api.qa(models[0], st));
      } else {
        live.innerHTML = api.stateHtml(models, st, cfg.base);
        if (ans) ans.textContent = api.stateAnswer(models, st);
      }
      if (stampEl) { stampEl.className = 'rt-stamp'; stampEl.textContent = 'Last updated ' + api.stamp(Date.now(), st.tz, false) + ', live from ' + st.dot; }
      var n = doc.getElementById('rt-note'); if (n) n.textContent = '';
      return true;
    }
    function load() {
      var jobs = [];
      var feeds = {};
      codes.forEach(function (c) {
        feeds[c] = { posts: posts[c] || null };
        jobs.push(get('/conditions?state=' + c).then(function (j) { feeds[c].conditions = j; }));
        jobs.push(get('/incidents?state=' + c).then(function (j) { feeds[c].incidents = j; }));
        if (cfg.kind === 'highway') jobs.push(get('/cameras?state=' + c).then(function (j) { feeds[c].cameras = j; }));
      });
      return Promise.all(jobs).then(function () { last = feeds; return render(feeds); });
    }
    // Mile markers come after the list: the state's posts are a large file, and the list should not wait for them.
    function addPosts() {
      if (!win.NearbyMileMarker || !win.MCRoutes) return;
      codes.forEach(function (c) {
        get('/mileposts?state=' + c).then(function (j) {
          if (!j) return;
          try { posts[c] = win.NearbyMileMarker.decode(j, c, win.MCRoutes.formatRouteName); } catch (e) { return; }
          if (last) { last[c].posts = posts[c]; render(last); }
        });
      });
    }
    load().then(function (ok) { if (ok) (win.requestIdleCallback || function (f) { setTimeout(f, 800); })(addPosts); });
    win.setInterval(function () { if (!doc.hidden) load(); }, 10 * 60e3);

    // Ask Roy, inline. Same Worker endpoint and limits as the Ask Roy box in the support card.
    var form = doc.getElementById('rt-roy');
    if (form) {
      var ta = form.querySelector('textarea'), go = form.querySelector('button[type=submit]'), out = doc.getElementById('rt-roy-out');
      var chips = doc.querySelectorAll('[data-roy-q]');
      for (var i = 0; i < chips.length; i++) chips[i].addEventListener('click', function () { ta.value = this.getAttribute('data-roy-q'); ta.focus(); });
      var lastQ = '';
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = ta.value.trim(); if (!q || go.disabled) return;
        var before = lastQ; lastQ = q; // so "what about Stevens?" makes sense; kept on this page only
        go.disabled = true; out.hidden = false; out.textContent = 'Checking the DOT feeds…';
        try { if (win.gtag) win.gtag('event', 'ask_roy_question', { where: 'road_today' }); } catch (x) {}
        win.fetch(WORKER + '/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'web', question: q, previous: before }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            // 12/29: the Worker sends a list of links and may send no sentence (j.text === ''). Older Workers send page only.
            var hasList = Array.isArray(j.links), list = hasList ? j.links : (j.page ? [j.page] : []);
            out.textContent = hasList ? (j.text || '') : (j.summary || j.error || 'Roy could not answer right now.');
            for (var li = 0; li < list.length; li++) {
              var l = list[li];
              if (!l || !l.url || !/^(https:\/\/milecheckapp\.com\/|\/(?!\/))/.test(l.url)) continue;
              var a = doc.createElement('a'); a.href = l.url; a.textContent = (hasList ? '' : 'See ') + (l.title || 'the page') + ' →';
              if (out.firstChild || li > 0) out.appendChild(doc.createElement('br'));
              out.appendChild(a);
            }
            if (j.code === 'daily_limit') out.appendChild(doc.createTextNode(' That was question 5 of 5 today. Roy is back tomorrow.'));
          })
          .catch(function () { out.textContent = 'Roy could not answer right now.'; })
          .then(function () { go.disabled = false; });
      });
    }
  };
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    var go = function () { api.start(document, window); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
  return api;
});
