// Generates /corridors/<slug>/index.html for major interstates from one template.
// Single source of truth for ALL corridor pages (I-5 included). Each page: live
// multi-state camera+alert map filtered to that route, a right-side detail card
// (click a marker), a smart critical-closure banner, pass/high-point POI markers,
// unique guide + FAQ, JSON-LD, app CTA.  Run: node scripts/gen-corridor-pages.js
const fs = require('fs');
const path = require('path');
const SPON = require('./lib/sponsor-slot'); // one sponsor slot above the map (2026-09-15)
// Read live, not hardcoded: the JSON-LD FAQ strips <!--cov--> markers at generation time, so a
// hardcoded number here goes stale in structured data with no way for apply-coverage-counts.mjs
// to catch it afterward (i-5's FAQ drifted to 27 vs the ledger's 42, found 2026-09-26).
const LEDGER = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'coverage-ledger.json'), 'utf8'));
const CAM_STATES = `<!--cov:cameras.us_states-->${LEDGER.feeds.cameras.us_states}<!--/cov-->`;

// States that also have a /bridges/<slug>/ page — interlink corridor pages to
// bridges (GSC 2026-08-13: /bridges/ converts at 27.4% CTR, 3x the homepage,
// but only 146 impressions site-wide — an indexing/interlink gap). Kept in
// sync manually with the bridges/ directory.
const BRIDGE_STATE_SLUGS = {
  AL:'alabama', AR:'arkansas', CA:'california', CT:'connecticut', DE:'delaware',
  FL:'florida', IL:'illinois', IN:'indiana', LA:'louisiana', ME:'maine',
  MD:'maryland', MA:'massachusetts', MI:'michigan', MN:'minnesota', MS:'mississippi',
  NJ:'new-jersey', NY:'new-york', NC:'north-carolina', OH:'ohio', OR:'oregon',
  PA:'pennsylvania', SC:'south-carolina', TX:'texas', VA:'virginia', WA:'washington',
  WI:'wisconsin',
};
const STATE_NAMES = {
  AL:'Alabama', AR:'Arkansas', CA:'California', CT:'Connecticut', DE:'Delaware',
  FL:'Florida', IL:'Illinois', IN:'Indiana', LA:'Louisiana', ME:'Maine',
  MD:'Maryland', MA:'Massachusetts', MI:'Michigan', MN:'Minnesota', MS:'Mississippi',
  NJ:'New Jersey', NY:'New York', NC:'North Carolina', OH:'Ohio', OR:'Oregon',
  PA:'Pennsylvania', SC:'South Carolina', TX:'Texas', VA:'Virginia', WA:'Washington',
  WI:'Wisconsin', UT:'Utah', NV:'Nevada', MT:'Montana', AZ:'Arizona', SD:'South Dakota',
  KS:'Kansas', MO:'Missouri', WV:'West Virginia', GA:'Georgia', NH:'New Hampshire',
};

const CORRIDORS = [
  {
    slug: 'i-5', name: 'I-5', num: 5, states: ['CA','OR','WA'],
    subtitle: 'Washington · Oregon · California', bounds: '[[32.5,-124.4],[49.0,-116.5]]',
    lengthMi: '1,381 mi',
    highPass: { slug: 'siskiyou', name: 'Siskiyou Summit', elev: '4,310 ft' },
    pois: [ {name:'Siskiyou Summit', slug:'siskiyou', lat:42.0672, lon:-122.5606},
            {name:'The Grapevine', slug:'grapevine', lat:34.7947, lon:-118.8790} ],
    hero: `See I-5 right now — live DOT traffic cameras and real-time road conditions from Blaine, WA to the Mexican border, each tagged with route and mile marker. Check Siskiyou Summit, the Grapevine, and every pass before you drive.`,
    segs: [
      ['I-5 in Washington', `From the Columbia River at Vancouver north through Kelso, Olympia, Joint Base Lewis-McChord (a chronic congestion choke point), Tacoma, Seattle, and Everett up to the Peace Arch crossing at Blaine, at the British Columbia border (see <a href="/drive-into-canada/">driving into Canada</a> and <a href="/borders/">border wait times</a>). Snow is rare at sea level, but the Seattle–Tacoma stretch is one of the most congested corridors in the country — the cameras here are mostly about traffic, not weather.`],
      ['I-5 in Oregon', `Portland, Salem, Albany, Eugene, Roseburg, Grants Pass, Medford, and Ashland — then the climb to <a href="../../passes/siskiyou/">Siskiyou Summit</a> at 4,310 feet, the highest point on the entire interstate. This is the winter wildcard: chains, spinouts, and full closures are common from November through March.`],
      ['I-5 in California', `Down from the Siskiyous past Mount Shasta and Redding, through Sacramento and the length of the Central Valley, over <a href="../../passes/grapevine/">the Grapevine (Tejon Pass, 4,144 ft)</a> into Los Angeles, and on to San Diego. The Grapevine is the other notorious closure point — snow and high wind shut it down several times each winter.`],
    ],
    faq: [
      ['Is I-5 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents as red and orange markers, straight from WSDOT, ODOT, and Caltrans; if a stretch is fully closed, a red banner appears at the top of this page. For a full US view, see the <a href="../../closures/">road closures map</a>. Winter closures on I-5 most often hit <a href="../../passes/siskiyou/">Siskiyou Summit</a> and <a href="../../passes/grapevine/">the Grapevine</a>.`],
      ['Where can I watch live I-5 traffic cameras?', `Right here — the <a href="#comap">map above</a> shows live DOT cameras along the whole corridor, each tagged with its mile marker. Want cameras beyond I-5? See <a href="../../cameras/">every highway camera in ${CAM_STATES} states</a>. For nearest-camera and mile-marker tracking while you drive, the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a> does it hands-free on CarPlay and Android Auto.`],
      ['What is the highest point on I-5?', `<a href="../../passes/siskiyou/">Siskiyou Summit</a> in southern Oregon, at 4,310 feet — the highest elevation on all 1,381 miles of Interstate 5. It's marked with a ▲ on the map above.`],
      ['Which parts of I-5 close in winter?', `Almost always <a href="../../passes/siskiyou/">Siskiyou Summit</a> in Oregon and <a href="../../passes/grapevine/">the Grapevine</a> in California — both can close for snow, ice, or high wind. Watch the storms behind them on the <a href="../../weather/">road weather map</a>.`],
    ],
  },
  {
    slug: 'i-90', name: 'I-90', num: 90, states: ['WA','ID','MT','WY','SD','MN','WI','IL','IN','OH','PA','NY','MA'],
    subtitle: 'Seattle to Boston · the longest interstate', bounds: '[[41.0,-124.5],[49.0,-70.5]]',
    lengthMi: '3,020 mi',
    highPass: { label: 'summit', slug: 'snoqualmie', name: 'Snoqualmie Pass', elev: '3,022 ft' },
    pois: [ {name:'Snoqualmie Pass', slug:'snoqualmie', lat:47.3923, lon:-121.4001} ],
    hero: `See I-90 right now — live DOT cameras and real-time conditions along America's longest interstate, from Seattle to Boston, each tagged with its mile marker. Snoqualmie Pass, the northern plains, and the Great Lakes snow belt, all on one map.`,
    segs: [
      ['The longest interstate', `At about 3,020 miles, I-90 is the longest interstate highway in the United States — a continuous route across the northern tier from Seattle to Boston. It climbs the Cascades at <a href="../../passes/snoqualmie/">Snoqualmie Pass</a>, crosses Montana and the Dakotas, threads the Great Lakes states, and runs the width of New York.`],
      ['Where the weather bites', `Three trouble zones dominate I-90 in winter: <a href="../../passes/snoqualmie/">Snoqualmie Pass</a> in Washington, where avalanche control and heavy snow close the highway several times a season; the open northern plains of Montana and South Dakota, where ground blizzards and wind drop visibility to nothing; and the Great Lakes snow belt from Wisconsin through Ohio and western New York, where lake-effect bands can bury a stretch in hours.`],
    ],
    faq: [
      ['Is I-90 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-90, straight from each state DOT; a red banner appears at the top of this page if a stretch is fully closed. For a full US view, see the <a href="../../closures/">road closures map</a>. The most common winter closures are at <a href="../../passes/snoqualmie/">Snoqualmie Pass</a> and across the northern plains.`],
      ['How long is I-90?', `About 3,020 miles from Seattle to Boston — the longest interstate highway in the country.`],
      ['What mountain passes does I-90 cross?', `The big one is <a href="../../passes/snoqualmie/">Snoqualmie Pass</a> in the Washington Cascades (marked ▲ on the map). See all Western <a href="../../passes/">mountain pass conditions</a> for the ones on your route.`],
      ['Where does I-90 get the most snow?', `Snoqualmie Pass, the northern plains of Montana and South Dakota, and the Great Lakes snow belt. Track your mile marker through any of it with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-95', name: 'I-95', num: 95, states: ['FL','GA','SC','NC','VA','MD','DE','PA','NJ','NY','CT','RI','MA','NH','ME'],
    subtitle: 'Miami to Maine · the East Coast spine', bounds: '[[25.0,-82.5],[47.5,-66.5]]',
    lengthMi: '1,908 mi',
    highPass: null,
    pois: [],
    hero: `See I-95 right now — live DOT cameras and real-time conditions along the East Coast's main artery, from Miami to the Maine border, each tagged with its mile marker. The busiest interstate in the country, on one map.`,
    segs: [
      ['The busiest interstate', `I-95 runs about 1,908 miles up the entire East Coast and carries more traffic than any other interstate. It links nearly every major city on the seaboard — Miami, Jacksonville, Savannah, the Carolinas, Washington, Baltimore, Philadelphia, New York, Boston, and on into New England.`],
      ['Where it slows down', `Congestion is the everyday story on I-95 — the DC–Baltimore–Philadelphia–New York–Boston stretch is chronically jammed, and a single incident ripples for miles. Weather adds to it: Northeast snow and ice from Pennsylvania to Maine in winter, and Atlantic hurricanes and tropical flooding across the Southeast in late summer, when evacuations can turn the whole corridor northbound.`],
    ],
    faq: [
      ['Is I-95 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-95 from the DOT feeds we cover; a red banner appears at the top of this page if a stretch is fully closed. For a full US view, see the <a href="../../closures/">road closures map</a>. (Camera and alert coverage is live in most I-95 states and still filling in along the mid-Atlantic.)`],
      ['How long is I-95?', `About 1,908 miles from Miami, Florida to the Maine–Canada border — and the busiest interstate in the United States.`],
      ['Why is I-95 so congested?', `It's the main route between every major East Coast city, so the DC-to-Boston stretch runs near capacity daily. The <a href="#comap">live cameras above</a> show you which stretches are moving before you commit.`],
      ['Does I-95 close for hurricanes or snow?', `Yes — Atlantic hurricanes and flooding hit the Southeast section, and winter storms ice the Northeast. Watch the storms behind them on the <a href="../../weather/">road weather map</a>.`],
    ],
  },
  {
    slug: 'i-80', name: 'I-80', num: 80, states: ['CA','NV','UT','WY','NE','IA','IL','IN','OH','PA','NJ'],
    subtitle: 'San Francisco to New Jersey · coast to coast', bounds: '[[36.5,-123.0],[42.5,-73.0]]',
    lengthMi: '2,900 mi',
    highPass: { label: 'summit', slug: 'donner', name: 'Donner Summit', elev: '7,239 ft' },
    pois: [ {name:'Donner Pass', slug:'donner', lat:39.3126, lon:-120.3269},
            {name:'Parleys Summit', slug:'parleys', lat:40.7519, lon:-111.6377} ],
    hero: `See I-80 right now — live DOT cameras and real-time conditions along the great coast-to-coast route, from San Francisco to the New York area, each tagged with its mile marker. Donner Pass and the Wasatch to the Great Lakes, on one map.`,
    segs: [
      ['Coast to coast', `I-80 runs about 2,900 miles from the San Francisco Bay Area to the edge of New York City, roughly tracing the old transcontinental routes. It crosses the Sierra Nevada, the Nevada and Utah desert, the Wasatch, the Great Plains, and the industrial Midwest.`],
      ['Where the weather bites', `Two mountain crossings define I-80's winter: <a href="../../passes/donner/">Donner Pass</a> in the Sierra Nevada, one of the snowiest stretches of interstate anywhere, and <a href="../../passes/parleys/">Parleys Summit</a> east of Salt Lake City. Beyond the mountains, the open stretches across Nevada, Wyoming, and Nebraska are notorious for wind and ground blizzards that close the road with no mountains in sight.`],
    ],
    faq: [
      ['Is I-80 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-80, straight from each state DOT; a red banner appears at the top of this page if a stretch is fully closed. See the <a href="../../closures/">US closures map</a> for everything. The most common winter closure is <a href="../../passes/donner/">Donner Pass</a>.`],
      ['How long is I-80?', `About 2,900 miles from San Francisco to the New Jersey side of New York City — one of the great coast-to-coast interstates.`],
      ['What is the worst weather spot on I-80?', `<a href="../../passes/donner/">Donner Pass</a> in the Sierra Nevada for snow, and the open high plains of Nevada and Wyoming for wind and ground blizzards. See all <a href="../../passes/">mountain pass conditions</a>.`],
      ['Does Donner Pass close I-80?', `Yes — Caltrans runs chain controls and full closures on I-80 over <a href="../../passes/donner/">Donner Pass</a> throughout the winter. Track your mile marker over the summit with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-10', name: 'I-10', num: 10, states: ['CA','AZ','NM','TX','LA','MS','AL','FL'],
    subtitle: 'Los Angeles to Jacksonville · the southern route', bounds: '[[28.0,-119.0],[35.0,-80.5]]',
    lengthMi: '2,460 mi',
    highPass: null,
    pois: [],
    hero: `See I-10 right now — live DOT cameras and real-time conditions along the southernmost coast-to-coast interstate, from Los Angeles to Jacksonville, each tagged with its mile marker. Desert dust storms to Gulf Coast hurricanes, on one map.`,
    segs: [
      ['The southern route', `I-10 runs about 2,460 miles across the bottom of the country, from Los Angeles through Phoenix, the West Texas desert, the Gulf Coast, and on to Jacksonville, Florida. It's the warm-weather transcontinental route — but "warm" doesn't mean trouble-free.`],
      ['Where the weather bites', `The desert stretch through Arizona is hit by summer <strong>dust storms</strong> — haboobs that drop visibility to zero in seconds and cause chain-reaction pileups. Along the Gulf Coast, from Louisiana through Alabama to Florida, hurricanes, tropical flooding, and dense fog close or evacuate the highway. The cameras tell you which hazard, if any, is live today.`],
    ],
    faq: [
      ['Is I-10 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-10 from the state DOT feeds we cover; a red banner appears at the top of this page if a stretch is fully closed. See the <a href="../../closures/">US closures map</a> for the whole country.`],
      ['How long is I-10?', `About 2,460 miles from Los Angeles to Jacksonville — the southernmost coast-to-coast interstate.`],
      ['Does I-10 close for hurricanes?', `Yes — the Gulf Coast stretch across Louisiana, Alabama, and Florida floods and evacuates for hurricanes. Watch the storms feeding those closures on the <a href="../../weather/">road weather map</a>.`],
      ['What are dust storms on I-10?', `In Arizona, summer "haboobs" can drop visibility to zero on I-10 in seconds — a top cause of desert pileups. The <a href="#comap">live cameras above</a> show current desert visibility; track your mile marker through it with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-15', name: 'I-15', num: 15, states: ['CA','NV','AZ','UT','ID','MT'],
    subtitle: 'San Diego to Montana · the LA–Las Vegas–Salt Lake route', bounds: '[[32.5,-118.5],[49.0,-110.5]]',
    lengthMi: '1,433 mi',
    highPass: { label: 'summit', slug: 'cajon', name: 'Cajon Pass', elev: '~4,190 ft' },
    pois: [ {name:'Cajon Pass', slug:'cajon', lat:34.3419, lon:-117.4436} ],
    hero: `See I-15 right now — live DOT cameras and real-time conditions from Southern California through Las Vegas and Salt Lake City to Montana, each tagged with its mile marker. Cajon Pass, the Mojave, and the Wasatch, all on one map.`,
    segs: [
      ['The LA–Las Vegas–Salt Lake corridor', `I-15 runs about 1,433 miles from San Diego up through the Los Angeles Basin, over <a href="../../passes/cajon/">Cajon Pass</a>, across the Mojave to Las Vegas, over the mountains to Salt Lake City, and north through Idaho into Montana. The LA–Vegas stretch is one of the busiest desert highways in the country.`],
      ['Where the weather bites', `The Southern California end climbs <a href="../../passes/cajon/">Cajon Pass</a>, a wind, snow, and wildfire funnel between the LA Basin and the High Desert. Further north, winter snow and blowing snow hit the Utah, Idaho, and Montana stretches, and the Virgin River Gorge on the Arizona line is a narrow, weather-exposed choke point.`],
    ],
    faq: [
      ['Is I-15 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-15 from the state DOT feeds; a red banner appears at the top of this page if a stretch is fully closed. See the <a href="../../closures/">US closures map</a> for everything.`],
      ['How long is I-15?', `About 1,433 miles from San Diego, California to the Canadian border in Montana.`],
      ['What is the worst spot on I-15 in winter?', `<a href="../../passes/cajon/">Cajon Pass</a> above Los Angeles for wind and occasional snow, and the Utah, Idaho, and Montana stretches for heavy and blowing snow. See all <a href="../../passes/">mountain pass conditions</a>.`],
      ['How far is Las Vegas from Los Angeles on I-15?', `About 270 miles — roughly four hours in good conditions, longer on a busy weekend. Track your mile marker across the desert with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-4', name: 'I-4', num: 4, states: ['FL'],
    subtitle: 'Tampa to Daytona Beach · the spine of Central Florida', bounds: '[[27.4,-82.9],[29.4,-80.85]]',
    lengthMi: '132 mi',
    highPass: null, pois: [],
    hero: `See I-4 right now — live FDOT cameras and real-time conditions across Central Florida, from Tampa through Orlando to Daytona Beach, each tagged with its mile marker. One of the most congested and crash-prone stretches in the state, on one map.`,
    segs: [
      ['The Central Florida spine', `I-4 runs about 132 miles across the middle of Florida, linking Tampa, Lakeland, Orlando, and the theme-park corridor out to Daytona Beach on the Atlantic. It's the main route through the fastest-growing part of the state — and one of the busiest.`],
      ['Where it slows down', `Congestion and crashes are the everyday story on I-4, especially through Orlando and the attractions area. Summer thunderstorms and dense morning fog cut visibility fast, and the corridor sees hurricane and tropical-storm impacts in late summer.`],
    ],
    faq: [
      ['Is I-4 backed up right now?', `The <a href="#comap">live map above</a> shows active incidents and closures along I-4, straight from FDOT. For every Florida camera, see the <a href="../../cameras/florida/">Florida traffic cameras</a> page.`],
      ['How long is I-4?', `About 132 miles across Central Florida, from Tampa to Daytona Beach.`],
      ['Why is I-4 so dangerous?', `It carries heavy tourist and commuter traffic through a fast-growing corridor, with frequent congestion, sudden thunderstorms, and fog — a combination that makes the Orlando stretch one of the most crash-prone in the country. The <a href="#comap">live cameras above</a> show current conditions.`],
      ['Does I-4 flood or close for hurricanes?', `Yes — Central Florida takes direct hurricane and tropical-storm hits, and I-4 can flood or close in a major storm. Watch the storms on the <a href="../../weather/">road weather map</a>.`],
    ],
  },
  {
    slug: 'i-75', name: 'I-75', num: 75, states: ['FL','GA','TN','KY','OH','MI'],
    subtitle: 'Florida to Michigan · Miami to the Upper Great Lakes', bounds: '[[25.5,-88.0],[47.0,-80.5]]',
    lengthMi: '1,786 mi',
    highPass: null, pois: [],
    hero: `See I-75 right now — live DOT cameras and real-time conditions along one of the great north–south routes, from South Florida to northern Michigan, each tagged with its mile marker. Atlanta traffic to Great Lakes snow, on one map.`,
    segs: [
      ['Florida to the Great Lakes', `I-75 runs about 1,786 miles from Miami and Naples up through Georgia and Atlanta, across the Tennessee and Kentucky mountains, into Ohio and Michigan and on to the Upper Peninsula. In Florida it includes "Alligator Alley," the long straight run across the Everglades.`],
      ['Where the trouble is', `Congestion dominates the metro stretches — Atlanta's I-75 is among the busiest in the Southeast, and Detroit's is heavy too. Weather-wise, the northern end sees Great Lakes snow through Ohio and Michigan, while Florida brings summer thunderstorms, fog, and hurricanes.`],
    ],
    faq: [
      ['Is I-75 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-75 from the state DOT feeds we cover; a red banner appears at the top if a stretch is fully closed. See the <a href="../../closures/">US closures map</a> for everything.`],
      ['How long is I-75?', `About 1,786 miles from Miami, Florida to Sault Ste. Marie, Michigan.`],
      ['Where does I-75 get congested?', `Metro Atlanta and metro Detroit are the two big chokepoints, both among the busiest urban interstates in their regions. The <a href="#comap">live cameras above</a> show which stretches are moving.`],
      ['Does I-75 get snow?', `Yes — the Ohio and Michigan sections see Great Lakes and lake-effect snow through the winter. Track your mile marker through it with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-94', name: 'I-94', num: 94, states: ['MT','ND','MN','WI','IL','IN','MI'],
    subtitle: 'Montana to Michigan · the northern Great Lakes route', bounds: '[[42.2,-108.6],[48.5,-82.3]]',
    lengthMi: '1,585 mi',
    highPass: null, pois: [],
    hero: `See I-94 right now — live DOT cameras and real-time conditions across the northern tier, from eastern Montana through Wisconsin to Detroit, each tagged with its mile marker. Plains blizzards to Great Lakes snow, on one map.`,
    segs: [
      ['Across the northern tier', `I-94 runs about 1,585 miles from Billings, Montana across the Dakotas and Minnesota, through Wisconsin and the Chicago area, and into Michigan to Detroit and Port Huron. It's a major freight and commuter route through the Upper Midwest.`],
      ['Where the weather bites', `The open plains of eastern Montana and the Dakotas bring ground blizzards and wind that close the road with no mountains in sight; from Wisconsin through Michigan, Great Lakes and lake-effect snow are the winter story. Milwaukee, Chicago, and Detroit add heavy metro congestion.`],
    ],
    faq: [
      ['Is I-94 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-94 from the state DOT feeds we cover; a red banner appears at the top if a stretch is fully closed. See the <a href="../../closures/">US closures map</a> for everything.`],
      ['How long is I-94?', `About 1,585 miles from Billings, Montana to Port Huron, Michigan.`],
      ['Where does I-94 close in winter?', `The open high plains of eastern Montana and the Dakotas, where ground blizzards drop visibility to zero, and the Great Lakes snow belt through Wisconsin and Michigan. See the <a href="../../weather/">road weather map</a> for the storms behind them.`],
      ['Does I-94 get congested?', `Yes — Milwaukee, the Chicago area, and Detroit are the big metro chokepoints. Track your mile marker through them with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-70', name: 'I-70', num: 70, states: ['UT','CO','KS','MO','IL','IN','OH','WV','PA','MD'],
    subtitle: 'Utah to Maryland · over the Rockies', bounds: '[[36.5,-112.5],[40.5,-76.5]]',
    lengthMi: '2,153 mi',
    highPass: { slug: 'eisenhower', name: 'Eisenhower Tunnel', elev: '11,158 ft' },
    pois: [ {name:'Eisenhower Tunnel', slug:'eisenhower', lat:39.6767, lon:-105.9364},
            {name:'Vail Pass', slug:'vail', lat:39.5264, lon:-106.2136} ],
    hero: `See I-70 right now — live DOT cameras and real-time conditions from central Utah over the Colorado Rockies to Baltimore, each tagged with its mile marker. The Eisenhower Tunnel, Vail Pass, and the plains beyond, all on one map.`,
    segs: [
      ['Over the Rockies', `I-70 runs about 2,153 miles from central Utah to just outside Baltimore, and its signature stretch is Colorado — climbing out of Denver into the high country through <a href="../../passes/vail/">Vail Pass</a> and the <a href="../../passes/eisenhower/">Eisenhower Tunnel</a>, the highest point on the entire Interstate Highway System at 11,158 feet.`],
      ['Where the weather bites', `The I-70 mountain corridor west of Denver is one of the most weather-sensitive stretches of interstate in the country — snow, avalanche control closures, and holiday ski traffic all combine through Georgetown, the tunnel, and Vail Pass. East of the Rockies, the high plains of eastern Colorado and Kansas bring wind and occasional ground blizzards; further east, Midwest ice storms hit Missouri, Illinois, Indiana, and Ohio in winter.`],
    ],
    faq: [
      ['Is I-70 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-70, straight from each state DOT; a red banner appears at the top of this page if a stretch is fully closed. The most common winter closures are at the <a href="../../passes/eisenhower/">Eisenhower Tunnel</a> and <a href="../../passes/vail/">Vail Pass</a> in Colorado. See the <a href="../../closures/">US closures map</a> for everything.`],
      ['How long is I-70?', `About 2,153 miles from central Utah to just west of Baltimore, Maryland.`],
      ['What is the highest point on I-70?', `The <a href="../../passes/eisenhower/">Eisenhower Tunnel</a> in Colorado, at 11,158 feet — the highest point on the entire U.S. Interstate Highway System, not just I-70. It's marked with a ▲ on the map above.`],
      ['Does I-70 close for snow in Colorado?', `Yes — CDOT runs traction and chain law restrictions and, in bad storms, full closures over <a href="../../passes/vail/">Vail Pass</a> and through the <a href="../../passes/eisenhower/">Eisenhower Tunnel</a> corridor, especially on winter weekends with heavy ski traffic. Track your mile marker through it with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-40', name: 'I-40', num: 40, states: ['CA','AZ','NM','TX','OK','AR','TN','NC'],
    subtitle: 'California to North Carolina · Barstow to Wilmington', bounds: '[[32.5,-117.5],[37.5,-77.5]]',
    lengthMi: '2,557 mi',
    highPass: null, pois: [],
    hero: `See I-40 right now — live DOT cameras and real-time conditions across one of the longest interstates in the country, from the Mojave Desert to the North Carolina coast, each tagged with its mile marker. Desert heat to Smoky Mountains storm damage, on one map.`,
    segs: [
      ['Coast to coast, almost', `I-40 runs about 2,557 miles from Barstow, California to Wilmington, North Carolina, crossing eight states — California, Arizona, New Mexico, Texas, Oklahoma, Arkansas, Tennessee, and North Carolina. It crosses the Mississippi River at Memphis on the Hernando de Soto Bridge and climbs into the Appalachians at the Tennessee–North Carolina line.`],
      ['Where the trouble is', `The Mojave stretch through California and Arizona brings extreme summer heat with long gaps between services; near Flagstaff, Arizona, I-40 climbs above 6,900 feet and gets real winter snow and ice. The Texas Panhandle and Oklahoma see high wind and occasional ice storms. At the Tennessee–North Carolina line, I-40 through the Pigeon River Gorge is still recovering from catastrophic 2024 Hurricane Helene flood damage — traffic has run one lane each direction since a partial reopening in March 2025, with the full rebuild targeted for 2029.`],
    ],
    faq: [
      ['Is I-40 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-40 from the state DOT feeds we cover; a red banner appears at the top if a stretch is fully closed. The Pigeon River Gorge at the Tennessee–North Carolina line is the stretch most likely to have lane restrictions right now — see the <a href="../../closures/">US closures map</a> for everything else.`],
      ['How long is I-40?', `About 2,557 miles from Barstow, California to Wilmington, North Carolina, the longest west-to-east interstate that doesn't reach either coast at its endpoints.`],
      ['Is I-40 still down in the Pigeon River Gorge after Hurricane Helene?', `Not fully. Flooding from Hurricane Helene in September 2024 collapsed sections of the eastbound lanes into the Pigeon River. A temporary fix reopened the gorge in March 2025 with one lane each direction and a reduced speed limit, and that's still the setup as of 2026. NCDOT's permanent rebuild is now priced at $2.8 billion and targeted for 2029, with two eastbound lanes and one westbound lane expected open by late 2028.`],
      ['Does I-40 get winter weather?', `Yes, mainly two spots: near Flagstaff, Arizona, where the road climbs near 7,000 feet, and the Texas Panhandle and Oklahoma, where wind and ice storms are the bigger risk. Track your mile marker through either one with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-35', name: 'I-35', num: 35, states: ['TX','OK','KS','MO','IA','MN'],
    subtitle: 'Texas to Minnesota · Laredo to Duluth', bounds: '[[27.5,-99.5],[47.0,-92.0]]',
    lengthMi: '1,569 mi',
    highPass: null, pois: [],
    hero: `See I-35 right now — live DOT cameras and real-time conditions along the central corridor, from the Mexican border at Laredo to Duluth on Lake Superior, each tagged with its mile marker. Austin's massive rebuild to Minnesota snow, on one map.`,
    segs: [
      ['Border to Lake Superior', `I-35 runs about 1,569 miles from Laredo, Texas to Duluth, Minnesota, crossing six states — Texas, Oklahoma, Kansas, Missouri, Iowa, and Minnesota — and threading through San Antonio, Austin, Dallas–Fort Worth, Oklahoma City, Kansas City, and the Twin Cities.`],
      ['Where the trouble is', `Austin is the standout: TxDOT's multi-billion-dollar Capital Express rebuild has major sections of I-35 through downtown Austin under active construction, with work expected to continue into the early 2030s. Oklahoma and Kansas sit in Tornado Alley, where spring severe thunderstorms and tornadoes can shut the road down with little warning; Texas and Oklahoma also see occasional ice storms that catch the region underprepared. Iowa and Minnesota bring real winter snow the rest of the way north.`],
    ],
    faq: [
      ['Is I-35 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-35 from the state DOT feeds we cover; a red banner appears at the top if a stretch is fully closed. See the <a href="../../closures/">US closures map</a> for everything else.`],
      ['How long is I-35?', `About 1,569 miles from Laredo, Texas to Duluth, Minnesota.`],
      ['Why is I-35 under construction in Austin?', `TxDOT's Capital Express project is rebuilding and widening I-35 through Austin in three phases (North, Central, and South), with the Central segment alone priced around $4.5 billion. Work including bridge rebuilds and a drainage tunnel is active now and expected to run into the early 2030s, so expect lane shifts and ramp closures through the metro for years, not months.`],
      ['Does I-35 get severe weather?', `Yes — Oklahoma and Kansas are core Tornado Alley territory, with spring severe thunderstorms and tornadoes a real risk, and Texas and Oklahoma both see occasional disruptive ice storms. Track your mile marker through any of it with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-20', name: 'I-20', num: 20, states: ['TX','LA','MS','AL','GA','SC'],
    subtitle: 'Texas to South Carolina · the Deep South route', bounds: '[[29.5,-104.5],[35.0,-79.5]]',
    lengthMi: '1,539 mi',
    highPass: null, pois: [],
    hero: `See I-20 right now — live DOT cameras and real-time conditions across the Deep South, from the West Texas desert to the South Carolina coast, each tagged with its mile marker. Atlanta traffic to Gulf Coast storms, on one map.`,
    segs: [
      ['West Texas to the Carolinas', `I-20 runs about 1,539 miles from an interchange with I-10 in far West Texas to I-95 in Florence, South Carolina, crossing six states — Texas, Louisiana, Mississippi, Alabama, Georgia, and South Carolina — through Odessa, Shreveport, Jackson, Birmingham, and metro Atlanta.`],
      ['Where the trouble is', `West Texas brings long, service-free stretches with high wind; metro Atlanta, where I-20 crosses I-285 and the I-75/I-85 downtown connector, is chronic, heavy congestion. Across the Deep South — Louisiana, Mississippi, Alabama, and Georgia — summer thunderstorms and the occasional tropical system remnant are the main risk, and winter ice storms, though rare, tend to hit harder here than up north because the roads aren't set up to treat them.`],
    ],
    faq: [
      ['Is I-20 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-20 from the state DOT feeds we cover; a red banner appears at the top if a stretch is fully closed. See the <a href="../../closures/">US closures map</a> for everything else.`],
      ['How long is I-20?', `About 1,539 miles from far West Texas, near an I-10 interchange east of Van Horn, to Florence, South Carolina, where it meets I-95.`],
      ['Where does I-20 get congested?', `Metro Atlanta is the big one — I-20's crossings with I-285 and the downtown connector are chronic bottlenecks. The <a href="#comap">live cameras above</a> show which stretches are moving.`],
      ['Does I-20 get severe weather?', `The Deep South stretch — Louisiana, Mississippi, Alabama, and Georgia — sees summer thunderstorms and occasional tropical-system remnants, and rare but disruptive winter ice storms. Track your mile marker through it with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-65', name: 'I-65', num: 65, states: ['AL','TN','KY','IN'],
    subtitle: 'Alabama to Indiana · Mobile to Gary', bounds: '[[30.5,-88.0],[41.7,-85.5]]',
    lengthMi: '887 mi',
    highPass: null, pois: [],
    hero: `See I-65 right now — live DOT cameras and real-time conditions from the Gulf Coast to the Chicago area, each tagged with its mile marker. Nashville and Louisville traffic to Midwest winter weather, on one map.`,
    segs: [
      ['Gulf Coast to the Great Lakes', `I-65 runs about 887 miles from Mobile, Alabama to Gary, Indiana, crossing four states — Alabama, Tennessee, Kentucky, and Indiana — through Birmingham, Nashville, Louisville, and Indianapolis.`],
      ['Where the trouble is', `Nashville's downtown interchange with I-40 and I-24, Louisville, and Indianapolis are the three big metro chokepoints along the route. Near Mobile, Gulf Coast humidity brings frequent summer thunderstorms and occasional hurricane exposure; further north, Kentucky and southern Indiana get real winter snow and ice, and even Alabama and Tennessee see occasional ice storms that catch the South underprepared.`],
    ],
    faq: [
      ['Is I-65 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-65 from the state DOT feeds we cover; a red banner appears at the top if a stretch is fully closed. See the <a href="../../closures/">US closures map</a> for everything else.`],
      ['How long is I-65?', `About 887 miles from Mobile, Alabama to Gary, Indiana.`],
      ['Where does I-65 get congested?', `Nashville, Louisville, and Indianapolis are the three big metro chokepoints. The <a href="#comap">live cameras above</a> show which stretches are moving.`],
      ['Does I-65 get winter weather?', `Yes — Kentucky and southern Indiana get real snow and ice most winters, and even Alabama and Tennessee see occasional ice storms. Track your mile marker through any of it with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'i-81', name: 'I-81', num: 81, states: ['TN','VA','WV','MD','PA','NY'],
    subtitle: 'Tennessee to New York · the Appalachian trucking spine', bounds: '[[36.0,-83.5],[44.5,-75.5]]',
    lengthMi: '855 mi',
    highPass: null, pois: [],
    hero: `See I-81 right now — live DOT cameras and real-time conditions along the Appalachian corridor, from the Tennessee mountains to the Canadian border in upstate New York, each tagged with its mile marker. One of the heaviest truck corridors in the country, on one map.`,
    segs: [
      ['Tennessee to the Canadian border', `I-81 runs about 855 miles from its start at I-40 near Dandridge, Tennessee to Wellesley Island, New York at the Canadian border, crossing six states — Tennessee, Virginia, West Virginia, Maryland, Pennsylvania, and New York. Virginia carries the longest and busiest stretch, at roughly 325 miles.`],
      ['Where the trouble is', `Virginia's stretch of I-81 is one of the most truck-heavy corridors in the country and has one of the highest truck-crash rates in the state, mostly on aging two-lane sections through mountain terrain with steep grades and few passing lanes. VDOT's "Improve 81" program — a $4 billion, 65-project effort including new truck climbing lanes and widening — is actively under construction, with an updated Corridor Improvement Plan approved in January 2026. Winter ice and snow are a real factor the length of the corridor, especially in the Pennsylvania and New York mountains.`],
    ],
    faq: [
      ['Is I-81 open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents along I-81 from the state DOT feeds we cover; a red banner appears at the top if a stretch is fully closed. Virginia's stretch is the one most likely to have active construction or incident-related restrictions — see the <a href="../../closures/">US closures map</a> for everything else.`],
      ['How long is I-81?', `About 855 miles from an interchange with I-40 near Dandridge, Tennessee to Wellesley Island, New York at the Canadian border.`],
      ['Why is I-81 in Virginia under construction?', `VDOT's Improve 81 program is a $4 billion, 65-project effort to widen the interstate, add truck climbing lanes on steep grades, and extend merge lanes across its 325-mile Virginia stretch — the segment with the corridor's worst truck-crash rates and congestion. An updated Corridor Improvement Plan was approved by the Commonwealth Transportation Board in January 2026, and work is actively underway.`],
      ['Does I-81 get winter weather?', `Yes — the Pennsylvania and New York mountain sections see real snow and ice most winters, and Virginia and West Virginia get occasional ice storms too. Track your mile marker through any of it with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  // Added 2026-11-11 from Search Console demand (queries naming these roads, no dedicated page). Facts: Wikipedia infoboxes citing the FHWA route log; see new-pages-review.json.
  {
    "slug": "i-205",
    "name": "I-205",
    "num": 205,
    "states": [
      "OR",
      "WA"
    ],
    "subtitle": "Tualatin, OR to Salmon Creek, WA · the Portland bypass",
    "bounds": "[[45.3,-122.95],[45.85,-122.35]]",
    "lengthMi": "37 mi",
    "highPass": null,
    "pois": [],
    "hero": "See I-205 right now — live ODOT and WSDOT cameras and road conditions along the Portland bypass, from Tualatin, Oregon to Salmon Creek, Washington, each tagged with its mile marker.",
    "segs": [
      [
        "The Portland bypass",
        "I-205 is a 37-mile freeway along the east side of Portland, Oregon and Vancouver, Washington. It starts and ends at I-5, in Tualatin to the south and Salmon Creek to the north. It serves Portland International Airport and crosses the Columbia River on the Glenn L. Jackson Memorial Bridge. For I-5 itself, see the <a href=\"../i-5/\">I-5 page</a>."
      ],
      [
        "Two states, two sets of cameras",
        "Cameras on the Oregon side come from ODOT and cameras on the Washington side come from WSDOT. Both are on the map above, each tagged with its mile marker. For all of Portland, see the <a href=\"../../cameras/portland/\">Portland traffic cameras</a> page."
      ]
    ],
    "faq": [
      [
        "Is I-205 backed up right now?",
        "The <a href=\"#comap\">live map above</a> shows active incidents and closures along I-205, straight from ODOT and WSDOT. A red banner appears at the top of this page if a stretch is fully closed. For a full US view, see the <a href=\"../../closures/\">road closures map</a>."
      ],
      [
        "Where can I see I-205 traffic cameras?",
        "On the <a href=\"#comap\">map above</a>. Click a camera marker to see the current image and its mile marker. More Portland views are on the <a href=\"../../cameras/portland/\">Portland cameras</a> page."
      ],
      [
        "How long is I-205 and where does it go?",
        "About 37 miles. It connects to I-5 at both ends, in Tualatin, Oregon and in Salmon Creek, Washington."
      ],
      [
        "Is this the I-205 in California?",
        "No. There is a separate I-205 in California, in the San Francisco Bay Area. This page is the Portland one."
      ]
    ]
  },
  {
    "slug": "i-76",
    "name": "I-76",
    "num": 76,
    "states": [
      "OH",
      "PA",
      "NJ"
    ],
    "subtitle": "Akron, OH to Bellmawr, NJ · the turnpikes and the Schuylkill Expressway",
    "bounds": "[[39.7,-82.1],[41.2,-74.9]]",
    "lengthMi": "436 mi",
    "highPass": null,
    "pois": [],
    "hero": "See I-76 right now — live DOT cameras and road conditions from Ohio across Pennsylvania to New Jersey, including the Philadelphia stretch, each tagged with its mile marker.",
    "segs": [
      [
        "Ohio to New Jersey",
        "This I-76 runs about 436 miles, from I-71 west of Akron, Ohio to I-295 in Bellmawr, New Jersey. Across Ohio and most of Pennsylvania it is the Ohio Turnpike and the Pennsylvania Turnpike. It is not connected to the other I-76, which runs from Arvada, Colorado into Nebraska."
      ],
      [
        "Into Philadelphia",
        "At the Valley Forge interchange, I-76 leaves the Pennsylvania Turnpike and becomes the Schuylkill Expressway into Philadelphia. See also the <a href=\"../../cameras/philadelphia/\">Philadelphia traffic cameras</a> page."
      ]
    ],
    "faq": [
      [
        "Is I-76 backed up right now?",
        "The <a href=\"#comap\">live map above</a> shows active incidents and closures along I-76, straight from the Pennsylvania and Ohio DOT feeds we cover. A red banner appears at the top of this page if a stretch is fully closed. For a full US view, see the <a href=\"../../closures/\">road closures map</a>."
      ],
      [
        "Where can I see live I-76 cameras in Philadelphia?",
        "On the <a href=\"#comap\">map above</a>. Click a marker for the current image and its mile marker. The <a href=\"../../cameras/philadelphia/\">Philadelphia cameras</a> page has more."
      ],
      [
        "How long is I-76?",
        "The eastern I-76 is about 436 miles, from Akron, Ohio to Bellmawr, New Jersey."
      ],
      [
        "Is there more than one I-76?",
        "Yes. A separate I-76 runs about 187 miles from Arvada, Colorado to near Big Springs, Nebraska. It does not connect to this one. This page covers the Ohio to New Jersey road."
      ]
    ]
  },
  {
    "slug": "i-17",
    "name": "I-17",
    "num": 17,
    "states": [
      "AZ"
    ],
    "subtitle": "Phoenix to Flagstaff · the Black Canyon Freeway",
    "bounds": "[[33.3,-112.3],[35.3,-111.5]]",
    "lengthMi": "146 mi",
    "highPass": null,
    "pois": [],
    "hero": "See I-17 right now — live ADOT cameras and road conditions from Phoenix to Flagstaff, each tagged with its mile marker. Check the climb before you drive it.",
    "segs": [
      [
        "Phoenix to Flagstaff",
        "I-17 is about 146 miles and runs entirely in Arizona, from I-10 in Phoenix to I-40 in Flagstaff. Most of it is the Arizona Veterans Highway. In the Phoenix area it is the Black Canyon Freeway, and the southern 4.16 miles are the Maricopa Freeway."
      ],
      [
        "The climbs: Black Canyon City, Sunset Point, Munds Park",
        "Northbound, the long grade starts past Black Canyon City (exit 242) and climbs to the Sunset Point rest area near mile 252. Past Camp Verde the road climbs again toward Munds Park (exit 322) and Flagstaff, where winter snow and ice close lanes. Trucks slow on both grades, and crashes on them back traffic up for miles. Arizona's mileposts on I-17 run from about 194 in Phoenix to 341 in Flagstaff."
      ],
      [
        "From 1,117 feet to 7,000 feet",
        "The road climbs from about 1,117 feet in Phoenix to about 7,000 feet in Flagstaff, a gain of more than a mile. The cameras on the map above let you see both ends before you leave. For all of Arizona, see the <a href=\"../../cameras/arizona/\">Arizona traffic cameras</a> page."
      ]
    ],
    "faq": [
      [
        "What are I-17 road conditions today?",
        "The <a href=\"#comap\">live map above</a> shows ADOT closures, crashes and roadwork on I-17 with the mile marker of each, updated every few minutes. For the rest of the state, see <a href=\"../../road-conditions/arizona/\">Arizona road conditions</a>."
      ],
      [
        "Is I-17 closed?",
        "If ADOT reports a full closure on I-17, a red banner appears at the top of this page and the closure shows on the map with its mile markers. Closures happen most often on the grades near Sunset Point and between Munds Park and Flagstaff in winter."
      ],
      [
        "Is I-17 open right now?",
        "The <a href=\"#comap\">live map above</a> shows active incidents and closures along I-17, straight from ADOT. A red banner appears at the top of this page if a stretch is fully closed. For a full US view, see the <a href=\"../../closures/\">road closures map</a>."
      ],
      [
        "Where can I see I-17 cameras between Phoenix and Flagstaff?",
        "On the <a href=\"#comap\">map above</a>. Click a marker for the current image and its mile marker. More are on the <a href=\"../../cameras/arizona/\">Arizona cameras</a> and <a href=\"../../cameras/phoenix/\">Phoenix cameras</a> pages."
      ],
      [
        "How long is I-17?",
        "About 146 miles, from Phoenix to Flagstaff."
      ],
      [
        "How much does I-17 climb?",
        "From about 1,117 feet in Phoenix to about 7,000 feet in Flagstaff. Track your mile marker on the way up with the <a href=\"https://apps.apple.com/us/app/milecheck/id6759212851\" target=\"_blank\" rel=\"noopener\">MileCheck app</a>."
      ]
    ]
  },
  {
    "slug": "i-85",
    "name": "I-85",
    "num": 85,
    "states": [
      "AL",
      "GA",
      "SC",
      "NC",
      "VA"
    ],
    "subtitle": "Montgomery, AL to Petersburg, VA · Atlanta, Greenville, Charlotte",
    "bounds": "[[32.2,-86.4],[37.3,-77.3]]",
    "lengthMi": "666 mi",
    "highPass": null,
    "pois": [],
    "hero": "See I-85 right now — live DOT cameras and road conditions across five states, from Montgomery, Alabama through Atlanta and Charlotte to Petersburg, Virginia, each tagged with its mile marker.",
    "segs": [
      [
        "Five states",
        "I-85 runs about 666 miles, from I-65 in Montgomery, Alabama to I-95 in Petersburg, Virginia. It crosses Alabama, Georgia, South Carolina, North Carolina and Virginia, and serves Atlanta, Greenville and Spartanburg, Charlotte and the Richmond area."
      ],
      [
        "Through Atlanta",
        "In the Atlanta area I-85 meets I-20 and runs together with I-75 on the Downtown Connector through downtown. See also the <a href=\"../../cameras/atlanta/\">Atlanta traffic cameras</a> page."
      ]
    ],
    "faq": [
      [
        "Is I-85 backed up right now?",
        "The <a href=\"#comap\">live map above</a> shows active incidents and closures along I-85, straight from each state DOT. A red banner appears at the top of this page if a stretch is fully closed. For a full US view, see the <a href=\"../../closures/\">road closures map</a>."
      ],
      [
        "Where can I see live I-85 traffic cameras?",
        "On the <a href=\"#comap\">map above</a>. Click a marker for the current image and its mile marker. State pages: <a href=\"../../cameras/georgia/\">Georgia</a>, <a href=\"../../cameras/south-carolina/\">South Carolina</a>, <a href=\"../../cameras/north-carolina/\">North Carolina</a>."
      ],
      [
        "How long is I-85?",
        "About 666 miles, from Montgomery, Alabama to Petersburg, Virginia."
      ],
      [
        "Which states does I-85 cross?",
        "Alabama, Georgia, South Carolina, North Carolina and Virginia. Track your mile marker through all five with the <a href=\"https://apps.apple.com/us/app/milecheck/id6759212851\" target=\"_blank\" rel=\"noopener\">MileCheck app</a>."
      ]
    ]
  },
  {
    "slug": "i-84",
    "name": "I-84",
    "num": 84,
    "states": [
      "OR",
      "ID",
      "UT",
      "PA",
      "NY",
      "CT",
      "MA"
    ],
    "subtitle": "Two separate highways · Portland, OR to Echo, UT and Dunmore, PA to Sturbridge, MA",
    "bounds": "[[39.5,-123.2],[46.0,-69.5]]",
    "lengthMi": "770 mi west, 233 mi east",
    "highPass": {
      "label": "summit",
      "slug": "cabbage-hill",
      "name": "Cabbage Hill",
      "elev": "3,565 ft"
    },
    "pois": [
      {
        "name": "Cabbage Hill",
        "slug": "cabbage-hill",
        "lat": 45.5809,
        "lon": -118.6331
      }
    ],
    "hero": "See I-84 right now — live DOT cameras and road conditions on both I-84s, the western one through Oregon, Idaho and Utah and the eastern one through Pennsylvania, New York, Connecticut and Massachusetts, each tagged with its mile marker.",
    "segs": [
      [
        "Two I-84s that do not connect",
        "There are two I-84s. The western one runs almost 770 miles from Portland, Oregon through Boise, Idaho to I-80 near Echo, Utah. The eastern one runs about 233 miles from Dunmore, Pennsylvania through Hartford, Connecticut to Sturbridge, Massachusetts. They are not connected."
      ],
      [
        "Cabbage Hill",
        "East of Pendleton, Oregon, the western I-84 climbs Emigrant Hill, a 6 percent grade, into the Blue Mountains. Drivers call it Cabbage Hill, and the summit is Deadman Pass. See the <a href=\"../../passes/cabbage-hill/\">Cabbage Hill page</a> for the cameras and chain-up area."
      ]
    ],
    "faq": [
      [
        "Is I-84 open right now?",
        "The <a href=\"#comap\">live map above</a> shows active incidents and closures along I-84, straight from each state DOT. A red banner appears at the top of this page if a stretch is fully closed. For a full US view, see the <a href=\"../../closures/\">road closures map</a>."
      ],
      [
        "Is there more than one I-84?",
        "Yes. The western I-84 runs from Portland, Oregon to near Echo, Utah. The eastern I-84 runs from Dunmore, Pennsylvania to Sturbridge, Massachusetts. Both are on the map above."
      ],
      [
        "What is Deadman Pass?",
        "It is the summit of Emigrant Hill on I-84 east of Pendleton, Oregon. Drivers call the grade Cabbage Hill. The <a href=\"../../passes/cabbage-hill/\">Cabbage Hill page</a> has live cameras on it."
      ],
      [
        "How long is I-84?",
        "The western I-84 is almost 770 miles and the eastern I-84 is about 233 miles."
      ]
    ]
  },
  {
    "slug": "i-26",
    "name": "I-26",
    "num": 26,
    "states": [
      "TN",
      "NC",
      "SC"
    ],
    "subtitle": "Kingsport, TN to Charleston, SC · through Asheville and Spartanburg",
    "bounds": "[[32.7,-82.9],[36.6,-79.9]]",
    "lengthMi": "328 mi",
    "highPass": null,
    "pois": [],
    "hero": "See I-26 right now — live DOT cameras and road conditions from the Tennessee mountains through Asheville and Spartanburg to Charleston, each tagged with its mile marker.",
    "segs": [
      [
        "Tennessee to the coast",
        "I-26 runs about 328 miles, from US 11W and US 23 in Kingsport, Tennessee, southeast to US 17 in Charleston, South Carolina. It crosses the Blue Ridge Mountains at the Tennessee–North Carolina line, passes Asheville, and runs through Spartanburg."
      ],
      [
        "The mountain stretch",
        "At Sams Gap, on the North Carolina–Tennessee line, I-26 reaches 3,760 feet. For about two miles on each side of the state line it stays above 3,000 feet. Between Mars Hill and Asheville the signs say FUTURE I-26, because that part does not yet meet all Interstate standards."
      ]
    ],
    "faq": [
      [
        "Is I-26 open right now?",
        "The <a href=\"#comap\">live map above</a> shows active incidents and closures along I-26, straight from the DOT feeds we cover in Tennessee, North Carolina and South Carolina. A red banner appears at the top of this page if a stretch is fully closed. For a full US view, see the <a href=\"../../closures/\">road closures map</a>."
      ],
      [
        "Where can I see I-26 traffic cameras?",
        "On the <a href=\"#comap\">map above</a>. Click a marker for the current image and its mile marker. State pages: <a href=\"../../cameras/south-carolina/\">South Carolina</a> and <a href=\"../../cameras/north-carolina/\">North Carolina</a>."
      ],
      [
        "How long is I-26?",
        "About 328 miles, from Kingsport, Tennessee to Charleston, South Carolina."
      ],
      [
        "What is the highest point on I-26?",
        "Sams Gap, on the North Carolina–Tennessee line, at 3,760 feet. Track your mile marker through the mountains with the <a href=\"https://apps.apple.com/us/app/milecheck/id6759212851\" target=\"_blank\" rel=\"noopener\">MileCheck app</a>."
      ]
    ]
  },
];

function faqJsonLd(c){ return JSON.stringify({'@context':'https://schema.org','@type':'FAQPage','mainEntity':c.faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a.replace(/<[^>]+>/g,'')}}))}); }
function crumbJsonLd(c){ return JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'MileCheck','item':'https://milecheckapp.com/'},{'@type':'ListItem','position':2,'name':'Corridors','item':'https://milecheckapp.com/corridors/'},{'@type':'ListItem','position':3,'name':c.name,'item':'https://milecheckapp.com/corridors/'+c.slug+'/'}]}); }

function page(c){
  const sp = SPON.slot({ kind: 'corridor', slug: c.slug, name: c.name });
  const segHtml=c.segs.map(([h,p])=>`    <div class="co-seg"><h3>${h}</h3><p>${p}</p></div>`).join('\n');
  const faqHtml=c.faq.map(([q,a])=>`    <details><summary>${q}</summary><p>${a}</p></details>`).join('\n');
  const hpStat = c.highPass
    ? `    <a class="co-stat co-stat-link" href="../../passes/${c.highPass.slug}/"><div class="n" style="font-size:17px;padding-top:3px">${c.highPass.name}</div><div class="l">${c.highPass.elev} · ${c.highPass.label || 'high point'} ▸</div></a>`
    : `    <div class="co-stat"><div class="n" style="font-size:16px;padding-top:4px">${c.subtitle.split('·')[0].trim()}</div><div class="l">${c.lengthMi} end to end</div></div>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta name="apple-itunes-app" content="app-id=6759212851">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${c.name} Live Traffic Cameras &amp; Road Conditions Right Now | MileCheck</title>
  <meta name="description" content="See ${c.name} right now — live DOT traffic cameras and real-time road conditions along the corridor (${c.subtitle}), each tagged with route and mile marker.">
  <link rel="canonical" href="https://milecheckapp.com/corridors/${c.slug}/">
  <meta property="og:title" content="${c.name} Right Now — Live Cameras &amp; Conditions | MileCheck">
  <meta property="og:description" content="Live ${c.name} traffic cameras and road conditions, each tagged with its mile marker. See the road before you drive it.">
  <meta property="og:image" content="https://milecheckapp.com/images/og-banner-light.png">
  <meta property="og:url" content="https://milecheckapp.com/corridors/${c.slug}/">
  <meta property="og:type" content="website">
  <link rel="icon" type="image/png" href="../../images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../../style.css">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <link rel="stylesheet" href="https://unpkg.com/leaflet-gesture-handling@1.2.2/dist/leaflet-gesture-handling.min.css">
  <script src="https://unpkg.com/leaflet-gesture-handling@1.2.2/dist/leaflet-gesture-handling.min.js"></script>
  <script type="application/ld+json">${faqJsonLd(c)}</script>
  <script type="application/ld+json">${crumbJsonLd(c)}</script>
  <style>
    .crit-banner{background:#DC2626;color:#fff;font-weight:800;font-size:15px;line-height:1.4;padding:12px 20px;text-align:center;}
    .crit-banner a{color:#fff;text-decoration:underline;}
    .co-hero{max-width:1160px;margin:0 auto;padding:34px 20px 6px;}
    .co-hero .spon{margin:0 0 18px;}
    .co-hero .eyebrow{font-size:14px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#0f7a4f;margin-bottom:6px;}
    .co-hero h1{font-size:clamp(30px,5vw,46px);line-height:1.08;margin:0 0 10px;}
    .co-hero .sub{font-size:17px;line-height:1.55;color:#3a444d;max-width:760px;}
    .co-stats{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 0;}
    .co-stat{border:1px solid #E5E5E5;border-radius:12px;background:#fff;padding:10px 16px;min-width:120px;}
    .co-stat .n{font-size:24px;font-weight:800;color:#0E1116;line-height:1;}
    .co-stat .n.live{color:#0f7a4f;}
    .co-stat .l{font-size:14px;color:#5b6670;margin-top:4px;font-weight:600;}
    a.co-stat-link{text-decoration:none;color:inherit;transition:border-color .15s;}
    a.co-stat-link:hover{border-color:#0f7a4f;}
    a.co-stat-link .l{color:#0f7a4f;}
    .co-wrap{max-width:1160px;margin:16px auto 0;padding:0 20px;}
    #comap{width:100%;height:66vh;min-height:460px;border-radius:16px;border:1px solid #E5E5E5;overflow:hidden;scroll-margin-top:76px;}
    /* Map layers panel — Leah 9-16: the two pills above the map read as labels, not
       switches ("didn't realize I could click them on/off"). A settings bar on the left
       edge of the map, with real on/off switches, under Leaflet's zoom control. */
    .co-layers{position:absolute;left:12px;top:84px;z-index:850;background:rgba(255,255,255,.96);border:1px solid #E5E5E5;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.08);padding:10px 12px 6px;min-width:196px;font-size:13.5px;}
    .co-layers .lt{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5b6670;margin:0 0 4px;}
    .co-layer{display:flex;align-items:center;gap:9px;padding:6px 0;cursor:pointer;user-select:none;color:#0E1116;font-weight:600;position:relative;}
    .co-layer input{position:absolute;opacity:0;width:0;height:0;}
    .co-sw{flex:none;width:34px;height:20px;border-radius:10px;background:#cfd4da;position:relative;transition:background .15s;}
    .co-sw::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .15s;}
    .co-layer input:checked+.co-sw.cam{background:#0f7a4f;}
    .co-layer input:checked+.co-sw.alr{background:#DC2626;}
    .co-layer input:checked+.co-sw.poi{background:#7C3AED;}
    .co-layer input:checked+.co-sw::after{left:16px;}
    .co-layer input:focus-visible+.co-sw{outline:2px solid #0f7a4f;outline-offset:2px;}
    .co-layer .co-dot{margin-left:2px;}
    @media(max-width:600px){ .co-layers{top:auto;bottom:12px;min-width:0;padding:8px 10px 4px;font-size:13px;} }
    .co-dot{width:10px;height:10px;border-radius:50%;display:inline-block;}
    .co-bs{position:absolute;top:12px;left:56px;z-index:800;background:rgba(255,255,255,.94);border:1px solid #E5E5E5;border-radius:10px;padding:8px 14px;font-weight:800;font-size:14px;color:#0f7a4f;}
    .co-card{position:absolute;top:12px;right:12px;width:min(300px,44%);max-height:calc(100% - 24px);overflow:auto;z-index:900;background:#fff;border:1px solid #E5E5E5;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.20);padding:12px 14px;display:none;}
    .co-card.closure{border:2px solid #DC2626;}
    .co-card .cx{position:absolute;top:8px;right:8px;border:0;background:#f0f0ee;border-radius:50%;width:26px;height:26px;cursor:pointer;font-size:16px;line-height:1;color:#5b6670;}
    .co-card .cc-title{font-weight:800;font-size:15px;padding-right:26px;line-height:1.3;}
    .co-card .cc-meta{font-size:12.5px;color:#5b6670;margin-top:3px;}
    .co-card .cc-desc{font-size:13.5px;color:#3a444d;margin-top:8px;line-height:1.5;}
    .co-card img.cc-img{width:100%;border-radius:8px;margin-top:8px;display:block;background:#f0f0ee;min-height:40px;}
    .co-card .cc-link{display:inline-block;margin-top:9px;font-weight:700;color:#0f7a4f;text-decoration:none;font-size:13.5px;}
    .poi-icon{color:#7C3AED;font-size:22px;line-height:1;text-align:center;text-shadow:0 0 3px #fff,0 0 4px #fff,0 0 5px #fff;cursor:pointer;font-weight:900;}
    .co-guide{max-width:1000px;margin:40px auto 0;padding:0 20px;}
    .co-guide h2{font-size:26px;margin:0 0 6px;}
    .co-guide .lede{color:#3a444d;font-size:16px;line-height:1.6;margin:0 0 22px;}
    .co-seg{border:1px solid #E5E5E5;border-radius:14px;background:#fff;padding:20px 22px;margin-bottom:14px;}
    .co-seg h3{font-size:19px;margin:0 0 4px;}
    .co-seg p{color:#3a444d;font-size:15px;line-height:1.6;margin:8px 0 0;}
    .co-seg a{color:#0f7a4f;font-weight:700;text-decoration:none;}
    .co-faq{max-width:1000px;margin:34px auto 0;padding:0 20px;}
    .co-faq h2{font-size:24px;margin:0 0 14px;}
    .co-faq details{border:1px solid #E5E5E5;border-radius:12px;background:#fff;padding:14px 18px;margin-bottom:10px;}
    .co-faq summary{font-weight:700;font-size:16px;line-height:24px;padding:10px 0;cursor:pointer;color:#0E1116;}
    .co-faq p{color:#3a444d;font-size:15px;line-height:1.6;margin:10px 0 0;}
    .co-faq a{color:#0f7a4f;font-weight:700;text-decoration:none;}
    .co-faq a:hover{text-decoration:underline;}
    .co-cta{max-width:1000px;margin:34px auto 40px;padding:26px 22px;border:1px solid #E5E5E5;border-radius:16px;background:linear-gradient(135deg,#f4fbf7,#ffffff);text-align:center;}
    .co-cta h2{font-size:24px;margin:0 0 8px;}
    .co-cta p{color:#3a444d;font-size:15.5px;line-height:1.6;margin:0 auto 16px;max-width:560px;}
    .co-cta .btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;}
    .co-cta a{display:inline-block;padding:11px 20px;border-radius:10px;font-weight:700;font-size:14.5px;text-decoration:none;}
    .co-cta a.primary{background:#0f7a4f;color:#fff;}
    .co-cta a.ghost{border:1px solid #0F1419;color:#0F1419;}
    .co-related{max-width:1000px;margin:0 auto 40px;padding:0 20px;color:#5b6670;font-size:14px;}
    .co-related a{color:#0f7a4f;font-weight:700;text-decoration:none;}
    @media(max-width:600px){ #comap{height:58vh;} .co-bs{font-size:12.5px;padding:6px 10px;} .co-card{width:60%;} }
${sp.css}
  </style>
  <!-- Shared map behavior for every Leaflet map: assets/map-kit.css + .js. Change maps there, not per page. -->
  <link rel="stylesheet" href="/assets/map-kit.css?v=20261121b107">
${c.states.includes('CA') ? '  <script src="/assets/caltrans-lanes.js?v=1"></script>\n' : ''}  <script src="/assets/map-kit.js?v=20261121b107" defer></script>
</head>
<body>

  <header class="site-header">
    <div class="container header-inner">
      <a href="../../index.html" class="brand" style="display:inline-flex;align-items:center;gap:9px;"><img src="../../assets/app-icon-60.png" alt="" style="width:28px;height:28px;border-radius:7px;flex-shrink:0;">MileCheck</a>
      <button class="nav-toggle" aria-label="Menu"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F1419" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>
      <nav class="primary-nav">
        <a href="../../index.html">Home</a>
        <a href="../../maps/" class="active">Maps</a>
        <a href="../../cameras/">Cameras</a>
        <a href="../../states/">United States</a>
        <a href="../../canada/">Canada</a>
        <a href="../../index.html#story">Story</a>
        <a href="../../index.html#b2b">B2B</a>
        <a href="../../blog/">Blog</a>
        <a href="/get/" class="nav-cta">Get the app</a>
      </nav>
    </div>
  </header>

  <div class="crit-banner" id="critBanner" style="display:none"></div>

  <div class="co-hero">
${sp.html}
    <div class="eyebrow">Interstate ${c.num} · ${c.subtitle}</div>
    <h1>${c.name} right now: live cameras &amp; road conditions</h1>
    <p class="sub">${c.hero}</p>
    <div class="co-stats">
      <div class="co-stat"><div class="n live" id="statCams">—</div><div class="l">live cameras on ${c.name}</div></div>
      <div class="co-stat"><div class="n" id="statAlerts">—</div><div class="l">active alerts on ${c.name}</div></div>
      <div class="co-stat"><div class="n">${c.lengthMi}</div><div class="l">end to end</div></div>
${hpStat}
    </div>
  </div>

  <div class="co-wrap">
    <div style="position:relative;">
      <div id="comap"></div>
      <div class="co-layers" role="group" aria-label="Map layers">
        <div class="lt">Map layers</div>
        <label class="co-layer"><input type="checkbox" id="tgCam" checked><span class="co-sw cam"></span><span class="co-dot" style="background:#0f7a4f"></span>Cameras</label>
        <label class="co-layer"><input type="checkbox" id="tgAlr" checked><span class="co-sw alr"></span><span class="co-dot" style="background:#DC2626"></span>Alerts &amp; closures</label>
        <label class="co-layer"><input type="checkbox" id="tgPoi" checked><span class="co-sw poi"></span><span class="co-dot" style="background:#7C3AED"></span>Passes &amp; summits</label>
      </div>
      <div class="co-bs" id="coStatus">Loading live ${c.name} data…</div>
      <div class="co-card" id="coCard"></div>
    </div>
  </div>

  <section class="co-guide">
    <h2>The ${c.name} corridor</h2>
    <p class="lede">${c.subtitle}. Here's what to watch, and where the weather actually bites.</p>
${segHtml}
  </section>

  <section class="co-faq">
    <h2>${c.name} questions, answered</h2>
${faqHtml}
  </section>

  <div class="co-app" style="max-width:1000px;margin:16px auto 20px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border:1px solid #E4EAE6;border-radius:12px;background:#fff;box-sizing:border-box;font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif"><span style="flex:1 1 220px;font-size:14px;line-height:1.4;color:#2a333b"><b style="color:#0E1116">MileCheck app.</b> See your nearest mile marker and traffic camera, plus alerts along your route.</span><span style="display:flex;flex-wrap:wrap;gap:8px"><a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener" style="background:#0E1116;color:#fff;border-radius:10px;padding:0 16px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none">App Store</a><a href="https://play.google.com/store/apps/details?id=app.milecheck.mobile" target="_blank" rel="noopener" style="background:#0E1116;color:#fff;border-radius:10px;padding:0 16px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none">Google Play</a></span></div>

  <p class="co-related">More: <a href="../">all corridors</a> · <a href="../../passes/">mountain passes</a> · <a href="../../cameras/">all highway cameras</a>${c.states.filter(st => BRIDGE_STATE_SLUGS[st]).map(st => ` · <a href="../../bridges/${BRIDGE_STATE_SLUGS[st]}/">${STATE_NAMES[st]} drawbridges</a>`).join('')} · <a href="../../maps/">all maps</a></p>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col footer-col-brand">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;"><img src="../../assets/app-icon-60.png" alt="MileCheck" style="width:36px;height:36px;border-radius:9px;flex-shrink:0;"><p class="footer-brand" style="margin-bottom:0;">MileCheck</p></div>
          <p class="footer-tagline">Mile markers in all 50 US states.</p>
        </div>
        <div class="footer-col">
          <p class="footer-label">Get the app</p>
          <ul class="footer-list">
            <li><a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">iOS App Store</a></li>
            <li><a href="https://play.google.com/store/apps/details?id=app.milecheck.mobile" target="_blank" rel="noopener">Google Play</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <p class="footer-label">Live maps</p>
          <ul class="footer-list">
            <li><a href="../../cameras/">Highway cameras</a></li>
            <li><a href="../../closures/">Road closures map</a></li>
            <li><a href="../../fire/">Wildfire map</a></li>
            <li><a href="../../maps/">All maps</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <p class="footer-label">Help &amp; legal</p>
          <ul class="footer-list">
            <li><a href="mailto:feedback@milecheckapp.com">Send feedback</a></li>
            <li><a href="https://milecheckapp.com/milecheck-privacy/">Privacy policy</a></li>
          </ul>
        </div>
      </div>
      <p class="footer-fineprint">&copy; 2026 MileCheck LLC. Camera and condition data: state DOTs via MileCheck. Always drive to conditions and follow posted signs.</p>
    </div>
  </footer>

${sp.js}
<script>(function(){var t=document.querySelector(".nav-toggle"),n=document.querySelector(".primary-nav");if(t&&n){t.addEventListener("click",function(){n.classList.toggle("open");});document.addEventListener("click",function(e){if(!e.target.closest(".header-inner"))n.classList.remove("open");})}})();</script>

<script>
const WORKER='https://api.milecheckapp.com';
const STATES=${JSON.stringify(c.states)};
const NUM=${c.num};
const NAME=${JSON.stringify(c.name)};
const POIS=${JSON.stringify(c.pois||[])};
// Match the interstate as the LEADING token: clean "I-5"/"I5"/"005", or descriptive
// "I-15 SB Lake Mead N" (NV-style). "I-155" / "US-15" / "SR-15" correctly excluded.
function isRoute(r){r=String(r||'').toUpperCase().trim();var m=r.match(/^I[\\s-]?0*(\\d+)/);if(m)return +m[1]===NUM;var n=r.match(/^0*(\\d+)$/);if(n)return +n[1]===NUM;return false;}
const ALERT_COLORS={CL:'#DC2626',AC:'#DC2626',RW:'#F59E0B',WE:'#3B82F6',HZ:'#F97316',IN:'#DC2626',OT:'#6B7280'};
const TOUCH=('ontouchstart' in window);const RS=v=>TOUCH?Math.round(v*1.6):v;const map=L.map('comap',{gestureHandling:('ontouchstart' in window),scrollWheelZoom:true,preferCanvas:true,renderer:L.canvas({tolerance:('ontouchstart' in window)?14:6})});
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{attribution:'Esri, USGS · ${c.name} cameras &amp; conditions: state DOTs via MileCheck',maxZoom:14}).addTo(map);
map.fitBounds(${c.bounds});
const camLayer=L.layerGroup().addTo(map);
const alrLayer=L.layerGroup().addTo(map);
const poiLayer=L.layerGroup().addTo(map);
let CAMS=[], ALERTS=[], showCam=true, showAlr=true;
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
async function fetchJSON(url,tries){for(let i=0;i<tries;i++){try{const r=await fetch(url);if(r.ok)return await r.json();}catch(e){}if(i<tries-1)await new Promise(res=>setTimeout(res,1000));}return null;}
const cardEl=document.getElementById('coCard');
function showCard(html,isClosure){cardEl.className='co-card'+(isClosure?' closure':'');cardEl.innerHTML='<button class="cx" aria-label="Close">×</button>'+html;cardEl.style.display='block';cardEl.querySelector('.cx').onclick=function(){cardEl.style.display='none';};}
function camCard(c){if(c.stream)return '<div class="cc-title">'+esc(c.title)+'</div><div class="cc-meta">'+esc(c.route||NAME)+(c.mp>0?' · MP '+Math.round(c.mp):'')+' · '+c.st+' DOT · live video</div>'+'<video class="cc-img" controls muted playsinline autoplay preload="none" data-hls="'+esc(c.stream)+'"'+(c.img?' data-img="'+esc(c.img)+'" poster="'+esc(c.img)+'"':'')+' aria-label="Live video: '+esc(c.title)+'"></video>';const bust=c.img+(c.img.includes('?')?'&':'?')+'t='+Date.now();return '<div class="cc-title">'+esc(c.title)+'</div><div class="cc-meta">'+esc(c.route||NAME)+(c.mp>0?' · MP '+Math.round(c.mp):'')+' · '+c.st+' DOT</div><a href="'+c.img+'" target="_blank" rel="noopener" title="Open full image"><img class="cc-img" src="'+bust+'" alt="Live: '+esc(c.title)+'" onerror="this.alt=\\'image unavailable\\'"></a>';}
function alrTitle(a){var t=a.title||'',d=a.desc||'';if(d&&t&&d.indexOf(t.replace(/\\.$/,''))===0){return {CL:'Closure',RW:'Roadwork',AC:'Crash',WE:'Weather',HZ:'Hazard'}[a.type]||(/lane|width|restrict/i.test(d)?'Lane restriction':'Road alert');}return t;}
function alrCard(a){var pl=!liveNow(a)&&a.t0>Date.now();return (pl?'<div class="cc-meta" style="color:#92400e;font-weight:700">Planned, not in effect now. Starts '+new Date(a.t0).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'</div>':'')+'<div class="cc-title">'+esc(alrTitle(a))+'</div><div class="cc-meta">'+NAME+(a.mp>0?' · MP '+Math.round(a.mp):'')+' · '+a.st+'</div>'+(a.desc&&a.desc!==alrTitle(a)?'<div class="cc-desc">'+esc(a.desc)+'</div>':'');}
function poiCard(p){return '<div class="cc-title">▲ '+esc(p.name)+'</div><div class="cc-meta">Mountain pass on '+NAME+'</div><div class="cc-desc">Live cameras, chain status, and closures for this pass.</div><a class="cc-link" href="../../passes/'+p.slug+'/">Open '+esc(p.name)+' conditions →</a>';}
// Some state feeds (KY, NC, most of IL) publish cameras without a route field but with
// the route in the title ("I-75 at Exit 29"). Fall back to the leading route token so
// those cameras land on the corridor they sit on (2026-09-17, Leah's TN/KY report).
function routeFromTitle(t){const m=String(t||'').match(/^\\s*(?:I|US|SR)[\\s-]?(\\d{1,3})\\b/i);return m?(String(t).trim().toUpperCase().startsWith('I')?'I-':'X-')+m[1]:'';}
async function camsFor(st){const d=await fetchJSON(WORKER+'/cameras?state='+st,3);return ((d&&d.cameras)||[]).map(c=>Object.assign({},c,{route:c.route||routeFromTitle(c.title)})).filter(c=>c.isActive!==false&&+c.lat&&(c.imageUrl||c.streamUrl)&&isRoute(c.route)).map(c=>({lat:+c.lat,lon:+c.lon,title:c.title||'Traffic camera',route:c.route,mp:c.mile,img:c.imageUrl||'',stream:c.streamUrl||'',st}));}
async function alertsFor(st){const d=await fetchJSON(WORKER+'/incidents?state='+st,3);return ((d&&d['incident-reports'])||[]).filter(a=>{const rid=a.location&&a.location['route-id'];const sl=a.location&&a.location['start-location'];return isRoute(rid)&&sl&&+sl['start-lat']&&!(Date.parse(a['end-time'])<Date.now());}).map(a=>{const sl=a.location['start-location'];return {lat:+sl['start-lat'],lon:+sl['start-long'],type:a['event-type-id']||'OT',mp:sl['start-mile-marker'],title:(a.headline||a.description||a['impact-desc']||'Incident').replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim().slice(0,140),desc:(a.description||a['impact-desc']||'').replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim().slice(0,240),st,t0:Date.parse(a['start-time']||''),t1:Date.parse(a['end-time']||'')};});}
function thin(items,cellPx){const z=map.getZoom();if(z>=11||items.length<80)return items;const cell=cellPx*360/(256*Math.pow(2,z));const seen=new Set(),out=[];for(const it of items){const k=Math.round(it.lat/cell)+'|'+Math.round(it.lon/cell);if(seen.has(k))continue;seen.add(k);out.push(it);}return out;}
function draw(){
  camLayer.clearLayers();alrLayer.clearLayers();const b=map.getBounds();
  if(showCam)thin(CAMS.filter(c=>b.contains([c.lat,c.lon])),16).forEach(c=>L.circleMarker([c.lat,c.lon],{radius:RS(5),color:'#fff',weight:1.5,fillColor:'#0f7a4f',fillOpacity:.95}).on('click',()=>showCard(camCard(c),false)).addTo(camLayer));
  if(showAlr)thin(ALERTS.filter(a=>b.contains([a.lat,a.lon])),18).forEach(a=>{const cl=a.type==='CL'&&liveNow(a);L.circleMarker([a.lat,a.lon],{radius:RS(cl?9:6),color:'#fff',weight:cl?2.5:1.5,fillColor:ALERT_COLORS[a.type]||'#6B7280',fillOpacity:liveNow(a)?1:.35}).on('click',()=>showCard(alrCard(a),cl)).addTo(alrLayer);});
  const bits=[];if(showCam)bits.push('📷 '+CAMS.length+' cameras');if(showAlr)bits.push('⚠ '+ALERTS.length+' alerts');document.getElementById('coStatus').textContent=bits.length?bits.join(' · ')+' on '+NAME:'Toggle a layer to view '+NAME+' data';
}
// pass / high-point POI markers (always shown, not thinned)
POIS.forEach(p=>L.marker([p.lat,p.lon],{icon:L.divIcon({className:'',html:'<div class="poi-icon" title="'+esc(p.name)+'">▲</div>',iconSize:[26,26],iconAnchor:[13,13]}),zIndexOffset:500}).on('click',()=>showCard(poiCard(p),false)).addTo(poiLayer));
let _t=null;map.on('moveend',()=>{clearTimeout(_t);_t=setTimeout(draw,200);});
document.getElementById('tgCam').onchange=e=>{showCam=e.target.checked;draw();};
document.getElementById('tgAlr').onchange=e=>{showAlr=e.target.checked;draw();};
document.getElementById('tgPoi').onchange=e=>{if(e.target.checked)poiLayer.addTo(map);else map.removeLayer(poiLayer);};
function liveNow(a){var n=Date.now();return !(a.t0>n)&&!(a.t1<n);}
// What is closed and how completely, clause by clause. A ramp, exit, connector, shoulder or rest area
// closure is never a highway closure, even when it says "full closure". Negations and "reopened"
// count as no closure. No stated extent is unspecified, not full. ChatGPT review 3, 2026-10-08.
function closureKind(t){var r={none:0,unspecified:1,partial:2,full:3},k='none';String(t||'').toLowerCase().split(/[.;]+/).forEach(function(c){if(!/clos/.test(c)||/\\b(no|not)\\s+(a\\s+)?(full\\s+)?(closure|closed)|\\breopen/.test(c))return;var feat=/(on-?ramp|off-?ramp|\\bramps?\\b|connector|rest area|shoulder)/.test(c)||/\\bexit\\b/.test(c.replace(/\\b(near|at|past|before|after|by|from|to|between)\\s+exit\\b/g,''));var full=/(all lanes (are )?closed|roadway is closed|full closure|closed in both directions|\\b(highway|hwy|road|roadway|route|pass|interstate|(i|us|sr|ca|or|wa|id|mt|ut|co|nv|az)-?\\s?\\d+[a-z]?)\\s+(is\\s+|are\\s+)?closed\\b)/.test(c);var x=feat?'partial':full?'full':/\\blanes?\\b/.test(c)?'partial':'unspecified';if(r[x]>r[k])k=x;});return k;}
function isFullClosure(a){if(!liveNow(a))return false;return a.type==='CL'&&closureKind(a.title+' '+(a.desc||''))==='full';}
// Each state fills the tiles, map and banner as soon as its own calls return (I-75 has 6 states, 12 calls).
const camsBy=STATES.map(()=>[]),alertsBy=STATES.map(()=>[]);
function refresh(){
  CAMS=camsBy.flat();ALERTS=alertsBy.flat();
  document.getElementById('statCams').textContent=CAMS.length;document.getElementById('statAlerts').textContent=ALERTS.filter(liveNow).length;
  draw();
  const fc=ALERTS.filter(isFullClosure);
  if(fc.length){const f=fc[0];const loc=NAME+(f.mp>0?' · MP '+Math.round(f.mp):'')+' · '+f.st;const bn=document.getElementById('critBanner');bn.innerHTML='⚠ CRITICAL: '+NAME+' has '+fc.length+' active full-closure alert'+(fc.length>1?'s':'')+' — nearest at '+loc+(fc.length>1?' (and '+(fc.length-1)+' more)':'')+'. Tap a red marker on the map for details.';bn.style.display='block';}
}
Promise.all(STATES.flatMap((st,i)=>[
  camsFor(st).then(r=>{camsBy[i]=r;refresh();}),
  alertsFor(st).then(r=>{alertsBy[i]=r;refresh();})
])).catch(()=>{document.getElementById('coStatus').textContent='Live data unavailable right now — try again shortly.';});
</script>

</body>
</html>`;
}

let n=0;
for(const c of CORRIDORS){
  const dir=path.join('corridors',c.slug);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),page(c));
  n++;
  console.log('wrote corridors/'+c.slug+'/index.html  ('+c.name+', '+c.states.length+' states, '+(c.pois?c.pois.length:0)+' POIs)');
}
console.log(SPON.summary());
console.log('\nGenerated '+n+' corridor pages.');
