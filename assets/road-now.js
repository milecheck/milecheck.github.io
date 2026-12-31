/* road-now.js: "Closed right now" on /closures/ and the state /road-conditions/ pages (Leah, 2026-12-30).
   Her order: emergency and snow closures first, chain rules with them (a chain rule or a truck ban is a closure for a
   trucker), then the map, then winter and long-term closures. Reads the same Worker feeds as the map. It repeats what an
   agency posted and never says a road is open. A feed that fails is named as failed, never shown as a quiet one.
   Shared with scripts/bake-state-status.mjs, so the HTML and the live text are built the same way. */
(function (root) {
'use strict';
var DAY = 864e5, api = {};
var NAMES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
// States whose /conditions feed carries chain or traction rules, read along with /incidents.
api.CONDITIONS = ['WA', 'OR', 'ID', 'CO', 'UT', 'MT', 'AK'];
api.NAMES = NAMES;
// WSDOT files interstates and US routes as "SR 405". Only Washington's numbers are mapped.
var WA_I = { 5: 1, 82: 1, 90: 1, 182: 1, 205: 1, 405: 1, 705: 1 }, WA_US = { 2: 1, 12: 1, 97: 1, 101: 1, 195: 1, 197: 1, 395: 1, 730: 1 };

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function strip(s) { return String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
function clip(s, n) { if (s.length <= n) return s; var c = s.slice(0, n), sp = c.lastIndexOf(' '); return c.slice(0, sp > n * .6 ? sp : n).replace(/[\s,;:.|-]+$/, '') + '\u2026'; }
// A time only counts when the feed says which zone it is in.
function time(v) { if (v == null || v === '') return null; if (typeof v === 'number') return v < 1e12 ? v * 1000 : v; v = String(v); if (!/(z|[+-]\d\d:?\d\d)$/i.test(v)) return null; var t = Date.parse(v); return isFinite(t) ? t : null; }
api.route = function (id, st) {
  id = String(id || '').trim(); var m = id.match(/^(I|US|SR|SH|HWY|[A-Z]{1,2})[-\s]?0*(\d+[A-Z]?)$/i); if (!m) return id;
  var p = m[1].toUpperCase(), n = m[2].toUpperCase();
  if (st === 'WA' && p === 'SR') p = WA_I[n] ? 'I' : WA_US[n] ? 'US' : 'SR';
  if (p === 'HWY') p = st || 'HWY';
  return p === 'I' ? 'I-' + n : p + ' ' + n;
};
function rank(r) { return /^I-\d/.test(r) ? 0 : /^US \d/.test(r) ? 1 : /^[A-Z]{1,2} \d/.test(r) ? 2 : 3; }
function dirWord(d) { d = String(d || '').trim().toLowerCase(); var m = d.match(/^(north|south|east|west)(bound)?$/) || d.match(/^([nsew])b?$/); if (!m) return ''; return { n: 'northbound', s: 'southbound', e: 'eastbound', w: 'westbound' }[m[1][0]]; }

// ---- chain and traction rules -------------------------------------------------
var BIG = 'Trucks over 10,000 lb';
var LEVEL = {
  1: [['Trucks', 'Chains required'], ['Passenger vehicles under 6,000 lb', 'Snow tires on the drive wheels and chains on board, or chains on'], ['Towing', 'Chains required']],
  2: [['Trucks and passenger vehicles', 'Chains or traction devices required'], ['4WD or AWD with snow tires on all four wheels', 'Chains not required, but must be carried']],
  3: [['All vehicles', 'Chains or traction devices required, no exceptions']]
};
var NEED = /\bchains?\b[^.]{0,60}\b(?:required|mandatory|in effect)\b|\b(?:traction|snow) (?:law|tires?|devices?)\b[^.]{0,40}\b(?:required|mandatory|in effect)\b/i;
var SOFT = /\b(?:no chains?|not required|not in effect|no longer|lifted|recommended|suggested|may be|might be|could be|if required|when required|where required|when posted|info(?:rmation)?|chain[- ]?link|chain[- ]?up area)\b/i;
api.chainRules = function (text, level) {
  if (LEVEL[level]) return LEVEL[level];
  // Commas separate WSDOT's rules, periods separate Oregon's. "Traction tires advised" beside a chain rule is only advice.
  var need = strip(text).split(/\.(?:\s|$)|\s\|\s|\s·\s/).filter(function (s) { return NEED.test(s) && !SOFT.test(s); });
  if (!need.length) return null;
  var t = need.join('. '), all = strip(text), out = [];
  var traction = /traction tires? (?:are )?required/i.test(t);
  var chains = t.match(/chains? (?:are )?required( on (?:[^.,]|,(?=\d))*)?/i);
  var allBut = /chains? (?:are )?required on all vehicles/i.test(t);
  if (/commercial[^.]{0,40}chain law|chain law[^.]{0,40}commercial/i.test(t)) out.push(['Commercial vehicles', 'Chain law in effect']);
  if (/passenger[^.]{0,40}chain law|chain law[^.]{0,40}passenger/i.test(t)) out.push(['Passenger vehicles', 'Chain law in effect']);
  else if (/passenger[^.]{0,40}traction law|traction law[^.]{0,40}passenger/i.test(t)) out.push(['Passenger vehicles', 'Traction law in effect']);
  if (out.length) return out;
  if (allBut) {
    out.push(['All vehicles', 'Chains required']);
    if (/except[^.]*(?:all.?wheel|awd|4wd|four.?wheel)/i.test(t)) out.push(['4WD and AWD', 'See the posted exception']);
    return out;
  }
  if (chains) {
    var who = chains[1] || '', heavy = /10,?000/.test(who), tow = /\btow/i.test(who);
    if (heavy || tow) {
      out.push([heavy && tow ? BIG + ', and anyone towing' : heavy ? BIG : 'Anyone towing', 'Chains required']);
      if (traction) out.push(['Passenger vehicles', 'Traction tires required']);
      return out;
    }
    if (!who && /traction tires? allowed in place of chains on vehicles under 10,?000/i.test(all)) return [[BIG + ', and anyone towing', 'Chains required'], ['Passenger vehicles, not towing', 'Chains or traction tires required']];
    if (!who && !traction) return [['Trucks and passenger vehicles', 'Chains required']];
  }
  if (traction && !chains) return [['All vehicles', 'Traction tires required']];
  return [['Posted rule', clip(t, 170)]];
};

// ---- closed to trucks -----------------------------------------------------------
var TRUCK = '(?:all )?(?:truck traffic|semi traffic|trucks?|semi[- ]?trucks?|semis|tractor[- ]trailers?|commercial (?:vehicles?|traffic|trucks?)|(?:light,? )?(?:and )?high[- ]?profile vehicles?)';
var TRUCK_A = new RegExp('\\b(' + TRUCK + ')\\b[^.]{0,40}\\b(?:turned (?:around|away|back)|prohibited|not allowed|banned|not permitted)', 'i');
var TRUCK_B = new RegExp('\\b(?:closed to|no|not open to) (' + TRUCK + ')\\b', 'i');
var TRUCK_NO = /permanent|over-?size|over-?weight|overload|retard|\btons?\b|\bfeet\b|\bft\b|\d'|weight limit|length|width|hazmat|hazardous material|parking|left lane|engine brak|\bramp\b/i;
api.trucks = function (text) {
  text = strip(text); if (TRUCK_NO.test(text)) return null;
  var m = text.match(TRUCK_A) || text.match(TRUCK_B); if (!m) return null;
  return /profile/i.test(m[1]) ? 'high-profile vehicles' : /commercial/i.test(m[1]) ? 'commercial vehicles' : 'trucks';
};

// ---- full closures --------------------------------------------------------------
var ALL_LANES = /\ball (?:\w+ )?lanes (?:are )?(?:blocked|closed)\b/i;
var FULL = /\b(?:freeway|roadway|highway|road|route|interstate|bridge|tunnel|pass|sh-?\w+|sr[- ]?\w+|us[- ]?\w+|i-?\d+) (?:is |has been |are )?closed\b|\bclosed (?:in )?both directions\b|\b(?:full|total) closure\b|\bclosed to (?:all|thru|through) (?:traffic|vehicles)\b|\b(?:north|south|east|west)bound (?:is )?closed\b|\bhave closed the road\b|\bimpassable\b/i;
var PARTIAL = /\b(?:ramps?|on-?ramps?|off-?ramps?|connector|shoulders?|sidewalk|rest areas?|weigh stations?|welcome center|parking|frontage|bike lane|crosswalk|turn lane|scenic overlook|picnic area|dump station)\b|\b(?:\d+|one|two|three|some|various|single|alternating|left|right|center|inside|outside|slow|fast)\b[^.]{0,22}\blanes?\b|\balternating\b|\bintermittent|\blane (?:is )?closed\b|\blane closures?\b/i;
var NEVER = /\b(?:ramps?|connector|rest areas?|weigh stations?|welcome center|frontage|parking area|dump station)\b/i;
var OPEN = /\bnot closed\b|\bno longer closed\b|\bno full closure\b|\breopened\b|\u2014 cleared\b|\bopen to traffic\b/i;
var DRAW = /\bbridge up\b|\bdrawbridge\b|\bbridge opening\b/i;
var PLANNED = /\broad ?work|construction|maintenance|paving|resurfac|milling|\butility|\bpermit|special event|\bplanned|\bnightly\b|\bproject\b|culvert|widening|\breplac|\brebuild|\binstall|bridge (?:work|repair)|\bwill be (?:\w+ )?closed\b|\bparade|\bfilming|striping|inspection|demolition|improvement/i;
var OVER = /\bover (?:i|us|sr)[- ]?\d/i, BARE = /^[A-Z]{1,3}[- ]?\d+\w? closed\.?$/i;
var SEASON = /\bclosed (?:for )?(?:the )?(?:season|winter)\b|\bclosed\b[^.]{0,200}\bfor the (?:season|winter)\b|\bwinter closure|\bseasonal(?:ly)? clos|\bclosed in winter\b|\bwinter season\b/i;
var LONG = /long[- ]term closure|until further notice|for more than (?:six|\w+) months|for the next \w+ months|bridge failure|\b(?:until|through|reopen\w*|finish\w*|complet\w*)\b[^.]{0,40}\b20(?:2[7-9]|3\d)\b/i;
var CAUSES = [[/jackknif/i, 'Jackknifed truck'], [/multi-?vehicle|multiple crash|several vehicles/i, 'Crash with several vehicles'], [/crash|collision|accident|wreck|overturn|rollover/i, 'Crash'], [/avalanche/i, 'Avalanche'], [/flood|high water|standing water|water over/i, 'Flooding'], [/rock ?slide|mud ?slide|landslide|\bslide\b|rock ?fall/i, 'Slide'], [/wires? down|downed (?:pole|wire|power)|power lines?/i, 'Downed wires'], [/trees? down|downed tree/i, 'Downed trees'], [/vehicle fire/i, 'Vehicle fire'], [/wildfire|brush fire/i, 'Fire'], [/\bsnow|blizzard|\bice\b|\bicy\b|winter conditions|white ?out/i, 'Snow and ice'], [/\bwinds?\b/i, 'High wind'], [/debris/i, 'Debris on the road'], [/spill/i, 'Spill'], [/police|law enforcement/i, 'Police activity'], [/\btrees?\b/i, 'Downed trees'], [/storm/i, 'Storm damage'], [/pothole|sink ?hole|road damage|wash(?:ed)? ?out/i, 'Road damage'], [/emergency (?:work|closure|maintenance|repair)/i, 'Emergency work'], [/safety closure|\bincident\b|weather/i, 'Incident'], [/closed (?:due to|because of)/i, 'Closed']];

function tidy(s, st) {
  s = strip(s).replace(/^(?:minor|major|moderate|low|high|none|medium)\s+/i, '').replace(/\s*(?:start|end) time: \d[\d\/]* \d+:\d\d ?[ap]m\.?/gi, '').replace(/^[A-Z]{1,2}[- ]?\d+\w? \u2014 (?:\w+ \u2014 )?/, '').replace(/^- |\*\*/g, '').replace(/public details:\s*/gi, '').replace(/\s*-? ?use other routes\.?/gi, '.').replace(/\s*last updated at [^.]*\.?/gi, '').replace(/\s*\bid:? ?\d{4,}\.?/gi, '').replace(/\s*\|\s*(?:status:.*)?$/i, '').replace(/\/\/.*$/, '').replace(/\s+\./g, '.').replace(/\.{2,}(?!\.)/g, '.').replace(/\s+/g, ' ').trim();
  s = s.replace(/[A-Z][A-Z .,'\/-]{24,}/g, function (x) { return x.charAt(0) + x.slice(1).toLowerCase().replace(/\bcaltrans\b/g, 'Caltrans').replace(/\bchp\b/g, 'CHP').replace(/([.!?] )([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); }); });
  s = s.replace(/\bchp\b/gi, 'CHP');
  if (st === 'CA') s = s.replace(/\s*(?:conventional hwy|mainline)?\s*roadway is closed\.?$/i, '. Road closed.').replace(/^\. /, '');
  return s.replace(/(all lanes (?:blocked|closed))\.? (.*?)\1\.?$/i, '$1. $2').trim();
}
function title(s) { return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s\/.(-])([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); }).replace(/\bSmt\b/g, 'Summit').replace(/\bMt\b/g, 'Mt.') : s; }
// Short feed text ("Flooding. Roadway is closed.") says what, not where. Add the feed's own place name.
function near(t, place, route, st) {
  if (!place || place.length > 45 || t.length > 70 || t.toLowerCase().indexOf(place.toLowerCase().split(',')[0]) >= 0 || place === route) return t;
  place = title(place).replace(/\.$/, ''); if (st === 'CA') place = place.replace(/^([^,]+), ([A-Z][A-Za-z ]+)$/, '$1, $2 County');
  return t.replace(/[.\s]*$/, '') + '. ' + (/^(?:just|at|near|between|\d)/i.test(place) ? place : 'Near ' + place) + '.';
}
function cause(t) { for (var i = 0; i < CAUSES.length; i++) if (CAUSES[i][0].test(t)) return CAUSES[i][1]; return ''; }
// Text about another road ("US-50 CLOSED" on a sign standing on I-80) is not a closure of this one.
function otherRoad(text, route) {
  var m = text.match(/\b(?:hwy|us|sr|i|highway|route)[- ]?(\d+)\b(?=[^.]{0,12}\bclosed\b)/i), n = (route.match(/\d+/) || [])[0];
  return !!(m && n && m[1] !== n);
}
// One report in, one entry out, or null when it does not belong on the page.
api.read = function (r, st, now) {
  var loc = r.location || {}, sl = loc['start-location'] || {}, el = loc['end-location'] || {};
  var head = strip(r.headline), desc = strip(r.description), text = [head, strip(r['impact-desc']), desc].filter(Boolean).join('. ');
  var t0 = time(r['start-time']), t1 = time(r['end-time']); if ((t0 && t0 > now) || (t1 && t1 < now)) return null;
  var route = api.route(loc['route-id'], st), type = String(r['event-type-id'] || '').toUpperCase();
  var imp = strip(r['impact-desc']), body = desc && desc.length >= head.length ? desc : head || desc; if (!body) body = imp;
  if (body === desc && /^[^|]{0,30}$/.test(desc) && head.length > desc.length) body = head;
  var e = { st: st, route: route, dir: dirWord(loc.direction), at: t0, mp: +sl['start-mile-marker'] > 0 && st !== 'CA' ? +sl['start-mile-marker'] : 0, mp2: +el['end-mile-marker'] > 0 && st !== 'CA' ? +el['end-mile-marker'] : 0, county: sl['start-county'] || '', text: tidy(body, st), sign: type === 'OT' };
  e.text = near(e.text, strip(loc['location-name']), route, st);
  if (e.mp && e.text.length < 40 && !/near|mile/i.test(e.text)) e.text = e.text.replace(/\.$/, '') + '. Near mile marker ' + Math.round(e.mp) + '.';
  var rules = api.chainRules(text, r['chain-level']);
  if (st === 'CA' && !r['chain-level']) rules = null; // Caltrans posts the levels themselves. Its signs repeat them.
  if (rules) { e.kind = 'chains'; e.rules = rules; e.level = r['chain-level'] || 0; return e; }
  if (OPEN.test(text) || /-chp-/.test(r.id || '')) return null;
  var tr = api.trucks(text); if (tr && !PLANNED.test(text) && type !== 'RW') { e.kind = 'trucks'; e.who = tr; return e; }
  if (DRAW.test(text) || NEVER.test(text)) return null;
  if (SEASON.test(text)) {
    e.kind = 'winter'; var u = head.match(/^Usually closed in winter: (.+)$/i);
    if (u) { e.name = u[1]; e.text = 'Usually closed in winter. This is the normal season, not a live report.'; }
    return e;
  }
  var all = ALL_LANES.test(text);
  if (!all && (PARTIAL.test(text) || !(type === 'CL' || FULL.test(text)))) return null;
  if (otherRoad(text, route) || OVER.test(text) || BARE.test(e.text)) return null;
  e.cause = cause(text);
  var planned = type === 'RW' || (PLANNED.test(text) && (!e.cause || e.cause === 'Closed'));
  if ((t0 && now - t0 > 14 * DAY) || (t1 && t1 - now > 21 * DAY) || (LONG.test(text) && !e.cause)) { if (/\d ?[ap]\.?m\.? ?(?:-|\u2013|to) ?\d/i.test(text)) return null; e.kind = 'long'; return e; }
  if (planned) return null;
  // No stated cause (Chicago's reversible lanes, the CHP's bare "closure of a road"): it stays on the map, not in this list.
  if (!e.cause) return null;
  e.kind = 'closed'; return e;
};
function fromCondition(r, st) {
  var name = strip(r['location-name']), loc = r.location || {}, id = r['route-id'] || loc['route-id'] || '', m = name.match(/^(.*?)\s*\b((?:I|US|SR)[- ]?\d+)$/);
  if (m && !id) { id = m[2]; name = m[1]; }
  var a = strip(r['restriction-one']), b = strip(r['restriction-two']), rules = a ? api.chainRules(a) : null;
  if (!rules && b) rules = api.chainRules(b);
  if (!rules && !a && !b) rules = api.chainRules(strip(r.comments)) || api.chainRules(strip(r['road-surface-condition']));
  if (!rules) return null;
  var A = strip(r['restriction-one-direction']), B = strip(r['restriction-two-direction']);
  if (a && b && a !== b) rules = [[A || 'One direction', a.replace(/\.$/, '')], [B || 'The other direction', b.replace(/\.$/, '')]];
  return { kind: 'chains', st: st, route: api.route(id, st), dir: '', at: null, mp: 0, mp2: 0, county: '', name: name.length < 40 ? title(name) : '', rules: rules, level: 0, text: '' };
}
function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
// Many signs post the same rule on one road, and many feeds list each direction. One card per road and rule.
function merge(items) {
  var by = {}, out = [];
  items.forEach(function (e) {
    var lo = Math.min(e.mp, e.mp2 || e.mp), hi = Math.max(e.mp, e.mp2 || e.mp);
    var k = [e.kind, e.st, e.route, e.kind === 'chains' ? JSON.stringify(e.rules) : e.kind === 'trucks' ? e.who : e.kind === 'winter' ? (e.name || e.route) : e.kind === 'long' ? Math.round(lo) + '-' + Math.round(hi) : (e.cause || '') + (e.mp ? Math.round(lo / 3) + '-' + Math.round(hi / 3) : e.text.replace(/\b(?:north|south|east|west)bound\b/gi, '').slice(0, 60))].join('|');
    var g = by[k];
    if (!g) { g = by[k] = e; e.dirs = [e.dir]; e.names = [e.name]; e.counties = [e.county]; out.push(e); return; }
    g.dirs.push(e.dir); g.names.push(e.name); g.counties.push(e.county); if (e.at && (!g.at || e.at < g.at)) g.at = e.at;
  });
  out.forEach(function (e) { var d = uniq(e.dirs); e.dir = e.dirs.indexOf('') >= 0 || d.length !== 1 ? '' : d[0]; e.names = uniq(e.names); e.counties = uniq(e.counties).filter(function (c) { return /^[A-Z][a-z]/.test(c); }); });
  return sort(out);
}
function sort(out) {
  var order = { closed: 0, trucks: 1, chains: 2, winter: 3, long: 4 };
  return out.sort(function (a, b) {
    return rank(a.route) - rank(b.route) || order[a.kind] - order[b.kind] || (parseInt((a.route.match(/\d+/) || [0])[0], 10) - parseInt((b.route.match(/\d+/) || [0])[0], 10));
  });
}
// The model for one state. incidents is required. conditions may be null (not read for this state).
api.state = function (st, incidents, conditions, now) {
  if (!incidents || !Array.isArray(incidents['incident-reports'])) throw new Error('unexpected payload');
  now = now || Date.now();
  var items = incidents['incident-reports'].map(function (r) { return api.read(r, st, now); });
  ((conditions && conditions['road-weather-reports']) || []).forEach(function (r) { items.push(fromCondition(r, st)); });
  items = items.filter(function (e) { return e && e.route; });
  // California: a road sign repeats a closure Caltrans already lists. Keep the listing and take the sign's reason.
  if (st === 'CA') items = items.filter(function (e) {
    if (!e.sign || e.kind !== 'closed') return true;
    var c = items.filter(function (x) { return x.kind === 'closed' && !x.sign && x.route === e.route; });
    c.forEach(function (x) { if (/^emergency work/i.test(x.text) && /snow/i.test(e.text)) { x.cause = 'Snow'; x.text = x.text.replace(/^emergency work/i, 'Unstable snow'); } });
    return !c.length;
  });
  items = merge(items);
  // A posted winter closure replaces the "usually closed" line for the same road.
  var pick = function (ks) { return items.filter(function (e) { return ks.indexOf(e.kind) >= 0; }); };
  return { now: pick(['closed', 'trucks', 'chains']), winter: pick(['winter']), long: pick(['long']).filter(function (e) { return rank(e.route) < 3; }) };
};
api.interstates = function (items) { return items.filter(function (e) { return rank(e.route) === 0; }); };

// ---- words and HTML -------------------------------------------------------------
function shield(route) {
  if (!/^I-\d/.test(route)) return '';
  var n = route.slice(2);
  return '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M24 3c5 3 11 3 15 1 7 12 7 30-15 41C2 34 2 16 9 4c4 2 10 2 15-1z" fill="#1f4e9c" stroke="#fff" stroke-width="2"/><path d="M9 4c4 2 10 2 15-1 5 3 11 3 15 1 2 3 3 6 4 10H5c1-4 2-7 4-10z" fill="#c22d33"/><text x="24" y="33" text-anchor="middle" font-family="IBM Plex Sans,Arial,sans-serif" font-weight="700" font-size="' + (n.length > 2 ? 14 : 17) + '" fill="#fff">' + esc(n) + '</text></svg>';
}
function clock(ms, now, tz) {
  if (!ms) return ''; var d = new Date(ms), o = { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }, p = { month: 'short', day: 'numeric' }; if (tz) o.timeZone = p.timeZone = tz;
  try { return now - ms < DAY ? 'Reported ' + d.toLocaleTimeString('en-US', o) : 'Since ' + d.toLocaleDateString('en-US', p); } catch (e) { return ''; }
}
api.clock = clock;
var TAG = { closed: 'Closed', chains: 'Chains' };
api.card = function (e, o) {
  var where = e.route + (e.dir ? ' ' + e.dir : '') + (o.national ? ', ' + NAMES[e.st] : e.names.length === 1 ? ', ' + e.names[0] : '');
  var tag = e.kind === 'trucks' ? 'Closed to ' + e.who : TAG[e.kind], sub = '', body = '';
  if (e.kind === 'chains') {
    body = '<dl>' + e.rules.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>';
    if (e.level) sub = 'Chain control R-' + e.level + (e.counties.length ? ' in ' + list(e.counties.slice(0, 4)) + (e.counties.length > 4 ? ' and more' : '') + (e.counties.length > 1 ? ' counties' : ' County') : '');
    else if (e.names.length > 1) sub = 'Posted at ' + list(e.names.slice(0, 4)) + (e.names.length > 4 ? ' and more' : '');
  } else {
    body = '<em>' + esc((e.cause && e.kind === 'closed' && e.text.length > 170 ? e.cause + '. ' : '') + clip(e.text, 190)) + '</em>'; sub = clock(e.at, o.now, o.tz);
  }
  var inner = shield(e.route) + '<span><i class="rn-t rn-' + e.kind + '">' + esc(tag) + '</i><b>' + esc(where) + '</b>' + body + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
  return '<li class="rn-c rn-c-' + e.kind + '">' + (o.national ? '<a href="/road-conditions/' + NAMES[e.st].toLowerCase().replace(/ /g, '-') + '/" target="_blank" rel="noopener">' + inner + '</a>' : '<div>' + inner + '</div>') + '</li>';
};
var SHOW = 6;
api.cards = function (items, o) {
  var h = '<ul class="rn-l">' + items.slice(0, SHOW).map(function (e) { return api.card(e, o); }).join('') + '</ul>';
  if (items.length > SHOW) h += '<details class="rn-more"><summary>Show the rest</summary><ul class="rn-l">' + items.slice(SHOW).map(function (e) { return api.card(e, o); }).join('') + '</ul></details>';
  return h;
};
api.rows = function (items) {
  var row = function (e) { return '<li><b>' + esc(e.name ? e.name : e.route + (e.dir ? ' ' + e.dir : '')) + '</b><span>' + esc(clip(e.text, 210)) + '</span></li>'; };
  return '<ul>' + items.slice(0, SHOW).map(row).join('') + '</ul>' + (items.length > SHOW ? '<details class="rn-more"><summary>Show the rest</summary><ul>' + items.slice(SHOW).map(row).join('') + '</ul></details>' : '');
};
api.none = function (chains, where) { return '<div class="rn-none"><b>No emergency closures' + (chains ? ' or chain requirements' : '') + ' are listed in ' + where + '.</b><span>A road can close before the feed shows it.</span></div>'; };
api.failed = function (dot, url) { return '<div class="rn-none rn-bad"><b>The ' + esc(dot) + ' feed did not load.</b><span>This is not an all-clear. Check <a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(dot) + '</a> for closures and chain rules.</span></div>'; };
// The Worker says "partial" when some of a DOT's sources answered and some did not.
api.part = function (dot) { return ' <b>Part of the ' + esc(dot) + ' feed did not load. Some reports may be missing.</b>'; };
api.stateHtml = function (m, o) { return m.now.length ? api.cards(m.now, o) : api.none(o.chains, (o.partial ? 'the part of the ' : 'the ') + esc(o.dot) + ' feed' + (o.partial ? ' that loaded' : '')); };

if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
root.MCRoadNow = api;

// ---- browser ----------------------------------------------------------------------
var W = 'https://api.milecheckapp.com', D = document;
function get(path, key) {
  var c = typeof AbortController !== 'undefined' ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 20000);
  return fetch(W + path, c ? { signal: c.signal } : undefined).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) {
    if (t) clearTimeout(t); if (!Array.isArray(d[key]) || /^(?:failed|unsupported)$/.test(d.source_status)) throw new Error('unexpected payload'); return d;
  }, function (e) { if (t) clearTimeout(t); throw e; });
}
function set(el, html) { // keep an opened "Show the rest" open across the five-minute refresh
  var was = el.querySelector('details[open]'); el.innerHTML = html; var d = el.querySelector('details'); if (was && d) d.open = true;
}
var stamp = function (ms) { try { return new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }); } catch (e) { return ''; } };

var box = D.querySelector('.rn[data-state]');
if (box) (function () {
  var st = box.getAttribute('data-state'), dot = box.getAttribute('data-dot'), url = box.getAttribute('data-url'), chains = box.hasAttribute('data-chains'), body = box.querySelector('.rn-b'), foot = box.querySelector('.rn-s'), had = false;
  var hasCond = api.CONDITIONS.indexOf(st) >= 0;
  // The page's map already reads /incidents. It hands the answer over here, so the feed is read once.
  api.feed = function (d) {
    (hasCond ? get('/conditions?state=' + st, 'road-weather-reports').then(function (c) { return [c, false]; }, function () { return [null, true]; }) : Promise.resolve([null, false])).then(function (c) {
      if (d.source_status === 'failed' || d.source_status === 'unsupported') return api.fail();
      var now = Date.now(), m = api.state(st, d, c[0], now), stale = d.source_status === 'stale', at = Date.parse((stale && d.since) || d.fetched_at || '') || now;
      var o = { dot: dot, chains: chains && !c[1], now: now, partial: d.source_status === 'partial' };
      set(body, api.stateHtml(m, o)); had = true;
      foot.innerHTML = (stale ? '<b>The ' + esc(dot) + ' feed is not answering. This is its last good read, from ' + esc(stamp(at)) + '.</b>' : 'Checked at ' + esc(stamp(at)) + '.') + (o.partial ? api.part(dot) : '') + (c[1] ? ' <b>Chain rules did not load. Check ' + esc(dot) + '.</b>' : '');
      ['winter', 'long'].forEach(function (k) { var b = D.querySelector('.rn-' + k + '-box'); if (!b) return; b.hidden = !m[k].length; if (m[k].length) set(b.querySelector('.rn-r'), api.rows(m[k])); });
      var p = D.querySelector('.rn-two'); if (p) p.hidden = !m.winter.length && !m.long.length;
    }).catch(function () { api.fail(); });
  };
  api.fail = function () { if (had) foot.innerHTML = '<b>The ' + esc(dot) + ' feed is not answering. The list above may be out of date.</b>'; else { body.innerHTML = api.failed(dot, url); foot.textContent = ''; } };
})();

var nat = D.querySelector('.rn[data-national]');
if (nat) (function () {
  var body = nat.querySelector('.rn-b'), foot = nat.querySelector('.rn-s'), skip = (nat.getAttribute('data-skip') || '').split(','), busy = false, last = 0;
  function run() {
    if (busy) return; busy = true;
    var q = Object.keys(NAMES).filter(function (s) { return skip.indexOf(s) < 0; }), all = [], bad = [], part = [], noChain = [], first = !last;
    var paint = function (done) {
      var o = { national: true, now: Date.now() };
      if (all.length) set(body, api.cards(sort(all.slice()), o));
      else if (done) body.innerHTML = bad.length > 24 ? '<div class="rn-none rn-bad"><b>The state feeds did not load.</b><span>This is not an all-clear. Pick a state below or check its DOT.</span></div>' : api.none(true, 'the state DOT feeds we could read');
      if (done) { last = Date.now(); foot.innerHTML = 'Checked at ' + esc(stamp(last)) + '. Closures and rules a state leaves out of its feed are not shown.' + (bad.length ? ' <b>Did not load: ' + (bad.length > 12 ? 'most states' : esc(list(bad.map(function (s) { return NAMES[s]; })))) + '.</b>' : '') + (part.length ? ' <b>Loaded only in part: ' + esc(list(part.map(function (s) { return NAMES[s]; }))) + '.</b>' : '') + (noChain.length ? ' <b>Chain rules did not load: ' + esc(list(noChain.map(function (s) { return NAMES[s]; }))) + '.</b>' : ''); }
    };
    var one = function () {
      var s = q.shift(); if (!s) return Promise.resolve();
      return Promise.all([get('/incidents?state=' + s, 'incident-reports'), api.CONDITIONS.indexOf(s) >= 0 ? get('/conditions?state=' + s, 'road-weather-reports').catch(function () { noChain.push(s); return null; }) : null]).then(function (a) {
        if (a[0].source_status === 'partial') part.push(s);
        api.interstates(api.state(s, a[0], a[1]).now).forEach(function (e) { all.push(e); }); if (first && all.length) paint(false);
      }, function () { bad.push(s); }).then(one);
    };
    Promise.all([one(), one(), one(), one(), one(), one()]).then(function () { paint(true); busy = false; }, function () { busy = false; });
  }
  if (D.readyState === 'complete') run(); else root.addEventListener('load', run);
  // All 48 feeds are about 0.8 MB, so refresh only while the page is being looked at.
  setInterval(function () { if (D.visibilityState === 'visible') run(); }, 600000);
})();
})(typeof window !== 'undefined' ? window : globalThis);
