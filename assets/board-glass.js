// board-glass.js: draws the corridor TV board in the glass look. Runs after the board's own config and alert rules, which
// scripts/glass-boards.mjs copies from the matching board in /boards/, so both boards read a closure the same way.
// ?venue= store name   ?house=a|b store lines   ?mp= mile marker   ?look=dark|bright   ?screen=1|2|3 holds one screen
(function () {
  var G = P.glass, esc = escapeText, $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search), hold = +q.get("screen") || 0, look = q.get("look");
  var time = function (s) { return new Date(s * 1000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ }); };
  // today or the last 12 hours: the time. Older: the date, so an old report never looks new.
  var when = function (s) { return !s ? "" : fmtDay(s) === fmtDay(Date.now() / 1000) || Date.now() / 1000 - s < 12 * 3600 ? time(s) : fmtDay(s); };
  var pill = function (t, c) { return '<span class="blk ' + (c || "") + (t.length > 36 ? " sm" : "") + '">' + esc(t) + "</span>"; };
  var none = /^\s*(?:no restrictions?|none)\.?\s*$/i;

  var OLD_H = 12; // hours before a pass report is too old to show its reading

  // How long the delay is, in the DOT's own numbers. "" when the report gives none.
  function delay(t) {
    if (/\bno to minim\w* delay/i.test(t)) return "Little or no delay";
    var r = /delay (?:of )?(\d+) minutes? ?(?:-|to) ?(\d+) hours?/i.exec(t), m = /(?:delays?|holds?|stops?|waits?)\b(?! at)[^.]{0,25}?\b(under|up to)?\s*(\d+)(?: ?(?:-|to) ?(\d+))?[- ]minutes?/i.exec(t) || /\b(under|up to)?\s*(\d+)(?: ?(?:-|to) ?(\d+))?[- ]minutes? (?:traffic )?(?:delay|hold|stop|wait)/i.exec(t);
    if (r) return "Delay " + r[1] + " min to " + r[2] + " hr";
    return m ? "Delay " + (m[1] ? m[1].toLowerCase() + " " : "") + m[2] + (m[3] ? " to " + m[3] : "") + " min" : "";
  }
  // WSDOT writes work hours in the text: "Daily (except Friday, Saturday, Sunday) from 8 a.m. to 4 p.m." or "nightly ... from 9 p.m.
  // to 5 a.m." True when it is outside those hours.
  function offHours(t) {
    var H = "from (\\d+)(?::\\d\\d)? ([ap])\\.?m\\.? to (\\d+)(?::\\d\\d)? ([ap])\\.?m", d = new RegExp("\\bDaily(?: \\(except ([^)]+)\\))? " + H, "i").exec(t), g = d || new RegExp("\\b(nightly)\\b[^.]{0,80}? " + H, "i").exec(t); if (!g) return false;
    var h = function (n, x) { return n % 12 + (/p/i.test(x) ? 12 : 0); }, now = new Date(), day = now.toLocaleDateString("en-US", { weekday: "long", timeZone: TZ }), at = +now.toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: TZ }), a = h(+g[2], g[3]), b = h(+g[4], g[5]);
    return !!d && a < b && new RegExp(day, "i").test(d[1] || "") || (a < b ? at < a || at >= b : at < a && at >= b);
  }
  // The last day the DOT gives for the work, put first, because the board may cut a long report before it gets there.
  function ends(t) {
    var g = t.match(/\b(?:through|until|ending) (?:\w+day, )?(?:(?:early|mid|late)[- ])?(?:Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec)[a-z]*\.?(?: \d{1,2}\b(?!\d))?(?:,? 20\d\d)?/gi);
    return g ? "Through " + g[g.length - 1].replace(/^\w+ /, "") : "";
  }
  // True when every date in the text is still ahead: "From 10 p.m. Friday, Jan. 8 to 6 a.m. Saturday, Jan. 9" read on January 1.
  function later(t) {
    var M = "janfebmaraprmayjunjulaugsepoctnovdec", now = Date.now(), got = (t.match(/\b(?:Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec)[a-z]*\.? \d{1,2}\b/g) || []).map(function (x) { var d = new Date(), y = d.getFullYear(), m = M.indexOf(x.slice(0, 3).toLowerCase()) / 3, at = new Date(y, m, +/\d+/.exec(x)[0]); if (at - now > 183 * 864e5) at.setFullYear(y - 1); if (now - at > 183 * 864e5) at.setFullYear(y + 1); return +at; });
    return got.length > 0 && Math.min.apply(0, got) > now;
  }

  // Oregon writes its chain rule as a letter plus a comment: 0 none, A carry, B and C chains required.
  function oregon(r) {
    var k = String(r["driving-restriction"] || ""), c = cleanTxt(r.comments), say = c.split(/\.\s*/).filter(function (x) { return /chain|traction/i.test(x); }).join(". ");
    return Object.assign({}, r, { "restriction-one": k === "0" ? "No restrictions" : say || (/^[BCD]$/.test(k) ? "Chains required" : k === "A" ? "Carry chains or traction tires" : ""), "restriction-two": "", "date-updated": r["entry-time"] });
  }
  // one pass or road report, in board words
  function report(r, g) {
    if (P.condState === "OR") r = oregon(r);
    var two = [r["restriction-one"], r["restriction-two"]].map(function (x) { return cleanTxt(x); }).filter(function (x) { return x && !none.test(x); });
    var all = two.join(" ") + " " + cleanTxt(r["road-surface-condition"]), out = { name: g.name, mm: g.mm, mp: g.mp, at: toSec(r["date-updated"]), temp: r["air-temperature"], sky: cleanTxt(r["weather-condition"]).replace(/\.$/, ""), elev: r.elevation };
    var surf = cleanTxt(r["road-report"] || r["road-surface-condition"]).replace(/\.$/, "");
    out.rule = two.filter(function (x, i) { return two.indexOf(x) === i; }).join(" ");
    if (/closed for the (?:season|winter)/i.test(all)) { out.pill = "Closed for winter"; out.c = ""; out.winter = true; }
    else if (isFullClose(all) || two.some(function (x) { return /\bclosed\b/i.test(x); })) { out.pill = "Closed"; out.c = "r"; out.closed = true; }
    else if (two.some(function (x) { return /chains?\b[^.]*\brequired/i.test(x); })) { out.pill = "Chains required"; out.c = "a"; out.chains = true; }
    else if (two.some(function (x) { return /traction[^.]*required/i.test(x); })) { out.pill = "Traction tires required"; out.c = "a"; out.chains = true; }
    else if (two.some(function (x) { return /traction[^.]*advised/i.test(x); })) { out.pill = "Traction tires advised"; out.c = "a"; out.chains = true; }
    else if (two.some(function (x) { return /^carry chains or traction/i.test(x); })) { out.pill = "Carry chains or traction tires"; out.c = "a"; out.chains = true; }
    else if (two.length) { out.pill = "Restrictions posted"; out.c = "a"; out.chains = true; }
    else out.pill = cleanTxt(r["restriction-one"]) ? "None posted" : "Not posted by " + P.dot;
    out.surf = surf && surf.length <= 50 ? surf.replace(/^roadway is /i, "").replace(/^(\w+)\/(\w+)$/, function (x, a, b) { return a + " and " + b.toLowerCase(); }).replace(/^./, function (c) { return c.toUpperCase(); }) : surf ? "See " + P.dot + " report" : "Not posted by " + P.dot;
    if (out.winter) out.surf = "Closed for winter"; else if (out.closed) out.surf = "Closed";
    out.age = out.at ? (Date.now() / 1000 - out.at) / 3600 : 999;
    out.old = out.age > OLD_H && !out.closed && !out.winter;
    if (out.age > OLD_H || out.winter) { out.temp = null; out.sky = ""; }
    // past the limit the reading is dropped and the board gives its date. A chain rule keeps its amber, so it never turns quiet.
    if (out.old) { out.was = out.pill; out.last = out.chains ? out.pill + " then. Follow signs." : "Not posted by " + P.dot + " since then"; out.surf = out.pill = out.at ? "Last report " + when(out.at) : "No date on report"; }
    out.wet = !out.old && /snow|ice|icy|slush|frost|pack/i.test(surf);
    return out;
  }
  var bad = function (r) { return r.closed ? 4 : /required/i.test(r.pill) ? 3 : r.chains ? 2 : r.wet ? 1 : 0; };
  var find = function (list, g) {
    var got = [].concat(g.feed || []).map(function (f) { var r = list.filter(function (x) { return x["location-name"] && x["location-name"].trim().replace(/\s+/g, " ") === f; })[0]; return r && report(r, g); }).filter(Boolean);
    return got.sort(function (a, b) { return a.old - b.old || bad(b) - bad(a); })[0] || null;
  };
  var mm = function (a) { var lo = Math.round(a.lo), hi = Math.round(a.hi); return "MM " + lo + (hi > lo ? " to " + hi : ""); };
  function label(a) { return a.stop ? ["Closed", "r"] : a.past ? ["Closed for winter", ""] : a.future ? ["Scheduled", ""] : a.type === "Crash" ? ["Crash", "r"] : offHours(words(a)) ? ["Off hours now", ""] : [delay(words(a)) || a.type, "a"]; }
  var late = function (a) { return offHours(words(a)) ? "Outside posted hours" : delay(words(a)) || "Delay not posted by " + P.dot; };
  function badge(d) { var m = /^([NSEW]B)/.exec(d || ""); return d === "both directions" ? '<span class="dir">BOTH WAYS</span>' : m ? '<span class="dir">' + m[1] + "</span>" : ""; }
  // the report's own words, without the winter-closure or roadwork label repeated
  function away(m) { var d = Math.round(Math.abs(m - P.mile)); return d < 1 ? "This board" : d + " mile" + (d > 1 ? "s" : "") + " " + (m < P.mile ? P.dec : P.inc).name.toLowerCase(); }
  var words = function (a) { return a.details.join(" ").replace(/ \u2026 \u2026 /g, " "); }, tell = function (a) { return words(a).replace(/^(?:No to minimum delay|Estimated delay[^.]*)\.?\s*/i, ""); };
  function banner(id, t, s, c) { var e = $(id); e.className = "bl " + (c || "") + (t.length > 25 ? " xlong" : t.length > 21 ? " long" : ""); e.innerHTML = "<b>" + esc(t.toUpperCase()) + "</b><span>" + esc(s) + "</span>"; }

  function view(d) {
    var main = find(d.cond, G.main), near = G.near.map(function (g) { return find(d.cond, g); }).filter(Boolean), A = d.alerts.slice().sort(function (x, y) { return rankOf(x) - rankOf(y) || Math.abs(x.mp - P.mile) - Math.abs(y.mp - P.mile); });
    A.forEach(function (a) { if (!a.stop && !a.past && !a.future && later(words(a))) a.future = true; if (a.type === "Vehicle" && /disabled vehicle/i.test(words(a))) a.type = "Disabled vehicle"; });
    var stop = A.filter(function (a) { return a.stop; })[0], past = A.filter(function (a) { return a.past; })[0];
    // a closure on the pass itself: its road surface reading is no use to anyone, so it goes
    if (main && !main.closed && !main.winter && A.some(function (a) { return a.stop && a.lo <= main.mp[1] + 3 && a.hi >= main.mp[0] - 3; })) { main.surf = "Closure posted"; main.wet = false; }
    if (stop) banner("b1", "Closed", P.route + ", " + mm(stop) + (stop.dir ? ", " + stop.dir : ""), "r");
    else if (main && main.closed) banner("b1", "Closed", P.route + " " + main.name + ", reported " + when(main.at), "r");
    else if (past) banner("b1", "Closed for winter", P.route + " past " + P.pastTurn.place + ", " + mm(past));
    else banner("b1", "No closures reported", P.dot + " feed, " + P.route + " within " + NEAR_MI + " miles");
    var hit = A.filter(function (a) { return !a.future && !a.stop && a.type === "Crash"; })[0];
    if (G.nosurf) { if (hit) banner("b2", "Crash reported", P.route + ", " + mm(hit) + (hit.dir ? ", " + hit.dir : ""), "r"); else banner("b2", "No crashes reported", P.dot + " feed, " + P.route + " within " + NEAR_MI + " miles"); }
    else if (main && main.old) banner("b2", main.chains ? "Chains: last report " + when(main.at) : "Chains: not posted by " + P.dot, main.chains ? main.last : main.name + (main.at ? ", last posted " + when(main.at) : ""), main.chains ? "a" : "");
    else if (main && main.chains) banner("b2", main.pill, P.route + " " + main.name + ", reported " + when(main.at), "a");
    else if (main) banner("b2", main.winter ? "Closed for winter" : /^Not posted/.test(main.pill) ? "Chains: not posted by " + P.dot : "Chains: none posted", P.route + " " + main.name + ", reported " + when(main.at));
    else banner("b2", "Chain rules unavailable", "No " + P.dot + " pass report right now", "a");

    // the third banner, v7 only: the longest delay on the road, or that none is posted
    if ($("b3")) {
      var live = A.filter(function (a) { return !a.future && !a.past && !a.stop && Math.abs(a.mp - P.mile) <= 30; }), long = function (a) { var d = delay(words(a)), n = (d.match(/\d+/g) || []).pop(); return offHours(words(a)) ? -2 : !d ? 0 : /hr$/.test(d) ? n * 60 : n ? +n : -1; };
      var slow = live.slice().sort(function (x, y) { return long(y) - long(x); })[0], n3 = slow ? long(slow) : -3, at3 = slow && slow.type + ", " + mm(slow) + (slow.dir ? ", " + slow.dir : "");
      if (n3 > 0) banner("b3", delay(words(slow)), at3, "a");
      else if (n3 === 0) banner("b3", "Delay time not posted", at3, "a");
      else banner("b3", n3 === -1 ? "Little or no delay" : "No delays reported", n3 === -3 ? P.dot + " feed, " + P.route + " within 30 miles" : n3 === -2 ? slow.type + ", " + mm(slow) + ", is off hours" : at3);
    }

    // screen 1: what is posted, in mile marker order, with the towns between
    var rows = A.filter(function (a) { return !a.future && (a.stop || a.past || Math.abs(a.mp - P.mile) <= 30); }).slice(0, 3).map(function (a) { var l = label(a); return { at: a.lo, hi: a.hi, mm: mm(a), name: a.past ? P.pastTurn.pass : a.type + (nearTown(a.mp) && a.type !== "Disabled vehicle" ? " near " + nearTown(a.mp) : ""), dir: a.past ? "" : a.dir, sub: (a.past ? "Road, chains and weather" : late(a)) + (a.upd ? ", updated " + a.upd : ""), l: l }; });
    if (main) rows.push({ at: main.mp[0], hi: main.mp[1], mm: main.mm, name: main.name, sub: main.old ? main.last : "Road surface, reported " + when(main.at), l: [main.closed ? "Closed" : main.surf, main.closed ? "r" : main.wet ? "a" : ""] });
    var towns = P.towns.filter(function (t) { return Math.abs(t.mp - P.mile) <= 30 && !rows.concat(A.map(function (a) { return { at: a.lo, hi: a.hi }; })).some(function (r) { return t.mp >= r.at - 3 && t.mp <= r.hi + 3; }); }).sort(function (x, y) { return Math.abs(x.mp - P.mile) - Math.abs(y.mp - P.mile); });
    while (rows.length < 5 && towns.length) { var t = towns.shift(), up = t.n.toUpperCase(), r = find(d.cond, { feed: [up, up + " EB", up + " WB"], name: t.n }); if (r && r.old) r = null; rows.push({ at: t.mp, hi: t.mp, mm: "MM " + t.mp, name: t.n, sub: r ? "Road surface, reported " + when(r.at) : away(t.mp).replace(" of here", "") + (G.nosurf ? "" : ". No " + P.dot + " surface report here"), l: r ? [r.surf, r.wet ? "a" : ""] : ["No alerts posted", ""] }); }
    rows.sort(function (x, y) { return x.at - y.at; });
    $("rows").innerHTML = rows.map(function (r) { return '<div class="tr"><div class="mm' + (r.mm.length > 11 ? " sm" : "") + '">' + esc(r.mm) + '</div><div class="nm"><b>' + esc(r.name) + badge(r.dir) + "</b><i>" + esc(r.sub) + "</i></div>" + pill(r.l[0], r.l[1]) + "</div>"; }).join("");
    var air = main && main.temp != null ? { t: main.temp, s: main.sky, by: "reported " + when(main.at) } : wx ? { t: wx.temp, s: wx.sky, by: "forecast" } : null;
    $("stT").innerHTML = air ? "<div><h2>" + esc(G.main.name) + "</h2><p>" + esc([air.s, air.by].filter(Boolean).join(", ")) + "</p></div><b>" + Math.round(air.t) + "<small>\u00b0F</small></b>" : "<div><h2>" + esc(G.main.name) + "</h2><p>No temperature right now</p></div>";

    // screen 2
    var inc = A.slice(0, 4).map(function (a) { var l = label(a); return '<div class="tr"><div class="nm w"><b>' + esc(a.past ? P.route + " " + P.pastTurn.pass : P.route + ", " + mm(a)) + badge(a.past ? "" : a.dir) + "</b><i>" + esc([a.when, a.past || a.future || a.stop ? "" : late(a), a.past ? "" : ends(words(a)), tell(a)].filter(Boolean).join(". ")) + "</i></div>" + pill(l[0], l[1]) + "</div>"; });
    $("inc").className = inc.length < 3 ? "few" : "";
    $("inc").innerHTML = inc.join("") || '<div class="tr"><div class="nm w"><b>Nothing posted right now</b><i>' + esc(P.dot + " lists no closures, crashes or roadwork on " + P.route + " within " + NEAR_MI + " miles.") + "</i></div></div>";
    $("chain").innerHTML = (main ? [main] : []).concat(near).slice(0, 4).map(function (r) { return '<div class="tr"><div class="nm w"><b>' + esc(r.name) + "</b><i>" + esc(r.winter ? "Road, chains and weather. Posted " + when(r.at) : r.last || r.surf + ", " + when(r.at)) + "</i></div>" + pill(r.pill, r.c) + "</div>"; }).join("") || '<div class="tr"><div class="nm"><b>No pass reports right now</b></div></div>';

    // screen 3
    $("wx").innerHTML = [[main && main.temp != null ? "Air, " + G.main.name : "Air forecast", air ? Math.round(air.t) + "\u00b0F" : "Not available"], G.nosurf ? null : ["Road surface", main ? main.surf : "Not posted by " + P.dot], [main && main.sky ? "Sky" : "Sky forecast", air && air.s || "Not available"], ["Wind forecast", wind || "Not available"]].filter(Boolean).map(function (x) { return "<div><span>" + esc(x[0]) + "</span><b" + (x[1].length > 24 ? ' class="sm"' : "") + ">" + esc(x[1]) + "</b></div>"; }).join("");
    $("upd").textContent = "Board updated " + time(Date.now() / 1000);
    $("src").textContent = "Source: " + P.dot + (main ? ". Pass report " + when(main.at) : "");
  }
  function down() {
    banner("b1", "Reports unavailable", "Can't reach " + P.dot + " right now. Retrying every minute.", "a");
    banner("b2", G.nosurf ? "Crash reports unavailable" : "Chain rules unavailable", "Check posted signs", "a");
    var e = '<div class="tr"><div class="nm"><b>' + P.dot + " reports unavailable</b><i>Retrying every minute</i></div></div>";
    if ($("b3")) banner("b3", "Delays unavailable", "Retrying every minute", "a");
    $("rows").innerHTML = $("inc").innerHTML = $("chain").innerHTML = e; $("stT").innerHTML = "<div><h2>" + esc(G.main.name) + "</h2><p>No temperature right now</p></div>"; $("wx").innerHTML = "";
    $("src").textContent = "Source: " + P.dot;
  }
  // "stale" is the last good copy, sent while a new one loads. Under 30 minutes old it still counts.
  function fresh(f) { var a = Date.now() - Date.parse(f.fetched_at); return a >= -3e5 && a < 18e5; }
  function poll() {
    return Promise.all([getFeed("/conditions?state=" + P.condState, "road-weather-reports"), getFeed("/incidents?state=" + P.condState, "incident-reports")]).then(function (x) { 
      // a feed that says it is down, or sends only part of itself with nothing in it, is not a quiet road
      if (!x.every(function (f, i) { var t = f.source_status; return !t || t === "live" || t === "stale" && fresh(f) || t === "partial" && f[i ? "incident-reports" : "road-weather-reports"].length; })) throw new Error("feed down");
      last = { cond: x[0]["road-weather-reports"], alerts: alertsFrom(x[1]) }; view(last); })["catch"](function () { last = null; down(); });
  }

  // wind, from the National Weather Service hourly forecast
  var wind = "", windAt = 0, wx = null, last = null;
  function drawWind() { $("stW").innerHTML = wind ? "<div><h2>Wind</h2><p>" + esc(G.main.name) + ", National Weather Service forecast</p></div><b>" + esc(wind.replace(/ mph.*/, "")) + (wind === "Calm" ? "" : "<small> mph</small>") + "</b>" : "<div><h2>Wind</h2><p>No forecast right now</p></div>"; }
  function getWind() {
    fetch("https://api.weather.gov/points/" + G.main.at.join(",")).then(function (r) { return r.json(); }).then(function (p) { return fetch(p.properties.forecastHourly); }).then(function (r) { return r.json(); }).then(function (h) {
      var now = Date.now(), p = h.properties.periods.filter(function (x) { return Date.parse(x.endTime) > now; })[0];
      if (p && /^0 mph/.test(p.windSpeed)) { wind = "Calm"; windAt = now; }
      else if (p && /\d+ mph/.test(p.windSpeed)) { wind = p.windSpeed.replace(/ to /, "-") + (p.windDirection ? " " + p.windDirection : ""); windAt = now; }
      if (p && p.temperatureUnit === "F") wx = { temp: p.temperature, sky: p.shortForecast.charAt(0) + p.shortForecast.slice(1).toLowerCase() };
    })["catch"](function () {}).then(function () { if (Date.now() - windAt > 3 * 36e5) { wind = ""; wx = null; } drawWind(); if (last) view(last); });
  }

  // the four nearest cameras, whole pictures with the DOT's own time stamp showing
  var CAMS = P.cameras.slice().sort(function (a, b) { return Math.abs(a.mp - P.mile) - Math.abs(b.mp - P.mile); }).slice(0, 4).sort(function (a, b) { return a.mp - b.mp; });
  var far = CAMS.length > 3 ? CAMS.slice().sort(function (a, b) { return Math.abs(b.mp - P.mile) - Math.abs(a.mp - P.mile); })[0] : null; // v7 shows three big ones and hides this
  $("cams").innerHTML = CAMS.map(function (c) { return '<div class="cam' + (c === far ? " far" : "") + '"><div>Loading camera</div><p>' + esc(c.name) + "<span>" + P.route + ", MM " + c.mp + "</span></p></div>"; }).join("");
  function shoot() {
    CAMS.forEach(function (c, i) {
      var box = $("cams").children[i].firstChild, im = new Image();
      var bad = function () { if (!(Date.now() - (box.at || 0) < 3e5)) box.textContent = "No camera picture right now"; };
      im.onload = function () { if (im.naturalWidth === 540 && im.naturalHeight === 330) return bad(); box.textContent = ""; box.appendChild(im); box.at = Date.now(); };
      im.onerror = bad; im.alt = ""; im.src = P.camBase + encodeURIComponent(c.file) + "&t=" + Date.now();
    });
  }

  var n = hold || 1, lines = P.services.filter(function (s) { return s.house; }), li = 0;
  function show() { for (var i = 1; i < 4; i++) $("s" + i).className = "scr" + (i === n ? " on" : ""); $("ttl").textContent = [G.title, G.nosurf ? "Closures and crashes" : "Closures and chain rules", "Cameras and weather"][n - 1]; $("sub").textContent = [G.sub, G.title + (G.nosurf ? "" : " and " + (G.around || "nearby passes")), "Live views along " + P.route + (P.dot === "ODOT" ? ". Cameras courtesy of ODOT" : "")][n - 1]; }
  function host() { $("line").textContent = lines.length ? lines[li++ % lines.length].name : ""; }
  function fit() { var k = Math.min(innerWidth / 1920, innerHeight / 1080), t = $("tv"), h = +new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: TZ }); t.style.transform = "translate(" + (innerWidth - 1920 * k) / 2 + "px," + (innerHeight - 1080 * k) / 2 + "px) scale(" + k + ")"; t.className = look === "bright" || look !== "dark" && h >= 7 && h < 17 ? "bright" : ""; }
  document.title = "MileCheck board, " + G.title;
  $("host").textContent = "Hosted by " + (_venue || "your store");
  addEventListener("resize", fit); fit(); show(); host(); drawWind(); poll(); shoot(); getWind();
  if (!hold) setInterval(function () { n = n % 3 + 1; show(); }, 15000);
  setInterval(host, 10000); setInterval(poll, 60000); setInterval(shoot, 60000); setInterval(getWind, 18e5); setInterval(fit, 60000);
})();
