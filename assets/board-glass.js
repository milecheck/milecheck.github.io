// board-glass.js: draws the corridor TV board in the glass look. Runs after the board's own config and alert rules, which
// scripts/glass-boards.mjs copies from the matching board in /boards/, so both boards read a closure the same way.
// ?venue= store name   ?house=a|b store lines   ?mp= mile marker   ?look=dark|bright   ?screen=1|2|3 holds one screen
(function () {
  var G = P.glass, esc = escapeText, $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search), hold = +q.get("screen") || 0, look = q.get("look");
  var time = function (s) { return new Date(s * 1000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ }); };
  // today: the time. Older: the date, so an old report never looks new.
  var when = function (s) { return !s ? "" : fmtDay(s) === fmtDay(Date.now() / 1000) ? time(s) : fmtDay(s); };
  var pill = function (t, c) { return '<span class="blk ' + (c || "") + (t.length > 36 ? " sm" : "") + '">' + esc(t) + "</span>"; };
  var none = /^\s*(?:no restrictions?|none)\.?\s*$/i;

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
    if (/closed for the (?:season|winter)/i.test(all)) { out.pill = "Winter closure"; out.c = ""; out.winter = true; }
    else if (isFullClose(all) || two.some(function (x) { return /\bclosed\b/i.test(x); })) { out.pill = "Closed"; out.c = "r"; out.closed = true; }
    else if (two.some(function (x) { return /chains?\b[^.]*\brequired/i.test(x); })) { out.pill = "Chains required"; out.c = "a"; out.chains = true; }
    else if (two.some(function (x) { return /traction[^.]*required/i.test(x); })) { out.pill = "Traction tires required"; out.c = "a"; out.chains = true; }
    else if (two.some(function (x) { return /traction[^.]*advised/i.test(x); })) { out.pill = "Traction tires advised"; out.c = "a"; out.chains = true; }
    else if (two.some(function (x) { return /^carry chains or traction/i.test(x); })) { out.pill = "Carry chains or traction tires"; out.c = "a"; out.chains = true; }
    else if (two.length) { out.pill = "Restrictions posted"; out.c = "a"; out.chains = true; }
    else out.pill = cleanTxt(r["restriction-one"]) ? "None posted" : "Not reported";
    out.surf = surf && surf.length <= 50 ? surf.replace(/^roadway is /i, "").replace(/^./, function (c) { return c.toUpperCase(); }) : surf ? "See " + P.dot + " report" : "Not reported";
    out.age = out.at ? (Date.now() / 1000 - out.at) / 3600 : 999;
    out.old = out.age > 24 && !out.closed && !out.winter;
    if (out.age > 12) { out.temp = null; out.sky = ""; }
    if (out.old) { out.last = "Last report " + when(out.at) + ": " + (out.chains ? out.pill : out.surf).toLowerCase(); out.surf = "No recent report"; if (!out.chains) out.pill = "No recent report"; }
    out.wet = !out.old && /snow|ice|icy|slush|frost|pack/i.test(surf);
    return out;
  }
  var bad = function (r) { return r.closed ? 4 : /required/i.test(r.pill) ? 3 : r.chains ? 2 : r.wet ? 1 : 0; };
  var find = function (list, g) {
    var got = [].concat(g.feed || []).map(function (f) { var r = list.filter(function (x) { return x["location-name"] && x["location-name"].trim().replace(/\s+/g, " ") === f; })[0]; return r && report(r, g); }).filter(Boolean);
    return got.sort(function (a, b) { return a.old - b.old || bad(b) - bad(a); })[0] || null;
  };
  var mm = function (a) { var lo = Math.round(a.lo), hi = Math.round(a.hi); return "MM " + lo + (hi > lo ? " to " + hi : ""); };
  function label(a) { return a.stop ? ["Closed", "r"] : a.past ? ["Winter closure", ""] : a.future ? ["Scheduled", ""] : a.type === "Crash" ? ["Crash", "r"] : [a.type, "a"]; }
  function badge(d) { var m = /^([NSEW]B)/.exec(d || ""); return d === "both directions" ? '<span class="dir">BOTH WAYS</span>' : m ? '<span class="dir">' + m[1] + "</span>" : ""; }
  // the report's own words, without the winter-closure or roadwork label repeated
  function away(m) { var d = Math.round(Math.abs(m - P.mile)); return d < 1 ? "This board is here" : d + " mile" + (d > 1 ? "s" : "") + " " + (m < P.mile ? P.dec : P.inc).name.toLowerCase(); }
  var words = function (a) { return a.details.join(" ").replace(/ \u2026 \u2026 /g, " "); };
  function banner(id, t, s, c) { var e = $(id); e.className = "bl " + (c || "") + (t.length > 27 ? " xlong" : t.length > 21 ? " long" : ""); e.innerHTML = "<b>" + esc(t.toUpperCase()) + "</b><span>" + esc(s) + "</span>"; }

  function view(d) {
    var main = find(d.cond, G.main), near = G.near.map(function (g) { return find(d.cond, g); }).filter(Boolean), A = d.alerts.slice().sort(function (x, y) { return rankOf(x) - rankOf(y) || Math.abs(x.mp - P.mile) - Math.abs(y.mp - P.mile); });
    var stop = A.filter(function (a) { return a.stop; })[0], past = A.filter(function (a) { return a.past; })[0];
    if (stop) banner("b1", "Closed", P.route + ", " + mm(stop) + (stop.dir ? ", " + stop.dir : ""), "r");
    else if (main && main.closed) banner("b1", "Closed", P.route + " " + main.name + ", reported " + when(main.at), "r");
    else if (past) banner("b1", "Closed for winter", P.route + " past " + P.pastTurn.place + ", " + mm(past));
    else banner("b1", "No closures reported", P.dot + " feed, " + P.route + " within " + NEAR_MI + " miles");
    var hit = A.filter(function (a) { return !a.future && !a.stop && a.type === "Crash"; })[0];
    if (G.nosurf) { if (hit) banner("b2", "Crash reported", P.route + ", " + mm(hit) + (hit.dir ? ", " + hit.dir : ""), "r"); else banner("b2", "No crashes reported", P.dot + " feed, " + P.route + " within " + NEAR_MI + " miles"); }
    else if (main && main.old && !main.chains) banner("b2", "No recent chain report", P.route + " " + main.name + ", last report " + when(main.at));
    else if (main && main.chains) banner("b2", main.pill, P.route + " " + main.name + ", reported " + when(main.at), "a");
    else if (main) banner("b2", main.winter ? "Closed for winter" : main.pill === "Not reported" ? "Chain rules not reported" : "No chain rules posted", P.route + " " + main.name + ", reported " + when(main.at));
    else banner("b2", "Chain rules unavailable", "No " + P.dot + " pass report right now", "a");

    // screen 1: what is posted, in mile marker order, with the towns between
    var rows = A.filter(function (a) { return !a.future && (a.stop || a.past || Math.abs(a.mp - P.mile) <= 30); }).slice(0, 3).map(function (a) { var l = label(a); return { at: a.lo, hi: a.hi, mm: mm(a), name: a.past ? P.pastTurn.pass : a.type + (nearTown(a.mp) ? " near " + nearTown(a.mp) : ""), dir: a.past ? "" : a.dir, sub: P.dot + (a.upd ? " updated " + a.upd : " update time not given"), l: l }; });
    if (main) rows.push({ at: main.mp[0], hi: main.mp[1], mm: main.mm, name: main.name, sub: main.last || "Road surface, reported " + when(main.at), l: [main.closed ? "Closed" : main.surf, main.closed ? "r" : main.wet ? "a" : ""] });
    var towns = P.towns.filter(function (t) { return Math.abs(t.mp - P.mile) <= 30 && !rows.some(function (r) { return t.mp >= r.at - 3 && t.mp <= r.hi + 3; }); }).sort(function (x, y) { return Math.abs(x.mp - P.mile) - Math.abs(y.mp - P.mile); });
    while (rows.length < 5 && towns.length) { var t = towns.shift(); rows.push({ at: t.mp, hi: t.mp, mm: "MM " + t.mp, name: t.n, sub: away(t.mp), l: ["No report", ""] }); }
    rows.sort(function (x, y) { return x.at - y.at; });
    $("rows").innerHTML = rows.map(function (r) { return '<div class="tr"><div class="mm' + (r.mm.length > 11 ? " sm" : "") + '">' + esc(r.mm) + '</div><div class="nm"><b>' + esc(r.name) + badge(r.dir) + "</b><i>" + esc(r.sub) + "</i></div>" + pill(r.l[0], r.l[1]) + "</div>"; }).join("");
    var air = main && main.temp != null ? { t: main.temp, s: main.sky, by: "reported " + when(main.at) } : wx ? { t: wx.temp, s: wx.sky, by: "forecast" } : null;
    $("stT").innerHTML = air ? "<div><h2>" + esc(G.main.name) + "</h2><p>" + esc([air.s, air.by].filter(Boolean).join(", ")) + "</p></div><b>" + Math.round(air.t) + "<small>\u00b0F</small></b>" : "<div><h2>" + esc(G.main.name) + "</h2><p>No temperature right now</p></div>";

    // screen 2
    var inc = A.slice(0, 4).map(function (a) { var l = label(a); return '<div class="tr"><div class="nm w"><b>' + esc(a.past ? P.route + " " + P.pastTurn.pass : P.route + ", " + mm(a)) + badge(a.past ? "" : a.dir) + "</b><i>" + esc([a.when, words(a)].filter(Boolean).join(". ")) + "</i></div>" + pill(l[0], l[1]) + "</div>"; });
    $("inc").className = inc.length < 3 ? "few" : "";
    $("inc").innerHTML = inc.join("") || '<div class="tr"><div class="nm w"><b>No reports</b><i>' + esc(P.dot + " lists no closures, crashes or roadwork on " + P.route + " within " + NEAR_MI + " miles.") + "</i></div></div>";
    $("chain").innerHTML = (main ? [main] : []).concat(near).slice(0, 4).map(function (r) { return '<div class="tr"><div class="nm w"><b>' + esc(r.name) + "</b><i>" + esc(r.last || r.surf + ", " + when(r.at)) + "</i></div>" + pill(r.pill, r.c) + "</div>"; }).join("") || '<div class="tr"><div class="nm"><b>No pass reports right now</b></div></div>';

    // screen 3
    $("wx").innerHTML = [[main && main.temp != null ? "Air, " + G.main.name : "Air forecast", air ? Math.round(air.t) + "\u00b0F" : "Not available"], G.nosurf ? null : ["Road surface", main ? main.surf : "Not reported"], [main && main.sky ? "Sky" : "Sky forecast", air && air.s || "Not available"], ["Wind forecast", wind || "Not available"]].filter(Boolean).map(function (x) { return "<div><span>" + esc(x[0]) + "</span><b" + (x[1].length > 24 ? ' class="sm"' : "") + ">" + esc(x[1]) + "</b></div>"; }).join("");
    $("upd").textContent = "Board updated " + time(Date.now() / 1000);
    $("src").textContent = "Source: " + P.dot + (main ? ". Pass report " + when(main.at) : "");
  }
  function down() {
    banner("b1", "Reports unavailable", "Can't reach " + P.dot + " right now. Retrying every minute.", "a");
    banner("b2", G.nosurf ? "Crash reports unavailable" : "Chain rules unavailable", "Check posted signs", "a");
    var e = '<div class="tr"><div class="nm"><b>' + P.dot + " reports unavailable</b><i>Retrying every minute</i></div></div>";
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
  function show() { for (var i = 1; i < 4; i++) $("s" + i).className = "scr" + (i === n ? " on" : ""); $("ttl").textContent = [G.title, G.nosurf ? "Closures and crashes" : "Closures and chain rules", "Cameras and weather"][n - 1]; $("sub").textContent = [G.sub, G.title + (G.nosurf ? "" : " and " + (G.around || "nearby passes")), "Live views along " + P.route][n - 1]; }
  function host() { $("line").textContent = lines.length ? lines[li++ % lines.length].name : ""; }
  function fit() { var k = Math.min(innerWidth / 1920, innerHeight / 1080), t = $("tv"), h = +new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: TZ }); t.style.transform = "translate(" + (innerWidth - 1920 * k) / 2 + "px," + (innerHeight - 1080 * k) / 2 + "px) scale(" + k + ")"; t.className = look === "bright" || look !== "dark" && h >= 7 && h < 17 ? "bright" : ""; }
  document.title = "MileCheck board, " + G.title;
  $("host").textContent = "Hosted by " + (_venue || "your store");
  addEventListener("resize", fit); fit(); show(); host(); drawWind(); poll(); shoot(); getWind();
  if (!hold) setInterval(function () { n = n % 3 + 1; show(); }, 15000);
  setInterval(host, 10000); setInterval(poll, 60000); setInterval(shoot, 60000); setInterval(getWind, 18e5); setInterval(fit, 60000);
})();
