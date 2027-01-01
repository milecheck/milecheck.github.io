/* sierra-live.js: the live answer box for I-80 over Donner Pass and US-50 over Echo Summit (2026-12-28).
   Answers, in this order: is the road closed, are chains required, what has the NWS issued, when is the worst of the snow,
   and what the other route is doing. Every row carries the time its own source was read.
   Three rules this file must keep:
   1. A source that fails or goes quiet is "unknown" on the page. Old data is never shown as current.
   2. "No closure listed" is never "open". Nothing here says it is safe to go.
   3. Chain levels are Caltrans' own (R1, R2, R3). A code we don't know is shown in Caltrans' words, never as "none".
   The browser reads Caltrans and the National Weather Service directly (both allow it), because GitHub runs our scheduled
   jobs hours late. scripts/bake-sierra.mjs runs the same code in Node to save a dated copy for Google and for readers
   without JavaScript. All storm wording comes from the alerts and the forecast, so it goes away when they do.
   Caltrans' road report is the one source a browser can't read. The job saves it in assets/sierra-report.json, this file fetches that
   again every 5 minutes, and the road row says when its copy is over an hour old. With no copy it can use, the row's headline is
   "Road report missing", never "No closure listed" (2026-12-29). A closure from any other source still comes first.
   Tested in scripts/sierra-live.test.mjs. */
(function (root) {
  var CT = 'https://cwwp2.dot.ca.gov/data/d3/', NWS = 'https://api.weather.gov/', MIN = 60e3, HOUR = 3600e3;
  var URLS = {
    cc: CT + 'cc/ccStatusD03.json', lcs: CT + 'lcs/lcsStatusD03.json', cms: CT + 'cms/cmsStatusD03.json',
    inc: 'https://api.milecheckapp.com/incidents?state=CA',
    al_donner: NWS + 'alerts/active?point=39.3155,-120.3280', al_echo: NWS + 'alerts/active?point=38.8131,-120.0297',
    gr_donner: NWS + 'gridpoints/STO/87,93', gr_echo: NWS + 'gridpoints/STO/94,69'
  };
  // How old each source may be before the page stops using it.
  var MAX = { cc: 30 * MIN, lcs: 45 * MIN, cms: 45 * MIN, inc: 45 * MIN, al: 60 * MIN, gr: 24 * HOUR, rr: 3 * HOUR };
  var QM = 'https://quickmap.dot.ca.gov/';
  var ROADS = {
    donner: { route: 'I-80', num: '80', pass: 'Donner Pass', lo: 120, hi: 212, lat: 39.3155, lon: -120.328, from: 'Applegate', to: 'the Nevada line', page: '/passes/donner/',
      cams: [['Donner Summit', 'hwy80atdonnersummit'], ['Soda Springs', 'hwy80atsodaspringseb'], ['Kingvale, westbound', 'hwy80atkingvalewb'], ['Donner Lake', 'hwy80atdonnerlake']] },
    echo: { route: 'US-50', num: '50', pass: 'Echo Summit', lo: 47, hi: 110, lat: 38.8131, lon: -120.0297, from: 'Placerville', to: 'Meyers', page: '/passes/echo-summit/',
      cams: [['Echo Summit', 'hwy50atechosummit'], ['Sierra-at-Tahoe', 'hwy50atsierraeb'], ['Twin Bridges', 'hwy50attwinbridges'], ['Meyers', 'hwy50atmeyers']] }
  };

  // ---- small helpers -----------------------------------------------------------------------------------
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sq(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function yes(x) { return String(x).toLowerCase() === 'true'; }
  function f(opts) { opts.timeZone = 'America/Los_Angeles'; return new Intl.DateTimeFormat('en-US', opts); }
  var F_AT = f({ month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), F_DAY = f({ weekday: 'short', month: 'short', day: 'numeric' }), F_HR = f({ hour: 'numeric' });
  var F_ISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  function at(t) { return isFinite(t) ? F_AT.format(new Date(t)).replace(/\u202f/g, ' ') + ' PT' : ''; }
  function hr(t) { return F_DAY.format(new Date(t)).replace(/^(\w+), /, '$1 ') + ', ' + F_HR.format(new Date(t)).replace(/\u202f/g, ' '); }
  // Caltrans writes Pacific clock time with no zone.
  function pt(d, t) {
    for (var o = 8; o >= 7; o--) { var e = Date.parse(d + 'T' + t + '-0' + o + ':00'); if (isFinite(e) && F_ISO.format(new Date(e)).replace(', ', 'T') === d + 'T' + t) return e; }
    return NaN;
  }
  function km(a, b, c, d) { var p = Math.PI / 180, x = Math.pow(Math.sin((c - a) * p / 2), 2) + Math.cos(a * p) * Math.cos(c * p) * Math.pow(Math.sin((d - b) * p / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function dir(d) { d = String(d || '').charAt(0).toUpperCase(); return d === 'E' ? 'Eastbound' : d === 'W' ? 'Westbound' : ''; }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function list(a) { return a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function stampOf(rows, key) { var m = NaN; rows.forEach(function (r) { var x = (r[key] || {}).recordTimestamp || {}, t = pt(x.recordDate, x.recordTime); if (isFinite(t) && !(t < m)) m = t; }); return m; }

  // ---- chain control -----------------------------------------------------------------------------------
  var RANK = { 'R-0': 0, W: 1, 'R-1': 3, 'R-1 MODIFIED': 3, 'R-2': 4, 'R-3': 5, ESC: 6, VM: 6, HT: 7, RC: 8 };
  var TRUCK = /^(TH|TS|TTA|TTS|TTSD|MIN|MAX)$/;
  function code(s) { s = sq(s).toUpperCase(); var m = s.match(/^R-?\s?([0-3])\b(.*)$/); return m ? 'R-' + m[1] + (/MOD/.test(m[2]) ? ' MODIFIED' : '') : s; }
  function short(c) { return c.replace(/^R-(\d)/, 'R$1').replace(' MODIFIED', ' (modified)'); }
  function place(n) {
    return sq(String(n || '').replace(/^DLI \((.*)\)$/, '$1').replace(/\((unselect|end of control|@|holding)[^)]*\)/ig, '').replace(/\(pointview\)/i, '').replace(/east city limits/i, '')
      .replace(/\s*-\s*(end of control|otl truck screens|ecc only)/ig, '').replace(/^CA \/ NV Stateline.*$/i, 'the Nevada line').replace(/ on-ramp$/i, '').replace(/[\s,]+$/, ''));
  }
  // j = Caltrans' ccStatusD03.json. ok:false means "unknown", with why.
  function chains(j, R, now) {
    var rows = ((j && j.data) || []).filter(function (r) { var l = r && r.cc && r.cc.location; return l && l.route === R.route && +l.milepost >= R.lo && +l.milepost <= R.hi; });
    var o = { ok: false, at: stampOf(rows, 'cc'), pts: [], trucks: [], rank: 0, code: 'R-0', silent: 0, n: 0 };
    if (!rows.length) return o;
    if (!isFinite(o.at) || now - o.at > MAX.cc) return o;
    var by = {};
    rows.forEach(function (r) {
      var c = r.cc, s = c.statusData || {}, k = code(s.status), nm = place(c.location.locationName), key = c.location.direction + '|' + nm + '|' + c.location.milepost;
      var g = by[key] || (by[key] = { name: nm, dir: dir(c.location.direction), mm: +c.location.milepost, code: null, rank: -1, text: '', since: NaN });
      if (!yes(c.inService) || !k || /^NOT REPORTED$/.test(k)) return;
      if (TRUCK.test(k)) { o.trucks.push({ name: nm, dir: g.dir, mm: g.mm, code: k, text: sq(s.statusDescription) }); if (g.rank < 0) { g.rank = 0; g.code = 'R-0'; } return; }
      var rk = RANK[k] == null ? 2 : RANK[k];
      if (rk > g.rank) { var ch = s.statusTimestamp || {}; g.rank = rk; g.code = k; g.text = sq(s.statusDescription); g.since = pt(ch.statusDate, ch.statusTime); }
    });
    Object.keys(by).forEach(function (k) { var g = by[k]; o.n++; if (g.rank < 0) o.silent++; else o.pts.push(g); });
    o.pts.sort(function (a, b) { return a.mm - b.mm; });
    if (!o.pts.length) return o;
    o.ok = true;
    o.pts.forEach(function (p) { if (p.rank > o.rank) { o.rank = p.rank; o.code = p.code; o.text = p.text; } });
    // One closed or held point must not hide the chain level everywhere else.
    o.chain = o.pts.reduce(function (m, p) { return p.rank >= 2 && p.rank <= 5 && p.rank > (m ? m.rank : 0) ? p : m; }, null);
    return o;
  }
  // "Eastbound: R2 at 5 checkpoints, Nyack to Kingvale." Only names where Caltrans has a level posted.
  function posted(ps) {
    return ['Eastbound', 'Westbound'].map(function (d) {
      var mine = ps.filter(function (p) { return p.dir === d; }); if (d === 'Westbound') mine = mine.slice().reverse();
      var codes = uniq(mine.map(function (p) { return p.code; })).sort(function (a, b) { return (RANK[b] || 2) - (RANK[a] || 2); });
      var t = codes.map(function (c) {
        var n = uniq(mine.filter(function (p) { return p.code === c; }).map(function (p) { return p.name; }));
        return (/^R-/.test(c) ? short(c) + ' ' : '') + 'at ' + (n.length > 3 ? n.length + ' checkpoints, ' + n[0] + ' to ' + n[n.length - 1] : list(n));
      });
      return t.length ? d + ': ' + t.join(', ') + '.' : '';
    }).filter(Boolean).join(' ');
  }

  // ---- closures ----------------------------------------------------------------------------------------
  // The same reading of Caltrans' record as scripts/check-closures.mjs: "lane 4" is one lane, not four (the Grapevine mix-up).
  var THROUGH = /^(Mainline|Conventional Hwy|Toll Bridge|Tunnels\/Tubes)$/i;
  function closedBy(c) {
    var l = String(c.lanesClosed || ''), type = String(c.typeOfClosure || '');
    if (/^full$/i.test(type)) return 'full';
    if (/^(one-way traffic|alternating lanes|moving)$/i.test(type)) return '';
    if (/\ball\b/i.test(l)) return 'full';
    var total = parseInt(c.totalExistingLanes, 10), n = uniq(l.split(',').map(sq).filter(function (x) { return /^\d{1,2}$|\b(HOV|Express)\b/i.test(x); }));
    return total > 0 && n.length >= total ? 'lanes' : '';
  }
  function sec(x) { var n = parseInt(x, 10); return isFinite(n) && n > 0 ? n * 1e3 : NaN; }
  function closures(j, R, now) {
    var rows = ((j && j.data) || []), o = { ok: false, at: stampOf(rows, 'lcs'), now: [], unsure: [], next: [], lanes: [] };
    if (!rows.length || !isFinite(o.at) || now - o.at > MAX.lcs) return o;
    o.ok = true;
    rows.forEach(function (r) {
      var l = r.lcs; if (!l || !l.closure) return;
      var b = (l.location || {}).begin || {}, e = (l.location || {}).end || {}, c = l.closure, ts = c.closureTimestamp || {};
      if (b.beginRoute !== R.route || !THROUGH.test(String(c.facility || '')) || !closedBy(c)) return;
      var a = +b.beginMilepost, z = +e.endMilepost || a; if (Math.max(a, z) < R.lo || Math.min(a, z) > R.hi) return;
      if (yes((c.code1098 || {}).isCode1098) || yes((c.code1022 || {}).isCode1022)) return;
      var s = sec(ts.closureStartEpoch), t = yes(ts.isClosureEndIndefinite) ? NaN : sec(ts.closureEndEpoch); if (t < now) return;
      // A "Lane" record that names every lane is a work permit until Caltrans confirms it. On Dec 29 US-50 had one for both westbound lanes over
      // four miles. Seven hours after its start it was still unconfirmed, and Caltrans' road report had no closure. So it's lane work, not a closed road.
      var work = closedBy(c) === 'lanes' && !yes((c.code1097 || {}).isCode1097);
      var row = { dir: dir(l.location.travelFlowDirection), where: sq(b.beginLocationName || b.beginNearbyPlace), why: sq(c.typeOfWork), start: s, end: t };
      if (work) { if (s <= now) o.lanes.push(row); } else if (s > now) { if (s - now < 48 * HOUR) o.next.push(row); } else if (yes((c.code1097 || {}).isCode1097)) o.now.push(row); else o.unsure.push(row);
    });
    return o;
  }
  // Our own feed adds the CHP. Caltrans' lane records are read above from Caltrans itself, so they are skipped here.
  function chp(j, R, now, fetched) {
    if (!j || !Array.isArray(j['incident-reports']) || now - fetched > MAX.inc) return null;
    return j['incident-reports'].filter(function (a) {
      var L = a.location || {}, s = L['start-location'] || {}, w = (a.headline || '') + ' ' + (a.description || '');
      if (a['event-type-id'] !== 'CL' || /^CA-(LCS|CMS|CC)-/i.test(a.id || '') || /rest area|\bramp\b/i.test(w)) return false;
      var n = String(L['route-id'] || '').match(/\d+/); if (!n || String(+n[0]) !== R.num) return false;
      if (Date.parse(a['start-time'] || '') > now || Date.parse(a['end-time'] || '') < now) return false;
      return km(R.lat, R.lon, +s['start-lat'], +s['start-long']) <= 60;
    }).map(function (a) { return { dir: '', where: sq(a.headline).slice(0, 110), why: '' }; });
  }

  // ---- message signs ----------------------------------------------------------------------------------
  var WINTER = /SNOW|CHAIN|CLOS|\bICE\b|\bICY\b|HOLD|STOPPED|DELAY|\bR-?[123]\b|PLOW|WIND|VISIB|AVOID|TURN AROUND|CRASH|COLLISION|DETOUR|SPIN/;
  function signs(j, R, now) {
    var rows = ((j && j.data) || []), o = { ok: false, at: stampOf(rows, 'cms'), all: [], closed: [] };
    if (!rows.length || !isFinite(o.at) || now - o.at > MAX.cms) return o;
    o.ok = true;
    rows.forEach(function (r) {
      var c = r.cms, l = c && c.location, m = c && c.message; if (!l || !m || l.route !== R.route || !yes(c.inService) || +l.milepost < R.lo - 12 || +l.milepost > R.hi) return;
      var pg = [1, 2].map(function (i) { var p = m['phase' + i] || {}; return sq([1, 2, 3].map(function (k) { return p['phase' + i + 'Line' + k]; }).join(' ')); }).filter(Boolean);
      var text = pg.join(' / '); if (!WINTER.test(text)) return;
      var ts = m.messageTimestamp || {}, s = { text: text, name: sq(String(l.locationName).replace(/^\d+ ?-\s*/, '').replace(/^EMS.*- /, '').replace(/[_(].*$/, '').replace(/ -EO$/, '').replace(/ ?\/ ?[NSEW]B\b.*$/, '').replace(/ O\/C$/i, '')), dir: dir(l.direction), mm: +l.milepost, at: pt(ts.messageDate, ts.messageTime) };
      o.all.push(s);
      // Each page of the sign is read by itself: "rest area closed" on one must not hide "I-80 closed" on the other.
      if (pg.some(function (t) {
        if (!/\bCLOSED\b/.test(t) || /REST AREA|RAMP|EXIT|E\.? ?BAY|SCALE|LEFT LANE|RIGHT LANE|SHOULDER/.test(t)) return false;
        return !/\b(89|267|28|20|49|88|193|431)\b/.test(t) || (t.match(/\b\d{2,3}\b/g) || []).indexOf(R.num) >= 0; // a page that only names another highway is about that highway
      })) o.closed.push(s);
    });
    o.all.sort(function (a, b) { return a.mm - b.mm; });
    return o;
  }

  // ---- weather ----------------------------------------------------------------------------------------
  function sev(e) { return /warning/i.test(e) ? 3 : /watch/i.test(e) ? 2 : /advisory/i.test(e) ? 1 : 0; }
  var SNOWY = /winter|blizzard|snow|\bice\b|avalanche/i;
  function alerts(j, now, fetched) {
    if (!j || !Array.isArray(j.features) || !(now - fetched <= MAX.al)) return { ok: false, at: fetched, all: [] };
    var all = j.features.map(function (x) { return x.properties || {}; }).filter(function (p) {
      return (p.status || 'Actual') === 'Actual' && p.messageType !== 'Cancel' && !(Date.parse(p.ends || p.expires) < now);
    }).map(function (p) { return { event: sq(p.event), start: Date.parse(p.onset || p.effective), end: Date.parse(p.ends || p.expires), text: String(p.description || '').trim(), snow: SNOWY.test(p.event) }; });
    all.sort(function (a, b) { return sev(b.event) - sev(a.event) || a.start - b.start; });
    return { ok: true, at: fetched, all: all };
  }
  function span(v) { var p = String(v).split('/'), m = (p[1] || '').match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/) || []; return [Date.parse(p[0]), (+m[1] || 0) * 24 + (+m[2] || 0)]; }
  function hourly(layer, share) {
    var o = {}; ((layer && layer.values) || []).forEach(function (v) { var s = span(v.validTime); if (!isFinite(s[0]) || !s[1] || v.value == null) return; for (var i = 0; i < s[1]; i++) o[s[0] + i * HOUR] = share ? v.value / s[1] : v.value; });
    return o;
  }
  // A spell of snow is any stretch of at least half an inch in six hours. Gaps of six hours or less don't end it, and a spell under an inch doesn't count.
  var RATE = 12.7 / 6 - 1e-6;
  function forecast(j, now) {
    var p = j && (j.properties || j), up = Date.parse((p && p.updateTime) || ''), o = { ok: false, at: up, spells: [] };
    if (!p || !p.snowfallAmount || !(now - up <= MAX.gr)) return o;
    var sn = hourly(p.snowfallAmount, true), gu = hourly(p.windGust), t0 = Math.floor(now / HOUR) * HOUR, hs = Object.keys(sn).map(Number).filter(function (t) { return t >= t0; }).sort(function (a, b) { return a - b; });
    if (hs.length < 24) return o;
    o.ok = true; o.until = hs[hs.length - 1] + HOUR;
    var cur = null;
    hs.forEach(function (t) { if (sn[t] < RATE) return; if (cur && t - cur.end <= 6 * HOUR) cur.end = t + HOUR; else { cur = { start: t, end: t + HOUR }; o.spells.push(cur); } });
    o.spells.forEach(function (s) {
      s.mm = 0; hs.forEach(function (t) { if (t >= s.start && t < s.end) s.mm += sn[t]; });
      var len = Math.min(24, (s.end - s.start) / HOUR), best = -1;
      for (var a = s.start; a + len * HOUR <= s.end; a += HOUR) { var m = 0; for (var i = 0; i < len; i++) m += sn[a + i * HOUR] || 0; if (m > best + 1e-6) { best = m; s.w0 = a; } }
      s.w1 = s.w0 + len * HOUR; s.wmm = best; s.gust = 0;
      for (var g = s.w0; g < s.w1; g += HOUR) if (gu[g] > s.gust) s.gust = gu[g];
      s.open = s.end >= o.until; s.now = s.start <= t0;
    });
    o.spells = o.spells.filter(function (s) { return s.mm >= 25.4; });
    return o;
  }
  function inches(mm) { var n = Math.round(mm / 25.4); return n + (n === 1 ? ' inch' : ' inches') + (n >= 18 ? ' (' + (Math.round(n / 6) / 2) + ' feet)' : ''); }

  // ---- Caltrans' own road report (roads.dot.ca.gov). A browser can't read it, so the scheduled job does. -------
  function roadReport(htmlText, R) {
    var s = String(htmlText || ''), m = s.match(/as of ([^<]*?)\.?<\/em>/i), i = s.search(/<h3>/i); if (!m || i < 0) return null;
    var d = sq(m[1]).match(/(\w+) (\d+)\w*, (\d{4}) at (\d+):(\d+) (AM|PM)/i); if (!d) return null;
    var mo = 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(d[1].slice(0, 3)) / 3 + 1, h = +d[4] % 12 + (/PM/i.test(d[6]) ? 12 : 0), z = function (n) { return (n < 10 ? '0' : '') + n; };
    var o = { at: pt(d[3] + '-' + z(mo) + '-' + z(+d[2]), z(h) + ':' + d[5] + ':00'), items: [] }, area = '';
    s.slice(i).split(/<\/p>/i).forEach(function (p) {
      var a = p.match(/<strong>\s*\[(.*?)\]/); if (a) area = a[1];
      if (/BAY AREA|BUSINESS|CAPITAL CITY/i.test(area)) return;
      var t = sq(p.replace(/<h3>[\s\S]*?<\/h3>/ig, ' ').replace(/<strong>[\s\S]*?<\/strong>/ig, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#160;|&nbsp;/g, ' ').replace(/^\s*(I|US|SR) \d+\s*$/, ''));
      if (t && area) o.items.push(t);
    });
    if (!o.items.length) return null;
    o.closed = o.items.filter(function (t) { return /\bclosed\b/i.test(t) && !/\bramps?\b|rest area|connector|\blanes? (is|are)? ?closed/i.test(t); });
    o.chains = o.items.filter(function (t) { return /chains? (or traction devices )?(are|is) required/i.test(t); });
    return o;
  }

  // ---- put it together --------------------------------------------------------------------------------
  // raw = { cc, lcs, cms, inc, al_donner, ... } each { j, t } with t = when we fetched it. rr = { donner, echo } from roadReport().
  function build(raw, now, rr) {
    var g = function (k) { return raw[k] || { j: null, t: NaN }; }, M = { now: now };
    Object.keys(ROADS).forEach(function (k) {
      var R = ROADS[k], p = M[k] = { R: R };
      p.chain = chains(g('cc').j, R, now); p.lcs = closures(g('lcs').j, R, now); p.signs = signs(g('cms').j, R, now);
      p.chp = chp(g('inc').j, R, now, g('inc').t); p.alerts = alerts(g('al_' + k).j, now, g('al_' + k).t); p.fc = forecast(g('gr_' + k).j, now); p.fc.read = g('gr_' + k).t; p.fetched = { cc: g('cc').t, lcs: g('lcs').t };
      var q = rr && rr[k]; p.rr = q && now - q.at <= MAX.rr && now >= q.at - 10 * MIN ? q : null;
      p.road = road(p);
      p.storm = p.alerts.all.some(function (a) { return a.snow; }) || p.fc.spells.some(function (s) { return s.start - now < 72 * HOUR && s.mm >= 152; });
      p.rrAt = rr && rr[k] ? rr[k].at : NaN;
      if (!p.rr && p.road.v === 'No closure listed') p.road = missing(p);
    });
    return M;
  }
  function road(p) {
    var R = p.R, rc = p.chain.ok ? p.chain.pts.filter(function (x) { return x.code === 'RC'; }) : [], ht = p.chain.ok ? p.chain.pts.filter(function (x) { return x.code === 'HT'; }) : [];
    var c = p.lcs.now[0];
    if (rc.length) return { s: 'bad', v: 'Closed', sub: posted(rc).replace(/: at /g, ' at ') + ' Caltrans lists it as "' + (rc[0].text || 'Closed to traffic.').replace(/\.$/, '') + '."', at: p.chain.at, src: 'Caltrans' };
    if (c) return { s: 'bad', v: 'Closed' + (c.dir ? ' ' + c.dir.toLowerCase() : ''), sub: 'At ' + c.where + (c.why ? ', for ' + c.why.toLowerCase() : '') + '.' + (isFinite(c.end) ? ' Caltrans has it ending ' + hr(c.end) + '.' : ' No reopening time given.'), at: p.lcs.at, src: 'Caltrans' };
    if (p.chp && p.chp.length) return { s: 'bad', v: 'Closure reported', sub: 'From the CHP: ' + p.chp[0].where + '.', at: p.lcs.at, src: 'CHP and Caltrans' };
    if (p.rr && p.rr.closed.length) return { s: 'bad', v: 'Closed in Caltrans\u2019 road report', sub: 'It says: "' + p.rr.closed[0] + '"', at: p.rr.at, src: 'Caltrans' };
    if (ht.length) return { s: 'warn', v: 'Traffic is being held', sub: posted(ht).replace(/: at /g, ' at ') + ' Caltrans is stopping everyone there for now.', at: p.chain.at, src: 'Caltrans' };
    if (p.signs.closed.length) return { s: 'warn', v: 'A road sign says closed', sub: 'The sign at ' + p.signs.closed[0].name + ' reads "' + p.signs.closed[0].text + '". The closure list doesn\u2019t show it yet.', at: p.signs.at, src: 'Caltrans' };
    if (!p.lcs.ok) return { s: 'unknown', v: 'Unknown right now', sub: 'Caltrans\u2019 closure list isn\u2019t answering, so we can\u2019t tell you.', at: p.lcs.at, last: true, src: 'Caltrans' };
    if (p.lcs.unsure.length) return { s: 'warn', v: 'A closure is scheduled now', sub: 'At ' + p.lcs.unsure[0].where + '. Caltrans hasn\u2019t confirmed that it\u2019s in place.', at: p.lcs.at, src: 'Caltrans' };
    return { s: p.chain.ok ? 'ok' : 'unknown', v: 'No closure listed', sub: 'Between ' + R.from + ' and ' + R.to + '.' + (p.chain.ok ? '' : ' But the chain list, which also shows closures, isn\u2019t answering.') + (p.lcs.next.length ? ' One is planned at ' + p.lcs.next[0].where + ' from ' + hr(p.lcs.next[0].start) + '.' : ''), at: p.lcs.at, src: 'Caltrans' };
  }
  // Without the road report, "No closure listed" would read as open. The other lists can miss what the report has (on Dec 28 they missed a hold on I-80).
  function missing(p) {
    var R = p.R, n = p.lcs.next[0], where = ' between ' + R.from + ' and ' + R.to;
    return { s: 'warn', missing: true, v: 'Road report missing', at: p.lcs.at, src: 'Caltrans\u2019 ' + (p.chain.ok ? 'other lists' : 'closure list'),
      sub: (p.chain.ok ? 'Caltrans\u2019 other lists show no closure' + where + ', but they can miss one.' : 'Caltrans\u2019 closure list shows none' + where + ', but the chain list, which also shows closures, isn\u2019t answering.') +
        (n ? ' One is planned at ' + n.where + ' from ' + hr(n.start) + '.' : '') };
  }
  // The road row as shown: the answer, any lane work, and a plain line when Caltrans' road report is old or missing.
  function ago(ms) { var h = Math.round(ms / HOUR); return h < 2 ? 'over an hour' : h + ' hours'; }
  function roadRow(p, now) {
    var r = p.road, o = {}, w = p.lcs.lanes && p.lcs.lanes[0]; Object.keys(r).forEach(function (k) { o[k] = r[k]; });
    if (w && (r.s === 'ok' || r.missing)) o.sub += ' Lane work is scheduled ' + (w.dir ? w.dir.toLowerCase() + ' ' : '') + 'at ' + w.where + (isFinite(w.end) ? ' until ' + at(w.end) : '') + '. Caltrans hasn\u2019t confirmed that it\u2019s started.';
    if (!p.rr) o.see = { href: 'https://roads.dot.ca.gov/?roadnumber=' + p.R.num, name: 'Read Caltrans\u2019 own report for ' + p.R.route };
    if (!p.rr) o.old = 'We\u2019re missing Caltrans\u2019 road report. ' + (p.rrAt <= now ? 'Our last copy is from ' + at(p.rrAt) + ', too old to use.' : 'It didn\u2019t answer us.');
    else if (now - p.rr.at > HOUR) o.old = r.at === p.rr.at ? 'This report is ' + ago(now - p.rr.at) + ' old, so it may have changed.' : 'Our copy of Caltrans\u2019 road report is ' + ago(now - p.rr.at) + ' old.';
    return o;
  }
  var MEANS = {
    'R-1': ['Two-wheel drive: chains on, unless you\u2019re under 6,000 pounds with snow tires on at least two drive wheels. Then carry them.', 'AWD and 4WD: carry chains, with snow tires on.', 'Towing: chains on one drive axle, whatever you drive.'],
    'R-2': ['Two-wheel drive: chains on.', 'AWD and 4WD: no chains on if all four tires are snow-tread. You must still carry them.'],
    'R-3': ['Every vehicle: chains on, no exceptions.', 'AWD and 4WD: chains on too.']
  };
  function chainRow(p) {
    var c = p.chain, R = p.R;
    if (!c.ok) return { s: 'unknown', v: 'Unknown right now', sub: 'Caltrans\u2019 chain list isn\u2019t answering. Carry chains and follow the signs.', at: c.at, last: true, src: 'Caltrans' };
    var up = c.pts.filter(function (x) { return x.rank >= 2 && x.rank <= 5; }), o = { at: c.at, src: 'Caltrans', means: null };
    if (!up.length) {
      o.s = c.rank >= 6 ? 'warn' : 'ok'; o.v = c.rank >= 6 ? 'No chain level posted' : 'None posted';
      o.sub = c.rank >= 6 ? 'But traffic is closed, held or escorted. See the road line above.' : 'At the ' + (c.n - c.silent) + ' Caltrans checkpoints from ' + R.from + ' to ' + (R.num === '80' ? 'Mogul, Nevada' : R.to) + '.';
      if (c.pts.some(function (x) { return x.code === 'W'; })) o.sub += ' Some are marked "watch for snow".';
    } else {
      var k = c.chain.code, lv = k.slice(0, 3);
      o.s = 'warn'; o.v = MEANS[lv] ? short(k) + ' is up' : 'Restriction posted'; o.sub = posted(up); o.means = MEANS[lv] || (c.chain.text ? ['Caltrans says: "' + c.chain.text + '"'] : null);
    }
    if (c.silent) o.sub += ' ' + c.silent + ' more didn\u2019t report.';
    if (c.trucks.length) o.sub += ' Trucks have their own rules at ' + list(uniq(c.trucks.map(function (t) { return t.name; })).slice(0, 4)) + ': "' + c.trucks[0].text + '"';
    return o;
  }
  function alertRow(p) {
    var a = p.alerts; if (!a.ok) return { s: 'unknown', v: 'Unknown right now', sub: 'The National Weather Service isn\u2019t answering.', at: a.at, last: true, src: 'National Weather Service' };
    if (!a.all.length) return { s: 'ok', v: 'None in effect', sub: '', at: a.at, src: 'National Weather Service' };
    var say = function (x) { return (x.start > p.now ? hr(x.start) + ' to ' : 'Now until ') + hr(x.end); }, x = a.all[0];
    return { s: 'warn', v: x.event, sub: say(x) + '.' + a.all.slice(1, 3).map(function (y) { return ' ' + y.event + ': ' + say(y) + '.'; }).join(''), at: a.at, src: 'National Weather Service' };
  }
  // The spell to plan around is the one with the heaviest 24 hours, not the next one: an inch tonight must not hide feet of snow tomorrow.
  function main(c) { return c.spells.reduce(function (a, b) { return !a || b.wmm > a.wmm * 1.1 ? b : a; }, null); }
  function whenRow(p) {
    var c = p.fc, s = main(c), i = c.spells.indexOf(s), n = c.spells[i + 1], f = i > 0 ? c.spells[0] : null; if (!c.ok) return { s: 'unknown', v: 'Unknown right now', sub: 'The National Weather Service forecast isn\u2019t answering.', at: c.at, last: true, src: 'National Weather Service' };
    if (!s) return { s: 'ok', v: 'No real snow in the forecast', sub: 'Nothing over an inch at the summit through ' + hr(c.until) + '.', at: c.read, made: c.at, src: 'National Weather Service' };
    var short = s.w1 - s.w0 < 24 * HOUR, g = Math.round(s.gust / 1.609344);
    return { s: 'warn', v: 'Worst: ' + hr(s.w0) + ' to ' + hr(s.w1), at: c.read, made: c.at, src: 'National Weather Service',
      sub: 'About ' + inches(s.wmm) + ' at the summit in ' + (short ? 'that time' : 'those 24 hours') + (g >= 30 ? ', gusts to ' + g + ' mph' : '') + '. ' +
        (short ? '' : (s.now ? 'Snow is forecast from now' : 'Snow starts about ' + hr(s.start)) + (s.open ? ' and is still falling when the forecast ends.' : (s.now ? ' until about ' : ' and eases about ') + hr(s.end) + '.')) +
        (f ? ' Before that, about ' + inches(f.mm) + (f.now ? ' from now' : ' from ' + hr(f.start)) + ' to ' + hr(f.end) + '.' : '') +
        (n ? ' The next round starts about ' + hr(n.start) + '.' : '') };
  }
  function otherRow(p) { // p = the other road
    var c = chainRow(p), s = main(p.fc), bits = [];
    bits.push(p.road.s === 'unknown' ? 'Closures: unknown right now.' : p.road.v + (p.road.s === 'ok' ? '. ' : '. ' + p.road.sub + (p.rr && p.road.at === p.rr.at && p.now - p.rr.at > HOUR ? ' That report is ' + ago(p.now - p.rr.at) + ' old.' : '')));
    bits.push('Chains: ' + c.v.replace(/^N/, 'n').replace(/^U/, 'u') + '.');
    if (s) bits.push('About ' + inches(s.mm) + ' of snow forecast' + (s.open ? '.' : ' by ' + hr(s.end) + '.'));
    return { s: p.road.s === 'bad' || c.s === 'unknown' ? p.road.s === 'bad' ? 'bad' : 'unknown' : s || c.s === 'warn' ? 'warn' : p.road.s, v: s && p.storm ? 'Same storm, not a way around it' : p.R.route + ' over ' + p.R.pass, sub: bits.map(sq).join(' '), at: p.chain.at, src: 'Caltrans', href: p.R.page, name: p.R.pass };
  }

  // ---- html ------------------------------------------------------------------------------------------
  var CSS = '.mc-si{max-width:1000px;margin:10px auto 18px;padding:14px 16px 12px;border:1px solid #cfdad3;border-radius:14px;background:#fff;font:15px/1.45 Inter,-apple-system,"Segoe UI",sans-serif;color:#1b2420;box-sizing:border-box;overflow-wrap:anywhere;text-align:left}' +
    '.mc-si h2{font-size:18px;line-height:1.25;margin:0 0 4px;color:#0E1116}.mc-si dl{margin:0}.mc-si .r{display:grid;grid-template-columns:62px 1fr;gap:0 8px;padding:9px 0;border-top:1px solid #e8eeea}' +
    '.mc-si dt{font-size:13px;font-weight:600;color:#56616b;padding-top:2px}.mc-si dd{margin:0;min-width:0}.mc-si .v{display:block;font-size:18px;line-height:1.25;font-weight:800;color:#0E1116}' +
    '.mc-si .v:before{content:"";display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;background:#6b7280}.mc-si .ok .v:before{background:#475569}.mc-si .unknown .v:before{background:none;border:2px solid #6b7280;box-sizing:border-box}.mc-si .warn .v:before{background:#d97706}.mc-si .bad .v:before{background:#b91c1c}.mc-si .bad .v{color:#b91c1c}' +
    '.mc-si .unknown .v{color:#4b5563}.mc-si .s{display:block;margin-top:2px}.mc-si .t{display:block;font-size:13px;color:#56616b;margin-top:2px}.mc-si .old{display:block;font-size:14px;font-weight:600;color:#92400e;margin-top:4px}.mc-si ul{margin:6px 0 0;padding:0 0 0 18px}.mc-si li{margin:3px 0}' +
    '.mc-si .fin{margin:8px 0 0;padding-top:9px;border-top:1px solid #e8eeea;font-size:14px}.mc-si a{color:#0f7a4f;font-weight:600}.mc-si summary{cursor:pointer;font-weight:700;color:#0f7a4f;min-height:44px;line-height:44px}.mc-si details p{margin:0 0 8px;white-space:pre-line}' +
    '.mc-si .cams{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0 2px}.mc-si figure{margin:0}.mc-si figure img{display:block;width:100%;aspect-ratio:16/13;object-fit:cover;border-radius:8px;background:#e8eeea}.mc-si figcaption{font-size:13px;line-height:1.35;margin-top:4px;color:#3b4650}' +
    '@media(min-width:760px){.mc-si{padding:18px 22px 14px}.mc-si .r{grid-template-columns:120px 1fr}.mc-si .v{font-size:20px}}';
  var WAIT = { s: 'unknown', v: 'Checking now', sub: '', at: NaN, wait: true };
  function row(label, o) {
    var t = !isFinite(o.at) ? (o.wait ? '' : 'No answer yet') : o.last ? 'Last answer ' + at(o.at) : o.src + ', last checked ' + at(o.at) + (o.made ? '. Forecast from ' + at(o.made) : '');
    return '<div class="r ' + o.s + '"><dt>' + label + '</dt><dd><span class="v">' + esc(o.v) + '</span>' + (o.sub ? '<span class="s">' + esc(o.sub) + '</span>' : '') +
      (o.means ? '<ul>' + o.means.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<span class="t">' + esc(t) + (o.href ? ' &middot; <a href="' + o.href + '">' + esc(o.name) + ' page</a>' : '') + '</span>' + (o.old ? '<span class="old">' + esc(o.old) + (o.see ? ' <a href="' + o.see.href + '" target="_blank" rel="noopener">' + esc(o.see.name) + '</a>' : '') + '</span>' : '') + '</dd></div>';
  }
  function box(M, k, opt) {
    var p = M[k], R = p.R, o = M[k === 'donner' ? 'echo' : 'donner']; p.now = o.now = M.now; opt = opt || {};
    // While the first answers come in, a row that has none yet says so. "Unknown" is only for a source that failed.
    var W = opt.wait || {}, wt = function (ks, o2) { return ks.some(function (x) { return W[x]; }) ? WAIT : o2; };
    var h = '<h2>' + esc(R.route + ' over ' + R.pass + ' right now') + '</h2><dl>' + row('Road', wt(['cc', 'lcs'].concat(p.road.missing ? 'rr' : []), roadRow(p, M.now))) + row('Chains', wt(['cc'], chainRow(p))) + row('Warning', wt(['al_' + k], alertRow(p))) + row('When to go', wt(['gr_' + k], whenRow(p))) +
      (opt.both ? '' : row(esc(o.R.route) + ' instead?', wt(['cc', 'lcs', 'gr_' + (k === 'donner' ? 'echo' : 'donner')].concat(o.road.missing ? 'rr' : []), otherRow(o)))) + '</dl>';
    h += '<p class="fin">' + (p.storm ? 'If your trip can move, move it off the worst hours. ' : '') + 'No closure listed doesn\u2019t mean the road is clear. Caltrans has the final word: check <a href="' + QM + '" target="_blank" rel="noopener">QuickMap</a> or call 800-427-7623 before you leave.</p>';
    h += '<div class="cams" data-cams="' + k + '"></div>';
    var sg = p.signs.ok ? p.signs.all : [], al = [];
    // Two alerts often carry the same text. Show it once, under both names.
    p.alerts.all.forEach(function (a) { if (!a.text) return; var d = al.filter(function (b) { return b.text === a.text; })[0]; if (d) d.event += ' and ' + a.event; else al.push({ event: a.event, text: a.text }); });
    if (al.length) h += '<details data-d="al"><summary>What the weather service says</summary>' + al.map(function (a) { return '<p><strong>' + esc(a.event) + '</strong>\n' + esc(a.text.replace(/([^\n])\n(?!\n|\*)/g, '$1 ')) + '</p>'; }).join('') + '</details>';
    if (sg.length) h += '<details data-d="sg"><summary>What the road signs say (' + sg.length + ')</summary><ul>' + sg.map(function (s) { return '<li><strong>' + esc(s.name + (s.dir ? ', ' + s.dir.toLowerCase() : '')) + ':</strong> ' + esc(s.text) + (isFinite(s.at) ? ' <span class="t" style="display:inline">(posted ' + esc(at(s.at)) + ')</span>' : '') + '</li>'; }).join('') + '</ul><span class="t">Signs read ' + esc(at(p.signs.at)) + '</span></details>';
    if (p.rr) h += '<details data-d="rr"><summary>Caltrans\u2019 road report</summary><p>' + p.rr.items.map(esc).join('\n') + '</p><span class="t">Caltrans, ' + esc(at(p.rr.at)) + '</span></details>';
    return h;
  }
  function checking(k) { return '<h2>' + esc(ROADS[k].route + ' over ' + ROADS[k].pass + ' right now') + '</h2><dl>' + ['Road', 'Chains', 'Warning', 'When to go'].map(function (l) { return row(l, WAIT); }).join('') + '</dl>'; }

  // Caltrans keeps sending a white "Temporarily Unavailable" card, with a fresh time, when a camera is off. d = RGBA pixels.
  function isCard(d) {
    var n = d.length / 4, w = 0, b = 0; for (var i = 0; i < d.length; i += 4) { if (d[i] > 244 && d[i + 1] > 244 && d[i + 2] > 244) w++; else if (d[i + 2] > 90 && d[i] < 70 && d[i + 1] < 70) b++; }
    return n > 0 && w / n > 0.7 && b / n > 0.02;
  }

  var api = { isCard: isCard, ROADS: ROADS, URLS: URLS, MAX: MAX, CSS: CSS, pt: pt, chains: chains, closures: closures, closedBy: closedBy, signs: signs, alerts: alerts, forecast: forecast, roadReport: roadReport, build: build, box: box, checking: checking, chainRow: chainRow, whenRow: whenRow, alertRow: alertRow, otherRow: otherRow, roadRow: roadRow, at: at, hr: hr };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.MCSierra = api;

  // ---- browser ---------------------------------------------------------------------------------------
  var D = document, raw = {}, rr = null, pics = {}, wait = {};
  Object.keys(URLS).concat('rr').forEach(function (k) { wait[k] = true; });
  function get(k) {
    var ctl = 'AbortController' in root ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 30000);
    return fetch(URLS[k], ctl ? { signal: ctl.signal, cache: 'no-cache' } : {}).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { raw[k] = { j: j, t: Date.now() }; }).catch(function () {}).then(function () { clearTimeout(to); var first = wait[k]; delete wait[k]; if (first && k !== 'cms' && k !== 'inc') draw(); });
  }
  // The newest copy of the road report that the job has saved. A tab left open would otherwise keep the one it was opened with.
  // Until it answers, the page says "Checking now" instead of "missing". A closure from another source doesn't wait for it.
  function report() {
    var ctl = 'AbortController' in root ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
    return fetch('/assets/sierra-report.json', ctl ? { signal: ctl.signal, cache: 'no-cache' } : {}).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      Object.keys(ROADS).forEach(function (k) { var a = j && j[k], b = rr && rr[k]; if (a && Array.isArray(a.items) && isFinite(a.at) && !(b && b.at >= a.at)) { rr = rr || {}; rr[k] = a; } });
    }).catch(function () {}).then(function () { clearTimeout(to); var first = wait.rr; delete wait.rr; if (first) draw(); });
  }
  function secs() { return Array.prototype.slice.call(D.querySelectorAll('section.mc-si[data-road]')); }
  function draw() {
    var M = build(raw, Date.now(), rr);
    secs().forEach(function (s) {
      var k = s.getAttribute('data-road'), open = Array.prototype.map.call(s.querySelectorAll('details[open]'), function (d) { return d.getAttribute('data-d'); });
      s.innerHTML = box(M, k, { both: s.hasAttribute('data-both'), wait: wait });
      open.forEach(function (d) { var e = s.querySelector('details[data-d="' + d + '"]'); if (e) e.open = true; });
      cams(s, k);
    });
  }
  // The picture's own time comes from Caltrans' server. Older than 30 minutes, and the caption says so.
  function cams(s, k) {
    var w = s.querySelector('.cams'); if (!w) return;
    ROADS[k].cams.forEach(function (c) {
      var p = pics[c[1]], fig = D.createElement('figure'), im = D.createElement('img'), cap = D.createElement('figcaption'); im.alt = 'Caltrans camera at ' + c[0]; im.width = 320; im.height = 260;
      if (p && p.url && !p.off) { im.src = p.url; fig.appendChild(im); } fig.appendChild(cap); w.appendChild(fig);
      cap.textContent = c[0] + '. ' + (!p ? 'Loading.' : p.off ? 'Caltrans says this camera is out for now.' : !p.url ? 'Camera isn\u2019t answering.' : !isFinite(p.at) ? 'Picture time unknown.' : Date.now() - p.at > 30 * MIN ? 'Old picture, from ' + at(p.at) + '.' : 'Picture from ' + at(p.at) + '.');
    });
  }
  function card(b) {
    if (!root.createImageBitmap) return Promise.resolve(false);
    return createImageBitmap(b).then(function (m) { var c = D.createElement('canvas'), x; c.width = 80; c.height = 56; x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(m, 0, 0, m.width, m.height * 0.85, 0, 0, 80, 56); return isCard(x.getImageData(0, 0, 80, 56).data); }).catch(function () { return false; });
  }
  function shoot() {
    var ids = []; secs().forEach(function (s) { ROADS[s.getAttribute('data-road')].cams.forEach(function (c) { if (ids.indexOf(c[1]) < 0) ids.push(c[1]); }); });
    return Promise.all(ids.map(function (id) {
      return fetch(CT + 'cctv/image/' + id + '/' + id + '.jpg', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; var t = Date.parse(r.headers.get('last-modified') || ''); return r.blob().then(function (b) { return card(b).then(function (off) { if (pics[id] && pics[id].url) URL.revokeObjectURL(pics[id].url); pics[id] = { url: URL.createObjectURL(b), at: t, off: off }; }); }); })
        .catch(function () { if (!pics[id] || !pics[id].url) pics[id] = { url: '' }; });
    }));
  }
  var road_ = ['cc', 'lcs', 'cms', 'inc'], sky = ['al_donner', 'al_echo', 'gr_donner', 'gr_echo'], n = 0;
  function tick() {
    if (D.hidden) return Promise.resolve();
    var ks = n++ % 3 === 0 ? road_.concat(sky) : road_;
    return Promise.all([Promise.all(ks.map(get).concat(report())).then(draw), shoot().then(draw)]);
  }
  function start() {
    var ss = secs(); if (!ss.length) return;
    ss.forEach(function (s) {
      try { rr = JSON.parse(s.getAttribute('data-rr') || 'null') || rr; } catch (e) {}
      // The saved copy is for readers without JavaScript. With it, an old copy goes away before anyone can take it for news.
      if (!(Date.now() - Date.parse(s.getAttribute('data-read') || '') < 15 * MIN)) s.innerHTML = checking(s.getAttribute('data-road'));
    });
    tick(); setInterval(tick, 5 * MIN);
    D.addEventListener('visibilitychange', function () { if (!D.hidden) { wait.rr = true; draw(); n = 0; tick(); } });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})(typeof window !== 'undefined' ? window : globalThis);
