// ski-past-turn.cjs: winter closures that start past the turn to a ski area (2026-12-31).
//
// SR 410 closes every winter from Crystal Mountain Boulevard east over Chinook Pass. The road from Enumclaw to the
// ski area is not part of it, but the ski page listed it as "SR 410 · Closed · Expect delays", which reads as the road
// to Crystal being closed. Each ski area here has the same kind of closure, checked at the state DOT, the agency that
// runs the road, or the ski area itself.
//
// A closure is left out only when the whole closed stretch is past the turn. One that starts below the turn, covers it,
// or does not say where it is stays on the page. When in doubt it stays.
//
// Shared by gen-ski-resort-pages.js (new builds) and apply-ski-past-turn.mjs (the pages already on the site).
//
// rules, one per road past the turn:
//   road   the route number (or the name for a road without one)
//   all    every part of this road is past the turn
//   mp     [low, high] mile markers past the turn. Both ends of the closure must be inside.
//   box    [south, west, north, east] past the turn. Both ends of the closure must be inside.
//   ids    a record in data/seasonal-closures.json, by its id ("seasonal-<id>" in the feed)
'use strict';

const PAST = {
  // WSDOT, Nov 2026: Chinook and Cayuse close "between Crystal Mountain Boulevard ... and Morse Creek"; SR 123 closes south to Stevens Canyon Road.
  // https://wsdot.wa.gov/about/news/2026/sr-410-chinook-pass-and-sr-123-cayuse-pass-close-season-wednesday-nov-18 (milepost 57: WSDOT's own closure report)
  'crystal-mountain': { what: 'SR 410 over Chinook Pass and SR 123 over Cayuse Pass', where: 'at Crystal Mountain Boulevard, where you turn off for the ski area', from: 'Enumclaw', rules: [{ road: '410', mp: [57, 90] }, { road: '123', all: true }] },
  // US Forest Service, Oct 2026: closed at the seasonal gate at MP 54.6, at the upper ski area parking. WSDOT's report starts at 54.5.
  // https://www.fs.usda.gov/r06/mbs/alerts/road-artist-point-closed
  'mt-baker': { what: 'SR 542 to Artist Point', where: 'past the ski area', from: 'Bellingham', rules: [{ road: '542', mp: [54.5, 60] }] },
  // Resort: "In winter, Route 108 just past the resort closes to cars." https://www.stowe.com/blog/snowshoe-in-stowe.aspx
  stowe: { what: "VT-108 through Smugglers' Notch", where: 'just past the resort', from: 'Stowe village', rules: [{ road: '108', ids: ['seasonal-vt-smugglers-notch-108'] }] },
  // Resort: Rte. 108 between Stowe and the resort is closed mid-October to mid-May; the winter way in is from Jeffersonville.
  // https://smuggs.com/resort-info/directions
  'smugglers-notch': { what: "VT-108 through Smugglers' Notch", where: 'past the resort', from: 'Jeffersonville', rules: [{ road: '108', ids: ['seasonal-vt-smugglers-notch-108'] }] },
  // MDT: Beartooth Highway closed MP 45 to 56, south of town. The ski road turns off in Red Lodge.
  // https://www.mdt.mt.gov/travinfo/seasonally-closed-roads.aspx  https://www.redlodgemountain.com/?p=2627
  'red-lodge': { what: 'US-212 over the Beartooth Highway', where: 'south of Red Lodge, past the turn to the ski area', from: 'Billings', rules: [{ road: '212', mp: [45, 56], ids: ['seasonal-mt-beartooth-us212'] }] },
  // WYDOT: closed MP 36 to 48, from the Green Rock trailhead. Its byway guide puts the ski area below that.
  // https://dot.state.wy.us/news/wy130-seasonal-closure
  'snowy-range': { what: 'WY-130 over the Snowy Range', where: 'at Green Rock, past the ski area', from: 'Centennial', rules: [{ road: '130', mp: [36, 48], ids: ['seasonal-wy-snowy-range-130'] }] },
  // Caltrans: closed "just west of the Mammoth Mountain Lodge"; SR-203 still reaches the town and the ski area.
  // https://dot.ca.gov/caltrans-near-me/district-9/district-9-news/2024_11_1-sr-203-winter-closure
  'mammoth-mountain': { what: 'CA-203 to Minaret Vista', where: 'just past the Main Lodge', from: 'US-395', rules: [{ road: '203', box: [37.63, -119.07, 37.67, -119.039] }] },
  // Caltrans: closed from the power plant, 2.8 miles past June Lake village, to the north junction with US-395. The ski area is 4 miles from the south junction.
  // https://roads.dot.ca.gov/?roadnumber=158  https://junemountain.com/plan-your-trip/getting-here
  'june-mountain': { what: 'the north end of CA-158', where: 'at the power plant, past the ski area', from: 'the south junction with US-395', rules: [{ road: '158', mp: [5.9, 16] }] },
  // Caltrans: closed "from the Mt Reba Turnoff" (CA-207, the ski area's road) over Ebbetts Pass. https://roads.dot.ca.gov/?roadnumber=4
  'bear-valley': { what: 'CA-4 over Ebbetts Pass', where: 'past the turn to the ski area', from: 'Arnold', rules: [{ road: '4', box: [38.45, -120.0155, 38.8, -119.6] }] },
  // Caltrans: closed from 6 miles east of Strawberry over Sonora Pass. https://roads.dot.ca.gov/?roadnumber=108
  'dodge-ridge': { what: 'CA-108 over Sonora Pass', where: '6 miles past Strawberry, beyond the turn to the ski area', from: 'Sonora', rules: [{ road: '108', box: [38.24, -120.001, 38.4, -119.4] }] },
  // ADOT: "The 4-mile portion of SR 273 between SR 260 and Sunrise Park remains open to provide access to the ski area."
  // https://azdot.gov/news/portions-state-routes-261-273-close-winter-tuesday-jan-2  (2026: https://azdot.gov/news/seasonal-closures-arizona-high-country-highways-begin-soon)
  'sunrise-park': { what: 'SR-273 to Big Lake, along with SR-261', where: 'past the ski area', from: 'SR-260 on SR-273', rules: [{ road: '273', box: [33.8, -109.53, 34.001, -109.3] }, { road: '261', all: true }] },
  // Alberta Parks: Highway 40 closed December 1 to June 14 from Peter Lougheed Park to Highwood House, about 25 km south of Nakiska.
  // https://www.albertaparks.ca/parks/kananaskis/kananaskis-country/advisories-and-public-safety/annual-road-closures/
  nakiska: { what: 'Highway 40 over Highwood Pass', where: 'at Peter Lougheed Provincial Park, past the turn to Nakiska', from: 'Highway 1', rules: [{ road: '40', box: [50.3, -115.2, 50.73, -114.5] }] },
  // Forest Service (Recreation.gov): "FSR 73 is closed in the winter from Anthony Lakes Ski area to Granite." https://www.recreation.gov/camping/campgrounds/234212
  'anthony-lakes': { what: 'Elkhorn Drive (FR 73) to Granite', where: 'past the ski area', from: 'North Powder', rules: [{ road: '73', ids: ['seasonal-or-elkhorn-fr73'] }] },
};

// Browser code, written into each page and run by the tests. r is one record from /incidents.
const PAST_JS = `// A closure that lies wholly past the turn to the ski area (scripts/lib/ski-past-turn.cjs). In doubt, it stays on the page.
function pastTurn(rules,r){if(!rules)return false;var L=r.location||{},s=L['start-location']||{},e=L['end-location']||{},num=function(v){return v===''||v==null||!isFinite(+v)?null:+v;};
var n=(String(L['route-id']||'').match(/\\d+/)||[''])[0],a=num(s['start-mile-marker']),b=num(e['end-mile-marker']),A=[num(s['start-lat']),num(s['start-long'])],B=[num(e['end-lat']),num(e['end-long'])];
if(!/clos/i.test([r.headline,r.description,r['impact-desc']].join(' ')))return false;
return rules.some(function(q){if(q.road!==n)return false;if(q.all||(q.ids&&q.ids.indexOf(r.id)>=0))return true;
if(q.mp)return a>0&&b>0&&Math.min(a,b)>=q.mp[0]&&Math.max(a,b)<=q.mp[1]&&Math.max(a,b)>q.mp[0];
if(!q.box)return false;var inside=function(p){return p[0]!==null&&p[1]!==null&&p[0]>=q.box[0]&&p[1]>=q.box[1]&&p[0]<=q.box[2]&&p[1]<=q.box[3];};
// One point says where a closure begins, not how far it runs. It counts only when the record calls itself seasonal.
if(A[0]===B[0]&&A[1]===B[1]&&!/season|winter/i.test(r.headline||''))return false;
return inside(A)&&inside(B);});}`;

const pastRules = (slug) => PAST[slug] ? PAST[slug].rules : null;
const pastHint = (slug) => { const p = PAST[slug]; return p ? ` Left out: the winter closure of ${p.what}. It starts ${p.where}, so the road up from ${p.from} is not part of it.` : ''; };
const pastFaq = (slug) => { const p = PAST[slug]; return p ? `The winter closure of ${p.what} is left out: it starts ${p.where}, so the road up from ${p.from} is not part of it. ` : ''; };

module.exports = { PAST, PAST_JS, pastRules, pastHint, pastFaq };
