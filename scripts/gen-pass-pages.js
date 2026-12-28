// Generates /passes/<slug>/index.html for each mountain pass from one template.
// Shared structure = the proven Snoqualmie page; per-pass content below is unique
// (hero, closure story, extra note, FAQ) so each page stands on its own for SEO.
// Run: node scripts/gen-pass-pages.js   (writes files + prints a summary)
const fs = require('fs');
const path = require('path');
const WINTER = require('./lib/winter-titles.cjs');
const SPON = require('./lib/sponsor-slot'); // one sponsor slot above the eyebrow (2026-09-24)

// Live visibility line on every mountain roads page (2026-11-11). One string per verdict,
// {Mountain} is the mountain's full name. Swap the copy here only.
const MV_LINE = {
  OUT: '{Mountain} is visible right now.',
  PARTLY: '{Mountain} is partly visible right now.',
  HIDDEN: '{Mountain} is hidden by clouds right now.',
};
const MV_LINK_TEXT = 'View forecast';
const MV_NAMES = { rainier: 'Mount Rainier', hood: 'Mount Hood', angeles: 'Mount Angeles', baker: 'Mount Baker', sthelens: 'Mount St. Helens', denali: 'Denali', bachelor: 'Mount Bachelor', southsister: 'South Sister', adams: 'Mount Adams' };
// Fetched client-side from the mountain's Worker; the line stays hidden if the fetch fails.
const mvLine = (key) => (!MV_NAMES[key] || process.env.NO_MV_LINE) ? '' : `
    <p class="mv-live" id="mvLive" hidden style="font-size:16px;font-weight:700;margin:8px 0 4px"><span id="mvLiveTxt"></span> <a href="https://apps.apple.com/us/app/mountain-visibility-forecast/id6810003955?pt=128447811&amp;ct=roads-${key}&amp;mt=8" target="_blank" rel="noopener">${MV_LINK_TEXT}</a></p>
    <script>(function(){var L=${JSON.stringify(MV_LINE)},N=${JSON.stringify(MV_NAMES[key])};fetch('https://${key}-is-out.leahgerber93.workers.dev/data.json').then(function(r){return r.ok?r.json():null;}).then(function(j){var v=j&&j.now&&j.now.verdict;if(!L[v])return;document.getElementById('mvLiveTxt').textContent=L[v].replace('{Mountain}',N);document.getElementById('mvLive').hidden=false;}).catch(function(){});})();</script>`;

const PASSES = [
  {
    slug: 'snoqualmie', name: 'Snoqualmie Pass', route: 'I-90', state: 'WA', stateName: 'Washington',
    // Search Console 2026-09-25: "driving conditions snoqualmie pass" = 5,038 impressions, 0 clicks. Title leads with that phrase.
    // 2026-11-01: webcam / conditions / road conditions / wsdot queries, 26,928 impressions at 0.5% (scripts/lib/winter-titles.cjs).
    title: WINTER.PAGES['passes/snoqualmie'].title,
    h1: WINTER.PAGES['passes/snoqualmie'].h1,
    desc: WINTER.PAGES['passes/snoqualmie'].desc,
    ogTitle: WINTER.PAGES['passes/snoqualmie'].title,
    dot: 'WSDOT', lat: 47.3923, lon: -121.4001, r: 30, elev: '3,022 ft', dist: '~52 mi', distNote: 'east of Seattle on I-90',
    range: 'Cascade Range',
    hero: `See the summit before you drive it. Live WSDOT cameras and real-time conditions on I-90 over Snoqualmie Pass. Snow, chains, and closures as they happen. WSDOT reports about 28,000 vehicles a day over the pass, on the main route between Seattle and Eastern Washington.`,
    closes: `The pass stays open most of the year, but heavy Cascade snow and scheduled avalanche control work close I-90 over the summit several times each winter, sometimes for a couple of hours and occasionally longer. Closures can happen with little notice, which is exactly why the live cameras above are worth a look before you leave.`,
    // Reference sections + FAQ additions: ChatGPT draft 2026-09-25, sources rechecked (scripts/passes/).
    segs: [{ h: 'When it closes', p: `The pass stays open most of the year, but heavy Cascade snow and scheduled avalanche control work close I-90 over the summit several times each winter. Closures can happen with little notice, which is why the live cameras above are worth a look before you leave.` }, ...require('./passes/snoqualmie-reference.cjs').segs],
    // Snow block (2026-09-24). Nearest SNOTEL to the summit (47.4245,-121.4131) is Olallie Meadows, 3.7 mi, 4,010 ft. Resort URLs verified 2026-09-24.
    snow: { station: '672:WA:SNTL', stationName: 'Olallie Meadows', stationElev: '4,010 ft', stationNote: '3.7 miles from the summit and about 1,000 feet above it', avyCenter: 'NWAC', title: 'Snow at Snoqualmie Pass',
      resort: { name: 'The Summit at Snoqualmie', report: 'https://www.summitatsnoqualmie.com/mountain-report', tickets: 'https://www.summitatsnoqualmie.com/tickets' } },
    faq: [
      ['Is Snoqualmie Pass open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents on I-90 over the pass as red and orange markers, straight from WSDOT. For closures across the whole US, see the <a href="../../closures/">road closures map</a>. The pass shuts for avalanche control and heavy snow several times each winter.`],
      ['Are chains required on Snoqualmie Pass?', `Requirements change with conditions and are set by WSDOT for each direction. Read the restriction lines above, watch the <a href="#comap">live cameras</a> for snow and ice, and follow the posted signs. See what each restriction line means below.`],
      ['How high is Snoqualmie Pass?', `The summit is 3,022 feet, according to WSDOT. See <a href="../../cameras/">every camera in Washington and 24 other states</a> for the rest of your route.`],
      ['How far is Snoqualmie Pass from Seattle?', `About 52 miles east on I-90, roughly an hour in good conditions. Track your exact mile marker over the pass hands-free with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a> on CarPlay or Android Auto.`],
      ['How much snow is at Snoqualmie Pass right now?', `The snow block above reads the USDA SNOTEL station at Olallie Meadows, 3.7 miles from the summit at 4,010 feet. It shows depth, the change over 24 hours, snow water and temperature, updated hourly. <a href="https://www.summitatsnoqualmie.com/mountain-report" target="_blank" rel="noopener">The Summit at Snoqualmie</a> posts its own mountain report and lift status for Alpental, Summit West, Summit Central and Summit East.`],
      ...require('./passes/snoqualmie-reference.cjs').faq,
    ],
  },
  {
    slug: 'stevens', name: 'Stevens Pass', route: 'US-2', state: 'WA', stateName: 'Washington',
    dot: 'WSDOT', lat: 47.7462, lon: -121.0890, r: 30, elev: '4,061 ft', dist: '~78 mi', distNote: 'northeast of Seattle on US-2',
    range: 'Cascade Range',
    hero: `See the summit before you drive it. Live WSDOT cameras and real-time conditions on US-2 over Stevens Pass. Snow, chains, and closures in real time. It's the northern Cascade crossing between the Seattle area and Wenatchee, and home to the Stevens Pass ski area.`,
    closes: `Stevens is higher and snowier than Snoqualmie, and US-2 over the summit closes regularly through the winter for avalanche control and heavy snowfall, sometimes for extended windows when the avalanche danger is high above the highway. Check the cameras before you leave. Conditions here turn quickly.`,
    extra: { h: 'Ski traffic and snow', p: `The Stevens Pass ski resort sits right at the summit, so winter weekends stack recreational traffic on top of freight and commuters. On a snowy Saturday the combination of a chain requirement and a full parking lot can crawl the highway. The cameras show you what you're driving into before you're committed to the climb.` },
    // Snow block (2026-09-24). Stevens Pass SNOTEL sits 0.2 mi from the summit at 3,940 ft.
    snow: { station: '791:WA:SNTL', stationName: 'Stevens Pass', stationElev: '3,940 ft', stationNote: 'at the summit', avyCenter: 'NWAC', title: 'Snow at Stevens Pass',
      resort: { name: 'Stevens Pass', report: 'https://www.stevenspass.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx', tickets: 'https://www.stevenspass.com/plan-your-trip/lift-access/tickets.aspx' } },
    faq: [
      ['Is Stevens Pass open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents on US-2 over the pass, straight from WSDOT. See the <a href="../../closures/">US road closures map</a> for the bigger picture. Stevens closes for avalanche control and heavy snow several times each winter.`],
      ['Are chains required on Stevens Pass?', `Traction and chain requirements are set by WSDOT and change fast in a storm. Watch the <a href="#comap">live cameras above</a> for snow and ice, and always follow posted signs at the pass.`],
      ['How high is Stevens Pass?', `The summit is 4,061 feet on US-2 in the Cascades, higher and typically snowier than nearby Snoqualmie Pass on I-90. Compare conditions with <a href="../snoqualmie/">Snoqualmie Pass</a>.`],
      ['How far is Stevens Pass from Seattle?', `About 78 miles northeast on US-2, roughly two hours in good weather. Track your mile marker over the pass hands-free with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
      ['How much snow is at Stevens Pass right now?', `The snow block above reads the USDA SNOTEL station at the summit, 3,940 feet. It shows depth, the change over 24 hours, snow water and temperature, updated hourly. The ski area posts its own <a href="https://www.stevenspass.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx" target="_blank" rel="noopener">snow and weather report</a>.`],
    ],
  },
  {
    slug: 'siskiyou', name: 'Siskiyou Summit', route: 'I-5', state: 'OR', stateName: 'Oregon',
    dot: 'ODOT', lat: 42.0672, lon: -122.5606, r: 30, elev: '4,310 ft', dist: 'just north of', distNote: 'the California line, south of Ashland on I-5',
    range: 'Siskiyou Mountains',
    hero: `See the summit before you drive it. Live ODOT cameras and real-time conditions on I-5 over Siskiyou Summit, the highest point on Interstate 5 and the winter wildcard between Oregon and California.`,
    closes: `If any part of I-5 is going to close in winter, it's usually here. At 4,310 feet, Siskiyou Summit gets snow and ice that shut the interstate or force chain requirements several times a season. Because it's the only I-5 crossing of this range, a closure here backs up traffic for hours in both states.`,
    extra: { h: 'The high point of I-5', p: `Siskiyou Summit is the highest elevation on all 1,381 miles of Interstate 5, from Canada to Mexico. That's why it, and the Grapevine far to the south, are the two spots drivers actually have to plan around in winter. Southbound, it's the last climb before the long drop into California.` },
    faq: [
      ['Is I-5 over Siskiyou Summit open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents on I-5 over the summit, straight from ODOT. See the whole route on the <a href="../../corridors/i-5/">I-5 corridor page</a> or the <a href="../../closures/">US closures map</a>.`],
      ['Are chains required on Siskiyou Summit?', `Chain and traction requirements are set by ODOT and change with the weather. Watch the <a href="#comap">live cameras above</a> for snow and ice on the roadway, and follow posted signs. This pass can go from clear to chains-required quickly.`],
      ['What is the highest point on I-5?', `Siskiyou Summit, at 4,310 feet in southern Oregon, the highest elevation on Interstate 5. The <a href="../grapevine/">Grapevine</a> in California is the other big winter closure spot.`],
      ['Where exactly is Siskiyou Summit?', `On I-5 in southern Oregon, a few miles north of the California border and south of Ashland. Track your exact mile marker over the pass with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'grapevine', name: 'The Grapevine (Tejon Pass)', route: 'I-5', state: 'CA', stateName: 'California',
    dot: 'Caltrans', lat: 34.7947, lon: -118.8790, r: 35, elev: '4,144 ft', dist: '~40 mi', distNote: 'north of Los Angeles on I-5',
    range: 'Tehachapi Mountains',
    hero: `See the pass before you drive it. Live Caltrans cameras and real-time conditions on I-5 over the Grapevine, the steep climb over Tejon Pass between the San Joaquin Valley and Los Angeles, and the spot most likely to close Southern California's main north–south route.`,
    closes: `"The Grapevine is closed" makes the news in LA for a reason: snow and high wind shut this stretch of I-5 several times each winter, sometimes stranding traffic for hours because there's no easy detour. When a storm drops the snow level to pass elevation, this is the first place it bites.`,
    extra: { h: 'No easy way around', p: `Tejon Pass tops out at 4,144 feet, and I-5 is the only fast route over it. The alternatives add hours. That's why a Grapevine closure ripples across the whole state's freight and holiday traffic. The cameras here are the quickest way to know whether the climb is bare, wet, or white before you leave the valley or the basin.` },
    faq: [
      ['Is the Grapevine closed right now?', `The <a href="#comap">live map above</a> shows active closures and incidents on I-5 over Tejon Pass, straight from Caltrans. See the full route on the <a href="../../corridors/i-5/">I-5 corridor page</a> or the <a href="../../closures/">US closures map</a>. Snow and wind close it several times a winter.`],
      ['Why does the Grapevine close so often?', `At 4,144 feet, Tejon Pass catches snow and fierce wind when storms push through, and there's no quick detour, so Caltrans closes I-5 rather than risk it. Watch the <a href="#comap">live cameras above</a> to see conditions on the climb.`],
      ['How high is the Grapevine?', `Tejon Pass, the summit of the Grapevine, is 4,144 feet, the second big winter closure point on I-5 after <a href="../siskiyou/">Siskiyou Summit</a> in Oregon.`],
      ['Where is the Grapevine on I-5?', `About 40 miles north of Los Angeles, between the San Joaquin Valley and the LA Basin. Track your mile marker over the pass with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a> on CarPlay or Android Auto.`],
    ],
  },
  {
    slug: 'donner', name: 'Donner Pass', route: 'I-80', state: 'CA', stateName: 'California',
    dot: 'Caltrans', lat: 39.3126, lon: -120.3269, r: 30, elev: 'about 7,240 ft', dist: 'near Truckee,', distNote: 'in the Sierra Nevada on I-80',
    range: 'Sierra Nevada',
    hero: `See the summit before you drive it. Live Caltrans cameras and real-time conditions on I-80 over Donner Pass, one of the snowiest stretches of interstate in America and the main Sierra Nevada crossing between Sacramento and Reno.`,
    closes: `Donner is in a league of its own for snow. Sierra storms can drop feet in a day, and Caltrans runs chain controls and full closures on I-80 over the summit throughout the winter. When a big system lines up on the Sierra crest, this pass can close for a day or more. Check the cameras and chain status before you head up.`,
    extra: { h: 'Chain controls are the norm', p: `At about 7,240 feet, Donner Summit sees chain requirements far more often than the lower coastal passes. In a wet winter, R2 (chains on everything except AWD and 4WD with snow tires) is a regular weekend condition, not a rare event. The name comes from the Donner Party of 1846, stranded here by exactly the kind of snow the cameras now let you check from your couch.` },
    faq: [
      ['Is Donner Pass open right now?', `The box at the top of this page reads Caltrans’ closure list when you open it. If Caltrans doesn’t answer, it says so. For the storm answers in one place, see <a href="/is-i-80-open-donner-pass/">Is I-80 open over Donner Pass?</a> See the whole route on the <a href="../../corridors/i-80/">I-80 corridor page</a> or the <a href="../../closures/">US closures map</a>.`],
      ['Are chains required on Donner Pass?', `Very often in winter. The box at the top of this page shows the level Caltrans has posted right now (R1, R2 or R3), where it starts and ends, and what it means for two-wheel drive, AWD and 4WD. The signs on the road have the final word.`],
      ['How high is Donner Pass?', `The I-80 summit is about 7,240 feet in the Sierra Nevada. The old Donner Pass, on Donner Pass Road just south of it, is 7,056 feet. Both are far higher and snowier than the coastal passes. That is why chain controls here are routine, not rare.`],
      ['Where is Donner Pass?', `On I-80 in the Sierra Nevada near Truckee, between Sacramento and Reno. Track your exact mile marker over the summit with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
    ],
  },
  {
    slug: 'cajon', name: 'Cajon Pass', route: 'I-15', state: 'CA', stateName: 'California',
    dot: 'Caltrans', lat: 34.3419, lon: -117.4436, r: 22, elev: '~4,190 ft', dist: '~55 mi', distNote: 'northeast of Los Angeles on I-15',
    range: 'San Bernardino Mountains',
    hero: `See the pass before you drive it. Live Caltrans cameras and real-time conditions on I-15 over Cajon Pass, the busy gateway between the Los Angeles Basin and the High Desert, and the main route toward Las Vegas.`,
    closes: `Cajon rarely closes for its elevation alone, but it's a wind, snow, and wildfire funnel. Winter storms occasionally drop snow to the summit and force chain controls. Strong Santa Ana and canyon winds flip trucks. In fire season, blazes in the pass have shut I-15 entirely. The cameras tell you which of those, if any, you're dealing with today.`,
    extra: { h: 'The LA–Vegas chokepoint', p: `I-15 through Cajon Pass is one of the most heavily traveled mountain crossings in the country. The whole Los Angeles-to-Las Vegas flow squeezes through here, on top of daily High Desert commuters. That volume means even a minor incident on the grade backs traffic up for miles, so a quick camera check before you commit to the climb pays off.` },
    faq: [
      ['Is Cajon Pass open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents on I-15 over the pass, straight from Caltrans. For the wider picture, see the <a href="../../closures/">US road closures map</a>.`],
      ['Does it snow on Cajon Pass?', `Occasionally. At about 4,190 feet, Cajon Summit catches snow only in colder storms, but when it does, Caltrans runs chain controls on I-15. Wind and wildfire close it more often than snow. Watch the <a href="#comap">live cameras above</a>.`],
      ['How high is Cajon Pass?', `Cajon Summit on I-15 is about 4,190 feet, between the LA Basin and the High Desert around Victorville.`],
      ['Where is Cajon Pass?', `On I-15 about 55 miles northeast of Los Angeles, on the main route to Las Vegas. Track your mile marker over the grade with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a> on CarPlay or Android Auto.`],
    ],
  },
  {
    slug: 'parleys', name: 'Parleys Summit', route: 'I-80', state: 'UT', stateName: 'Utah',
    dot: 'UDOT', lat: 40.7519, lon: -111.6377, r: 20, elev: '~7,020 ft', dist: 'just east of', distNote: 'Salt Lake City on I-80',
    range: 'Wasatch Range',
    hero: `See the canyon before you drive it. Live UDOT cameras and real-time conditions on I-80 through Parleys Canyon over Parleys Summit, the main route out of Salt Lake City toward Park City and the Wasatch ski country.`,
    closes: `Parleys Canyon funnels every Salt Lake–to–Park City driver up a steep grade into Wasatch snow, and UDOT runs chain and traction restrictions here through the winter. Heavy snow and blowing snow in the canyon can slow it to a crawl or close it, and truck restrictions are common when the grade turns icy. Check the cameras before you head up.`,
    extra: { h: 'Ski-country commute', p: `On a snowy morning, Parleys stacks resort-bound traffic, freight, and commuters onto the same steep grade. That is why a single spun-out truck can back the canyon up for miles. At about 7,020 feet at the summit, conditions here can be completely different from the dry valley floor a few minutes behind you.` },
    // Snow + plows (2026-09-24). Parleys Summit SNOTEL 0.8 mi from the summit, 7,590 ft. Plows from the Worker /plows?state=UT (UDOT servicevehicles).
    snow: { station: '684:UT:SNTL', stationName: 'Parleys Summit', stationElev: '7,590 ft', stationNote: 'less than a mile from the summit', avyCenter: 'UAC', title: 'Snow at Parleys Summit' },
    plows: { states: ['UT'], agency: 'UDOT' },
    faq: [
      ['Is Parleys Canyon (I-80) open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents on I-80 through Parleys, straight from UDOT. See the whole route on the <a href="../../corridors/i-80/">I-80 corridor page</a> or the <a href="../../closures/">US closures map</a>.`],
      ['Are chains or snow tires required on Parleys Summit?', `UDOT sets traction and chain restrictions in Parleys Canyon through the winter, and they change with each storm. Watch the <a href="#comap">live cameras above</a> for snow on the grade and follow posted restrictions.`],
      ['How high is Parleys Summit?', `About 7,020 feet on I-80 in the Wasatch Range, high enough that the summit can be in a snowstorm while Salt Lake City stays dry.`],
      ['Where is Parleys Summit?', `On I-80 just east of Salt Lake City, at the top of Parleys Canyon toward Park City. Track your mile marker up the canyon with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a>.`],
      ['Where are the plows?', `The Snowplows list above shows UDOT plow positions within the map radius, updated about every minute. The map draws each one as an arrow pointing the way it is heading. Parked trucks are listed too.`],
    ],
  },
  {
    slug: 'eisenhower', name: 'Eisenhower Tunnel', route: 'I-70', state: 'CO', stateName: 'Colorado',
    dot: 'CDOT', lat: 39.6767, lon: -105.9364, r: 22, elev: '11,158 ft', dist: '~60 mi', distNote: 'west of Denver on I-70',
    range: 'Continental Divide',
    hero: `See the tunnel before you drive it. Live CDOT cameras and real-time conditions on I-70 at the Eisenhower–Johnson Memorial Tunnels, the highest point on the U.S. Interstate Highway System and the main route from Denver to Colorado's ski country.`,
    closes: `The tunnel bores through the Continental Divide, so it doesn't close for snow the way an open summit does. The approaches on both sides do, for avalanche control, whiteout conditions, and the crashes that pile up on a steep, high-altitude grade in bad weather. Chain law and traction law restrictions on I-70 through this stretch are common all winter, and holiday ski traffic can back the approaches up for miles even in clear weather.`,
    extra: { h: 'The highest point on the Interstate System', p: `At 11,158 feet, the Eisenhower Tunnel is the highest elevation reached anywhere on the U.S. Interstate Highway System. Air is noticeably thinner here, grades are steep on both approaches, and the westbound bore (Eisenhower) and eastbound bore (Johnson) are close enough together that an incident in one often slows traffic in both.` },
    // Snow + plows (2026-09-24). Loveland Basin SNOTEL 1.8 mi from the tunnel, 11,410 ft. Plows from /plows?state=CO (COtrip snowPlows).
    snow: { station: '602:CO:SNTL', stationName: 'Loveland Basin', stationElev: '11,410 ft', stationNote: 'about 2 miles from the tunnel', avyCenter: 'CAIC', title: 'Snow at the Eisenhower Tunnel' },
    plows: { states: ['CO'], agency: 'CDOT' },
    faq: [
      ['Is the Eisenhower Tunnel open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents on I-70 through the tunnel and its approaches, straight from CDOT. See the whole route on the <a href="../../corridors/i-70/">I-70 corridor page</a> or the <a href="../../closures/">US closures map</a>. Closures here are usually avalanche control or weather on the approach grades, not the tunnel itself.`],
      ['Are chains required at the Eisenhower Tunnel?', `CDOT sets traction and chain law restrictions on I-70 through this stretch, and they tighten fast in a storm. Watch the <a href="#comap">live cameras above</a> for conditions on the approach grades, and always follow posted signs.`],
      ['How high is the Eisenhower Tunnel?', `11,158 feet, the highest point on the U.S. Interstate Highway System. Compare it with <a href="../vail/">Vail Pass</a> further west on the same corridor.`],
      ['How far is the Eisenhower Tunnel from Denver?', `About 60 miles west on I-70. Track your mile marker through the tunnel and over the Divide with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a> on CarPlay or Android Auto.`],
      ['Where are the plows?', `The Snowplows list above shows CDOT plow positions within the map radius, updated about every minute. The map draws each one as an arrow pointing the way it is heading. Parked trucks are listed too.`],
    ],
  },
  {
    slug: 'vail', name: 'Vail Pass', route: 'I-70', state: 'CO', stateName: 'Colorado',
    dot: 'CDOT', lat: 39.5264, lon: -106.2136, r: 22, elev: '10,662 ft', dist: '~100 mi', distNote: 'west of Denver on I-70',
    range: 'Gore Range',
    hero: `See the summit before you drive it. Live CDOT cameras and real-time conditions on I-70 over Vail Pass, the high, exposed crossing between Copper Mountain and Vail on Colorado's busiest mountain corridor.`,
    closes: `Vail Pass sits well above treeline on both approaches, so it takes the full force of Rocky Mountain storms with little wind protection. Heavy snow, whiteouts, and avalanche control work close I-70 here several times most winters, sometimes for hours at a stretch. It's also one of the most crash-prone stretches on the corridor when a storm hits during peak ski traffic.`,
    extra: { h: 'The exposed stretch of I-70', p: `Unlike the tunneled crossing at the <a href="../eisenhower/">Eisenhower Tunnel</a> 40 miles east, Vail Pass is a fully exposed summit. The highway climbs into open alpine terrain with no tree cover to block wind and blowing snow. That's why it's often the first part of the Denver-to-Vail drive to see a chain law or full closure when a storm rolls in.` },
    // Snow + plows (2026-09-24). Copper Mountain SNOTEL 3.4 mi from the summit, 10,500 ft.
    snow: { station: '415:CO:SNTL', stationName: 'Copper Mountain', stationElev: '10,500 ft', stationNote: 'about 3 miles from the summit', avyCenter: 'CAIC', title: 'Snow at Vail Pass' },
    plows: { states: ['CO'], agency: 'CDOT' },
    faq: [
      ['Is Vail Pass open right now?', `The <a href="#comap">live map above</a> shows active closures and incidents on I-70 over the pass, straight from CDOT. See the whole route on the <a href="../../corridors/i-70/">I-70 corridor page</a> or the <a href="../../closures/">US closures map</a>. Vail Pass closes for avalanche control and heavy snow several times most winters.`],
      ['Are chains required on Vail Pass?', `CDOT sets traction and chain law restrictions on I-70 over the summit, and they change fast in a storm. This is one of the more frequently restricted stretches on the corridor. Watch the <a href="#comap">live cameras above</a> and follow posted signs.`],
      ['How high is Vail Pass?', `10,662 feet, lower than the <a href="../eisenhower/">Eisenhower Tunnel</a> 40 miles east, but more exposed to wind and blowing snow since it's an open summit, not a tunnel.`],
      ['How far is Vail Pass from Denver?', `About 100 miles west on I-70. Track your mile marker over the summit with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a> on CarPlay or Android Auto.`],
      ['Where are the plows?', `The Snowplows list above shows CDOT plow positions within the map radius, updated about every minute. The map draws each one as an arrow pointing the way it is heading. Parked trucks are listed too.`],
    ],
  },
  // ---- Rockies + Wyoming (2026-10-26, Mile Check Maps session) ----
  // SNOTEL triplets read from the NRCS AWDB API 2026-10-26. CAIC covers all of Colorado.
  {
    slug: 'wolf-creek', name: 'Wolf Creek Pass', route: 'US-160', state: 'CO', stateName: 'Colorado',
    title: 'Wolf Creek Pass road conditions, chains and cameras now | MileCheck', ogTitle: 'Wolf Creek Pass road conditions | MileCheck', h1: 'Wolf Creek Pass road conditions right now',
    dot: 'CDOT', lat: 37.4829, lon: -106.8017, r: 30, elev: '10,857 ft', dist: '~23 mi', distNote: 'northeast of Pagosa Springs on US-160',
    range: 'San Juan Mountains',
    hero: `Live CDOT road alerts, snow and plow positions on US-160 over Wolf Creek Pass, between Pagosa Springs and South Fork. Wolf Creek Ski Area sits at the summit.`,
    closes: `Wolf Creek Pass gets more snow than almost any other Colorado highway pass, and CDOT closes US-160 here for avalanche control and storms several times most winters. The west side drops steeply toward Pagosa Springs with sharp curves, and the chain law is common in a storm.`,
    extra: { h: 'Ski area at the summit', p: `The Wolf Creek Ski Area entrance is right at the summit, so weekend ski traffic and freight share the top of the pass. CDOT's cameras at the summit aren't in MileCheck's feed yet, so the map shows alerts, snow and plows.` },
    snow: { station: '874:CO:SNTL', stationName: 'Wolf Creek Summit', stationElev: '10,930 ft', stationNote: 'at the summit', avyCenter: 'CAIC', title: 'Snow at Wolf Creek Pass',
      resort: { name: 'Wolf Creek Ski Area', site: 'https://wolfcreekski.com/' } },
    plows: { states: ['CO'], agency: 'CDOT' },
    faq: [
      ['Is Wolf Creek Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US-160 near the summit, from CDOT. See the <a href="../../road-conditions/colorado/">Colorado road conditions map</a>.`],
      ['Is the chain law on for Wolf Creek Pass?', `CDOT sets the traction and chain law on US-160 and posts it on signs and COtrip. It changes quickly in a storm.`],
      ['How high is Wolf Creek Pass?', `The summit is 10,857 feet on US-160. Compare <a href="../monarch/">Monarch Pass</a> on US-50.`],
      ['How much snow is at Wolf Creek Pass?', `The snow block above reads the USDA SNOTEL station at the summit, 10,930 feet, updated hourly. See the <a href="../../ski/wolf-creek/">Wolf Creek ski page</a>.`],
    ],
  },
  {
    slug: 'monarch', name: 'Monarch Pass', route: 'US-50', state: 'CO', stateName: 'Colorado',
    title: 'Monarch Pass road conditions, chains and cameras now | MileCheck', ogTitle: 'Monarch Pass road conditions | MileCheck', h1: 'Monarch Pass road conditions right now',
    dot: 'CDOT', lat: 38.4967, lon: -106.3253, r: 30, elev: '11,312 ft', dist: '~18 mi', distNote: 'west of Poncha Springs on US-50',
    range: 'Sawatch Range',
    hero: `Live CDOT road alerts, snow and plow positions on US-50 over Monarch Pass, between Salida and Gunnison. Monarch Mountain ski area sits just below the summit on the east side.`,
    closes: `Monarch Pass crosses the Continental Divide at 11,312 feet. CDOT closes US-50 here for heavy snow and crashes in winter, and the chain law is common on both sides. There is no easy detour, so a closure can mean a long wait or a long way around.`,
    extra: { h: 'Monarch Mountain', p: `Monarch Mountain's entrance is on US-50 a short way below the summit on the Salida side. CDOT's cameras at the summit aren't in MileCheck's feed yet, so the map shows alerts, snow and plows.` },
    snow: { station: '701:CO:SNTL', stationName: 'Porphyry Creek', stationElev: '10,790 ft', stationNote: 'about a mile from the summit', avyCenter: 'CAIC', title: 'Snow at Monarch Pass',
      resort: { name: 'Monarch Mountain', site: 'https://www.skimonarch.com/' } },
    plows: { states: ['CO'], agency: 'CDOT' },
    faq: [
      ['Is Monarch Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US-50 near the summit, from CDOT. See the <a href="../../road-conditions/colorado/">Colorado road conditions map</a>.`],
      ['Is the chain law on for Monarch Pass?', `CDOT sets the traction and chain law on US-50 and posts it on signs and COtrip.`],
      ['How high is Monarch Pass?', `The summit is 11,312 feet on US-50, on the Continental Divide. Compare <a href="../wolf-creek/">Wolf Creek Pass</a> on US-160.`],
      ['How far is Monarch Pass from Salida?', `About 22 miles west of Salida on US-50, through Poncha Springs.`],
    ],
  },
  {
    slug: 'i80-wyoming', name: 'I-80 Summit (Laramie)', route: 'I-80', state: 'WY', stateName: 'Wyoming',
    title: WINTER.PAGES['passes/i80-wyoming'].title, ogTitle: WINTER.PAGES['passes/i80-wyoming'].title, h1: WINTER.PAGES['passes/i80-wyoming'].h1, desc: WINTER.PAGES['passes/i80-wyoming'].desc, // Sherman Hill: 2026-11-01
    dot: 'WYDOT', lat: 41.2367, lon: -105.4369, r: 30, elev: '8,640 ft', dist: '~8 mi', distNote: 'southeast of Laramie on I-80',
    range: 'Laramie Mountains', markerLabel: 'I-80 Summit · 8,640 ft',
    hero: `Live WYDOT road alerts and snow on I-80 over the summit between Laramie and Cheyenne, the highest point on I-80.`,
    closes: `WYDOT closes I-80 between Laramie and Cheyenne for snow, blowing snow and high wind several times most winters, and the stretch west of Laramie toward Arlington and Elk Mountain closes for wind even more often. High-profile vehicles are often restricted before the full closure. Read <a href="../../why-does-i-80-close-in-wyoming/">why I-80 closes in Wyoming</a>.`,
    extra: { h: 'Wind is the main reason', p: `On this part of I-80 the closures come from wind and blowing snow more than from deep snow. Light, high-profile trailers are the first to be restricted. WYDOT's cameras aren't in MileCheck's feed yet, so the map shows alerts and snow.` },
    snow: { station: '1045:WY:SNTL', stationName: 'Crow Creek', stationElev: '8,320 ft', stationNote: 'about 3 miles east of the summit', title: 'Snow at the I-80 summit' },
    faq: [
      ['Is I-80 open between Laramie and Cheyenne?', `The <a href="#comap">live map above</a> shows closures and incidents on I-80 near the summit, from WYDOT. See the <a href="../../road-conditions/wyoming/">Wyoming road conditions map</a>.`],
      ['Why does I-80 close in Wyoming?', `Mostly wind and blowing snow. See <a href="../../why-does-i-80-close-in-wyoming/">why I-80 closes in Wyoming</a>.`],
      ['How high is the I-80 summit?', `8,640 feet, between Laramie and Cheyenne, the highest point on I-80. Compare <a href="../donner/">Donner Pass</a> and <a href="../parleys/">Parleys Summit</a>.`],
      ['How far is the summit from Laramie?', `About 8 miles southeast on I-80, and about 40 miles west of Cheyenne.`],
    ],
  },
  // ---- PNW winter additions (2026-10-25, Mile Check Maps session) ----
  // Summit coordinates and elevations: WSDOT/ODOT/ITD pass pages and USGS GNIS.
  // SNOTEL triplets, elevations and coordinates read from the NRCS AWDB API 2026-10-25.
  // Avalanche centers checked on api.avalanche.org 2026-10-25 (NWAC Mt Hood zone, COAA, IPAC).
  {
    slug: 'mt-hood', name: 'Government Camp (Mt Hood)', route: 'US-26', state: 'OR', stateName: 'Oregon',
    dot: 'ODOT', lat: 45.3029, lon: -121.7421, r: 30, elev: '3,980 ft', dist: '~55 mi', distNote: 'east of Portland on US-26',
    range: 'Cascade Range', markerLabel: 'Government Camp · 3,980 ft',
    hero: `Live ODOT cameras and road alerts on US-26 through Government Camp and OR-35 toward Mt Hood Meadows. This is the drive from Portland to Timberline, Skibowl and Meadows.`,
    closes: `US-26 rarely closes for long, but chains or traction tires are often required over Government Camp in a storm, and crashes on the climb from Rhododendron stop traffic both ways. OR-35 over Bennett Pass to Meadows sees the same requirements. Check the cameras before you leave Sandy.`,
    extra: { h: 'Ski traffic and Sno-Parks', p: `Weekend mornings bring Portland ski traffic into Government Camp all at once. Oregon also requires a Sno-Park permit to park at most winter lots on the mountain from November through April. To check whether Hood is out before you go, see <a href="../../mountains/hood/">Is Mt Hood out?</a>` },
    snow: { station: '651:OR:SNTL', stationName: 'Mt Hood Test Site', stationElev: '5,380 ft', stationNote: 'near Mt Hood Meadows, about 1,400 feet above Government Camp', avyCenter: 'NWAC', title: 'Snow on Mt Hood',
      resort: { name: 'Mt Hood Meadows', site: 'https://www.skihood.com/' } },
    faq: [
      ['Is US-26 to Mt Hood open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US-26 and OR-35 from ODOT. See every camera on the <a href="../../cameras/oregon/">Oregon cameras page</a>.`],
      ['Do I need chains to drive to Mt Hood?', `ODOT sets chain and traction tire requirements over Government Camp and posts them on signs and TripCheck. Carry chains from November through March.`],
      ['How far is Mt Hood from Portland?', `Government Camp is about 55 miles east of Portland on US-26, roughly an hour and a quarter in good weather.`],
      ['How much snow is on Mt Hood right now?', `The snow block above reads the USDA SNOTEL station near Mt Hood Meadows at 5,380 feet, updated hourly. Resort pages: <a href="../../ski/mt-hood-meadows/">Mt Hood Meadows</a> and <a href="../../ski/timberline/">Timberline</a>.`],
    ],
  },
  {
    slug: 'santiam', name: 'Santiam Pass', route: 'US-20', state: 'OR', stateName: 'Oregon',
    dot: 'ODOT', lat: 44.4258, lon: -121.8547, r: 30, elev: '4,817 ft', dist: '~40 mi', distNote: 'northwest of Bend on US-20',
    range: 'Cascade Range',
    hero: `Live ODOT cameras and road alerts on US-20 over Santiam Pass, the main winter route between the Willamette Valley and Bend. Hoodoo ski area sits at the summit.`,
    closes: `Santiam Pass is one of Oregon's busiest Cascade crossings in winter. ODOT often requires chains or traction tires at the summit during storms, and crashes on the grades on either side can close the highway for hours. OR-22 from Salem joins US-20 at Santiam Junction, west of the summit.`,
    extra: { h: 'Hoodoo and the summit', p: `Hoodoo's turnoff is right at the summit, so ski traffic merges with freight there on winter weekends.` },
    snow: { station: '526:OR:SNTL', stationName: 'Hogg Pass', stationElev: '4,800 ft', stationNote: 'about half a mile from the summit', avyCenter: 'COAA', title: 'Snow at Santiam Pass',
      resort: { name: 'Hoodoo', site: 'https://www.hoodoo.com/' } },
    faq: [
      ['Is Santiam Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US-20 near the summit, from ODOT. See every camera on the <a href="../../cameras/oregon/">Oregon cameras page</a>.`],
      ['Are chains required on Santiam Pass?', `ODOT sets chain requirements at the summit and posts them on signs and TripCheck. They change quickly in a storm.`],
      ['How high is Santiam Pass?', `The summit is 4,817 feet on US-20. Compare <a href="../willamette/">Willamette Pass</a> on OR-58 to the south.`],
      ['How far is Santiam Pass from Bend?', `About 40 miles northwest on US-20 through Sisters.`],
    ],
  },
  {
    slug: 'willamette', name: 'Willamette Pass', route: 'OR-58', state: 'OR', stateName: 'Oregon',
    dot: 'ODOT', lat: 43.5916, lon: -122.0377, r: 30, elev: '5,128 ft', dist: '~69 mi', distNote: 'southeast of Eugene on OR-58',
    range: 'Cascade Range',
    hero: `Live ODOT cameras and road alerts on OR-58 over Willamette Pass, the route from Eugene to US-97 and the Willamette Pass ski area.`,
    closes: `OR-58 is a major freight route between I-5 and US-97, so storms here bring chain requirements and truck spinouts on the grades. The summit is higher than Santiam Pass and holds snow longer into spring.`,
    extra: { h: 'Ski area at the summit', p: `Willamette Pass Resort sits on OR-58 at the summit. Salt Creek Falls and the Gold Lake Sno-Park are nearby winter stops.` },
    snow: { station: '729:OR:SNTL', stationName: 'Salt Creek Falls', stationElev: '4,220 ft', stationNote: 'about 4 miles west of the summit and 900 feet below it', avyCenter: 'COAA', title: 'Snow at Willamette Pass',
      resort: { name: 'Willamette Pass Resort', site: 'https://www.willamettepass.ski/' } },
    faq: [
      ['Is Willamette Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on OR-58 near the summit, from ODOT. See the <a href="../../cameras/oregon/">Oregon cameras page</a>.`],
      ['Are chains required on Willamette Pass?', `ODOT sets chain requirements on OR-58 and posts them on signs and TripCheck.`],
      ['How high is Willamette Pass?', `The summit is 5,128 feet on OR-58. Compare <a href="../santiam/">Santiam Pass</a> to the north.`],
      ['How far is Willamette Pass from Eugene?', `About 69 miles southeast on OR-58 through Oakridge.`],
    ],
  },
  {
    slug: 'lookout', name: 'Lookout Pass', route: 'I-90', state: 'ID', states: ['ID', 'MT'], stateName: 'Idaho and Montana',
    dot: 'ITD and MDT', lat: 47.4567, lon: -115.6967, r: 30, elev: '4,710 ft', dist: '~105 mi', distNote: 'east of Spokane on I-90',
    range: 'Bitterroot Range',
    hero: `Live cameras and road alerts on I-90 over Lookout Pass on the Idaho and Montana line, from ITD and MDT. Lookout Pass Ski Area sits right off the interstate at the summit.`,
    closes: `Lookout Pass is a steep freight climb on I-90, and winter storms bring chain requirements for trucks and slow traffic on both grades. Fourth of July Pass, west of Coeur d'Alene, is a lower climb on the same drive.`,
    extra: { h: 'Freight and ski traffic', p: `I-90 here is the main truck route between the Northwest and Montana. The ski area exit is at the summit, so skiers merge with freight at the top of the grade.` },
    snow: { station: '594:ID:SNTL', stationName: 'Lookout', stationElev: '5,180 ft', stationNote: 'less than a mile from the summit', avyCenter: 'IPAC', title: 'Snow at Lookout Pass',
      resort: { name: 'Lookout Pass Ski Area', site: 'https://skilookout.com/' } },
    faq: [
      ['Is I-90 over Lookout Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on I-90 near the summit, from ITD and MDT. See the <a href="../../cameras/idaho/">Idaho cameras page</a>.`],
      ['Are chains required on Lookout Pass?', `Idaho and Montana set chain requirements for commercial vehicles on I-90 in winter storms and post them on signs and 511.`],
      ['How high is Lookout Pass?', `The summit is 4,710 feet on I-90 at the Idaho and Montana line.`],
      ['How far is Lookout Pass from Spokane?', `About 105 miles east on I-90 through Coeur d'Alene and Wallace.`],
    ],
  },
  {
    slug: 'white', name: 'White Pass', route: 'US-12', state: 'WA', stateName: 'Washington',
    dot: 'WSDOT', lat: 46.6378, lon: -121.3906, r: 30, elev: '4,500 ft', dist: '~55 mi', distNote: 'west of Yakima on US-12',
    range: 'Cascade Range',
    hero: `Live WSDOT cameras and road alerts on US-12 over White Pass, the southern Cascade crossing between Yakima and I-5. White Pass ski area sits at the summit.`,
    closes: `WSDOT often requires traction tires or chains at the summit in storms, and US-12 can close for avalanche control or collisions. Chinook and Cayuse passes to the north close for the winter, so White Pass is the only open crossing south of Snoqualmie near Rainier.`,
    extra: { h: 'Ski area at the summit', p: `The ski area is right at the summit, so winter weekends bring Yakima and Tri-Cities traffic to the top of the pass. Rainier is in view from the top. See <a href="../../mountains/rainier/">Is Rainier out?</a>` },
    snow: { station: '863:WA:SNTL', stationName: 'White Pass E.S.', stationElev: '4,440 ft', stationNote: 'about half a mile from the summit', avyCenter: 'NWAC', title: 'Snow at White Pass',
      resort: { name: 'White Pass', site: 'https://skiwhitepass.com/' } },
    faq: [
      ['Is White Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US-12 near the summit, from WSDOT. See <a href="../../seasonal/chinook-pass/">Chinook Pass</a> for the winter closure to the north.`],
      ['Are chains required on White Pass?', `WSDOT sets traction and chain requirements at the summit and posts them on signs and its pass report.`],
      ['How high is White Pass?', `The summit is about 4,500 feet on US-12. Compare <a href="../stevens/">Stevens</a> and <a href="../snoqualmie/">Snoqualmie</a>.`],
      ['How far is White Pass from Yakima?', `About 55 miles west on US-12.`],
    ],
  },
  {
    slug: 'mt-baker-highway', name: 'Mt Baker Highway', route: 'SR-542', state: 'WA', stateName: 'Washington',
    dot: 'WSDOT', lat: 48.8616, lon: -121.6797, r: 30, elev: '4,200 ft', dist: '~56 mi', distNote: 'east of Bellingham on SR-542',
    range: 'Cascade Range', markerLabel: 'Mt Baker Ski Area · 4,200 ft',
    hero: `Live WSDOT cameras and road alerts on SR-542, the Mt Baker Highway from Bellingham through Glacier to the Mt Baker Ski Area.`,
    closes: `SR-542 is plowed to the ski area all winter. The last miles past the ski area to Artist Point close for the season, usually from fall until midsummer. Above Glacier the road is narrow and winding, and WSDOT often requires traction tires or chains in storms.`,
    extra: { h: 'Before you leave Glacier', p: `Glacier is the last town with services on the way up. Cell coverage is spotty above it. WSDOT runs no traffic cameras on SR-542 (checked October 2026), so the map shows alerts only. To see whether Baker is out today, use the <a href="../../mountains/baker/">Mt Baker view page</a>.` },
    snow: { station: '909:WA:SNTL', stationName: 'Wells Creek', stationElev: '4,040 ft', stationNote: 'about 6 miles west of the ski area', avyCenter: 'NWAC', title: 'Snow on Mt Baker',
      resort: { name: 'Mt Baker Ski Area', site: 'https://www.mtbaker.us/' } },
    faq: [
      ['Is the Mt Baker Highway open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on SR-542 from WSDOT. The road past the ski area to Artist Point closes seasonally. See <a href="../../seasonal/artist-point/">Artist Point</a>.`],
      ['Do I need chains to drive to Mt Baker?', `WSDOT sets traction and chain requirements on SR-542 above Glacier in winter and posts them on signs.`],
      ['How far is Mt Baker Ski Area from Bellingham?', `About 56 miles east on SR-542, roughly 75 minutes in good weather.`],
      ['How much snow is at Mt Baker right now?', `The snow block above reads the USDA SNOTEL station at Wells Creek, 4,040 feet. See the <a href="../../ski/mt-baker/">Mt Baker ski page</a> and the <a href="../../mountains/baker/">Mt Baker view page</a>.`],
    ],
  },
  // ---- Winter search additions (2026-11-01) --------------------------------------
  // Added because Search Console showed no page for these passes. Elevations: Loveland 11,990 ft and Berthoud 11,307 ft
  // (Wikipedia, CDOT-linked hazmat study), Teton 8,431 ft, Togwotee 9,658 ft, Echo Summit 7,380 ft (Wikipedia infobox),
  // Blewett 4,102 ft (Wikipedia list of Washington passes). Secondary sources: no agency page states an elevation. Checked 2026-11-01.
  // SNOTEL triplets read from the NRCS AWDB API 2026-11-01. Avalanche centers: BTAC and SAC confirmed on api.avalanche.org.
  {
    noPrint: true, // no printable map sheet yet (scripts/gen-map-sheets.mjs)
    slug: 'loveland', name: 'Loveland Pass', route: 'US-6', state: 'CO', stateName: 'Colorado',
    title: 'Loveland Pass road conditions, chains and closures today | MileCheck', ogTitle: 'Loveland Pass road conditions today | MileCheck', h1: 'Loveland Pass road conditions today',
    desc: 'Is Loveland Pass open? Today’s US 6 road conditions from CDOT, closures, snow and plow positions, and why hazmat trucks use this road instead of the Eisenhower Tunnel.',
    dot: 'CDOT', lat: 39.6639, lon: -105.8786, r: 24, elev: '11,990 ft', dist: '~60 mi', distNote: 'west of Denver via I-70 and US-6',
    range: 'Continental Divide', markerLabel: 'Loveland Pass · 11,990 ft',
    hero: `Live CDOT road alerts, snow and plow positions on US 6 over Loveland Pass, the Continental Divide crossing between Keystone and the Interstate 70 exit east of the Eisenhower Tunnel.`,
    closes: `CDOT closes US 6 over Loveland Pass for storms, avalanche control and crashes. The road is two lanes and climbs above treeline on both sides, so wind and blowing snow reach it fast. When it closes, drivers who are allowed through the tunnel use I-70 instead.`,
    extra: { h: 'Why trucks with hazardous materials use this road', p: `Under Colorado law, vehicles carrying hazardous materials are not allowed through the Eisenhower Tunnel under normal conditions. They are routed over Loveland Pass on US 6. When the pass is closed, CDOT can escort hazmat vehicles through the tunnel in convoys. Source: <a href="https://www.codot.gov/travel/ejmt/assets/ExecutiveSummaryHazMatStudy.pdf" target="_blank" rel="noopener">CDOT hazmat study, executive summary</a>.` },
    snow: { station: '602:CO:SNTL', stationName: 'Loveland Basin', stationElev: '11,410 ft', stationNote: 'about 1.5 miles from the summit', avyCenter: 'CAIC', title: 'Snow at Loveland Pass' },
    plows: { states: ['CO'], agency: 'CDOT' },
    faq: [
      ['Is Loveland Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US 6 near the summit, from CDOT, and the box above it says what the CDOT feed listed at the last update. See the <a href="../../road-conditions/colorado/">Colorado road conditions map</a>.`],
      ['Are chains required on Loveland Pass?', `CDOT sets traction and chain law restrictions and posts them on signs and COtrip. Restrictions can change during a storm. See <a href="../../chain-laws/colorado/">Colorado chain laws</a> for what each level means.`],
      ['How high is Loveland Pass?', `About 11,990 feet on US 6, higher than the 11,158-foot <a href="../eisenhower/">Eisenhower Tunnel</a> just north of it.`],
      ['Why do trucks drive over Loveland Pass?', `Vehicles carrying hazardous materials are not allowed through the Eisenhower Tunnel and are routed over the pass, according to CDOT's hazmat study.`],
      ['Where are the plows?', `The Snowplows list above shows the latest CDOT plow positions MileCheck received within the map radius. Parked trucks are listed too.`],
    ],
  },
  {
    noPrint: true, // no printable map sheet yet (scripts/gen-map-sheets.mjs)
    slug: 'berthoud', name: 'Berthoud Pass', route: 'US-40', state: 'CO', stateName: 'Colorado',
    title: 'Berthoud Pass road conditions, chains and closures today | MileCheck', ogTitle: 'Berthoud Pass road conditions today | MileCheck', h1: 'Berthoud Pass road conditions today',
    desc: 'Is Berthoud Pass open? Today’s US 40 road conditions from CDOT, avalanche closures, snow, chain law and plow positions between Winter Park and I-70.',
    dot: 'CDOT', lat: 39.7981, lon: -105.7778, r: 24, elev: '11,307 ft', dist: '~52 mi', distNote: 'west of Denver via I-70 and US-40',
    range: 'Front Range', markerLabel: 'Berthoud Pass · 11,307 ft',
    hero: `Live CDOT road alerts, snow and plow positions on US 40 over Berthoud Pass, the road between Empire on I-70 and Winter Park.`,
    closes: `US 40 over Berthoud Pass closes for avalanche control and after slides. Mapped avalanche paths cross the highway, and on January 14, 2024 a slide hit ten vehicles, with no injuries reported. CDOT also runs an automated system that sets off one of the paths.`,
    extra: { h: 'When it closes, the way around is long', p: `A closure on Berthoud Pass cuts off the quick link between the Denver area and Winter Park. In the 2024 closure CDOT pointed drivers west on US 40 to Colorado 9, then south to I-70. Check the closure first, because that route adds a lot of time. Sources: <a href="https://en.wikipedia.org/wiki/Berthoud_Pass" target="_blank" rel="noopener">Berthoud Pass</a>, <a href="https://www.summitdaily.com/news/avalanche-snags-10-vehicles-on-berthoud-pass-causing-lengthy-closure/" target="_blank" rel="noopener">Summit Daily</a>.` },
    snow: { station: '335:CO:SNTL', stationName: 'Berthoud Summit', stationElev: '11,300 ft', stationNote: 'at the summit', avyCenter: 'CAIC', title: 'Snow at Berthoud Pass' },
    plows: { states: ['CO'], agency: 'CDOT' },
    faq: [
      ['Is Berthoud Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US 40 near the summit, from CDOT, and the box above it says what the CDOT feed listed at the last update. See the <a href="../../road-conditions/colorado/">Colorado road conditions map</a>.`],
      ['Are chains required on Berthoud Pass?', `CDOT sets traction and chain law restrictions and posts them on signs and COtrip. See <a href="../../chain-laws/colorado/">Colorado chain laws</a> for what each level means.`],
      ['How high is Berthoud Pass?', `About 11,307 feet on US 40. Compare <a href="../loveland/">Loveland Pass</a> and <a href="../eisenhower/">the Eisenhower Tunnel</a> on the same side of the Divide.`],
      ['Why does Berthoud Pass close?', `Avalanche control, slides across the highway, heavy snow and crashes.`],
      ['Where are the plows?', `The Snowplows list above shows the latest CDOT plow positions MileCheck received within the map radius. Parked trucks are listed too.`],
    ],
  },
  {
    noPrint: true, // no printable map sheet yet (scripts/gen-map-sheets.mjs)
    slug: 'teton', name: 'Teton Pass', route: 'WY-22', state: 'WY', states: ['WY', 'ID'], stateName: 'Wyoming and Idaho',
    title: 'Teton Pass road conditions, closures and cameras today | MileCheck', ogTitle: 'Teton Pass road conditions today | MileCheck', h1: 'Teton Pass road conditions today',
    desc: 'Is Teton Pass open? Today’s WY 22 and ID 33 road conditions between Jackson and Victor from WYDOT and Idaho 511, closures, snow, and the 10 percent grade.',
    dot: 'WYDOT', lat: 43.4986, lon: -110.9511, r: 24, elev: '8,431 ft', dist: '~12 mi', distNote: 'west of Jackson on WY-22',
    range: 'Teton Range', markerLabel: 'Teton Pass · 8,431 ft',
    hero: `Live road alerts and snow on WY 22 over Teton Pass, the steep link between Jackson, Wyoming and Victor, Idaho. Wyoming 22 becomes Idaho 33 at the state line.`,
    closes: `WYDOT closes the pass for snow, slides and crashes, and a closure strands commuters who live in Idaho and work in Jackson. Signs on the descent warn of a 10 percent grade. If you tow or drive a large vehicle, check WYDOT’s vehicle restrictions for WY 22 before you go.`,
    extra: { h: 'One road, two states', p: `The pass is a daily commute for people who live in Victor and Driggs and work in Jackson, so a closure shows up fast in both states. MileCheck reads the Wyoming and Idaho feeds together for this page. The elevation and grade here come from secondary sources, so go by the signs and the WYDOT report on the road.` },
    snow: { station: '689:WY:SNTL', stationName: 'Phillips Bench', stationElev: '8,170 ft', stationNote: 'about 2 miles from the summit', avyCenter: 'BTAC', title: 'Snow at Teton Pass' },
    faq: [
      ['Is Teton Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on WY 22 and ID 33 near the pass, and the box above it says what the WYDOT and Idaho feeds listed at the last update. See the <a href="../../road-conditions/wyoming/">Wyoming road conditions map</a>.`],
      ['Are chains required on Teton Pass?', `WYDOT posts chain and traction requirements on the pass in winter. See <a href="../../chain-laws/wyoming/">Wyoming chain laws</a> and follow the signs.`],
      ['How steep is Teton Pass?', `Signs on the descent post a 10 percent grade, by secondary sources. Use a low gear and do not ride the brakes.`],
      ['How high is Teton Pass?', `About 8,431 feet on WY 22, between Jackson, Wyoming and Victor, Idaho.`],
    ],
  },
  {
    noPrint: true, // no printable map sheet yet (scripts/gen-map-sheets.mjs)
    slug: 'togwotee', name: 'Togwotee Pass', route: 'US-26', state: 'WY', stateName: 'Wyoming',
    title: 'Togwotee Pass road conditions, closures and snow today | MileCheck', ogTitle: 'Togwotee Pass road conditions today | MileCheck', h1: 'Togwotee Pass road conditions today',
    desc: 'Is Togwotee Pass open? Today’s US 26 and US 287 road conditions from WYDOT between Dubois and Moran Junction, closures, snow and avalanche danger.',
    dot: 'WYDOT', lat: 43.7461, lon: -110.0586, r: 30, elev: '9,658 ft', dist: '~25 mi', distNote: 'east of Moran Junction on US-26',
    range: 'Absaroka Range', markerLabel: 'Togwotee Pass · 9,658 ft',
    hero: `Live WYDOT road alerts and snow on US 26 and US 287 over Togwotee Pass, which crosses the Continental Divide between Dubois and Moran Junction on the way to Jackson and Grand Teton National Park.`,
    closes: `Blizzards can close the road for extended periods. It is a long, high stretch with few services, so a closure here can leave a long way to the next town. Check the alerts before you leave Dubois or Moran.`,
    extra: { h: 'A long way between towns', p: `There are about 25 miles between the summit and Moran Junction, and the road between Dubois and the pass has little in between. Fill the tank and carry what you need for a delay. The elevation comes from secondary sources, so go by the posted signs.` },
    snow: { station: '822:WY:SNTL', stationName: 'Togwotee Pass', stationElev: '9,590 ft', stationNote: 'at the pass', avyCenter: 'BTAC', title: 'Snow at Togwotee Pass' },
    faq: [
      ['Is Togwotee Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US 26 and US 287 near the pass, from WYDOT, and the box above it says what the WYDOT feed listed at the last update. See the <a href="../../road-conditions/wyoming/">Wyoming road conditions map</a>.`],
      ['Are chains required on Togwotee Pass?', `WYDOT posts chain and traction requirements in winter. See <a href="../../chain-laws/wyoming/">Wyoming chain laws</a> and follow the signs.`],
      ['How high is Togwotee Pass?', `About 9,658 feet, on the Continental Divide in the Absaroka Range.`],
      ['Where is Togwotee Pass?', `On US 26 and US 287 between Dubois and Moran Junction, Wyoming, about 25 miles east of Moran Junction.`],
    ],
  },
  {
    noPrint: true, // no printable map sheet yet (scripts/gen-map-sheets.mjs)
    slug: 'echo-summit', name: 'Echo Summit', route: 'US-50', state: 'CA', stateName: 'California',
    title: 'Echo Summit road conditions, chain controls and closures today | MileCheck', ogTitle: 'Echo Summit road conditions today | MileCheck', h1: 'Echo Summit road conditions today',
    desc: 'Is Echo Summit open? Today’s US 50 road conditions near South Lake Tahoe from Caltrans, closures, chain control rules, snow and webcams.',
    dot: 'Caltrans', lat: 38.8128, lon: -120.0306, r: 24, elev: '7,380 ft', dist: '~10 mi', distNote: 'southwest of South Lake Tahoe on US-50',
    range: 'Sierra Nevada', markerLabel: 'Echo Summit · 7,380 ft',
    hero: `Live Caltrans road alerts and snow on US 50 over Echo Summit, the Sierra Nevada crossing between Placerville and South Lake Tahoe.`,
    closes: `Caltrans closes US 50 over Echo Summit for snow slides and rock slides, and runs chain controls through the winter. A snowslide closed it for hours in January 2023, and a boulder blocked both directions in March 2022. Slides can close the road with little warning.`,
    extra: { h: 'Chain controls', p: `Caltrans sets chain controls on US 50 by segment as storms arrive, and under R2 a four-wheel-drive vehicle that meets Caltrans’ conditions, including snow-tread tires on all four wheels, may proceed without installing chains but must carry them, and under R3 every vehicle installs chains. See <a href="../../chain-laws/california/">California chain laws</a> for R1, R2 and R3. The box at the top of this page shows the level Caltrans has posted right now. The signs on the road have the final word.` },
    snow: { station: '463:CA:SNTL', stationName: 'Echo Peak', stationElev: '7,650 ft', stationNote: 'about 3.5 miles from the summit and 270 feet above it', avyCenter: 'SAC', title: 'Snow at Echo Summit' },
    faq: [
      ['Is Echo Summit open right now?', `The box at the top of this page reads Caltrans’ closure list when you open it. If Caltrans doesn’t answer, it says so. For I-80 and US 50 side by side, see <a href="/is-i-80-open-donner-pass/">Is I-80 open over Donner Pass?</a> See the <a href="../../road-conditions/california/">California road conditions map</a>.`],
      ['Are chains required on Echo Summit?', `Caltrans posts chain controls on US 50 by segment, and they change with the storm. The box at the top of this page shows the level posted right now and where. The signs on the road have the final word. See <a href="../../chain-laws/california/">California chain laws</a> for what R1, R2 and R3 mean.`],
      ['How high is Echo Summit?', `About 7,380 feet on US 50 in El Dorado County.`],
      ['Why does Echo Summit close?', `Snow slides, rock slides and storms. A snowslide closed it for hours in January 2023.`],
    ],
  },
  {
    noPrint: true, // no printable map sheet yet (scripts/gen-map-sheets.mjs)
    slug: 'blewett', name: 'Blewett Pass', route: 'US-97', state: 'WA', stateName: 'Washington',
    title: 'Blewett Pass road conditions, chains and closures today | MileCheck', ogTitle: 'Blewett Pass road conditions today | MileCheck', h1: 'Blewett Pass road conditions today',
    desc: 'Is Blewett Pass open? Today’s US 97 road conditions from WSDOT, chain and traction rules, closures, snow and cameras between Cle Elum and Wenatchee.',
    dot: 'WSDOT', lat: 47.3500, lon: -120.6750, r: 24, elev: '4,102 ft', dist: 'between', distNote: 'Cle Elum on I-90 and Wenatchee',
    range: 'Wenatchee Mountains', markerLabel: 'Blewett Pass · 4,102 ft',
    hero: `Live WSDOT road conditions and alerts on US 97 over Blewett Pass, the route between Ellensburg and Cle Elum on I-90 and Wenatchee and US 2.`,
    closes: `WSDOT posts traction tire and chain requirements on Blewett Pass in winter, and snow and crashes close it. Blewett Pass is on US 97 east of the main Cascade crossings, so check the whole route, including I-90 or US 2, before you pick it.`,
    extra: { h: 'When the other crossings are bad', p: `If I-90 or US 2 is closed, check WSDOT's report for Blewett before you commit, and compare <a href="../snoqualmie/">Snoqualmie Pass</a> and <a href="../stevens/">Stevens Pass</a>. For how often WSDOT has required chains on each Washington pass this season, see <a href="../../how-often-are-chains-required-on-washington-passes/">how often chains are required on Washington passes</a>. The elevation is the figure in WSDOT's road report for the pass.` },
    snow: { station: '352:WA:SNTL', stationName: 'Blewett Pass', stationElev: '4,240 ft', stationNote: 'at the pass', title: 'Snow at Blewett Pass' },
    faq: [
      ['Is Blewett Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US 97 near the summit, from WSDOT, and the box above it says what the WSDOT feed listed at the last update. See the <a href="../../road-conditions/washington/">Washington road conditions map</a>.`],
      ['Are chains required on Blewett Pass?', `WSDOT sets traction tire and chain requirements and posts them on signs and its pass report. See <a href="../../chain-laws/washington/">Washington chain laws</a> for what each line means.`],
      ['How high is Blewett Pass?', `About 4,102 feet on US 97, in the Wenatchee Mountains.`],
      ['Where is Blewett Pass?', `On US 97 between Ellensburg and Wenatchee. SR 970 connects it to I-90 at Cle Elum.`],
    ],
  },
  // ---- Storm-season additions (2026-11-18, held for Leah's review) ----
  // Snowy passes with search demand and no page. No SNOTEL block until a station is checked.
  {
    slug: 'red-mountain', name: 'Red Mountain Pass', route: 'US-550', state: 'CO', stateName: 'Colorado',
    title: 'Red Mountain Pass road conditions and cameras | MileCheck', ogTitle: 'Red Mountain Pass road conditions | MileCheck', h1: 'Red Mountain Pass road conditions right now',
    dot: 'CDOT', lat: 37.8986, lon: -107.7125, r: 30, elev: '11,018 ft', dist: 'between', distNote: 'Ouray and Silverton on US-550',
    range: 'San Juan Mountains',
    hero: `Live CDOT road alerts and plow positions on US-550 over Red Mountain Pass, between Ouray and Silverton.`,
    closes: `CDOT closes US-550 over Red Mountain Pass for avalanche control and heavy snow in winter. A closure here has no short detour.`,
    plows: { states: ['CO'], agency: 'CDOT' },
    faq: [
      ['Is Red Mountain Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US-550 near the summit, from CDOT. See the <a href="../../road-conditions/colorado/">Colorado road conditions map</a>.`],
      ['How high is Red Mountain Pass?', `The summit is 11,018 feet on US-550. Compare <a href="../wolf-creek/">Wolf Creek Pass</a> on US-160.`],
    ],
  },
  {
    slug: 'rabbit-ears', name: 'Rabbit Ears Pass', route: 'US-40', state: 'CO', stateName: 'Colorado',
    title: 'Rabbit Ears Pass road conditions and cameras | MileCheck', ogTitle: 'Rabbit Ears Pass road conditions | MileCheck', h1: 'Rabbit Ears Pass road conditions right now',
    dot: 'CDOT', lat: 40.3850, lon: -106.6100, r: 30, elev: '9,426 ft', dist: 'between', distNote: 'Steamboat Springs and Kremmling on US-40',
    range: 'Park Range',
    hero: `Live CDOT road alerts and plow positions on US-40 over Rabbit Ears Pass, east of Steamboat Springs.`,
    closes: `US-40 over Rabbit Ears Pass is the main road into Steamboat Springs from the east. CDOT closes it for crashes and heavy snow, and the traction law is common in winter.`,
    plows: { states: ['CO'], agency: 'CDOT' },
    faq: [
      ['Is Rabbit Ears Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US-40 near the pass, from CDOT. See the <a href="../../road-conditions/colorado/">Colorado road conditions map</a>.`],
      ['How high is Rabbit Ears Pass?', `The summit is 9,426 feet on US-40.`],
    ],
  },
  {
    slug: 'homestake', name: 'Homestake Pass', route: 'I-90', state: 'MT', stateName: 'Montana',
    title: 'Homestake Pass road conditions and cameras | MileCheck', ogTitle: 'Homestake Pass road conditions | MileCheck', h1: 'Homestake Pass road conditions right now',
    dot: 'MDT', lat: 45.9200, lon: -112.4130, r: 30, elev: '6,329 ft', dist: 'just east of', distNote: 'Butte on I-90',
    range: 'Continental Divide',
    hero: `Live MDT road alerts and cameras on I-90 over Homestake Pass, just east of Butte.`,
    closes: `I-90 crosses the Continental Divide at Homestake Pass. Snow and ice on the grades either side cause crashes and slowdowns in winter.`,
    faq: [
      ['Is Homestake Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on I-90 near the pass, from MDT. See the <a href="../../road-conditions/montana/">Montana road conditions map</a>.`],
      ['How high is Homestake Pass?', `The summit is 6,329 feet on I-90.`],
    ],
  },
  {
    slug: 'fourth-of-july', name: 'Fourth of July Pass', route: 'I-90', state: 'ID', stateName: 'Idaho',
    title: 'Fourth of July Pass road conditions and cameras | MileCheck', ogTitle: 'Fourth of July Pass road conditions | MileCheck', h1: 'Fourth of July Pass road conditions right now',
    dot: 'ITD', lat: 47.6281, lon: -116.5530, r: 30, elev: '3,081 ft', dist: 'between', distNote: 'Coeur d\'Alene and Kellogg on I-90',
    range: 'Coeur d\'Alene Mountains',
    hero: `Live ITD road alerts and cameras on I-90 over Fourth of July Pass, east of Coeur d'Alene.`,
    closes: `Fourth of July Pass is the first climb on I-90 east of Coeur d'Alene. Snow and ice on the grade cause crashes in winter. Lookout Pass is further east at the Montana line.`,
    faq: [
      ['Is Fourth of July Pass open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on I-90 near the pass, from ITD. See the <a href="../../road-conditions/idaho/">Idaho road conditions map</a>.`],
      ['How high is Fourth of July Pass?', `The summit is 3,081 feet on I-90. <a href="../lookout/">Lookout Pass</a> is further east.`],
    ],
  },
  {
    slug: 'mt-rose', name: 'Mount Rose Highway', route: 'NV-431', state: 'NV', stateName: 'Nevada',
    title: 'Mount Rose Highway road conditions and cameras | MileCheck', ogTitle: 'Mount Rose Highway road conditions | MileCheck', h1: 'Mount Rose Highway road conditions right now',
    dot: 'NDOT', lat: 39.3115, lon: -119.8925, r: 30, elev: '8,911 ft', dist: 'between', distNote: 'Reno and Incline Village on NV-431',
    range: 'Carson Range',
    hero: `Live NDOT road alerts and cameras on NV-431, the Mount Rose Highway, between Reno and Lake Tahoe.`,
    closes: `NV-431 climbs to 8,911 feet between Reno and Incline Village. NDOT puts chain controls on it and closes it for storms and crashes in winter.`,
    faq: [
      ['Is the Mount Rose Highway open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on NV-431, from NDOT. See the <a href="../../road-conditions/nevada/">Nevada road conditions map</a>.`],
      ['How high is the Mount Rose Highway?', `The summit is 8,911 feet on NV-431.`],
    ],
  },
  {
    slug: 'soldier-summit', name: 'Soldier Summit', route: 'US-6', state: 'UT', stateName: 'Utah',
    title: 'Soldier Summit road conditions and cameras | MileCheck', ogTitle: 'Soldier Summit road conditions | MileCheck', h1: 'Soldier Summit road conditions right now',
    dot: 'UDOT', lat: 39.9290, lon: -111.0790, r: 30, elev: '7,470 ft', dist: 'between', distNote: 'Spanish Fork and Price on US-6',
    range: 'Wasatch Plateau',
    hero: `Live UDOT road alerts and cameras on US-6 over Soldier Summit, between Spanish Fork and Price.`,
    closes: `US-6 crosses Soldier Summit between Spanish Fork and Price. Snow and ice cause crashes and closures in winter.`,
    faq: [
      ['Is Soldier Summit open right now?', `The <a href="#comap">live map above</a> shows closures and incidents on US-6 near the summit, from UDOT. See the <a href="../../road-conditions/utah/">Utah road conditions map</a>.`],
      ['How high is Soldier Summit?', `The summit is 7,470 feet on US-6. Compare <a href="../parleys/">Parleys Summit</a> on I-80.`],
    ],
  },
];

// ---- Mountain-area pages (2026-09-24, Leah) ---------------------------------
// Same template, `kind:'area'`: every camera, closure, work zone, road report
// and wildfire within one radius of a point, listed under the map. `out` is the
// folder under the site root (the Rainier and Hood pages live under the
// visibility pages in mountains/<key>/, so the two products link each other).
// `rMi` is MILES. The pass entries above hand `r` to a kilometre comparison in
// near(); that is left alone so their pages do not change under them.
// Facts in the copy are cited in comments; nothing here is a guess.
const AREAS = [
  {
    kind: 'area', slug: 'rainier-roads', out: 'mountains/rainier/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/rainier/roads/',
    name: 'Mount Rainier', route: 'SR 706', state: 'WA', states: ['WA'], stateName: 'Washington',
    dot: 'WSDOT', credit: 'WSDOT, National Park Service and NIFC via MileCheck',
    // Summit coordinates from side-projects/mountain-engine/mountains (the visibility pages use the same point).
    lat: 46.8523, lon: -121.7603, rMi: 30,
    title: 'Mount Rainier Road Conditions and Cameras | MileCheck',
    desc: 'Mount Rainier road conditions with live Park Service and WSDOT cameras, closures and construction on the roads to Paradise, Longmire and Sunrise.',
    ogTitle: 'Mount Rainier Road Conditions and Cameras | MileCheck',
    eyebrow: 'SR 706 · SR 410 · SR 123 · US 12 · Washington',
    // For the printable map sheet: the state highways plus the park roads they lead to,
    // which are not state highways and would otherwise drop Paradise and Longmire off
    // the map (review, 9/30). Road names and points from OpenStreetMap, 2026-09-30.
    mapRoads: ['SR 706', 'SR 410', 'SR 123', 'US 12', 'SR 165', 'Nisqually Entrance to Longmire Road', 'Longmire-to-Paradise Road', 'Stevens Canyon Road', 'Sunrise Park Road'],
    mapNotes: [
      { label: 'Longmire. The road above it closes at night in winter', lat: 46.74974, lon: -121.81235, snap: 'Longmire-to-Paradise Road' },
      { label: 'Paradise, 5,400 ft. Jackson Visitor Center', lat: 46.78587, lon: -121.73676 },
      { label: 'Sunrise. Road open about July to early October', lat: 46.91445, lon: -121.64345 },
    ],
    h1: 'Mount Rainier road cameras and conditions',
    hero: `Check Mount Rainier road conditions before you drive. Live cameras from the National Park Service and WSDOT show Paradise, Longmire, Sunrise, SR 410, US 12 at Packwood and White Pass, and SR 7 at Elbe. Closures, construction, pass reports and wildfires within 30 miles of the summit are under the map.`,
    camLabel: 'live cameras within 30 mi', elev: '5,400 ft', elevLabel: 'Paradise, per the Park Service',
    dist: '30 mi', distNote: 'radius from the summit', nearWord: 'within 30 miles of the summit', bannerWhere: 'on the roads around Mount Rainier',
    aboutH: 'The roads to Mount Rainier',
    lede: `Four state highways reach the park and the National Park Service runs the roads inside it. What each one does in winter, from the agencies that run them.`,
    segs: [
      // NPS Paradise page: 5,400 ft, 640 inches of snow a year, road plowed but closes at night in winter.
      // NPS road status page: all vehicles must carry tire chains November 1 to May 1.
      { h: 'The road to Paradise (SR 706)', p: `SR 706 ends at the Nisqually entrance. Inside the park the road continues to Longmire and then Paradise, at 5,400 feet. The Park Service plows it in winter but closes it at night, and every vehicle must carry tire chains from November 1 to May 1, whatever the weather that day. Paradise averages 640 inches of snow a year.` },
      // Elevations: WSDOT/Wikipedia SR 410 (5,430 ft) and SR 123 (4,675 ft). WSDOT news release 2025-10-24: closed for the season. Reopening late May: WSDOT. Sunrise Road season: NPS Sunrise page.
      { h: 'Chinook Pass and Cayuse Pass close for the winter', p: `SR 410 over Chinook Pass (5,430 feet) and SR 123 over Cayuse Pass (4,675 feet) close every winter for avalanche danger and reopen in late May, depending on the snow. In 2025 WSDOT closed both on October 24. Sunrise Road, which leaves SR 410 at the White River entrance, usually opens in late June or early July and closes in late September or early October.` },
      // White Pass 4,500 ft, year-round: Wikipedia White Pass. Repaving project: WSDOT news 2026 (started July 13).
      { h: 'White Pass stays open', p: `US 12 over White Pass (4,500 feet) is the year-round route along the south side of the park, between Packwood and Naches. WSDOT posts chain requirements there in storms. A two-year project repaving 19 miles of US 12 east and west of the pass started in July 2026, so expect work zones in the list below.` },
      // NPS road status page: Carbon River and Mowich Lake, no public access from SR 165.
      { h: 'SR 165 to Carbon River and Mowich Lake', p: `The Park Service says there is no public access to Carbon River or Mowich Lake from SR 165. The WSDOT closure on SR 165 shows on the map as a red marker.` },
    ],
    driveP: `The cameras and alerts above are the stationary view, the feeds you would check before you leave. In the MileCheck app your exact mile marker follows you up the road, hands-free on CarPlay and Android Auto, and the Cameras page lists the nearest cameras, and the mile marker works without a signal.`,
    faq: [
      ['Is the road to Paradise open right now?', `The Park Service posts the status of every park road on its <a href="https://www.nps.gov/mora/planyourvisit/road-status.htm" target="_blank" rel="noopener">road status page</a>. Closures on the state highways around the park show on the <a href="#comap">map above</a> as red markers, from WSDOT, and in the closures list under it.`],
      ['Are chains required to drive to Paradise?', `From November 1 to May 1 every vehicle entering the park must carry tire chains, and rangers can require them on the road above Longmire. The Longmire and Paradise cameras above show the road surface.`],
      ['Which roads to Mount Rainier close in winter?', `SR 410 over Chinook Pass, SR 123 over Cayuse Pass and Sunrise Road close every winter. The road to Longmire and Paradise stays open by day. US 12 over White Pass and SR 7 to Elbe stay open. Check the <a href="../../../closures/">road closures map</a> for the rest of the state.`],
      ['Is Mount Rainier visible right now?', `That is a different question from whether the road is open. The <a href="../">visibility page</a> reads the cloud ceilings between you and the summit and answers it for Seattle, Tacoma and the rest of the region, with a three-day forecast.`],
      ['Where do the cameras come from?', `The Paradise, Longmire and Sunrise cameras are National Park Service webcams and refresh about every minute. The highway cameras are WSDOT. Wildfires come from the national NIFC feed. Tap any camera on the map, or in the list, to see its latest frame. See <a href="../../../cameras/">every highway camera</a> for the rest of your route.`],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'Mount Rainier', item: 'https://milecheckapp.com/mountains/rainier/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/rainier/roads/' },
    ],
    vis: { h: 'Is Mount Rainier visible right now?', p: `Whether the road is open and whether you can see the mountain are different questions. The visibility page reads the cloud ceilings between you and the summit and answers the second one for Seattle, Tacoma and the rest of the region, with a three-day forecast.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'Take it with you', ctaP: `MileCheck shows your exact mile marker in real time on SR 706, SR 410 and US 12, plus the nearest camera and any alert on your route. Runs on CarPlay and Android Auto. The mile marker works without a signal.`,
    related: (up) => `<a href="../">Is Mount Rainier visible right now?</a> · <a href="${up}passes/white/">White Pass</a> · <a href="${up}passes/">mountain passes</a> · <a href="${up}cameras/washington/">Washington cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'hood-roads', out: 'mountains/hood/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/hood/roads/',
    name: 'Mount Hood', route: 'US 26', state: 'OR', states: ['OR'], stateName: 'Oregon',
    dot: 'ODOT', credit: 'ODOT and NIFC via MileCheck',
    lat: 45.3736, lon: -121.6960, rMi: 25,
    title: 'Mount Hood road cameras and conditions right now | MileCheck',
    desc: 'Live ODOT cameras on US 26 and OR 35 around Mount Hood, with closures, construction, road reports and wildfires within 25 miles of the summit. No account.',
    ogTitle: 'Mount Hood road cameras and conditions | MileCheck',
    eyebrow: 'US 26 · OR 35 · Oregon',
    h1: 'Mount Hood road cameras and conditions',
    hero: `ODOT cameras on US 26 from Brightwood up to Government Camp and over the summit, and on OR 35 toward Hood River, on one map. Closures, construction, road reports and wildfires within 25 miles of the summit sit under the map.`,
    camLabel: 'live cameras within 25 mi', elev: '3,891 ft', elevLabel: 'Government Camp',
    dist: '25 mi', distNote: 'radius from the summit', nearWord: 'within 25 miles of the summit', bannerWhere: 'on the roads around Mount Hood',
    aboutH: 'The roads over Mount Hood',
    lede: `Two highways cross the mountain. Both stay open through winter, and ODOT posts chain and traction-tire requirements on both when conditions call for it.`,
    segs: [
      // Government Camp 3,891 ft and 232.5 in of snow a year: Wikipedia, Government Camp, Oregon. Passes: Wikipedia, U.S. Route 26 in Oregon (Wapinitia just under 4,000 ft; Blue Box 4,017 ft).
      { h: 'US 26 over the mountain', p: `US 26 climbs from Sandy through Rhododendron to Government Camp, at 3,891 feet, then crosses Wapinitia Pass and Blue Box Pass (4,017 feet) on the way to Madras. Government Camp averages 232 inches of snow a year. Timberline, Mt. Hood Skibowl and Summit Pass all turn off this road, so ski weekends put resort traffic on the grade.` },
      // OR 35: 41.54 mi, Government Camp to Hood River, Bennett Pass 4,647 ft: Wikipedia, Oregon Route 35. Dry side: the visibility page's own season notes.
      { h: 'OR 35 to Hood River', p: `OR 35 leaves US 26 near Government Camp and runs 42 miles over Bennett Pass (4,647 feet) to Hood River. Mt. Hood Meadows is on this side. Hood River sits on the dry side of the Cascades, and the cameras at Meadows Drive and Parkdale are the ones to check for the east side of the mountain.` },
      { h: 'Chains and closures', p: `ODOT posts chain and traction-tire requirements on both highways when conditions call for it, and closes them for storms and avalanche control. Requirements change by the hour in a storm. Check the cameras, then follow the signs at the chain-up areas.` },
    ],
    driveP: `The cameras and alerts above are the stationary view, the ODOT feeds you would check before you leave. In the MileCheck app your exact mile marker follows you up the grade, hands-free on CarPlay and Android Auto, and the Cameras page lists the nearest cameras.`,
    faq: [
      ['Is US 26 over Mount Hood open right now?', `Closures and incidents on US 26 and OR 35 show on the <a href="#comap">map above</a> as red and orange markers, from ODOT, and in the closures list under it. <a href="https://tripcheck.com" target="_blank" rel="noopener">TripCheck</a> is ODOT's own page.`],
      ['Are chains required on Mount Hood?', `When ODOT posts them. The signs at the chain-up areas on US 26 and OR 35 carry the current requirement. The Government Camp and Meadows Drive cameras above show the road surface before you commit to the climb.`],
      ['How high is the road over Mount Hood?', `Government Camp on US 26 is 3,891 feet. Bennett Pass on OR 35 is 4,647 feet. Blue Box Pass, on US 26 south of the OR 35 junction, is 4,017 feet.`],
      ['Is Mount Hood visible right now?', `A different question from whether the road is open. The <a href="../">visibility page</a> reads the cloud ceilings between you and the summit and answers it for Portland, Hood River and the rest of the region, with a three-day forecast.`],
      ['Where do the cameras come from?', `All of the cameras on this page come from ODOT's TripCheck feed. Wildfires come from the national NIFC feed. Tap any camera on the map, or in the list, to see its latest frame. See <a href="../../../cameras/">every highway camera</a> for the rest of your route.`],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'Mount Hood', item: 'https://milecheckapp.com/mountains/hood/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/hood/roads/' },
    ],
    vis: { h: 'Is Mount Hood visible right now?', p: `Whether the road is open and whether you can see the mountain are different questions. The visibility page reads the cloud ceilings between you and the summit and answers the second one for Portland, Hood River and the rest of the region, with a three-day forecast.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'Take it with you', ctaP: `MileCheck shows your exact mile marker in real time on US 26 and OR 35, plus the nearest camera and any alert on your route. Runs on CarPlay and Android Auto. The mile marker works without a signal.`,
    related: (up) => `<a href="../">Is Mount Hood visible right now?</a> · <a href="${up}passes/mt-hood/">US-26 to Government Camp</a> · <a href="${up}passes/">mountain passes</a> · <a href="${up}cameras/oregon/">Oregon cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'angeles-roads', out: 'mountains/angeles/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/angeles/roads/',
    name: 'Mount Angeles', route: 'Hurricane Ridge Road · US 101', state: 'WA', states: ['WA'], stateName: 'Washington',
    dot: 'WSDOT', credit: 'National Park Service, WSDOT and NIFC via MileCheck',
    // Centre and radius from docs/seo-briefs-2026-09-28.md. Hurricane Ridge Road facts: NPS places page and winter page. US 101 cameras: WSDOT real-time travel data.
    lat: 47.9956, lon: -123.4633, rMi: 25,
    title: 'Mount Angeles road cameras and conditions right now | MileCheck',
    desc: 'Hurricane Ridge road access, NPS ridge webcams and US 101 cameras near Port Angeles and Sequim. Agency reports within 25 miles of Mount Angeles.',
    ogTitle: 'Mount Angeles road cameras and conditions | MileCheck',
    eyebrow: 'Hurricane Ridge Road · US 101 · Washington',
    h1: 'Mount Angeles road cameras and conditions',
    hero: `Check Hurricane Ridge access and US 101 cameras near Port Angeles and Sequim. The map shows agency cameras and reports within 25 miles of Mount Angeles.`,
    coverage: `The NPS webcams show the ridge and parking lot, not the road below. Check <a href="https://www.nps.gov/olym/planyourvisit/conditions.htm">NPS road status</a> before driving into the park.`,
    markerLabel: 'Mount Angeles',
    camLabel: 'live cameras within 25 mi', elev: '5,242 ft', elevLabel: 'Hurricane Ridge, per the National Park Service',
    dist: '25 mi', distNote: 'radius from Mount Angeles', nearWord: 'within 25 miles of Mount Angeles', bannerWhere: 'on the roads around Mount Angeles',
    aboutH: 'The road to Hurricane Ridge',
    lede: `Hurricane Ridge Road climbs from Port Angeles into Olympic National Park. US 101 is the through-road around the north side of the peninsula. The agencies that run each road post different data.`,
    segs: [
      // NPS: https://www.nps.gov/places/000/hurricane-ridge-road.htm and https://www.nps.gov/olym/planyourvisit/hurricane-ridge-in-winter.htm
      { h: 'Hurricane Ridge Road', p: `Hurricane Ridge Road runs 17 miles from Port Angeles to the ridge at 5,242 feet. NPS posts <a href="https://www.nps.gov/olym/planyourvisit/hurricane-ridge-in-winter.htm">winter opening days and chain requirements</a>. Every vehicle must carry tire chains above Heart O' the Hills from November 1 through April 1, including four-wheel drive.` },
      // NPS: https://www.nps.gov/olym/planyourvisit/hurricane-ridge-in-winter.htm and https://www.nps.gov/olym/learn/photosmultimedia/hurricane-ridge-webcam.htm
      { h: 'The ridge facilities', p: `The Hurricane Ridge Day Lodge burned in May 2023. The park now uses temporary trailers for restrooms and a visitor contact station. The webcam shows the ridge and parking lot, but not the 17 miles of road below it.` },
      // WSDOT real-time travel data: https://wsdot.com/travel/real-time/ and the US 101 camera map.
      { h: 'US 101 around the peninsula', p: `US 101 is the road around the Olympic Peninsula. WSDOT cameras near Port Angeles and Sequim show the approach roads outside the park. The map is limited to the feeds that return inside the radius.` },
    ],
    // Product features follow the existing Rainier/Hood entries. No camera is promised on an unmonitored road.
    driveP: `MileCheck shows your mile marker on US 101 as you drive. The mile marker works without a signal. Camera images and alerts need a connection.`,
    faq: [
      ['Is Hurricane Ridge Road open right now?', `The National Park Service posts current conditions on its <a href="https://www.nps.gov/olym/planyourvisit/conditions.htm" target="_blank" rel="noopener">Olympic National Park conditions page</a>. The cameras above show the ridge and the roads near Port Angeles.`,],
      ['Are chains required on Hurricane Ridge Road?', `Yes. The National Park Service requires every vehicle to carry tire chains above Heart O' the Hills from November 1 through April 1, including four-wheel-drive vehicles.`,],
      ['How high is Hurricane Ridge?', `Hurricane Ridge is at 5,242 feet, 17 miles south of Port Angeles.`,],
      ['Is Mount Angeles visible right now?', `Check the <a href="../">Mount Angeles visibility page</a> for views from Port Angeles, Sequim and the surrounding region. For the range seen from Seattle, use the <a href="../../olympics/">Olympics visibility page</a>.`,],
      ['Where do the cameras come from?', `The Hurricane Ridge cameras are from the National Park Service. The US 101 cameras are from WSDOT. Wildfires come from the national NIFC feed. Tap any camera on the map, or in the list, to see its latest frame.`,],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'Mount Angeles', item: 'https://milecheckapp.com/mountains/angeles/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/angeles/roads/' },
    ],
    vis: { h: 'Is Mount Angeles visible right now?', p: `Check the visibility estimate from Port Angeles, Sequim and nearby towns. Road access and a clear view are separate questions.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'MileCheck on US 101', ctaP: `See your mile marker and nearby reports in the app. MileCheck also runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../">Is Mount Angeles visible right now?</a> · <a href="${up}cameras/washington/">Washington cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'baker-roads', out: 'mountains/baker/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/baker/roads/',
    name: 'Mount Baker', route: 'SR 542', state: 'WA', states: ['WA'], stateName: 'Washington',
    dot: 'WSDOT', credit: 'WSDOT and NIFC via MileCheck',
    // Centre and radius from docs/seo-briefs-2026-09-28.md. SR 542 corridor: WSDOT corridor sketch and pass page.
    lat: 48.7767, lon: -121.8144, rMi: 25,
    title: 'Are Artist Point and SR 542 open right now?',
    desc: 'SR 542 road conditions to Mount Baker and Artist Point, seasonal closures and agency reports within 25 miles of the mountain. Camera coverage is limited.',
    ogTitle: 'Are Artist Point and SR 542 open right now?',
    eyebrow: 'SR 542 · Mount Baker Highway · Washington',
    h1: 'Mount Baker road cameras and conditions',
    hero: `SR 542 runs from Bellingham through Glacier to Artist Point. Check seasonal access below, with agency reports within 25 miles of Mount Baker.`,
    // Live /cameras?state=WA checked 2026-09-28. Only two Mears Field airport cameras returned within 25 mi, no SR 542 camera.
    coverage: `The September 28, 2026 feed check returned airport views near Concrete, but no SR 542 road camera in this radius. Check <a href="https://wsdot.com/travel/real-time/mountainpasses/mt.-baker">WSDOT's Mt. Baker Highway report</a> for road access.`,
    markerLabel: 'Mount Baker',
    camLabel: 'live cameras within 25 mi', elev: '5,140 ft', elevLabel: 'Artist Point',
    dist: '25 mi', distNote: 'radius from the summit', nearWord: 'within 25 miles of the summit', bannerWhere: 'on the roads around Mount Baker',
    aboutH: 'The road to Mount Baker',
    lede: `SR 542 is the Mount Baker Highway. It runs from Bellingham through Glacier to Artist Point. WSDOT reports the state highway data.`,
    segs: [
      // USFS alert posted September 27, 2026, ends October 7: https://www.fs.usda.gov/r06/mbs/alerts/mt-baker-highway-sr-542-closed-winter-prep
      { h: 'Daytime closures September 30 to October 6, 2026', p: `The Forest Service lists closures between Silver Fir Campground at milepost 48 and Picture Lake at milepost 54 on September 30, October 1, October 5 and October 6. Hours are 7:30 a.m. to 4 p.m. Traffic cannot pass in either direction during that work. See the <a href="https://www.fs.usda.gov/r06/mbs/alerts/mt-baker-highway-sr-542-closed-winter-prep">winter-preparation alert</a>.` },
      // Elevation and route: https://www.fs.usda.gov/r06/mbs/recreation/mt-baker-highway-sr-542
      // Seasonal segment: https://wsdot.wa.gov/about/news/2026/sr-542-road-artist-point-mount-baker-reopens-season-wednesday-june-10
      { h: 'SR 542 to Artist Point', p: `The Mount Baker Highway climbs from Bellingham to Artist Point at 5,140 feet. The final 2.7 miles above the ski area close for winter. Snow removal determines the opening date. In 2026, WSDOT reopened that section on June 10.` },
      // WSDOT corridor sketch: https://wsdot.wa.gov/sites/default/files/2021-10/CSS272-SR542-SR9JctDeming-ArtistPoint.pdf
      { h: 'Through Glacier', p: `SR 542 passes through Glacier before the climb to Heather Meadows and Artist Point. The <a href="https://www.fs.usda.gov/r06/mbs/recreation/mt-baker-highway-sr-542">Forest Service highway page</a> lists the Glacier Public Service Center near milepost 34 for forest-road and trail information.` },
      // WSDOT real-time data: https://wsdot.com/travel/real-time/ and NIFC through MileCheck.
      { h: 'What the map covers', p: `This is a 25-mile radius around the summit, not the entire drive from Bellingham. It shows WSDOT reports that fall inside that radius and fires from NIFC.` },
    ],
    driveP: `MileCheck shows your mile marker on SR 542 as you drive. The mile marker works without a signal. Camera images and alerts need a connection.`,
    faq: [
      ['Is the road to Artist Point open right now?', `WSDOT posts the current status on its <a href="https://wsdot.com/travel/real-time/mountainpasses/mt.-baker" target="_blank" rel="noopener">Mt. Baker Highway pass page</a>. The final 2.7 miles close for winter and reopen after crews clear the snow.`,],
      ['How high is Artist Point?', `Artist Point is at about 5,140 feet at the end of SR 542. The WSDOT pass report lists the highway pass elevation separately.`,],
      ['When does the road to Artist Point close?', `WSDOT closes the last 2.7 miles each fall, typically with the first snowfall. The opening date depends on snow removal and road conditions.`,],
      ['Is Mount Baker visible right now?', `A different question from whether SR 542 is open. The <a href="../">visibility page</a> reads the cloud ceilings between Vancouver, Bellingham and the summit and answers it for the region.`,],
      ['Are there live cameras on SR 542 here?', `The September 28, 2026 feed check returned two WSDOT airport cameras near Concrete and no SR 542 road camera within 25 miles of Mount Baker. The camera list updates when the page loads.`,],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'Mount Baker', item: 'https://milecheckapp.com/mountains/baker/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/baker/roads/' },
    ],
    vis: { h: 'Is Mount Baker visible right now?', p: `Whether SR 542 is open and whether you can see Mount Baker are different questions. The <a href="../">visibility page</a> reads the cloud ceilings between you and the summit and answers the second one for Vancouver, Bellingham and the rest of the region.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'MileCheck on SR 542', ctaP: `See your mile marker and nearby reports in the app. MileCheck also runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../">Is Mount Baker visible right now?</a> · <a href="${up}passes/mt-baker-highway/">Mt Baker Highway</a> · <a href="${up}passes/">mountain passes</a> · <a href="${up}cameras/washington/">Washington cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'sthelens-roads', out: 'mountains/sthelens/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/sthelens/roads/',
    name: 'Mount St. Helens', route: 'SR 504 · Forest Roads', state: 'WA', states: ['WA'], stateName: 'Washington',
    dot: 'WSDOT', credit: 'WSDOT and NIFC via MileCheck',
    // Centre and radius from docs/seo-briefs-2026-09-28.md. SR 504 status: WSDOT project page, current 2026 end point is the winter gate at MP 45.2.
    lat: 46.1914, lon: -122.1956, rMi: 25,
    title: 'Is the road to Mount St. Helens closed?',
    desc: 'Is the road to Mount St. Helens closed? SR 504 closure details, forest-road access and agency reports within 25 miles, plus the WSDOT camera at milepost 33.',
    ogTitle: 'Is the road to Mount St. Helens closed?',
    eyebrow: 'SR 504 · FR 83 · FR 90 · FR 99 · Washington',
    // For the printable map sheet: the roads the sheet is about, and points to label on the
    // front. The closure point is the South Coldwater slide, at the trailhead of that name.
    mapRoads: ['SR 504', 'FR 83', 'FR 90', 'FR 99', 'Spirit Lake Highway'],
    mapNotes: [
      { label: 'SR 504 closed beyond MP 45.2', lat: 46.28568, lon: -122.25383, snap: 'SR 504' },
    ],
    h1: 'Mount St. Helens road cameras and conditions',
    hero: `Check SR 504 from Castle Rock toward Coldwater Lake and forest-road access on the south and east sides. The map shows agency reports within 25 miles of Mount St. Helens.`,
    coverage: `The SR 504 camera at milepost 33 does not show the closure farther east or the forest roads. Check <a href="https://www.fs.usda.gov/r06/giffordpinchot/conditions">Forest Service conditions</a> for those roads.`,
    markerLabel: 'Mount St. Helens',
    camLabel: 'live cameras within 25 mi', elev: 'MP 45.2', elevLabel: 'SR 504 closure, checked September 28, 2026',
    dist: '25 mi', distNote: 'radius from the summit', nearWord: 'within 25 miles of the summit', bannerWhere: 'on the roads around Mount St. Helens',
    aboutH: 'The roads around Mount St. Helens',
    lede: `SR 504 is the state highway from Castle Rock. The forest roads reach recreation areas on the south and east sides, and their seasonal status can differ from the state highway.`,
    segs: [
      // WSDOT: https://wsdot.wa.gov/construction-planning/search-projects/sr-504-south-coldwater-slide-spirit-lake-outlet-bridge-washout
      { h: 'SR 504 closure at milepost 45.2', p: `SR 504, the Spirit Lake Memorial Highway, runs east from Castle Rock on I-5. As checked September 28, 2026, WSDOT closes it at the winter gate at milepost 45.2. A May 2023 slide destroyed the Spirit Lake Outlet Bridge farther east. WSDOT expects bridge work to finish in spring 2027, followed by Forest Service work at Johnston Ridge Observatory. See the <a href="https://wsdot.wa.gov/construction-planning/search-projects/sr-504-south-coldwater-slide-spirit-lake-outlet-bridge-washout">project update</a>.` },
      // Forest Service: https://www.fs.usda.gov/r06/giffordpinchot/recreation?page=0%2C7 and https://www.fs.usda.gov/sites/nfs/files/legacy-media/giffordpinchot/2023-Visitor%20Guide.pdf
      { h: 'Ape Cave and Lava Canyon', p: `On the south side, Forest Roads 90 and 83 lead toward Ape Cave and Lava Canyon. Ape Cave is on the 8303 spur. Road 83 above Marble Mountain Sno-Park has a winter gate. Check the <a href="https://www.fs.usda.gov/r06/giffordpinchot/conditions">Forest Service conditions page</a> for road and recreation-site closures.` },
      // USFS visitor guide https://www.fs.usda.gov/Internet/FSE_DOCUMENTS/fseprd544862.pdf and current-conditions page linked above.
      { h: 'Windy Ridge', p: `Forest Road 99 reaches Windy Ridge from Road 25 on the east side. Road 99 closes for winter. Check both roads before choosing an approach.` },
      // WSDOT road feeds and Forest Service road pages. The page shows feed data, not a status inferred for an unmonitored forest road.
      { h: 'What the map covers', p: `The September 28, 2026 feed check returned the WSDOT camera on SR 504 at milepost 33. The map also loads agency reports and NIFC fires within 25 miles. An empty alert list does not establish that a road is open.` },
    ],
    driveP: `MileCheck shows your mile marker on SR 504 as you drive. The mile marker works without a signal. Camera images and alerts need a connection.`,
    faq: [
      ['Is SR 504 to Mount St. Helens open right now?', `WSDOT lists the current closure point and construction status on its <a href="https://wsdot.wa.gov/construction-planning/search-projects/sr-504-south-coldwater-slide-spirit-lake-outlet-bridge-washout" target="_blank" rel="noopener">SR 504 South Coldwater Slide project page</a>. The winter gate is at milepost 45.2.`,],
      ['Can I drive to Johnston Ridge Observatory?', `As checked September 28, 2026, no. WSDOT lists the closure at milepost 45.2. Bridge construction is expected to finish in spring 2027, followed by Forest Service work at the observatory.`,],
      ['Are the roads to Ape Cave and Windy Ridge open?', `Use the <a href="https://www.fs.usda.gov/r06/giffordpinchot/conditions">Forest Service conditions page</a>. Winter gates, road damage and recreation-site closures can affect each approach differently.`,],
      ['Is Mount St. Helens visible right now?', `A different question from whether SR 504 is open. The <a href="../">visibility page</a> reads the cloud ceilings between Portland and the summit and answers it for Portland, Vancouver, Woodland and the I-5 towns.`,],
      ['Where do the cameras come from?', `The cameras, closures and road reports come from WSDOT. Wildfires come from the national NIFC feed. Tap any camera on the map, or in the list, to see its latest frame.`,],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'Mount St. Helens', item: 'https://milecheckapp.com/mountains/sthelens/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/sthelens/roads/' },
    ],
    vis: { h: 'Is Mount St. Helens visible right now?', p: `Whether SR 504 is open and whether you can see Mount St. Helens are different questions. The <a href="../">visibility page</a> reads the cloud ceilings between you and the summit and answers the second one for Portland, Vancouver, Woodland and the I-5 towns.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'MileCheck on SR 504', ctaP: `See your mile marker and nearby reports in the app. MileCheck also runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../">Is Mount St. Helens visible right now?</a> · <a href="${up}passes/">mountain passes</a> · <a href="${up}cameras/washington/">Washington cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'denali-roads', out: 'mountains/denali/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/denali/roads/',
    name: 'Denali', route: 'Denali Park Road · AK-3', state: 'AK', states: ['AK'], stateName: 'Alaska',
    dot: 'AK511', credit: 'AK511, National Park Service and NIFC via MileCheck',
    // Centre and radius from docs/seo-briefs-2026-09-28.md. AK511 camera config is in MileCheck's cloudflare-worker.js. NPS Eielson webcam is fixed in NPS_WEBCAMS.
    lat: 63.0692, lon: -151.0070, rMi: 60,
    title: 'Denali road cameras and conditions right now | MileCheck',
    desc: 'Denali Park Road access and Parks Highway camera coverage. Agency reports within 60 miles of Denali, with an NPS mountain webcam from Eielson.',
    ogTitle: 'Denali road cameras and conditions | MileCheck',
    eyebrow: 'Denali Park Road · AK-3 · Alaska',
    // For the printable map sheet (scripts/gen-map-sheets.mjs): the roads the sheet is
    // about, and points to label on the front. Coordinates from OpenStreetMap, 2026-09-30.
    mapRoads: ['Denali Park Road', 'AK-3'],
    mapNotes: [
      { label: 'Park entrance and visitor center, mile 1.5', lat: 63.73088, lon: -148.91721, snap: 'Denali Park Road' },
      { label: 'Savage River, mile 15. Private cars turn around here in summer', lat: 63.74007, lon: -149.29394, snap: 'Denali Park Road' },
      { label: 'Teklanika, mile 30. The fall limit for private cars', lat: 63.65456, lon: -149.56759, snap: 'Denali Park Road' },
    ],
    h1: 'Denali road cameras and conditions',
    hero: `Check Denali Park Road access and nearby Parks Highway reports. The map covers a 60-mile radius around Denali, not the whole drive from Anchorage or Fairbanks.`,
    // /cameras?state=AK checked 2026-09-28: AK-38-175 on Parks Highway and NPS-DENA-air at Eielson within 60 mi.
    coverage: `The September 28, 2026 feed check returned one Parks Highway camera and the NPS Eielson mountain webcam. Eielson is a scenic view, not a Park Road traffic camera. Check <a href="https://www.nps.gov/dena/planyourvisit/conditions.htm">NPS conditions</a> for park access.`,
    markerLabel: 'Denali',
    camLabel: 'cameras within 60 mi', elev: '92 mi', elevLabel: 'full length of Denali Park Road',
    dist: '60 mi', distNote: 'radius from the summit', nearWord: 'within 60 miles of Denali', bannerWhere: 'on the roads around Denali',
    aboutH: 'The roads to Denali',
    lede: `Denali Park Road is inside the national park. AK-3, the Parks Highway, is the approach road from Anchorage and Fairbanks. The two roads have different operators and different access rules.`,
    segs: [
      // NPS: https://www.nps.gov/dena/planyourvisit/basicinfo.htm, https://www.nps.gov/dena/planyourvisit/visiting-denali.htm and https://www.nps.gov/dena/learn/news/pretty-rocks-bridge-complete-090226.htm
      { h: 'Denali Park Road', p: `Denali Park Road runs 92 miles to Kantishna. During summer bus operations, private vehicles can drive to Savage River at mile 15. After buses stop in September, NPS allows private vehicles to Teklanika River at mile 30, weather permitting, through October 15. Snow or ice can close the road earlier at park headquarters. Check the <a href="https://www.nps.gov/dena/planyourvisit/shoulder-season.htm">NPS seasonal access page</a>.` },
      // https://www.nps.gov/dena/learn/news/pretty-rocks-bridge-complete-090226.htm, September 3, 2026. Bridge MP 45 and bus turnaround MP 43 are different places.
      { h: 'Pretty Rocks bridge is complete', p: `NPS announced completion on September 3, 2026. The bridge crosses the landslide near mile 45. Hikers and cyclists could cross from August 27, but buses were limited to East Fork at mile 43 for the 2026 season. Full bus service is expected in 2027. See the <a href="https://www.nps.gov/dena/learn/news/pretty-rocks-bridge-complete-090226.htm">NPS bridge update</a>.` },
      // NPS park brochure: https://www.nps.gov/dena/planyourvisit/park-brochure.htm. Alaska Route 3 is the George Parks Highway.
      // Alaska State Parks lists South at MP 134.8 (often rounded to 135), North at 162.7: https://dnr.alaska.gov/parks/units/campsitelist.htm
      { h: 'AK-3, the Parks Highway', p: `AK-3, the George Parks Highway, is the approach from Anchorage and Fairbanks. Alaska State Parks lists Denali View South at mile 134.8, near mile 135, and Denali View North at mile 162.7. Both are in Denali State Park, outside the national park.` },
      // AK511 via MileCheck and NPS webcam: https://511.alaska.gov/ and https://www.nps.gov/dena/learn/photosmultimedia/webcams.htm
      { h: 'What the map covers', p: `AK511 supplies highway reports. NPS supplies the Eielson mountain view, and NIFC supplies fire locations. The map filters each feed to 60 miles from the summit. It does not establish whether Denali Park Road is open.` },
    ],
    driveP: `MileCheck shows your mile marker on AK-3 as you drive. The mile marker works without a signal. Camera images and alerts need a connection.`,
    faq: [
      ['Is Denali Park Road open right now?', `The National Park Service posts current access and closure information on its <a href="https://www.nps.gov/dena/planyourvisit/basicinfo.htm" target="_blank" rel="noopener">Denali basic information page</a>. During the main summer season, private vehicles go to Savage River at mile 15.`,],
      ['How far can private vehicles drive in Denali?', `During summer bus operations, private vehicles can go to Savage River at mile 15. In fall, after bus service ends, NPS allows travel to Teklanika River at mile 30 through October 15 if weather permits. Check current NPS conditions before leaving.`,],
      ['Is the Pretty Rocks bridge open?', `NPS announced the bridge complete on September 3, 2026. Hikers and cyclists could cross from August 27. Buses were limited to mile 43 for the 2026 season, with full service expected in 2027. This does not extend private-vehicle access.`,],
      ['What is AK-3?', `AK-3 is the George Parks Highway. It connects Anchorage and Fairbanks and runs past the Denali park entrance.`,],
      ['Is Denali visible right now?', `Check the <a href="../">Denali visibility page</a> for the current estimate from Talkeetna and other viewing areas. Road access and a clear view are separate questions.`,],
      ['Where do the cameras come from?', `The road cameras and reports come from AK511. The Eielson webcam comes from the National Park Service. Wildfires come from the national NIFC feed. Tap any camera on the map, or in the list, to see its latest frame.`,],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'Denali', item: 'https://milecheckapp.com/mountains/denali/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/denali/roads/' },
    ],
    vis: { h: 'Is Denali visible right now?', p: `Check the visibility estimate from Talkeetna and other viewing areas. Road access and a clear view are separate questions.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'MileCheck on the Parks Highway', ctaP: `See your mile marker and nearby reports in the app. MileCheck also runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../">Is Denali visible right now?</a> · <a href="${up}cameras/alaska/">Alaska cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'cabbage-hill', out: 'passes/cabbage-hill', up: '../../',
    url: 'https://milecheckapp.com/passes/cabbage-hill/',
    name: 'Cabbage Hill', route: 'I-84', state: 'OR', states: ['OR'], stateName: 'Oregon',
    dot: 'ODOT', credit: 'ODOT and NIFC via MileCheck',
    // Centre = the I-84 milepost 222 point in the bundled Oregon corpus, mid-grade.
    lat: 45.5809, lon: -118.6331, rMi: 15,
    title: 'Cabbage Hill road conditions, chains and cameras now | MileCheck',
    desc: 'Live ODOT cameras on the Cabbage Hill grade of I-84 east of Pendleton, with closures, construction, road reports and wildfires within 15 miles. The runaway ramps, the chain-up area and Deadman Pass on one map. No account.',
    ogTitle: 'Cabbage Hill Right Now: Live Cameras &amp; Conditions (I-84) | MileCheck',
    eyebrow: 'I-84 · Oregon · MP 217 to 227',
    h1: 'Cabbage Hill right now: live cameras &amp; conditions',
    hero: `ODOT cameras on the I-84 grade east of Pendleton, from the Mission interchange up to Deadman Pass and on to Meacham. The chain-up area, the runaway truck ramps and the summit on one map, with closures, construction, road reports and wildfires within 15 miles.`,
    // 3,565 ft: USGS elevation query at the corpus milepost 227 point, 2026-09-24.
    camLabel: 'live cameras within 15 mi', elev: '3,565 ft', elevLabel: 'I-84 at MP 227, per USGS',
    keepDist: true, dist: '6%', distNote: 'signed downgrade, MP 227 to 217', nearWord: 'within 15 miles of the hill', bannerWhere: 'on I-84 over Cabbage Hill',
    aboutH: 'About Cabbage Hill',
    // Every figure below is from ODOT's Emigrant Hill brochure for truck drivers (Form 735-9825a): oregon.gov/ODOT/MCT/Documents/emigranthill.pdf
    lede: `Emigrant Hill is the official name. Drivers call it Cabbage Hill, and the summit is Deadman Pass. ODOT's brochure for truck drivers is the best short description of it, and every figure below is from that brochure.`,
    segs: [
      { h: 'The grade', p: `Westbound, the 6 percent downgrade begins at milepost 227 and continues through milepost 217. In ODOT's words, you lose about 2,000 feet of elevation in six miles and twist through a double hairpin turn. There is a brake check area at the weigh station at milepost 227 and runaway truck ramps at mileposts 221 and 220.` },
      { h: 'The weather', p: `ODOT says the hill has some of the most changeable and severe weather conditions in the Northwest. Fog, snow and black ice are common between October and April. Oregon law requires you to carry and use tire chains when conditions warrant or signs are posted, and the eastbound chain-up area is at milepost 217, at the bottom of the hill.` },
      { h: 'The crashes', p: `On average 78 percent of the crashes on Cabbage Hill involve out-of-state motor carriers, and brake problems contribute to 59 percent of them, by ODOT's count. Posted speeds on the descent are maximums for good weather.` },
    ],
    driveP: `The cameras and alerts above are the stationary view, the ODOT feeds you would check before you leave Pendleton or La Grande. In the MileCheck app your exact mile marker follows you down the grade, hands-free on CarPlay and Android Auto, and the Cameras page lists the nearest cameras, so you know which ramp is next.`,
    faq: [
      ['Is Cabbage Hill open right now?', `Closures and incidents on I-84 between Pendleton and Meacham show on the <a href="#comap">map above</a> as red and orange markers, from ODOT, and in the closures list under it. See every ODOT camera on the <a href="../../cameras/oregon/">Oregon cameras page</a>, or the whole country on the <a href="../../closures/">US closures map</a>.`],
      ['Are chains required on Cabbage Hill?', `When ODOT posts them. The eastbound chain-up area is at milepost 217. The Cabbage Hill cameras at mileposts 220 to 223 show the road surface on the grade.`],
      ['How steep is Cabbage Hill?', `The signed downgrade is 6 percent, from milepost 227 down to milepost 217, with a double hairpin. ODOT puts the drop at about 2,000 feet in six miles. Runaway truck ramps sit at mileposts 221 and 220.`],
      ['Where is Cabbage Hill?', `On I-84 east of Pendleton, Oregon, between the Mission interchange and Meacham, 35 miles west of La Grande. Track your exact mile marker on the hill with the <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a> on CarPlay or Android Auto.`],
    ],
    ctaH: 'Watch the descent, live, hands-free', ctaP: `MileCheck shows your exact mile marker in real time as you drive I-84 over Cabbage Hill, plus the nearest camera and any alert on your route. Runs on CarPlay and Android Auto. The mile marker works without a signal.`,
    related: (up) => `<a href="../">all mountain passes</a> · <a href="${up}cameras/oregon/">Oregon cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'anthony-lakes', out: 'passes/anthony-lakes', up: '../../',
    url: 'https://milecheckapp.com/passes/anthony-lakes/',
    name: 'Anthony Lakes', route: 'I-84 · OR 237', state: 'OR', states: ['OR'], stateName: 'Oregon',
    dot: 'ODOT', credit: 'ODOT via MileCheck',
    // Resort coordinates: Wikipedia, Anthony Lakes (ski area), 44.964N -118.235W.
    lat: 44.964, lon: -118.235, rMi: 20,
    title: 'Anthony Lakes road conditions, chains and cameras now | MileCheck',
    desc: 'Getting to Anthony Lakes Mountain Resort: live ODOT cameras and alerts on I-84 and OR 237 near North Powder, Oregon, plus what to know about the final unpatrolled miles up to the resort. No account.',
    ogTitle: 'Anthony Lakes road conditions | MileCheck',
    eyebrow: 'I-84 · OR 237 · Elkhorn Mountains · Oregon',
    // For the printable map sheet: the drive is I-84, OR 237, then the county and forest
    // road to the resort, which is not a state highway.
    mapRoads: ['I-84', 'OR 237', 'Anthony Lakes Highway', 'NF 73'],
    h1: 'Getting to Anthony Lakes',
    hero: `Anthony Lakes Mountain Resort sits at 7,100 feet in the Elkhorn Mountains. This page covers what ODOT actually tracks on the way there: I-84 and OR 237 near North Powder, within 20 miles of the resort. The last stretch of the drive isn't a state highway, and there's no live camera or alert feed for it. See below.`,
    camLabel: 'live cameras within 20 mi', elev: '7,100 ft', elevLabel: 'resort base',
    dist: '35 mi', distNote: 'from Baker City', nearWord: 'within 20 miles of the resort', bannerWhere: 'on I-84 and OR 237 near North Powder',
    aboutH: 'Before you leave',
    lede: `Anthony Lakes is reached by leaving the state highway system. Here's exactly where that happens, and what that means for what MileCheck can and can't show you live.`,
    segs: [
      { h: 'The route', p: `From I-84, take exit 285 at North Powder, 19 miles north of Baker City or 24 miles south of La Grande. From there it's OR 237 for about 4 miles, then the Anthony Lake Highway (county-maintained, becoming national forest Road 73) for roughly 16 more paved miles west to the resort. The road is described by the Forest Service as narrow and winding. It is paved and maintained the whole way to the resort.` },
      { h: 'Where the live data stops', p: `ODOT's cameras and alerts cover I-84 and the short OR 237 stretch near North Powder. That is what the map above shows. The Anthony Lake Highway and Forest Road 73 beyond it aren't state-maintained roads, so there's no DOT camera or incident feed for the resort access road itself. Check the resort's own site for current road and snow conditions before you commit to the drive.` },
      { h: 'Winter access', p: `The resort operates all winter, so the access road is plowed and maintained up to the resort and campground. The road continuing west past the lakes, deeper into the Wallowa-Whitman National Forest, is not maintained for winter travel and effectively closes. Chains or good winter tires are a sensible precaution regardless. It's a narrow, winding two-lane road at elevation.` },
    ],
    driveP: `The cameras and alerts above are the stationary view of I-84 and OR 237 before you leave North Powder. In the MileCheck app, your exact mile marker follows you on the highway approach, hands-free on CarPlay and Android Auto, and the Cameras page lists the nearest cameras.`,
    faq: [
      ['Is I-84 near North Powder open right now?', `Closures and incidents on I-84 and OR 237 near North Powder show on the <a href="#comap">map above</a> as red and orange markers, from ODOT. See every ODOT camera on the <a href="../../cameras/oregon/">Oregon cameras page</a>, or the <a href="../../closures/">US closures map</a> for everywhere else.`],
      ['Is the road to Anthony Lakes plowed in winter?', `Yes, up to the resort. It operates all winter and the access road (the Anthony Lake Highway and Forest Road 73) is maintained that far. The road continuing west past the lakes into the national forest is not maintained for winter travel.`],
      ['How high is Anthony Lakes?', `The resort's base is 7,100 feet, with an 8,000-foot summit.`],
      ['How far is Anthony Lakes from Baker City?', `About 35 miles: I-84 north 19 miles to the North Powder exit, then about 20 miles west on OR 237 and the Anthony Lake Highway. From La Grande it's about 45 miles, via I-84 south 24 miles to the same exit.`],
    ],
    ctaH: 'Take it with you', ctaP: `MileCheck shows your exact mile marker in real time on I-84 and OR 237 near North Powder, plus the nearest camera and any alert on your route. Runs on CarPlay and Android Auto. The mile marker works without a signal.`,
    related: (up) => `<a href="../">all mountain passes</a> · <a href="${up}cameras/oregon/">Oregon cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    // The drive to the Enchantments trailheads. Leah, build-26 review of the Enchantments
    // app, 2026-10-01: "make a dedicated page for the closures and the special map for
    // that", then "maybe even a map like we did for others", "printable". Every fact
    // below is from the Forest Service pages the Enchantments app cites (its
    // access.seed.json, Stuart Lake and Snow Lakes trailhead pages; advisory.json for the
    // orders). The storm-damage order and the alerts list were re-read 2026-10-01.
    kind: 'area', slug: 'enchantments-roads', out: 'enchantments/roads', up: '../../',
    url: 'https://milecheckapp.com/enchantments/roads/',
    name: 'The Enchantments', route: 'Icicle Road', state: 'WA', states: ['WA'], stateName: 'Washington',
    dot: 'WSDOT', credit: 'WSDOT, US Forest Service and NIFC via MileCheck',
    // Centred on Perfection Lake in the core (the app's water.seed, OSM), because the
    // map sheet puts its star at the centre. 14 miles holds Leavenworth, both
    // trailheads and the US 2 / US 97 junction.
    lat: 47.480206, lon: -120.797163, rMi: 14, markerLabel: 'Perfection Lake, the Enchantments core',
    title: 'Enchantments trailhead roads and closures right now | MileCheck',
    desc: 'The drive to the Stuart Lake, Snow Lakes and Eightmile trailheads from Leavenworth: Icicle Road, the storm-damage closure order, live WSDOT cameras on US 2 and US 97, and wildfires nearby. Printable map. No account.',
    ogTitle: 'Enchantments trailhead roads and closures | MileCheck',
    eyebrow: 'Icicle Road · Eightmile Road · US 2 · US 97 · Washington',
    // OSM: FS 7600 is Icicle Road; FS 7601 is tagged "Eight Mile Road".
    mapRoads: ['US 2', 'US 97', 'Icicle Road', 'FS 7600', 'FS 7601'],
    // The turn to two of the three trailheads. Labelled on the printed sheet (review, 10/1).
    mapLabels: { 'FS 7601': 'Eightmile Rd · FSR 7601' },
    // Stuart Lake and Snow Lakes trailheads come in from OSM as numbered stops. Eightmile
    // is a trailhead node the stop query does not return (OSM node 12053857534).
    mapNotes: [
      { label: 'Eightmile Trailhead', lat: 47.53598, lon: -120.8137, snap: 'FS 7601' },
    ],
    h1: 'The roads to the Enchantments',
    hero: `Three trailheads, all off Icicle Road west of Leavenworth. Snow Lakes is 4.3 miles up the road. Stuart Lake and Eightmile are up Eightmile Road, FSR 7601. Closures, WSDOT cameras on US 2 and US 97, and wildfires within 14 miles sit under the map.`,
    camLabel: 'live cameras within 14 mi', elev: '3,400 ft', elevLabel: 'Stuart Lake Trailhead',
    dist: '14 mi', distNote: 'radius from the core lakes', nearWord: 'within 14 miles of the core', bannerWhere: 'on the roads to the Enchantments',
    aboutH: 'The roads to the Enchantments',
    lede: `What the Forest Service says about each road and trailhead, as of the dates given. Road status can change after them. Read the orders themselves before you drive.`,
    segs: [
      { h: 'Icicle Road and the storm-damage order', p: `Forest Order 06-17-07-2026-11 closes Forest Road 7600, Icicle Road, "starting in Sec. 1, T. 24 N., R. 15 E and continues to the end." It runs May 20, 2026 through December 31, 2027. The forest's road table, as of September 3, 2026, describes the damage as beginning near Eightmile and lists Eightmile Road 7601 to the Stuart Lake Trailhead as open. The order names neither trailhead. MileCheck last re-read the order on October 1, 2026. This is not a live feed, so road status can change after that date. <a href="https://www.fs.usda.gov/r06/okanogan-wenatchee/alerts/storm-damaged-roads-closure-wenatchee-river-district" target="_blank" rel="noopener">Read the order</a>.` },
      { h: 'Stuart Lake Trailhead', p: `From Leavenworth, Icicle Road about 8.5 miles, left on Eightmile Road, stay right on FSR 7601 and follow it about 4 miles. The Forest Service says the road is steep and becomes washboarded, recommends high clearance and 4x4 if possible, and closes FSR 7601 to vehicles each winter. Start of the Colchuck Lake and Stuart Lake day hikes and the west end of the traverse.` },
      { h: 'Snow Lakes Trailhead', p: `Icicle Road for 4.3 miles from Leavenworth, below the Eightmile turnoff. Vault toilets. The east end of the traverse.` },
      { h: 'Parking and permits', p: `Parking needs a Northwest Forest Pass, an America the Beautiful pass, or the $5 day pass. From May 15 through October 31 a day-use permit is free and self-issued at the trailhead. Camping in the permit area needs an overnight permit from recreation.gov. The lots fill. Carpool or get dropped off.` },
    ],
    driveP: `The cameras and alerts above are the view before you leave town. In the MileCheck app your exact mile marker on US 2 follows you to Leavenworth, hands-free on CarPlay and Android Auto, and the Cameras page lists the nearest cameras, and the mile marker works without a signal. For the trail itself, the <a href="https://enchantmentstraverse.app/" target="_blank" rel="noopener">Enchantments Traverse Planner</a> works with no signal in the core.`,
    faq: [
      ['Is Icicle Road open to the Enchantments trailheads?', `The storm-damage order closes FSR 7600 from a point it gives by section, township and range to the end of the road. The Forest Service road table, as of September 3, 2026, lists Eightmile Road 7601 to the Stuart Lake Trailhead as open, and Snow Lakes Trailhead is at mile 4.3, below the Eightmile turnoff. The order names neither trailhead. Check the <a href="https://www.fs.usda.gov/r06/okanogan-wenatchee/alerts" target="_blank" rel="noopener">forest alerts page</a> before you drive.`],
      ['Do I need high clearance for the Stuart Lake Trailhead?', `The Forest Service recommends it. FSR 7601 is steep and becomes washboarded, and the page says 4x4 if possible.`],
      ['How far is each trailhead from Leavenworth?', `Snow Lakes Trailhead is 4.3 miles up Icicle Road. Stuart Lake Trailhead is about 8.5 miles up Icicle Road, then about 4 miles up FSR 7601.`],
      ['What pass do I need to park?', `A Northwest Forest Pass, an America the Beautiful pass, or the $5 day pass. The day-use wilderness permit is separate, free and self-issued at the trailhead May 15 through October 31.`],
      ['Are there fires near the Enchantments?', `Wildfires within 14 miles show on the <a href="#comap">map above</a>, from the national NIFC feed. Fire closures are separate Forest Service orders. The <a href="../../fire/">wildfire map</a> covers the rest of the state.`],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountain Passes', item: 'https://milecheckapp.com/passes/' },
      { name: 'The Enchantments', item: 'https://milecheckapp.com/enchantments/roads/' },
    ],
    ctaH: 'Take it with you', ctaP: `MileCheck shows your exact mile marker in real time on US 2 and US 97, plus the nearest camera and any alert on your route. Runs on CarPlay and Android Auto. The mile marker works without a signal.`,
    related: (up) => `<a href="${up}passes/stevens/">Stevens Pass</a> · <a href="${up}passes/">mountain passes</a> · <a href="${up}cameras/washington/">Washington cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a> · <a href="https://enchantmentstraverse.app/">Enchantments Traverse Planner</a>`,
  },
  {
    kind: 'area', slug: 'little-cottonwood', out: 'passes/little-cottonwood', up: '../../',
    url: 'https://milecheckapp.com/passes/little-cottonwood/',
    name: 'Little Cottonwood Canyon', route: 'UT-210', state: 'UT', states: ['UT'], stateName: 'Utah',
    dot: 'UDOT', credit: 'UDOT via MileCheck',
    // Centre near Snowbird, mid-canyon: Wikipedia, Snowbird, Utah, 40.582N -111.656W.
    lat: 40.582, lon: -111.656, rMi: 15,
    title: 'Little Cottonwood Canyon road conditions, traction law and cameras now | MileCheck',
    desc: 'Getting to Snowbird and Alta: live UDOT cameras and alerts on SR-210 up Little Cottonwood Canyon, avalanche closures, traction-law requirements, and the coming toll and gondola plan. No account.',
    ogTitle: 'Little Cottonwood Canyon road conditions | MileCheck',
    eyebrow: 'UT-210 · Wasatch Mountains · Utah',
    h1: 'Little Cottonwood Canyon right now',
    hero: `SR-210 is the only road to Snowbird and Alta, 13.6 miles from the mouth of the canyon in the Salt Lake Valley, climbing through some of the most avalanche-exposed terrain of any highway in the country. Live UDOT cameras and alerts on the whole climb, below.`,
    camLabel: 'live cameras within 15 mi', elev: '7,760 ft', elevLabel: 'Snowbird base (Alta base: 8,530 ft)',
    dist: '13.6 mi', distNote: 'SR-210, canyon mouth to Alta', nearWord: 'within 15 miles of the canyon', bannerWhere: 'on SR-210 in Little Cottonwood Canyon',
    aboutH: 'Before you drive the canyon',
    lede: `Little Cottonwood is a working highway with real avalanche control, real winter tire law and, starting soon, a real toll. Here's what UDOT enforces.`,
    segs: [
      { h: 'Avalanche closures are routine, not rare', p: `UDOT counts 64 avalanche paths crossing SR-210, and more than half the highway sits under avalanche threat. Closures for avalanche control, sometimes with little notice, are a normal part of a canyon winter, not an emergency exception.` },
      { h: 'Snow tires or chains are the law, November 1 to May 1', p: `Utah requires snow tires or chains in the canyon for that entire window, and UDOT can restrict travel further to snow tires, chains, or 4-wheel drive only when conditions call for it. Follow UDOT Cottonwoods and the signs at the canyon mouth. Restrictions can change within the hour.` },
      { h: 'A toll and more buses are coming', p: `UDOT's Little Cottonwood Canyon plan adds a peak-period toll (proposed around $25 to $30 on busy ski days, not year-round) and more frequent buses, every 10 to 20 minutes instead of every 30, as part of a longer-term plan that also includes a proposed 8-mile gondola. Phase 1 details were still being finalized as of spring 2026. Check UDOT's own Cottonwood Canyons page for what's actually in effect this season.`, },
    ],
    driveP: `The cameras and alerts above are the stationary view, the UDOT feed you would check before you leave the valley. In the MileCheck app, your exact mile marker follows you up the canyon, hands-free on CarPlay and Android Auto, and the Cameras page lists the nearest cameras.`,
    faq: [
      ['Is Little Cottonwood Canyon open right now?', `Closures and incidents on SR-210 show on the <a href="#comap">map above</a> as red and orange markers, from UDOT. See every UDOT camera on the <a href="../../cameras/utah/">Utah cameras page</a>, or the <a href="../../closures/">US closures map</a> for everywhere else.`],
      ['Are chains or snow tires required in Little Cottonwood Canyon?', `Yes, by state law, from November 1 to May 1 every year. UDOT can tighten that to chains or 4-wheel drive only when conditions require it. Check the <a href="#comap">live cameras above</a> for the road surface before you commit to the climb.`],
      ['How high are Snowbird and Alta?', `Snowbird's base is 7,760 feet, Alta's is 8,530 feet. Both are up SR-210, 13.6 miles from the canyon mouth in the Salt Lake Valley.`],
      ['Is there a toll for Little Cottonwood Canyon?', `Not yet as a fixed daily charge, but UDOT's approved plan adds a peak-period toll on busy ski days as part of a phased rollout, alongside more frequent bus service. Check UDOT's Cottonwood Canyons page for what's actually running this season.`],
    ],
    ctaH: 'Take it with you', ctaP: `MileCheck shows your exact mile marker in real time on SR-210 up the canyon, plus the nearest camera and any alert on your route. Runs on CarPlay and Android Auto. The mile marker works without a signal.`,
    related: (up) => `<a href="../">all mountain passes</a> · <a href="${up}passes/parleys/">Parleys Summit</a> · <a href="${up}cameras/utah/">Utah cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a>`,
  },
  {
    // 2026-10-26, Leah: "what about canada pages". DriveBC cameras + events through MileCheck's Worker (state=BC).
    // Summit 1,244 m: BC Geographical Names, Coquihalla Pass. Hope to Merritt 115 km. Opened 1986.
    kind: 'area', slug: 'coquihalla', conds: false, only: ['BC-5'], out: 'passes/coquihalla', up: '../../',
    url: 'https://milecheckapp.com/passes/coquihalla/',
    name: 'Coquihalla Highway', route: 'BC-5', state: 'BC', states: ['BC'], stateName: 'British Columbia',
    dot: 'DriveBC', credit: 'DriveBC via MileCheck',
    lat: 49.5935, lon: -121.095, rMi: 45,
    title: 'Coquihalla Highway road conditions, winter tire rules and cameras now | MileCheck',
    desc: 'Coquihalla Highway conditions on BC Highway 5 from Hope to Merritt: live DriveBC cameras at the summit and the Great Bear Snowshed, closures and road work, and the winter tire rule.',
    ogTitle: 'Coquihalla Highway conditions right now | MileCheck',
    eyebrow: 'Hwy 5 · Cascade Mountains · British Columbia',
    h1: 'Coquihalla Highway right now',
    hero: `Live DriveBC cameras and road events on Highway 5 between Hope and Merritt, including the summit at 1,244 m (4,081 ft) and the Great Bear Snowshed.`,
    camLabel: 'live cameras on Hwy 5', elev: '1,244 m', elevLabel: 'Coquihalla summit (4,081 ft)',
    dist: '115 km', distNote: 'Hope to Merritt (71 mi)', nearWord: 'within 45 miles of the summit', bannerWhere: 'on Highway 5 near the Coquihalla summit',
    aboutH: 'Before you drive the Coquihalla',
    lede: `The Coquihalla is a four-lane freeway, but it climbs about 1,200 m from Hope in under 60 km and gets heavy snow. Here is what applies.`,
    segs: [
      { h: 'Winter tires or chains', p: `BC requires winter tires (M+S or the mountain snowflake) or chains on Highway 5 from October 1. Signs at Hope and Merritt show the dates in force. Commercial trucks must carry chains in that window and use the chain-up areas when DriveBC calls for them.` },
      { h: 'When it closes', p: `Highway 5 closes for crashes, spun-out trucks and avalanche control, sometimes for hours. When it does, the detours are Highway 3 through Princeton or Highway 1 through the Fraser Canyon, both much longer. Check the map before you leave Hope.` },
      { h: 'From Seattle', p: `Cross at Sumas–Abbotsford, take Highway 1 east to Hope, then Highway 5. The cameras here start near Box Canyon and run to the Coquihalla Lakes area.` },
    ],
    driveP: `The cameras and events above are DriveBC's, the same feed you would check before leaving Hope. MileCheck's live position and kilometre markers in BC are in the app. Check the cameras before you go, not while driving.`,
    faq: [
      ['Is the Coquihalla open right now?', `Closures and incidents on Highway 5 show on the <a href="#comap">map above</a> from DriveBC. Red markers are closures. See every BC camera on the <a href="../../cameras/british-columbia/">BC cameras page</a>.`],
      ['Do I need winter tires on the Coquihalla?', `Yes. BC requires winter tires or chains on Highway 5 from October 1. Signs at Hope and Merritt show the dates in force.`],
      ['How high is the Coquihalla summit?', `1,244 m, or 4,081 ft. Compare <a href="../snoqualmie/">Snoqualmie Pass</a> at about 3,000 ft and <a href="../stevens/">Stevens Pass</a> at about 4,060 ft.`],
      ['How long is the Coquihalla?', `About 115 km (71 mi) from Hope to Merritt, then the highway continues to Kamloops.`],
    ],
    ctaH: 'Take it with you', ctaP: `MileCheck shows live DOT and DriveBC alerts and cameras on both sides of the border. Runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../sea-to-sky/">Sea-to-Sky Highway</a> · <a href="../rogers-pass/">Rogers Pass</a> · <a href="../kootenay-pass/">Kootenay Pass</a> · <a href="../">all mountain passes</a> · <a href="${up}cameras/british-columbia/">BC cameras</a> · <a href="${up}passes/snoqualmie/">Snoqualmie Pass</a> · <a href="${up}canada/">Canada</a>`,
  },
  {
    // Vancouver to Whistler about 120 km. Whistler village 675 m: Resort Municipality of Whistler.
    kind: 'area', slug: 'sea-to-sky', conds: false, only: ['BC-99'], out: 'passes/sea-to-sky', up: '../../',
    url: 'https://milecheckapp.com/passes/sea-to-sky/',
    name: 'Sea-to-Sky Highway', route: 'BC-99', state: 'BC', states: ['BC'], stateName: 'British Columbia',
    dot: 'DriveBC', credit: 'DriveBC via MileCheck',
    lat: 49.98, lon: -123.13, rMi: 40,
    title: 'Sea-to-Sky Highway road conditions and cameras now | MileCheck',
    desc: 'Sea-to-Sky Highway conditions on BC Highway 99 from Horseshoe Bay through Squamish to Whistler: live DriveBC cameras, closures and road work, and the winter tire rule.',
    ogTitle: 'Sea-to-Sky Highway conditions right now | MileCheck',
    eyebrow: 'Hwy 99 · Coast Mountains · British Columbia',
    h1: 'Sea-to-Sky Highway right now',
    hero: `Live DriveBC cameras and road events on Highway 99 from Horseshoe Bay through Squamish to Whistler and Pemberton.`,
    camLabel: 'live cameras on Hwy 99', elev: '675 m', elevLabel: 'Whistler Village (2,214 ft)',
    dist: '~120 km', distNote: 'Vancouver to Whistler (75 mi)', nearWord: 'within 40 miles of Daisy Lake', bannerWhere: 'on Highway 99 between Squamish and Whistler',
    aboutH: 'Before you drive to Whistler',
    lede: `Highway 99 is the only road between Vancouver and Whistler. A crash or rockfall can close it with no detour. Here is what applies.`,
    segs: [
      { h: 'Winter tires or chains', p: `BC requires winter tires (M+S or the mountain snowflake) or chains on Highway 99 north of Horseshoe Bay from October 1. Signs on the highway mark the zone and the end date.` },
      { h: 'When it closes', p: `Closures come from crashes, rockfall and slides along Howe Sound. There is no alternate road between Squamish and Whistler, so a closure means waiting. Ski weekends bring heavy northbound traffic Saturday morning and southbound Sunday afternoon.` },
      { h: 'From Seattle', p: `Cross at Blaine (Peace Arch or Pacific Highway), drive through Vancouver to Horseshoe Bay, then north on Highway 99. Border wait times are on the <a href="../../border-wait-times/">border page</a>.` },
    ],
    driveP: `The cameras and events above are DriveBC's, the same feed you would check before leaving Vancouver. Check them before you go, not while driving.`,
    faq: [
      ['Is the Sea-to-Sky Highway open right now?', `Closures and incidents on Highway 99 show on the <a href="#comap">map above</a> from DriveBC. Red markers are closures. See every BC camera on the <a href="../../cameras/british-columbia/">BC cameras page</a>.`],
      ['Do I need winter tires to drive to Whistler?', `Yes, from October 1. BC requires winter tires or chains on Highway 99 north of Horseshoe Bay.`],
      ['How long is the drive from Vancouver to Whistler?', `About 120 km (75 mi), roughly two hours in good conditions.`],
      ['Is there another road to Whistler?', `No. Highway 99 is the only road. North of Pemberton it continues as the Duffey Lake Road to Lillooet.`],
    ],
    ctaH: 'Take it with you', ctaP: `MileCheck shows live DOT and DriveBC alerts and cameras on both sides of the border. Runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../coquihalla/">Coquihalla Highway</a> · <a href="../rogers-pass/">Rogers Pass</a> · <a href="../kootenay-pass/">Kootenay Pass</a> · <a href="../">all mountain passes</a> · <a href="${up}cameras/british-columbia/">BC cameras</a> · <a href="${up}border-wait-times/">border wait times</a> · <a href="${up}canada/">Canada</a>`,
  },
  {
    // Rogers Pass summit 1,330 m: Parks Canada, Glacier National Park. Avalanche control by Parks Canada with Canadian Armed Forces artillery (Operation Palaci).
    kind: 'area', slug: 'rogers-pass', conds: false, only: ['BC-1'], out: 'passes/rogers-pass', up: '../../',
    url: 'https://milecheckapp.com/passes/rogers-pass/',
    name: 'Rogers Pass', route: 'BC-1', state: 'BC', states: ['BC'], stateName: 'British Columbia',
    dot: 'DriveBC', credit: 'DriveBC via MileCheck',
    lat: 51.301, lon: -117.517, rMi: 45,
    title: 'Rogers Pass road conditions and cameras now | MileCheck',
    desc: 'Rogers Pass conditions on the Trans-Canada Highway between Revelstoke and Golden: live DriveBC cameras at the summit and snowsheds, avalanche-control closures, and road events.',
    ogTitle: 'Rogers Pass conditions right now | MileCheck',
    eyebrow: 'Hwy 1 · Selkirk Mountains · British Columbia',
    h1: 'Rogers Pass right now',
    hero: `Live DriveBC cameras and road events on the Trans-Canada Highway through Glacier National Park, from Revelstoke over the 1,330 m (4,364 ft) summit to Golden and the Kicking Horse Canyon.`,
    camLabel: 'live cameras on Hwy 1', elev: '1,330 m', elevLabel: 'Rogers Pass summit (4,364 ft)',
    dist: '~150 km', distNote: 'Revelstoke to Golden (93 mi)', nearWord: 'within 45 miles of the summit', bannerWhere: 'on Highway 1 near Rogers Pass',
    aboutH: 'Before you drive Rogers Pass',
    lede: `Rogers Pass is the Trans-Canada's crossing of the Selkirks, inside a national park, under heavy avalanche terrain. Here is what applies.`,
    segs: [
      { h: 'Avalanche control closures', p: `Parks Canada runs avalanche control on the pass in winter, using artillery fired by the Canadian Armed Forces. The highway closes while it happens, often for a few hours. DriveBC posts the closure times. Snowsheds cover the worst slide paths.` },
      { h: 'Winter tires or chains', p: `BC requires winter tires (M+S or the mountain snowflake) or chains on Highway 1 through the pass from October 1. Signs at Revelstoke and Golden show the dates in force.` },
      { h: 'No services at the top', p: `There is a long stretch with few services between Revelstoke and Golden. Fill up before you start the climb. Cell coverage is limited in the park.` },
    ],
    driveP: `The cameras and events above are DriveBC's. Check them before you leave Revelstoke or Golden, not while driving.`,
    faq: [
      ['Is Rogers Pass open right now?', `Closures and incidents on Highway 1 show on the <a href="#comap">map above</a> from DriveBC. Red markers are closures. Avalanche-control closures are posted there with their times.`],
      ['Why does Rogers Pass close in winter?', `For avalanche control, crashes and heavy snow. Parks Canada brings down slides on purpose with artillery so they don't come down on traffic.`],
      ['How high is Rogers Pass?', `1,330 m, or 4,364 ft. Compare the <a href="../coquihalla/">Coquihalla summit</a> at 1,244 m.`],
      ['How far is Rogers Pass from Revelstoke?', `About 70 km (43 mi) east on Highway 1.`],
    ],
    ctaH: 'Take it with you', ctaP: `MileCheck shows live DOT and DriveBC alerts and cameras on both sides of the border. Runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../kootenay-pass/">Kootenay Pass</a> · <a href="../coquihalla/">Coquihalla Highway</a> · <a href="../sea-to-sky/">Sea-to-Sky Highway</a> · <a href="../">all mountain passes</a> · <a href="${up}cameras/british-columbia/">BC cameras</a>`,
  },
  {
    // Kootenay Pass summit 1,775 m on Hwy 3 (Salmo-Creston). Salmo to Creston about 85 km.
    kind: 'area', slug: 'kootenay-pass', conds: false, only: ['BC-3'], out: 'passes/kootenay-pass', up: '../../',
    url: 'https://milecheckapp.com/passes/kootenay-pass/',
    name: 'Kootenay Pass', route: 'BC-3', state: 'BC', states: ['BC'], stateName: 'British Columbia',
    dot: 'DriveBC', credit: 'DriveBC via MileCheck',
    lat: 49.058, lon: -117.039, rMi: 40,
    title: 'Kootenay Pass road conditions and cameras now | MileCheck',
    desc: 'Kootenay Pass conditions on BC Highway 3 between Salmo and Creston: live DriveBC cameras at the summit, avalanche-control closures, and road events.',
    ogTitle: 'Kootenay Pass conditions right now | MileCheck',
    eyebrow: 'Hwy 3 · Selkirk Mountains · British Columbia',
    h1: 'Kootenay Pass right now',
    hero: `Live DriveBC cameras and road events on Highway 3 over Kootenay Pass, 1,775 m (5,823 ft), on the Salmo–Creston stretch.`,
    camLabel: 'live cameras on Hwy 3', elev: '1,775 m', elevLabel: 'Kootenay Pass summit (5,823 ft)',
    dist: '~85 km', distNote: 'Salmo to Creston (53 mi)', nearWord: 'within 40 miles of the summit', bannerWhere: 'on Highway 3 near Kootenay Pass',
    aboutH: 'Before you drive Kootenay Pass',
    lede: `Kootenay Pass is high, steep and under avalanche paths. It closes for avalanche control more than most BC highways. Here is what applies.`,
    segs: [
      { h: 'Avalanche control closures', p: `The province closes Highway 3 over the pass for avalanche control in winter, sometimes on short notice. The detour through Nelson and the Kootenay Lake ferry adds hours. Check the map before you leave Salmo or Creston.` },
      { h: 'Winter tires or chains', p: `BC requires winter tires (M+S or the mountain snowflake) or chains on Highway 3 over the pass from October 1. Signs at Salmo and Creston show the dates in force.` },
      { h: 'From Spokane or Idaho', p: `The pass is a short drive north of the border crossings at Rykerts (from Bonners Ferry on US-95) and Nelway (from Metaline Falls on WA-31).` },
    ],
    driveP: `The cameras and events above are DriveBC's. Check them before you start the climb, not while driving.`,
    faq: [
      ['Is Kootenay Pass open right now?', `Closures and incidents on Highway 3 show on the <a href="#comap">map above</a> from DriveBC. Red markers are closures.`],
      ['Why does Kootenay Pass close?', `Mostly for avalanche control in winter, plus crashes and heavy snow.`],
      ['How high is Kootenay Pass?', `1,775 m, or 5,823 ft. Compare <a href="../rogers-pass/">Rogers Pass</a> at 1,330 m.`],
      ['How far is it from Salmo to Creston?', `About 85 km (53 mi) on Highway 3, over the pass.`],
    ],
    ctaH: 'Take it with you', ctaP: `MileCheck shows live DOT and DriveBC alerts and cameras on both sides of the border. Runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../rogers-pass/">Rogers Pass</a> · <a href="../coquihalla/">Coquihalla Highway</a> · <a href="../">all mountain passes</a> · <a href="${up}cameras/british-columbia/">BC cameras</a> · <a href="${up}border-wait-times/">border wait times</a>`,
  },
  {
    kind: 'area', slug: 'bachelor-roads', out: 'mountains/bachelor/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/bachelor/roads/',
    name: 'Mount Bachelor', route: 'US 97 · Century Drive', state: 'OR', states: ['OR'], stateName: 'Oregon',
    dot: 'ODOT', credit: 'ODOT and NIFC via MileCheck',
    // Summit from mountain-engine mountains/bachelor.cjs. Live /cameras?state=OR checked 2026-11-11:
    // 33 cameras within 25 mi (US 97 through Bend, US 20 at Bend and Sisters, Century Drive MP 21.11).
    lat: 43.9792, lon: -121.6886, rMi: 25, noPrint: true,
    title: 'What are road conditions near Mt Bachelor? | MileCheck',
    desc: 'Live ODOT cameras on US 97, US 20 and Century Drive around Bend and Mt Bachelor, with closures and wildfires within 25 miles of the summit.',
    ogTitle: 'Mount Bachelor road cameras and conditions | MileCheck',
    eyebrow: 'US 97 · Century Drive · Oregon',
    h1: 'Mount Bachelor road cameras and conditions',
    hero: `ODOT cameras on US 97 and US 20 through Bend and on Century Drive toward Mt. Bachelor, on one map. Closures, construction, road reports and wildfires within 25 miles of the summit sit under the map.`,
    markerLabel: 'Mount Bachelor',
    camLabel: 'live cameras within 25 mi', elev: '25 mi', elevLabel: 'radius from the summit',
    dist: '25 mi', distNote: 'radius from the summit', nearWord: 'within 25 miles of the summit', bannerWhere: 'on the roads around Mount Bachelor',
    aboutH: 'The roads to Mount Bachelor',
    lede: `Century Drive leaves Bend to the west and becomes the Cascade Lakes Highway, the road to the Mt. Bachelor ski area. US 97 runs north and south through Bend.`,
    segs: [
      { h: 'What the map covers', p: `A 25-mile radius around the summit of Mount Bachelor. That takes in Bend, Sunriver and the north end of La Pine. The data comes from ODOT and NIFC. It shows what the agencies report. It does not say a road is safe to drive.` },
      { h: 'Chains and closures', p: `ODOT posts chain and traction-tire requirements when conditions call for it. Requirements change by the hour in a storm. <a href="https://tripcheck.com/" target="_blank" rel="noopener">TripCheck</a> is ODOT's own page.` },
    ],
    driveP: `MileCheck shows your mile marker on US 97 and US 20 as you drive. The mile marker works without a signal. Camera images and alerts need a connection.`,
    faq: [
      ['Is the road to Mt. Bachelor open right now?', `Closures and incidents show on the <a href="#comap">map above</a> from ODOT. <a href="https://tripcheck.com/" target="_blank" rel="noopener">TripCheck</a> is ODOT's own page.`],
      ['Is Mount Bachelor visible right now?', `A different question from whether the road is open. The <a href="../">visibility page</a> answers it for Bend, Redmond and Sunriver.`],
      ['Where do the cameras come from?', `All of the cameras on this page come from ODOT's TripCheck feed. Wildfires come from the national NIFC feed. See <a href="../../../cameras/">every highway camera</a> for the rest of your route.`],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'Mount Bachelor', item: 'https://milecheckapp.com/mountains/bachelor/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/bachelor/roads/' },
    ],
    vis: { h: 'Is Mount Bachelor visible right now?', p: `Whether the road is open and whether you can see the mountain are different questions. The visibility page answers the second one for Bend, Redmond and Sunriver.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'Take it with you', ctaP: `See your mile marker and nearby reports in the app. MileCheck also runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../">Is Mount Bachelor visible right now?</a> · <a href="${up}cameras/oregon/">Oregon cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'southsister-roads', out: 'mountains/southsister/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/southsister/roads/',
    name: 'South Sister', route: 'US 20 · US 97', state: 'OR', states: ['OR'], stateName: 'Oregon',
    dot: 'ODOT', credit: 'ODOT and NIFC via MileCheck',
    // Summit from mountain-engine mountains/southsister.cjs. Live /cameras?state=OR checked 2026-11-11:
    // 36 cameras within 25 mi (US 20 Sisters to Santiam Pass, US 97 Bend, OR 126 McKenzie, Century Drive).
    lat: 44.1036, lon: -121.7686, rMi: 25, noPrint: true,
    title: 'What are road conditions near South Sister? | MileCheck',
    desc: 'Live ODOT cameras on US 20 from Sisters to Santiam Pass, US 97 in Bend and OR 126, with closures and wildfires within 25 miles of South Sister.',
    ogTitle: 'South Sister road cameras and conditions | MileCheck',
    eyebrow: 'US 20 · US 97 · Oregon',
    h1: 'South Sister road cameras and conditions',
    hero: `ODOT cameras on US 20 from Sisters over Santiam Pass, on US 97 through Bend and on OR 126 near McKenzie Bridge, on one map. Closures, construction, road reports and wildfires within 25 miles of the summit sit under the map.`,
    markerLabel: 'South Sister',
    camLabel: 'live cameras within 25 mi', elev: '25 mi', elevLabel: 'radius from the summit',
    dist: '25 mi', distNote: 'radius from the summit', nearWord: 'within 25 miles of the summit', bannerWhere: 'on the roads around South Sister',
    aboutH: 'The roads around South Sister',
    lede: `US 20 crosses the Cascades at Santiam Pass north of the Three Sisters. US 97 runs through Bend to the east. OR 126 runs up the McKenzie River on the west side.`,
    segs: [
      { h: 'What the map covers', p: `A 25-mile radius around the summit of South Sister. That takes in Sisters, Bend and the McKenzie River valley. The data comes from ODOT and NIFC. It shows what the agencies report. It does not say a road is safe to drive.` },
      { h: 'Chains and closures', p: `ODOT posts chain and traction-tire requirements when conditions call for it. Requirements change by the hour in a storm. <a href="https://tripcheck.com/" target="_blank" rel="noopener">TripCheck</a> is ODOT's own page.` },
    ],
    driveP: `MileCheck shows your mile marker on US 20 and US 97 as you drive. The mile marker works without a signal. Camera images and alerts need a connection.`,
    faq: [
      ['Is US 20 over Santiam Pass open right now?', `Closures and incidents show on the <a href="#comap">map above</a> from ODOT. <a href="https://tripcheck.com/" target="_blank" rel="noopener">TripCheck</a> is ODOT's own page.`],
      ['Is South Sister visible right now?', `A different question from whether the road is open. The <a href="../">visibility page</a> answers it for Bend, Redmond, Sisters and Sunriver.`],
      ['Where do the cameras come from?', `All of the cameras on this page come from ODOT's TripCheck feed. Wildfires come from the national NIFC feed. See <a href="../../../cameras/">every highway camera</a> for the rest of your route.`],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'South Sister', item: 'https://milecheckapp.com/mountains/southsister/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/southsister/roads/' },
    ],
    vis: { h: 'Is South Sister visible right now?', p: `Whether the road is open and whether you can see the mountain are different questions. The visibility page answers the second one for Bend, Redmond, Sisters and Sunriver.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'Take it with you', ctaP: `See your mile marker and nearby reports in the app. MileCheck also runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../">Is South Sister visible right now?</a> · <a href="${up}cameras/oregon/">Oregon cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
  {
    kind: 'area', slug: 'adams-roads', out: 'mountains/adams/roads', up: '../../../',
    url: 'https://milecheckapp.com/mountains/adams/roads/',
    name: 'Mount Adams', route: 'SR 14 · US 12', state: 'WA', states: ['WA', 'OR'], stateName: 'Washington and Oregon',
    dot: 'WSDOT and ODOT', credit: 'WSDOT, ODOT and NIFC via MileCheck',
    // Summit from mountain-engine mountains/adams.cjs. Live /cameras and /incidents checked 2026-11-11:
    // nothing inside 25 mi, so the radius is 45 mi. Inside it: US 12 at Packwood (29 mi) and White Pass (30),
    // SR 14 at the Hood River Bridge (33), Bingen (34) and Dallesport (41), I-84 at Hood River, Wyeth and
    // Cascade Locks (34 to 41), two SR 14 alerts at 33 mi. No camera or alert tagged SR 141 (Trout Lake).
    lat: 46.2024, lon: -121.4906, rMi: 45, noPrint: true,
    title: 'What are road conditions near Mt Adams? | MileCheck',
    desc: 'Live WSDOT and ODOT cameras on SR 14, US 12 and I-84 around Mt Adams, with closures and wildfires within 45 miles of the summit.',
    ogTitle: 'Mount Adams road cameras and conditions | MileCheck',
    eyebrow: 'SR 14 · US 12 · Washington and Oregon',
    h1: 'Mount Adams road cameras and conditions',
    hero: `WSDOT cameras on SR 14 along the Columbia River and on US 12 over White Pass, plus ODOT cameras on I-84 at Hood River, on one map. Closures, construction, road reports and wildfires within 45 miles of the summit sit under the map.`,
    markerLabel: 'Mount Adams',
    camLabel: 'live cameras within 45 mi', elev: '45 mi', elevLabel: 'radius from the summit',
    dist: '45 mi', distNote: 'radius from the summit', nearWord: 'within 45 miles of the summit', bannerWhere: 'on the roads around Mount Adams',
    aboutH: 'The roads around Mount Adams',
    lede: `SR 14 follows the Columbia River south of the mountain. US 12 crosses White Pass to the north. I-84 runs along the Oregon side of the river.`,
    segs: [
      { h: 'What the map covers', p: `A 45-mile radius around the summit of Mount Adams. That takes in Trout Lake, Hood River, Packwood and White Pass. The data comes from WSDOT, ODOT and NIFC. It shows what the agencies report. It does not say a road is safe to drive.` },
      { h: 'Chains and closures', p: `WSDOT and ODOT post chain and traction-tire requirements when conditions call for it. Requirements change by the hour in a storm. <a href="https://wsdot.com/travel/real-time/" target="_blank" rel="noopener">WSDOT travel alerts</a> and <a href="https://tripcheck.com/" target="_blank" rel="noopener">TripCheck</a> are the agencies' own pages.` },
    ],
    driveP: `MileCheck shows your mile marker on SR 14 and US 12 as you drive. The mile marker works without a signal. Camera images and alerts need a connection.`,
    faq: [
      ['Are the roads around Mt. Adams open right now?', `Closures and incidents show on the <a href="#comap">map above</a> from WSDOT and ODOT. <a href="https://wsdot.com/travel/real-time/" target="_blank" rel="noopener">WSDOT travel alerts</a> and <a href="https://tripcheck.com/" target="_blank" rel="noopener">TripCheck</a> are the agencies' own pages.`],
      ['Is Mount Adams visible right now?', `A different question from whether the road is open. The <a href="../">visibility page</a> answers it for Yakima, Hood River, The Dalles, Goldendale and Trout Lake.`],
      ['Where do the cameras come from?', `The cameras on this page come from WSDOT and ODOT's TripCheck feeds. Wildfires come from the national NIFC feed. See <a href="../../../cameras/">every highway camera</a> for the rest of your route.`],
    ],
    crumbs: [
      { name: 'MileCheck', item: 'https://milecheckapp.com/' },
      { name: 'Mountains', item: 'https://milecheckapp.com/mountains/' },
      { name: 'Mount Adams', item: 'https://milecheckapp.com/mountains/adams/' },
      { name: 'Road cameras and conditions', item: 'https://milecheckapp.com/mountains/adams/roads/' },
    ],
    vis: { h: 'Is Mount Adams visible right now?', p: `Whether the road is open and whether you can see the mountain are different questions. The visibility page answers the second one for Yakima, Hood River, The Dalles, Goldendale and Trout Lake.`, href: '../', cta: 'Check visibility now' },
    ctaH: 'Take it with you', ctaP: `See your mile marker and nearby reports in the app. MileCheck also runs on CarPlay and Android Auto.`,
    related: (up) => `<a href="../">Is Mount Adams visible right now?</a> · <a href="${up}cameras/washington/">Washington cameras</a> · <a href="${up}cameras/oregon/">Oregon cameras</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}fire/">wildfire map</a>`,
  },
];

// Road-specific pages under each mountain's roads page (2026-11-11). Same template and
// live DOT feeds as the parent, filtered to one route with `only` (camera route and
// incident route-id spellings both listed, they differ per feed). Built only where the
// 2026-11-11 feed check returned cameras or incidents on that route inside the radius.
// Candidate list and the queries each targets: Developer/mv-roads-candidates-2026-11-11.md
const ROAD_SUBS = [
  { parent: 'hood-roads', sub: 'us-26', route: 'US 26', only: ['US-26', 'US26'], elev: '4,000 ft', elevLabel: 'Government Camp',
    title: 'Where are the Mt Hood road cams on US 26? | MileCheck',
    desc: 'Live ODOT road cams on US 26 near Mt Hood, from Rhododendron through Government Camp to Timberline, with closures and alerts within 25 miles.',
    ski: [['Timberline', 'https://timberlinelodge.com/conditions/']],
    lede: 'US 26 is the road from Portland past Government Camp. ODOT runs the cameras and the alerts on this map.',
    check: ['ODOT TripCheck', 'https://tripcheck.com/'] },
  { parent: 'hood-roads', sub: 'or-35', route: 'OR 35', only: ['OR-35', 'OR35'], elev: '4,670 ft', elevLabel: 'Bennett Pass',
    title: 'What are OR 35 road conditions near Mt Hood? | MileCheck',
    desc: 'Live ODOT cameras and alerts on OR 35 past Mt Hood Meadows, the east side of Mt Hood between Government Camp and Hood River, within 25 miles.',
    ski: [['Mt. Hood Meadows', 'https://www.skihood.com/mountain-report']],
    lede: 'OR 35 runs from US 26 near Government Camp over Bennett Pass to Hood River. ODOT runs the cameras and the alerts on this map.',
    check: ['ODOT TripCheck', 'https://tripcheck.com/'] },
  { parent: 'baker-roads', sub: 'sr-542', route: 'SR 542', only: ['SR 542'], elev: '5,140 ft', elevLabel: 'Artist Point',
    title: 'What are SR 542 road conditions to Mt Baker? | MileCheck',
    desc: 'WSDOT alerts on SR 542, the Mount Baker Highway, within 25 miles of the summit. WSDOT runs no traffic camera on SR 542 in this radius.',
    lede: 'SR 542 runs from Bellingham through Glacier to Artist Point. WSDOT posts the alerts on this map.',
    check: ["WSDOT's Mt. Baker Highway report", 'https://wsdot.com/travel/real-time/mountainpasses/mt.-baker'] },
  { parent: 'sthelens-roads', sub: 'sr-504', route: 'SR 504', only: ['SR 504'], elev: 'MP 45.2', elevLabel: 'SR 504 winter gate',
    title: 'Is SR 504 to Mt St Helens closed right now? | MileCheck',
    desc: 'WSDOT alerts and the milepost 33 camera on SR 504, the Spirit Lake Highway to Mount St. Helens, within 25 miles of the summit.',
    lede: 'SR 504 runs east from Castle Rock toward Coldwater Lake. WSDOT posts the camera and the alerts on this map.',
    check: ['WSDOT SR 504 project page', 'https://wsdot.wa.gov/construction-planning/search-projects/sr-504-south-coldwater-slide-spirit-lake-outlet-bridge-washout'] },
  { parent: 'rainier-roads', sub: 'sr-410', route: 'SR 410', only: ['SR 410'], elev: '5,430 ft', elevLabel: 'Chinook Pass',
    title: 'Is SR 410 over Chinook Pass open right now? | MileCheck',
    desc: 'Live WSDOT cameras and alerts on SR 410 near Mount Rainier, from Greenwater past Crystal Mountain to Chinook Pass, within 30 miles of the summit.',
    ski: [['Crystal Mountain', 'https://www.crystalmountainresort.com/the-mountain/mountain-report']],
    lede: 'SR 410 runs from Enumclaw past Crystal Mountain to Chinook Pass. It closes over the pass each winter. WSDOT runs the cameras and the alerts on this map.',
    check: ['WSDOT Chinook Pass report', 'https://wsdot.com/travel/real-time/mountainpasses/chinook'] },
  { parent: 'rainier-roads', sub: 'paradise-road', route: 'Paradise Road', only: ['Paradise Rd'], elev: '5,400 ft', elevLabel: 'Paradise',
    title: 'Is the road to Paradise at Mt Rainier open? | MileCheck',
    desc: 'National Park Service cameras on the road from Longmire to Paradise at Mount Rainier, with alerts within 30 miles. Check NPS for gate times.',
    lede: 'The road from the Nisqually entrance climbs past Longmire to Paradise. The National Park Service runs the road and the cameras on this map.',
    check: ['NPS road status', 'https://www.nps.gov/mora/planyourvisit/road-status.htm'] },
  { parent: 'angeles-roads', sub: 'hurricane-ridge-road', route: 'Hurricane Ridge Road', only: ['Hurricane Ridge Rd'], elev: '5,242 ft', elevLabel: 'Hurricane Ridge',
    title: 'Is Hurricane Ridge Road open right now? | MileCheck',
    desc: 'National Park Service webcams on Hurricane Ridge Road above Port Angeles, with agency alerts within 25 miles. Check NPS for road hours.',
    lede: 'Hurricane Ridge Road climbs 17 miles from Port Angeles to the ridge. The National Park Service runs the road and the webcams on this map.',
    check: ['Olympic National Park conditions', 'https://www.nps.gov/olym/planyourvisit/conditions.htm'] },
  { parent: 'angeles-roads', sub: 'us-101', route: 'US 101', only: ['US 101', 'SR 101'], elev: null, elevLabel: null,
    title: 'What are US 101 conditions near Port Angeles? | MileCheck',
    desc: 'Live WSDOT cameras and alerts on US 101 near Port Angeles and Sequim, within 25 miles of Mount Angeles on the Olympic Peninsula.',
    lede: 'US 101 is the road around the Olympic Peninsula. WSDOT runs the cameras and the alerts on this map.',
    check: ['WSDOT travel alerts', 'https://wsdot.com/travel/real-time/'] },
  { parent: 'denali-roads', sub: 'parks-highway', route: 'Parks Highway', only: ['Parks Highway', 'AK-3', 'AK 3'], elev: 'AK-3', elevLabel: 'George Parks Highway',
    title: 'What are Parks Highway conditions near Denali? | MileCheck',
    desc: 'AK511 cameras and alerts on AK-3, the George Parks Highway, within 60 miles of Denali. The approach road from Anchorage and Fairbanks.',
    lede: 'AK-3, the George Parks Highway, connects Anchorage and Fairbanks and passes the Denali park entrance. AK511 runs the cameras and the alerts on this map.',
    check: ['AK511', 'https://511.alaska.gov/'] },
  { parent: 'bachelor-roads', sub: 'us-97', route: 'US 97', only: ['US-97', 'US97'], elev: null, elevLabel: null,
    title: 'What are US 97 road conditions in Bend? | MileCheck',
    desc: 'Live ODOT cameras and alerts on US 97 through Bend, from Lava Butte to Cooley Road, within 25 miles of Mount Bachelor in Central Oregon.',
    lede: 'US 97 runs north and south through Bend as the Bend Parkway. ODOT runs the cameras and the alerts on this map.',
    check: ['ODOT TripCheck', 'https://tripcheck.com/'] },
  { parent: 'bachelor-roads', sub: 'cascade-lakes-highway', route: 'Century Drive', only: ['OR-372', 'OR372'], onlyTitle: 'Century Drive', elev: 'MP 21.11', elevLabel: 'Century Drive camera',
    title: 'Is the road to Mt Bachelor Ski Area open? | MileCheck',
    desc: 'The ODOT camera at milepost 21 on Century Drive, the Cascade Lakes Highway from Bend to Mt Bachelor, with alerts within 25 miles of the summit.',
    lede: 'Century Drive leaves Bend to the west and becomes the Cascade Lakes Highway past the Mt. Bachelor ski area. ODOT runs the camera and the alerts on this map.',
    check: ['ODOT TripCheck', 'https://tripcheck.com/'],
    ski: [['Mt. Bachelor', 'https://www.mtbachelor.com/the-mountain/mountain-report/']] },
  { parent: 'southsister-roads', sub: 'us-20', route: 'US 20', only: ['US-20', 'US20'], elev: '4,817 ft', elevLabel: 'Santiam Pass',
    title: 'Is US 20 over Santiam Pass open right now? | MileCheck',
    desc: 'Live ODOT cameras and alerts on US 20 from Bend through Sisters to Santiam Pass and Santiam Junction, within 25 miles of South Sister.',
    lede: 'US 20 runs from Bend through Sisters and over Santiam Pass to Santiam Junction. ODOT runs the cameras and the alerts on this map.',
    check: ['ODOT TripCheck', 'https://tripcheck.com/'] },
  { parent: 'adams-roads', sub: 'sr-14', route: 'SR 14', only: ['SR 14', 'SR-14', 'SR14'], elev: '45 mi', elevLabel: 'radius from Mount Adams',
    title: 'What are SR 14 road conditions in the Gorge? | MileCheck',
    desc: 'Live WSDOT cameras and alerts on SR 14 along the Columbia River, from the Hood River Bridge to Dallesport, within 45 miles of Mount Adams.',
    lede: 'SR 14 runs along the Washington side of the Columbia River, south of Mount Adams. WSDOT runs the cameras and the alerts on this map.',
    check: ['WSDOT travel alerts', 'https://wsdot.com/travel/real-time/'] },
  { parent: 'adams-roads', sub: 'us-12', route: 'US 12', only: ['US 12', 'US-12', 'US12'], elev: '4,500 ft', elevLabel: 'White Pass',
    title: 'Is US 12 over White Pass open right now? | MileCheck',
    desc: 'Live WSDOT cameras and alerts on US 12 over White Pass, from Packwood to the summit, within 45 miles of Mount Adams in Washington.',
    lede: 'US 12 crosses the Cascades at White Pass, north of Mount Adams, on the way from Packwood to Yakima. WSDOT runs the cameras and the alerts on this map.',
    check: ['WSDOT White Pass report', 'https://wsdot.com/travel/real-time/mountainpasses/white'] },
];
for (const s of ROAD_SUBS) {
  const P = AREAS.find((a) => a.slug === s.parent);
  const key = P.out.split('/')[1];
  const path = `${P.out}/${s.sub}`;
  const h = s.title.replace(/ \| MileCheck$/, '');
  AREAS.push({
    kind: 'area', slug: `${key}-${s.sub}`, out: path, up: '../../../../', mapHref: '../map/', conds: false, only: s.only, onlyTitle: s.onlyTitle, noPrint: P.noPrint, ski: s.ski,
    url: `https://milecheckapp.com/${path}/`, parentUrl: P.url,
    name: P.name, route: s.route, state: P.state, states: P.states, stateName: P.stateName, dot: P.dot, credit: P.credit,
    lat: P.lat, lon: P.lon, rMi: P.rMi, title: s.title, desc: s.desc, ogTitle: s.title,
    eyebrow: `${s.route} · ${P.name} · ${P.stateName}`, h1: h,
    hero: `Cameras and alerts on ${s.route} only, ${P.nearWord}. For every road in the area, see <a href="../">all ${P.name} road cameras and conditions</a>.`,
    coverage: `An empty list does not mean the road is open. Check <a href="${s.check[1]}" target="_blank" rel="noopener">${s.check[0]}</a> for the current status.`,
    markerLabel: P.markerLabel, camLabel: `cameras on ${s.route}`, elev: s.elev, elevLabel: s.elevLabel,
    dist: P.dist, distNote: P.distNote, nearWord: `on ${s.route} ${P.nearWord}`, bannerWhere: `on ${s.route}`,
    aboutH: `About ${s.route}`, lede: s.lede,
    segs: [{ h: 'What the map covers', p: `Only feed entries tagged ${s.route}, ${P.nearWord}. The data comes from ${P.credit.replace(/ via MileCheck$/, '')}. It shows what the agencies report. It does not say a road is safe to drive.` }],
    driveP: `MileCheck shows your mile marker on ${s.route} as you drive. The mile marker works without a signal. Camera images and alerts need a connection.`,
    faq: [
      [`Is ${s.route} open right now?`, `Check <a href="${s.check[1]}" target="_blank" rel="noopener">${s.check[0]}</a>. The map above shows the closures and alerts the agency feed reports right now.`],
      [`Is ${P.name} visible right now?`, `A different question from road access. The <a href="../../">visibility page</a> answers it by region.`],
    ],
    crumbs: [...P.crumbs, { name: s.route, item: `https://milecheckapp.com/${path}/` }],
    vis: { h: `Is ${P.name} visible right now?`, p: `Road access and a clear view are separate questions. The <a href="../../">visibility page</a> answers the second one by region.`, href: '../../', cta: 'Check visibility now' },
    ctaH: `MileCheck on ${s.route}`, ctaP: P.ctaP,
    related: (up) => `<a href="../">All ${P.name} roads</a> · <a href="../../">Is ${P.name} visible right now?</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a>`,
  });
}


// Ski areas on the route (2026-11-11). Name and the area's own conditions page only.
function skiBlock(p){
  if(!p.ski||!p.ski.length)return '';
  const links=p.ski.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n} snow and lift report</a>`).join(' · ');
  return `\n    <p class="sub"><b>Skiing?</b> This road goes to ${p.ski.map(([n])=>n).join(', ')}. ${links}.</p>`;
}

function faqJsonLd(p){
  return JSON.stringify({ '@context':'https://schema.org','@type':'FAQPage','mainEntity':
    p.faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a.replace(/<[^>]+>/g,'')}})) });
}
function breadcrumbJsonLd(p){
  const items = p.crumbs || [
    {name:'MileCheck',item:'https://milecheckapp.com/'},
    {name:'Mountain Passes',item:'https://milecheckapp.com/passes/'},
    {name:p.name,item:'https://milecheckapp.com/passes/'+p.slug+'/'} ];
  return JSON.stringify({ '@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':
    items.map((c,i)=>({'@type':'ListItem','position':i+1,'name':c.name,'item':c.item})) });
}

// Pages under /passes/ (Leah 12-08, red X on Snoqualmie): no camera-count or distance-from-a-city tile.
// keepDist keeps that slot where it holds something else (Cabbage Hill's 6% grade).
function passPage(p){ return !p.out || p.out.startsWith('passes/'); }
function page(p){
  const faqHtml = p.faq.map(([q,a])=>`    <details><summary>${q}</summary><p>${a}</p></details>`).join('\n');
  // Area pages (kind:'area') sit at a different depth and carry their own copy;
  // every default below reproduces the pass page exactly.
  const isArea = p.kind === 'area';
  const up = p.up || '../../';
  const url = p.url || `https://milecheckapp.com/passes/${p.slug}/`;
  const sp = SPON.slot({ kind: 'pass', slug: p.slug, name: p.name });
  const credit = p.credit || p.dot;
  const mountainKey = (p.out || '').match(/^mountains\/([^/]+)\/roads(\/[^/]+)?$/)?.[1];
  const imagePath = mountainKey && `images/mountains/og-${mountainKey}.png`;
  const shareImage = imagePath && fs.existsSync(imagePath) ? `https://milecheckapp.com/${imagePath}` : 'https://milecheckapp.com/images/og-banner-light.png';
  const segs = (p.segs || [{ h: 'When it closes', p: p.closes }, p.extra]).filter(Boolean);
  const segsHtml = segs.map(s=>`    <div class="co-seg"><h3>${s.h}</h3>${s.html || `<p>${s.p}</p>`}</div>`).join('\n');
  const relatedHtml = typeof p.related === 'function' ? p.related(up)
    : `More passes &amp; routes: ${PASSES.filter(q=>q!==p&&(q.state===p.state||q.route===p.route)).map(q=>`<a href="../${q.slug}/">${q.name}</a>`).join(' · ')}${PASSES.some(q=>q!==p&&(q.state===p.state||q.route===p.route))?' · ':''}<a href="../">all mountain passes</a> · <a href="${up}cameras/">all highway cameras</a> · <a href="${up}closures/">road closures</a> · <a href="${up}maps/">all maps</a>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta name="apple-itunes-app" content="app-id=6759212851">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${p.title || `${p.name} road conditions, chains and cameras now | MileCheck`}</title>
  <meta name="description" content="${p.desc || `${p.name} road conditions on ${p.route} now: live ${p.dot} cameras with the mile marker, chain and traction rules, closures and snow. Check the pass before you drive it.`}">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${p.ogTitle || `${p.name} road conditions and cameras now | MileCheck`}">
  <meta property="og:description" content="${p.desc || `Live ${p.route} ${p.name} cameras and conditions. See the pass before you drive it. Snow, chains, and closures in real time.`}">
  <meta property="og:image" content="${shareImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${shareImage}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="website">
  <link rel="icon" type="image/png" href="${up}images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${up}style.css">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <link rel="stylesheet" href="https://unpkg.com/leaflet-gesture-handling@1.2.2/dist/leaflet-gesture-handling.min.css">
  <script src="https://unpkg.com/leaflet-gesture-handling@1.2.2/dist/leaflet-gesture-handling.min.js"></script>
  <script type="application/ld+json">${faqJsonLd(p)}</script>
  <script type="application/ld+json">${breadcrumbJsonLd(p)}</script>
  <style>
    .co-hero{max-width:1160px;margin:0 auto;padding:34px 20px 6px;}
    .co-hero .eyebrow{font-size:14px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#0f7a4f;margin-bottom:6px;}
    .co-hero h1{font-size:clamp(30px,5vw,46px);line-height:1.08;margin:0 0 10px;}
    .co-hero .sub{font-size:17px;line-height:1.55;color:#3a444d;max-width:760px;}
    .co-stats{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 0;}
    .co-stat{border:1px solid #E5E5E5;border-radius:12px;background:#fff;padding:10px 16px;min-width:120px;}
    .co-stat .n{font-size:24px;font-weight:800;color:#0E1116;line-height:1;}
    .co-stat .n.live{color:#0f7a4f;}
    .co-stat .l{font-size:14px;color:#5b6670;margin-top:4px;font-weight:600;}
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
    .co-layer input:checked+.co-sw.poi{background:#E0A100;}
    .co-layer input:checked+.co-sw.fire{background:#EA580C;}
    .co-layer input:checked+.co-sw::after{left:16px;}
    .co-layer input:focus-visible+.co-sw{outline:2px solid #0f7a4f;outline-offset:2px;}
    .co-layer .co-dot{margin-left:2px;}
    @media(max-width:600px){ .co-layers{top:auto;bottom:12px;min-width:0;padding:8px 10px 4px;font-size:13px;} }
    .co-dot{width:10px;height:10px;border-radius:50%;display:inline-block;}
    .co-bs{position:absolute;top:12px;left:56px;z-index:800;background:rgba(255,255,255,.94);border:1px solid #E5E5E5;border-radius:10px;padding:8px 14px;font-weight:800;font-size:14px;color:#0f7a4f;}
    .campic{width:100%;border-radius:8px;margin-top:6px;display:block;min-height:40px;background:#f0f0ee;}
    .crit-banner{background:#DC2626;color:#fff;font-weight:800;font-size:15px;line-height:1.4;padding:12px 20px;text-align:center;}
    .crit-banner a{color:#fff;text-decoration:underline;}
    .co-card{position:absolute;top:12px;right:12px;width:min(300px,44%);max-height:calc(100% - 24px);overflow:auto;z-index:900;background:#fff;border:1px solid #E5E5E5;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.20);padding:12px 14px;display:none;}
    .co-card.closure{border:2px solid #DC2626;}
    .co-card .cx{position:absolute;top:8px;right:8px;border:0;background:#f0f0ee;border-radius:50%;width:26px;height:26px;cursor:pointer;font-size:16px;line-height:1;color:#5b6670;}
    .co-card .cc-title{font-weight:800;font-size:15px;padding-right:26px;line-height:1.3;}
    .co-card .cc-meta{font-size:12.5px;color:#5b6670;margin-top:3px;}
    .co-card .cc-desc{font-size:13.5px;color:#3a444d;margin-top:8px;line-height:1.5;}
    .co-card img.cc-img{width:100%;border-radius:8px;margin-top:8px;display:block;background:#f0f0ee;min-height:40px;}
    .co-card .cc-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;}
    .co-card .cc-nav button{border:1px solid #E5E5E5;background:#f7f7f5;border-radius:8px;padding:6px 10px;font-size:12.5px;font-weight:700;color:#0f7a4f;cursor:pointer;}
    .co-card .cc-nav button:hover{background:#eef4ef;}
    .co-card .cc-nav .cc-count{font-size:12.5px;color:#5b6670;font-weight:600;}
    /* Selected-camera blink (Leah, 2026-09-25) is done via setStyle() in JS, not
       CSS — this map uses Leaflet's Canvas renderer, so circleMarkers have no
       per-shape DOM element for a CSS animation to target. See selectCamMarker(). */
    .poi-icon{color:#F5B301;font-size:30px;line-height:1;text-align:center;text-shadow:0 0 2px #3a2a00,0 0 3px #3a2a00,0 0 1px #000;cursor:pointer;font-weight:900;}
    /* Key rows under the layer toggles: the destination star, and purple for park webcams (Leah, 9-28). */
    .co-key{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#4b5a50;margin-top:7px;padding-left:2px;} .co-key .co-star{color:#F5B301;text-shadow:0 0 1px #3a2a00,0 0 2px #3a2a00;font-size:16px;line-height:1;width:14px;text-align:center;}
    .co-print{font:inherit;font-weight:700;border:2px solid #1d2a1f;background:#fff;border-radius:10px;padding:8px 14px;cursor:pointer;}
    @media print{header,nav,footer,.co-layers,.lst-tools,.co-print,.co-faq,.co-cta,.leaflet-control-container,#coCard,.co-bs,[class*="sponsor"],[class*="signup"],[class*="sp-slot"]{display:none!important;}body{background:#fff!important;}#comap{height:420px!important;break-inside:avoid;}.co-list{break-inside:avoid;box-shadow:none!important;}.co-list li button{display:none!important;}}
    .co-guide{max-width:1000px;margin:40px auto 0;padding:0 20px;}
    .co-guide h2{font-size:26px;margin:0 0 6px;}
    .co-guide .lede{color:#3a444d;font-size:16px;line-height:1.6;margin:0 0 22px;}
    .co-seg{border:1px solid #E5E5E5;border-radius:14px;background:#fff;padding:20px 22px;margin-bottom:14px;}
    .co-seg h3{font-size:19px;margin:0 0 4px;}
    .co-seg p{color:#3a444d;font-size:15px;line-height:1.6;margin:8px 0 0;}
    .co-seg .seg-src{font-size:12.5px;color:#5b6670;}
    .co-seg ul,.co-seg ol{margin:8px 0 0 20px;color:#3a444d;font-size:15px;line-height:1.6;}
    .seg-table{overflow-x:auto;margin:10px 0 0;}
    .seg-table table{border-collapse:collapse;width:100%;min-width:560px;font-size:14px;}
    .seg-table th,.seg-table td{border:1px solid #E5E5E5;padding:8px 10px;text-align:left;vertical-align:top;color:#3a444d;}
    .seg-table th{background:#f6f8f7;color:#0E1116;}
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
    .co-vis{background:linear-gradient(135deg,#f2f4ff,#ffffff);margin-bottom:0;}
    .co-lists{max-width:1000px;margin:26px auto 0;padding:0 20px;display:grid;grid-template-columns:1fr;gap:14px;}
    .co-list{border:1px solid #E5E5E5;border-radius:14px;background:#fff;padding:18px 20px;}
    .co-list h2{font-size:20px;margin:0;display:flex;align-items:baseline;gap:10px;}
    .co-list h2 .cnt{font-size:13px;font-weight:700;color:#0f7a4f;background:#eaf7f0;border-radius:999px;padding:2px 9px;}
    .co-list .hint{color:#5b6670;font-size:13.5px;margin:4px 0 6px;line-height:1.5;}
    .co-list ul{list-style:none;margin:0;padding:0;}
    .co-list li{border-top:1px solid #F0F0F0;padding:10px 0;font-size:14.5px;line-height:1.5;color:#0E1116;}
    .co-list li:first-child{border-top:0;}
    .co-list li .m{color:#5b6670;font-size:13px;display:block;}
    .co-list li .tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border-radius:6px;padding:2px 6px;margin-right:6px;color:#fff;background:#6B7280;vertical-align:1px;}
    .co-list li .tag.cl,.co-list li .tag.ac{background:#DC2626;} .co-list li .tag.rw{background:#B45309;} .co-list li .tag.we{background:#2563EB;} .co-list li .tag.hz{background:#F97316;}
    .co-list li .tag.fire{background:#EA580C;} .co-list li .tag.rx{background:#6B7280;} .co-list li .tag.nps{background:#7C3AED;} .co-list li .tag.dot{background:#0f7a4f;}
    .co-list .empty{color:#5b6670;font-size:14px;}
    .lst-tools{margin:0 0 8px;}
    .lst-tools button,.co-list li button{border:1px solid #0F1419;background:#fff;border-radius:8px;padding:5px 10px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:#0F1419;}
    .co-list li img{display:block;width:100%;max-width:640px;border-radius:8px;margin-top:8px;background:#f0f0ee;min-height:40px;}
    .co-layer input:checked+.co-sw.plow{background:#0369A1;}
    .co-list li .tag.plow{background:#0369A1;}
    .plow-icon{color:#0369A1;font-size:20px;line-height:22px;text-align:center;text-shadow:0 0 3px #fff,0 0 4px #fff,0 0 5px #fff;font-weight:900;}
    #snowBox .sn-stats{margin:8px 0 4px;}
    #snowBox h3{font-size:15px;margin:14px 0 4px;}
    #snowBox p.m{color:#5b6670;font-size:13.5px;line-height:1.5;margin:0;}
    #snowBox ul li b{color:#0E1116;}
    @media(max-width:600px){ #comap{height:58vh;} .co-bs{font-size:12.5px;padding:6px 10px;} }
${sp.css}
  </style>
  <!-- Shared map behavior for every Leaflet map: assets/map-kit.css + .js. Change maps there, not per page. -->
  <link rel="stylesheet" href="/assets/map-kit.css?v=20261121b107">
  <script src="/assets/map-kit.js?v=20261121b107" defer></script>
</head>
<body>

  <header class="site-header">
    <div class="container header-inner">
      <a href="${up}index.html" class="brand" style="display:inline-flex;align-items:center;gap:9px;"><img src="${up}assets/app-icon-60.png" alt="" style="width:28px;height:28px;border-radius:7px;flex-shrink:0;">MileCheck</a>
      <button class="nav-toggle" aria-label="Menu"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F1419" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>
      <nav class="primary-nav">
        <a href="${up}index.html">Home</a>
        <a href="${up}maps/" class="active">Maps</a>
        <a href="${up}cameras/">Cameras</a>
        <a href="${up}states/">United States</a>
        <a href="${up}canada/">Canada</a>
        <a href="${up}index.html#story">Story</a>
        <a href="${up}index.html#b2b">B2B</a>
        <a href="${up}pricing/">Pricing</a>
        <a href="${up}blog/">Blog</a>
        <a href="/get/" class="nav-cta">Get the app</a>
      </nav>
    </div>
  </header>

  <div class="crit-banner" id="critBanner" style="display:none"></div>

  <div class="co-hero">
${sp.html}
    <div class="eyebrow">${p.eyebrow || `${p.route} · ${p.stateName} · Elevation ${p.elev}`}</div>
    <h1>${p.h1 || `${p.name} right now: live camera &amp; conditions`}</h1>
    <p class="sub">${p.hero}</p>${mvLine(mountainKey)}
    ${p.coverage ? `<p class="sub">${p.coverage}</p>` : ''}${skiBlock(p)}
    <div class="co-stats">${!passPage(p) ? `
      <div class="co-stat"><div class="n live" id="statCams">—</div><div class="l">${p.camLabel || 'live cameras near the pass'}</div></div>` : ''}
      <div class="co-stat"><div class="n" id="statAlerts">—</div><div class="l">active alerts nearby</div></div>
      ${p.elev ? `<div class="co-stat"><div class="n">${p.elev}</div><div class="l">${p.elevLabel || 'summit elevation'}</div></div>` : ''}${!passPage(p) || p.keepDist ? `
      <div class="co-stat"><div class="n">${p.dist}</div><div class="l">${p.distNote}</div></div>` : ''}
    </div>
  </div>

  <div class="co-wrap">
    <div style="position:relative;">
      <div id="comap"></div>
      <div class="co-layers" role="group" aria-label="Map layers">
        <div class="lt">Map layers</div>
        <label class="co-layer"><input type="checkbox" id="tgCam" checked><span class="co-sw cam"></span><span class="co-dot" style="background:#0f7a4f"></span>Cameras</label>
        <label class="co-layer"><input type="checkbox" id="tgAlr" checked><span class="co-sw alr"></span><span class="co-dot" style="background:#DC2626"></span>Alerts &amp; closures</label>${isArea ? `
        <label class="co-layer"><input type="checkbox" id="tgFire" checked><span class="co-sw fire"></span><span class="co-dot" style="background:#EA580C"></span>Wildfires</label>` : ''}${p.plows ? `
        <label class="co-layer"><input type="checkbox" id="tgPlow" checked><span class="co-sw plow"></span><span class="co-dot" style="background:#0369A1"></span>Snowplows</label>` : ''}
        <div class="co-key"><span class="co-star">★</span>${p.name}</div>
        <div class="co-key" id="keyPark" hidden><span class="co-dot" style="background:#7C3AED"></span>Park webcam</div>
      </div>
      <div class="co-bs" id="coStatus">Loading live ${p.name} data…</div>
      <div class="co-card" id="coCard"></div>
    </div>
  </div>
${p.snow || p.plows ? `
  <section class="co-lists co-winter" aria-label="Snow and plows">${p.snow ? `
    <div class="co-list" id="snowBox"><h2>${p.snow.title || `Snow at ${p.name}`}</h2><p class="hint">USDA SNOTEL station ${p.snow.stationName}, ${p.snow.stationElev}, ${p.snow.stationNote}. Depth and temperature are hourly readings from the station, not the resort's report.</p>
      <div class="co-stats sn-stats"><div class="co-stat"><div class="n" id="snDepth">—</div><div class="l">snow depth now</div></div><div class="co-stat"><div class="n" id="snDelta">—</div><div class="l">change, 24 h</div></div><div class="co-stat"><div class="n" id="snSwe">—</div><div class="l">snow water</div></div><div class="co-stat"><div class="n" id="snTemp">—</div><div class="l">temperature</div></div></div>
      <p class="m sn-asof" id="snAsOf">Reading the station.</p>
      <h3>Forecast at the pass</h3><ul id="snFc"><li class="empty">Loading the NWS forecast.</li></ul>
      ${p.snow.avyCenter ? '<h3>Avalanche danger</h3><p class="m sn-avy" id="snAvy">Loading.</p>' : ''}${p.snow.resort ? `
      <h3>${p.snow.resort.name}</h3><p class="m sn-resort">${p.snow.resort.report ? `The resort posts its own snow report and lift status. <a href="${p.snow.resort.report}" target="_blank" rel="noopener">Mountain report</a> · <a href="${p.snow.resort.tickets}" target="_blank" rel="noopener">Tickets</a>` : `The resort posts its own conditions and tickets at <a href="${p.snow.resort.site}" target="_blank" rel="noopener">${p.snow.resort.site.replace(/^https?:\/\//,'').replace(/\/$/,'')}</a>.`}</p>` : ''}
    </div>` : ''}${p.plows ? `
    <div class="co-list" id="lstPlows"><h2>Snowplows</h2><p class="hint">${p.plows.agency} plow positions within the map radius, updated about every minute. Parked and idle trucks are listed too.</p><ul><li class="empty">Loading.</li></ul></div>` : ''}
  </section>` : ''}${isArea ? `
  <section class="co-lists" aria-label="Conditions within ${p.rMi} miles">
    <div class="co-list co-list-cams" id="lstCams"><h2>Cameras</h2><p class="hint">Every camera in the feed within ${p.rMi} miles. Tap one to load its latest frame. Park camera frames are large, about 1.5 MB each.</p><div class="lst-tools"><button type="button" id="btnAllCams">Show every camera</button></div><ul><li class="empty">Loading.</li></ul></div>
    <div class="co-list" id="lstSnow"><h2>Snow and ice</h2><p class="hint">Road-surface and pass reports within ${p.rMi} miles, as ${p.dot} posts them, plus weather alerts.</p><ul><li class="empty">Loading.</li></ul></div>
    <div class="co-list" id="lstClos"><h2>Closures and incidents</h2><p class="hint">Closures, crashes and hazards within ${p.rMi} miles, from ${p.dot}. Full closures are marked in red.</p><ul><li class="empty">Loading.</li></ul></div>
    <div class="co-list" id="lstWork"><h2>Construction</h2><p class="hint">Work zones and lane restrictions within ${p.rMi} miles.</p><ul><li class="empty">Loading.</li></ul></div>
    <div class="co-list" id="lstFire"><h2>Wildfires</h2><p class="hint">Active fires within ${p.rMi} miles, from the national NIFC feed, nearest first. Prescribed burns are marked.</p><ul><li class="empty">Loading.</li></ul></div>
  </section>` : `
  <section class="co-lists" aria-label="Cameras near ${p.name}">
    <div class="co-list co-list-cams" id="lstCams"><h2>Cameras</h2><p class="hint">Every camera in the feed on this stretch. Tap one to load its latest frame.</p><div class="lst-tools"><button type="button" id="btnAllCams">Show every camera</button></div><ul><li class="empty">Loading.</li></ul></div>
  </section>`}

  <section class="co-guide">
    <h2>${p.aboutH || `About ${p.name}`}</h2>
    ${(p.noPrint || (!p.mapHref && !fs.existsSync(require('path').join(__dirname,'..','passes',p.slug,'map','index.html')))) ? '' : `<p style="margin:10px 0 18px"><a class="co-print" href="${p.mapHref || 'map/'}" style="display:inline-block;text-decoration:none;color:inherit;">Printable map</a></p>`}
    <p class="lede">${p.lede || `${p.name} carries ${p.route} over the ${p.range} at ${p.elev}.`}</p>
${segsHtml}
  </section>

  <section class="co-faq">
    <h2>${p.name} questions, answered</h2>
${faqHtml}
  </section>

${p.vis ? `
  <div class="co-cta co-vis">
    <h2>${p.vis.h}</h2>
    <p>${p.vis.p}</p>
    <div class="btns">
      <a class="primary" href="${p.vis.href}">${p.vis.cta}</a>
      <a class="ghost" href="https://apps.apple.com/us/app/mountain-visibility-forecast/id6810003955" target="_blank" rel="noopener">Mountain Visibility Forecast on the App Store</a>
    </div>
  </div>` : ''}
  <div class="co-app" style="max-width:1000px;margin:16px auto 20px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border:1px solid #E4EAE6;border-radius:12px;background:#fff;box-sizing:border-box;font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif"><span style="flex:1 1 220px;font-size:14px;line-height:1.4;color:#2a333b"><b style="color:#0E1116">MileCheck app.</b> See your nearest mile marker and traffic camera, plus alerts along your route.</span><span style="display:flex;flex-wrap:wrap;gap:8px"><a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener" style="background:#0E1116;color:#fff;border-radius:10px;padding:0 16px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none">App Store</a><a href="https://play.google.com/store/apps/details?id=app.milecheck.mobile" target="_blank" rel="noopener" style="background:#0E1116;color:#fff;border-radius:10px;padding:0 16px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none">Google Play</a></span></div>

  <p class="co-related">${relatedHtml}</p>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col footer-col-brand">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;"><img src="${up}assets/app-icon-60.png" alt="MileCheck" style="width:36px;height:36px;border-radius:9px;flex-shrink:0;"><p class="footer-brand" style="margin-bottom:0;">MileCheck</p></div>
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
            <li><a href="${up}cameras/">Highway cameras</a></li>
            <li><a href="${up}closures/">Road closures map</a></li>
            <li><a href="${up}fire/">Wildfire map</a></li>
            <li><a href="${up}maps/">All maps</a></li>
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
      <p class="footer-fineprint">&copy; 2026 MileCheck LLC. Camera and condition data: ${credit}. Always drive to conditions and follow posted signs.</p>
    </div>
  </footer>

<script>(function(){var t=document.querySelector(".nav-toggle"),n=document.querySelector(".primary-nav");if(t&&n){t.addEventListener("click",function(){n.classList.toggle("open");});document.addEventListener("click",function(e){if(!e.target.closest(".header-inner"))n.classList.remove("open");})}})();</script>

<script>
const WORKER='https://api.milecheckapp.com';
const PASS={state:'${p.state}',states:${JSON.stringify(p.states||[p.state])},lat:${p.lat},lon:${p.lon},radiusKm:${isArea ? +(p.rMi*1.609344).toFixed(3) : p.r},route:'${p.route}',area:${isArea},conds:${p.conds!==false},only:${p.only?JSON.stringify(p.only):'null'},onlyTitle:${p.onlyTitle?JSON.stringify(p.onlyTitle):'null'}};
const SNOW=${p.snow ? JSON.stringify({station:p.snow.station,avyCenter:p.snow.avyCenter}) : 'null'};
const PLOWS=${p.plows ? JSON.stringify({states:p.plows.states}) : 'null'};
function km(a,b,c,d){const R=6371,pi=Math.PI/180;const x=Math.sin((c-a)*pi/2)**2+Math.cos(a*pi)*Math.cos(c*pi)*Math.sin((d-b)*pi/2)**2;return 2*R*Math.asin(Math.sqrt(x));}
function near(lat,lon){return isFinite(lat)&&isFinite(lon)&&km(PASS.lat,PASS.lon,lat,lon)<=PASS.radiusKm;}
const ALERT_COLORS={CL:'#DC2626',AC:'#DC2626',RW:'#F59E0B',WE:'#3B82F6',HZ:'#F97316',IN:'#DC2626',OT:'#6B7280'};
const TOUCH=('ontouchstart' in window);const RS=v=>TOUCH?Math.round(v*1.6):v;const map=L.map('comap',{gestureHandling:('ontouchstart' in window),scrollWheelZoom:true,preferCanvas:true,renderer:L.canvas({tolerance:('ontouchstart' in window)?14:6})});
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{attribution:'Esri, USGS · ${p.name} cameras &amp; conditions: ${p.dot} via MileCheck',maxZoom:16}).addTo(map);
if(PASS.area){const dy=PASS.radiusKm/111,dx=dy/Math.cos(PASS.lat*Math.PI/180);map.fitBounds([[PASS.lat-dy,PASS.lon-dx],[PASS.lat+dy,PASS.lon+dx]]);map.setZoom(map.getZoom()-1,{animate:false});}else{map.setView([PASS.lat,PASS.lon],10);}
const camLayer=L.layerGroup().addTo(map);
const alrLayer=L.layerGroup().addTo(map);
const fireLayer=L.layerGroup().addTo(map);
const plowLayer=L.layerGroup().addTo(map);
let CAMS=[], ALERTS=[], CONDS=[], FIRES=[], PLOWLIST=[], showCam=true, showAlr=true, showFire=true, showPlow=true, camMarkers=[];
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
async function fetchJSON(url,tries){for(let i=0;i<tries;i++){try{const r=await fetch(url);if(r.ok)return await r.json();}catch(e){}if(i<tries-1)await new Promise(res=>setTimeout(res,1000));}return null;}
// Missing feeds are not zero reports. Keep successful layers when another feed fails.
// A "partial" feed that still sent rows is not missing (2026-10-03: one malformed
// Caltrans weather file in Stockton turned every California pass's alert count into
// "?" while 11,510 rows, 17 of them Cajon closures, arrived fine). Its counts show;
// its empty lists say they may be incomplete. A partial feed with no rows stays "?".
const failedFeeds=new Set(),partialFeeds=new Set();
async function feedRows(url,key,label){const d=await fetchJSON(url,3);const rows=d&&Array.isArray(d[key])?d[key]:null;const hard=!d||d.unavailable||d.ok===false||d.supported===false||['failed','unavailable','unsupported'].includes(d.source_status)||!rows;const soft=!hard&&(d.source_status==='partial'||(Array.isArray(d.errors)&&d.errors.length));if(hard||(soft&&!rows.length))failedFeeds.add(label);else if(soft)partialFeeds.add(label);return rows||[];}
function clean(t,n){const x=String(t==null?'':t).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim();if(x.length<=n)return x;const cut=x.slice(0,n);const sp=cut.lastIndexOf(' ');return (sp>n*0.6?cut.slice(0,sp):cut)+'\u2026';}
// A title for an alert that has no headline of its own: the first sentence, whole,
// or the first clause before a comma. Build 9/30: a 140-character cut of the
// description ended "there will be con" (Leah: "text cuts off on alert").
function alertTitle(a){const h=clean(a.headline||'',140);const d=String(a.description||a['impact-desc']||'').replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim();if(h&&h!==clean(d,140))return h;if(!d)return 'Incident';const first=(d.match(/^.*?[.!?](\\s|$)/)||[d])[0].trim();if(first.length<=110)return first;const cl=first.indexOf(', ');return cl>20&&cl<=110?first.slice(0,cl):clean(first,90);}
async function loadCams(){const out=[];for(const st of PASS.states){for(const c of await feedRows(WORKER+'/cameras?state='+st,'cameras','cameras')){if(c.isActive===false||!(c.imageUrl||c.streamUrl)||!near(+c.lat,+c.lon))continue;if(PASS.only&&PASS.only.indexOf(c.route)<0&&!(PASS.onlyTitle&&String(c.title||'').indexOf(PASS.onlyTitle)>=0))continue;out.push({lat:+c.lat,lon:+c.lon,title:c.title&&c.title!=='N/A'?c.title:(c.route||'Traffic')+' camera',route:c.route,mp:c.mile,img:c.imageUrl||'',stream:c.streamUrl||'',src:c.source==='NPS'?'NPS':'',park:c.park||''});}}return out;}
async function loadAlerts(){const out=[];for(const st of PASS.states){for(const a of await feedRows(WORKER+'/incidents?state='+st,'incident-reports','alerts')){const sl=a.location&&a.location['start-location'];if(!sl||!near(+sl['start-lat'],+sl['start-long']))continue;if(PASS.only&&PASS.only.indexOf(a.location&&a.location['route-id'])<0)continue;if(Date.parse(a['end-time'])<Date.now())continue;out.push({lat:+sl['start-lat'],lon:+sl['start-long'],type:a['event-type-id']||'OT',mp:sl['start-mile-marker'],title:alertTitle(a),desc:clean(a.description||a['impact-desc']||'',700),impact:clean(a['impact-desc']||'',80),route:a.location&&a.location['route-id'],end:alertEnd(a,sl),t0:Date.parse(a['start-time']||''),t1:Date.parse(a['end-time']||'')});}}return out;}
// The feed's end location, when it is somewhere else. Leah, 2026-10-01: "show the
// line between MPs?" The span is drawn along the road (see spanLine).
function alertEnd(a,sl){var el=a.location&&a.location['end-location'];if(!el)return null;var la=+el['end-lat'],lo=+el['end-long'];if(!isFinite(la)||!isFinite(lo))return null;if(Math.abs(la-+sl['start-lat'])<1e-4&&Math.abs(lo-+sl['start-long'])<1e-4)return null;return {lat:la,lon:lo,mp:el['end-mile-marker']};}
// Road geometry for drawing a span along the road, from roads.json next to the page
// (scripts/gen-pass-roads.mjs, OpenStreetMap). Runs that share an endpoint join into
// a graph; the span is the shortest walk between the alert's two ends. If the walk
// is much longer than the straight line, or the file is missing, the straight dashed
// line stays.
var ROADS=null,ROADG=null,ROADREFS=null,ROADGS={};
function loadRoads(){if(ROADS!==null)return Promise.resolve(ROADS);return fetch('roads.json').then(function(r){return r.ok?r.json():null;}).then(function(j){ROADS=(j&&j.runs)||[];ROADREFS=(j&&j.refs)||null;ROADG=ROADS.length?buildGraph(ROADS):null;return ROADS;}).catch(function(){ROADS=[];ROADG=null;return ROADS;});}
// An alert is drawn only along its own route's geometry. Snapping to any road nearby drew
// SR 906 MP 2-3 along I-90 (Leah, 2026-11-11). Match on the route number (WSDOT calls I-90 "SR 90").
// No geometry for that route: straight line, no snap. A file without refs (one-road pages) keeps its single-road graph.
function routeNum(s){var m=String(s||'').match(/(\d+)/);return m?String(+m[1]):'';}
function roadGraphFor(route){var n=routeNum(route);if(!ROADREFS)return ROADG;if(!n)return null;if(ROADGS[n]!==undefined)return ROADGS[n];var rs=ROADS.filter(function(r,i){return routeNum(ROADREFS[i])===n;});return ROADGS[n]=rs.length?buildGraph(rs):null;}
function gkey(p){return p[0].toFixed(5)+','+p[1].toFixed(5);}
function gdist(a,b){var dy=(a[0]-b[0])*111,dx=(a[1]-b[1])*111*Math.cos(a[0]*Math.PI/180);return Math.sqrt(dx*dx+dy*dy);}
function buildGraph(runs){var nodes={},adj={};function add(p){var k=gkey(p);if(!nodes[k]){nodes[k]=p;adj[k]=[];}return k;}runs.forEach(function(r){for(var i=1;i<r.length;i++){var a=add(r[i-1]),b=add(r[i]),w=gdist(r[i-1],r[i]);adj[a].push([b,w]);adj[b].push([a,w]);}});return {nodes:nodes,adj:adj};}
function nearestNode(g,p){var best=null,bd=1e9;for(var k in g.nodes){var d=gdist(g.nodes[k],p);if(d<bd){bd=d;best=k;}}return bd<1.5?best:null;}
function roadPath(g,from,to){var s=nearestNode(g,from),t=nearestNode(g,to);if(!s||!t||s===t)return null;var dist={},prev={},done={},q=[s];dist[s]=0;while(q.length){var u=null,ud=1e9,ui=-1;for(var i=0;i<q.length;i++){if(dist[q[i]]<ud){ud=dist[q[i]];u=q[i];ui=i;}}q.splice(ui,1);if(u===t)break;done[u]=1;g.adj[u].forEach(function(e){var v=e[0],nd=ud+e[1];if(done[v])return;if(dist[v]===undefined||nd<dist[v]){if(dist[v]===undefined)q.push(v);dist[v]=nd;prev[v]=u;}});}if(dist[t]===undefined)return null;if(dist[t]>gdist(from,to)*1.8+3)return null;var path=[],k=t;while(k){path.push(g.nodes[k]);k=prev[k];}return path.reverse();}
function spanLine(a){var cl=a.type==='CL'&&liveNow(a),col=ALERT_COLORS[a.type]||'#6B7280';var line=L.polyline([[a.lat,a.lon],[a.end.lat,a.end.lon]],{color:col,weight:cl?7:5,opacity:.8,dashArray:'6 7'}).on('click',function(){showCard(alrCard(a),cl);}).addTo(alrLayer);L.circleMarker([a.end.lat,a.end.lon],{radius:RS(4),color:'#fff',weight:1.5,fillColor:col,fillOpacity:1}).on('click',function(){showCard(alrCard(a),cl);}).addTo(alrLayer);loadRoads().then(function(){if(!alrLayer.hasLayer(line))return;var p=roadGraphFor(a.route);p=p?roadPath(p,[a.lat,a.lon],[a.end.lat,a.end.lon]):null;if(p&&p.length>1){line.setLatLngs(p);line.setStyle({dashArray:null});}else if(L.latLng(a.lat,a.lon).distanceTo([a.end.lat,a.end.lon])>8000){alrLayer.removeLayer(line);}});}
function mpText(a){return a.mp>0?' · MP '+Math.round(a.mp)+(a.end&&a.end.mp>0&&Math.round(a.end.mp)!==Math.round(a.mp)?' to '+Math.round(a.end.mp):''):'';}
async function loadConds(){const out=[];for(const st of PASS.states){for(const r of await feedRows(WORKER+'/conditions?state='+st,'road-weather-reports','road weather')){const sl=r.location&&r.location['start-location'];const lat=+(r.latitude!=null?r.latitude:(sl&&sl['start-lat']));const lon=+(r.longitude!=null?r.longitude:(sl&&sl['start-long']));if(!near(lat,lon))continue;const restr=[r['restriction-one'],r['restriction-two']].filter(x=>x&&!/^no restrict/i.test(String(x))).map(x=>clean(x,80));out.push({lat,lon,name:clean(r['location-name']||(r.location&&r.location['location-name'])||r['route-id']||'Road report',80),cond:clean(r['road-surface-condition'],220),wx:clean(r['weather-condition'],60),temp:(r['air-temperature']!=null&&r['air-temperature']!=='')?String(r['air-temperature']):'',restr,note:clean(r.comments||'',280)});}}return out;}
async function loadFires(){const dLat=PASS.radiusKm/111,dLon=PASS.radiusKm/(111*Math.cos(PASS.lat*Math.PI/180));const bb=[PASS.lon-dLon,PASS.lat-dLat,PASS.lon+dLon,PASS.lat+dLat].map(v=>v.toFixed(4)).join(',');const rows=await feedRows(WORKER+'/fires?bbox='+bb,'fires','fires');return rows.filter(f=>near(+f.lat,+f.lon)).map(f=>({lat:+f.lat,lon:+f.lon,name:clean(f.name||'Fire',80),acres:f.acres,pct:f.containedPct,rx:!!f.isRx,dist:km(PASS.lat,PASS.lon,+f.lat,+f.lon)/1.609344})).sort((a,b)=>a.dist-b.dist);}
const cardEl=document.getElementById('coCard');
let selectedMarker=null;
let blinkTimer=null,blinkBase=null,blinkOn=false;
function selectCamMarker(m){if(blinkTimer){clearInterval(blinkTimer);blinkTimer=null;}if(selectedMarker&&blinkBase)selectedMarker.setStyle(blinkBase);selectedMarker=m||null;blinkBase=null;if(m){blinkBase={radius:m.options.radius,weight:m.options.weight,color:m.options.color};blinkOn=false;blinkTimer=setInterval(()=>{blinkOn=!blinkOn;m.setStyle(blinkOn?{radius:blinkBase.radius+3,weight:4,color:'#FBBF24'}:blinkBase);},500);}}
function showCard(html,isClosure,camIndex){cardEl.className='co-card'+(isClosure?' closure':'');cardEl.innerHTML='<button class="cx" aria-label="Close">×</button>'+html;cardEl.style.display='block';cardEl.querySelector('.cx').onclick=function(){cardEl.style.display='none';selectCamMarker(null);};const p=cardEl.querySelector('.cc-prev'),n=cardEl.querySelector('.cc-next');if(p)p.onclick=()=>showCamAt(camIndex-1);if(n)n.onclick=()=>showCamAt(camIndex+1);}
function bust(u){return u+(u.includes('?')?'&':'?')+'t='+Date.now();}
function camCard(c,i){const nav=(i!=null&&CAMS.length>1)?'<div class="cc-nav"><button type="button" class="cc-prev">&lsaquo; Prev</button><span class="cc-count">'+(i+1)+' / '+CAMS.length+'</span><button type="button" class="cc-next">Next &rsaquo;</button></div>':'';return '<div class="cc-title">'+esc(c.title)+'</div><div class="cc-meta">'+esc(c.route||PASS.route)+(c.mp>0?' · MP '+Math.round(c.mp):'')+' · '+(c.src||'${p.dot}')+(c.park?' · '+esc(c.park):'')+'</div>'+(c.stream?'<video class="cc-img" controls muted playsinline autoplay preload="none" data-hls="'+esc(c.stream)+'"'+(c.img?' data-img="'+esc(c.img)+'" poster="'+esc(c.img)+'"':'')+' aria-label="Live video: '+esc(c.title)+'"></video>':'<a href="'+c.img+'" target="_blank" rel="noopener" title="Open full image"><img class="cc-img" src="'+bust(c.img)+'" alt="Live: '+esc(c.title)+'" onerror="this.alt=\\'image unavailable\\'"></a>')+nav;}
function showCamAt(i){const n=((i%CAMS.length)+CAMS.length)%CAMS.length;const c=CAMS[n];showCard(camCard(c,n),false,n);selectCamMarker(camMarkers[n]);map.panTo([c.lat,c.lon]);}
function fireCard(f){return '<div class="cc-title">'+esc(f.name)+(f.rx?' (prescribed burn)':'')+'</div><div class="cc-meta">'+(f.acres!=null?Math.round(f.acres).toLocaleString()+' acres · ':'')+(f.pct!=null?f.pct+'% contained · ':'')+f.dist.toFixed(0)+' mi away'+'</div>';}
function alrTitle(a){var t=a.title||'',d=a.desc||'';if(d&&t&&d.indexOf(t.replace(/\\.$/,''))===0){return {CL:'Closure',RW:'Roadwork',AC:'Crash',WE:'Weather',HZ:'Hazard'}[a.type]||(/lane|width|restrict/i.test(d)?'Lane restriction':'Road alert');}return t;}
function alrRoute(a){var r=a.route||PASS.route,m=/^SR[ -]?(\\d+)$/.exec(r||''),p=/^I-(\\d+)$/.exec(PASS.route||'');return m&&p&&m[1]===p[1]?PASS.route:r;}
function alrCard(a){var pl=!liveNow(a)&&a.t0>Date.now();return (pl?'<div class="cc-meta" style="color:#92400e;font-weight:700">Planned, not in effect now. Starts '+new Date(a.t0).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'</div>':'')+'<div class="cc-title">'+esc(alrTitle(a))+'</div><div class="cc-meta">'+esc(alrRoute(a))+mpText(a)+'</div>'+(a.desc&&a.desc!==alrTitle(a)?'<div class="cc-desc">'+esc(a.desc)+'</div>':'');}
function fmtIn(v){return (v==null||!isFinite(v))?'—':(Math.round(v*10)/10)+' in';}
function stamp(d){const pad=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
async function loadSnow(){if(!SNOW)return;const now=new Date();const begin=stamp(new Date(now.getTime()-48*3600e3))+' 00:00',end=stamp(now)+' 23:00';
  const j=await fetchJSON('https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?stationTriplets='+encodeURIComponent(SNOW.station)+'&elements=SNWD,WTEQ,TOBS&duration=HOURLY&beginDate='+encodeURIComponent(begin)+'&endDate='+encodeURIComponent(end),2);
  const st=j&&j[0];const asof=document.getElementById('snAsOf');if(!st){asof.textContent='The station did not answer. Try again in a few minutes.';return;}
  const series=code=>{const el=(st.data||[]).find(x=>x.stationElement&&x.stationElement.elementCode===code);return el?(el.values||[]).filter(v=>v.value!=null&&isFinite(v.value)):[];};
  const sn=series('SNWD'),sw=series('WTEQ'),tb=series('TOBS');const last=a=>a.length?a[a.length-1]:null;const ln=last(sn),lw=last(sw),lt=last(tb);
  const t=s=>Date.parse(String(s).replace(' ','T'));let prev=null;if(ln){const target=t(ln.date)-24*3600e3;prev=sn.filter(v=>t(v.date)<=target).pop()||null;}
  document.getElementById('snDepth').textContent=ln?fmtIn(ln.value):'—';
  document.getElementById('snDelta').textContent=(ln&&prev)?((ln.value-prev.value>=0?'+':'')+(Math.round((ln.value-prev.value)*10)/10)+' in'):'—';
  document.getElementById('snSwe').textContent=lw?fmtIn(lw.value):'—';
  document.getElementById('snTemp').textContent=lt?Math.round(lt.value)+'°F':'—';
  asof.textContent=ln?('As of '+ln.date+', station time. Provisional USDA data.'):'No snow depth reading in the last 48 hours.';}
async function loadForecast(){if(!SNOW)return;const ul=document.getElementById('snFc');const pt=await fetchJSON('https://api.weather.gov/points/'+PASS.lat.toFixed(4)+','+PASS.lon.toFixed(4),2);const url=pt&&pt.properties&&pt.properties.forecast;const fc=url?await fetchJSON(url,2):null;const per=fc&&fc.properties&&fc.properties.periods;
  if(!per||!per.length){ul.innerHTML='<li class="empty">The NWS forecast did not load.</li>';return;}
  ul.innerHTML=per.slice(0,4).map(x=>'<li><b>'+esc(x.name)+'</b> '+esc(x.temperature)+'°'+esc(x.temperatureUnit)+' · '+esc(x.shortForecast)+(x.probabilityOfPrecipitation&&x.probabilityOfPrecipitation.value!=null?' · '+x.probabilityOfPrecipitation.value+'% precip':'')+(x.windSpeed?' · wind '+esc(x.windSpeed)+' '+esc(x.windDirection||''):'')+'</li>').join('');
  const el=fc.properties.elevation;if(el&&isFinite(el.value))ul.insertAdjacentHTML('beforeend','<li class="empty">NWS point forecast for '+Math.round(el.value*3.28084).toLocaleString()+' ft.</li>');}
function pip(pt,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];if(((yi>pt[1])!==(yj>pt[1]))&&(pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi))inside=!inside;}return inside;}
function inGeom(pt,g){if(!g)return false;if(g.type==='Polygon')return pip(pt,g.coordinates[0]);if(g.type==='MultiPolygon')return g.coordinates.some(p=>pip(pt,p[0]));return false;}
async function loadAvy(){if(!SNOW||!SNOW.avyCenter)return;const el=document.getElementById('snAvy');const j=await fetchJSON('https://api.avalanche.org/v2/public/products/map-layer/'+encodeURIComponent(SNOW.avyCenter),2);const f=(j&&j.features)||[];const z=f.find(x=>inGeom([PASS.lon,PASS.lat],x.geometry))||f[0];
  if(!z){el.textContent='The avalanche center feed did not load.';return;}const pr=z.properties||{};const rating=pr.off_season?'No rating, off season':(typeof pr.danger==='string'&&pr.danger?pr.danger:'See the forecast');
  const zone=/zone$/i.test(String(pr.name||''))?pr.name:(pr.name?pr.name+' zone':'this zone');const cap=rating.charAt(0).toUpperCase()+rating.slice(1);el.innerHTML='<b>'+esc(cap)+'</b> for the '+esc(zone)+', per the '+esc(pr.center||SNOW.avyCenter)+'. '+(pr.link?'<a href="'+pr.link+'" target="_blank" rel="noopener">Read the forecast</a>. ':'')+'This rating is for backcountry terrain, not the ski area.';}
async function loadPlows(){if(!PLOWS)return [];const out=[];for(const st of PLOWS.states){const d=await fetchJSON(WORKER+'/plows?state='+st,2);for(const t of ((d&&d.plows)||[])){if(!near(+t.lat,+t.lon))continue;const age=(Date.now()-Date.parse(t.lastUpdated))/60000;const vin=/^[A-Z0-9]{17}$/.test(t.name||'');const agency=clean(t.status||'',40);out.push({lat:+t.lat,lon:+t.lon,bearing:+t.bearing||0,name:vin?((agency||'DOT')+' plow'):clean(t.name||'Plow',60),status:vin?'':agency,age:isFinite(age)?age:null});}}return out.sort((a,b)=>(a.age==null?9e9:a.age)-(b.age==null?9e9:b.age));}
function plowIcon(b){return L.divIcon({className:'',html:'<div class="plow-icon" style="transform:rotate('+b+'deg)">▲</div>',iconSize:[22,22],iconAnchor:[11,11]});}
function plowCard(t){return '<div class="cc-title">'+esc(t.name)+'</div><div class="cc-meta">'+(t.status?esc(t.status)+' · ':'')+(t.age!=null?'seen '+Math.round(t.age)+' min ago':'no timestamp')+'</div>';}
function renderPlows(){setList('lstPlows',PLOWLIST.map(t=>'<li>'+esc(t.name)+'<span class="m">'+(t.status?esc(t.status)+' · ':'')+(t.age!=null?'seen '+Math.round(t.age)+' min ago':'no timestamp')+'</span></li>'),'No plows within the map radius right now.');}
function feedCount(label,n){return failedFeeds.has(label)?'?':n;}
function plu(c,w){return c+' '+(String(c)==='1'?w:w+'s');}function draw(){camLayer.clearLayers();alrLayer.clearLayers();fireLayer.clearLayers();plowLayer.clearLayers();selectedMarker=null;camMarkers=[];if(PLOWS&&showPlow)PLOWLIST.forEach(t=>L.marker([t.lat,t.lon],{icon:plowIcon(t.bearing)}).on('click',()=>showCard(plowCard(t),false)).addTo(plowLayer));if(showCam)CAMS.forEach((c,i)=>{const m=L.circleMarker([c.lat,c.lon],{radius:RS(c.src?7:6),color:'#fff',weight:1.5,fillColor:c.src?'#7C3AED':'#0f7a4f',fillOpacity:.95}).on('click',()=>{showCard(camCard(c,i),false,i);selectCamMarker(m);}).addTo(camLayer);camMarkers[i]=m;});if(showAlr)ALERTS.forEach(a=>{const cl=a.type==='CL'&&liveNow(a);if(a.end)spanLine(a);L.circleMarker([a.lat,a.lon],{radius:RS(cl?10:7),color:'#fff',weight:cl?2.5:1.5,fillColor:ALERT_COLORS[a.type]||'#6B7280',fillOpacity:liveNow(a)?1:.35}).on('click',()=>showCard(alrCard(a),cl)).addTo(alrLayer);});if(PASS.area&&showFire)FIRES.forEach(f=>L.circleMarker([f.lat,f.lon],{radius:RS(f.rx?6:9),color:'#fff',weight:1.5,fillColor:f.rx?'#9CA3AF':'#EA580C',fillOpacity:.95}).on('click',()=>showCard(fireCard(f),false)).addTo(fireLayer));const bits=[];if(showCam)bits.push('📷 '+plu(feedCount('cameras',CAMS.length),'camera'));if(showAlr)bits.push('⚠ '+plu(feedCount('alerts',alertCount()),'alert'));if(PASS.area&&showFire)bits.push('🔥 '+plu(feedCount('fires',FIRES.length),'fire'));if(PLOWS&&showPlow)bits.push('🚜 '+plu(PLOWLIST.length,'plow'));(document.getElementById('statCams')||{}).textContent=feedCount('cameras',CAMS.length);document.getElementById('statAlerts').textContent=feedCount('alerts',alertCount());document.getElementById('coStatus').textContent=(bits.length?bits.join(' · ')+' ${p.nearWord || 'near the pass'}':'Toggle a layer to view ${isArea ? 'the area' : 'pass'} data')+(failedFeeds.size?' · Unavailable or incomplete: '+[...failedFeeds].join(', '):'');}
const TAGS={CL:['cl','Closed'],AC:['ac','Crash'],RW:['rw','Work'],WE:['we','Weather'],HZ:['hz','Hazard'],IN:['ac','Incident'],OT:['ot','Alert']};
function tag(k,label){return '<span class="tag '+k+'">'+label+'</span>';}
function whenTxt(ms){return new Date(ms).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});}
function alrLi(a){const t=TAGS[a.type]||TAGS.OT;const full=isFullClosure(a);const pl=!liveNow(a)&&a.t0>Date.now();return '<li>'+(pl?tag('rw','Planned'):tag(full?'cl':t[0],full?'Closed':t[1]))+esc(a.title)+'<span class="m">'+(pl?'Starts '+whenTxt(a.t0)+' · ':'')+esc(a.route||'')+mpText(a)+(a.desc&&a.desc!==a.title?' · '+esc(a.desc):'')+'</span></li>';}
function setList(id,items,empty){const el=document.getElementById(id);if(!el)return;const h=el.querySelector('h2');let c=h.querySelector('.cnt');if(!c){c=document.createElement('span');c.className='cnt';h.appendChild(c);}c.textContent=items.length;el.querySelector('ul').innerHTML=items.length?items.join(''):'<li class="empty">'+empty+'</li>';}
function loadCamImg(li,c){if(!c.img){const i=CAMS.indexOf(c);if(i>=0)showCamAt(i);return;}let img=li.querySelector('img');if(!img){img=document.createElement('img');img.alt='Live: '+c.title;img.loading='lazy';li.appendChild(img);}img.src=bust(c.img);li.querySelector('button').textContent='Refresh';}
function isWorkCond(w){return /roadwork|maintenance|construction/i.test(w.cond||'');}
function alertCount(){return ALERTS.filter(liveNow).length+CONDS.filter(isWorkCond).length;}
function tcase(x){return x===x.toUpperCase()?x.toLowerCase().replace(/(^|[\\s\\-\\/(])([a-z])/g,function(m,a,b){return a+b.toUpperCase();}).replace(/\\bMp\\b/g,'MP').replace(/\\b(Ii|Iii|Iv)\\b/g,function(m){return m.toUpperCase();}):x;}
function condWorkLi(w){const m=/^([^:]{3,90}):\\s*(.+)$/.exec(w.note||'');const t=m?tcase(m[1]):w.name;const d=m?m[2]:(w.note||'');return '<li>'+tag('rw','Work')+esc(t)+'<span class="m">'+esc(w.name)+(d?' · '+esc(d):'')+'</span></li>';}
function renderLists(){
  const camItems=CAMS.map((c,i)=>'<li data-i="'+i+'">'+tag(c.src?'nps':'dot',c.src||'${p.dot}')+esc(c.title)+' <button type="button">Show</button><span class="m">'+esc(c.route||'')+(c.mp>0?' · MP '+Math.round(c.mp):'')+(c.park?' · '+esc(c.park):'')+'</span></li>');
  setList('lstCams',camItems,'No cameras in the feed for this area right now.');
  document.querySelectorAll('#lstCams li[data-i] button').forEach(b=>{b.onclick=()=>{const li=b.closest('li');loadCamImg(li,CAMS[+li.dataset.i]);};});
  const all=document.getElementById('btnAllCams');if(all)all.onclick=()=>{document.querySelectorAll('#lstCams li[data-i]').forEach(li=>loadCamImg(li,CAMS[+li.dataset.i]));all.textContent='Refresh every camera';};
  const snow=CONDS.filter(w=>!isWorkCond(w)).map(w=>'<li>'+tag('we','Report')+esc(w.name)+'<span class="m">'+esc(w.cond||'No surface report')+(w.wx?' · '+esc(w.wx):'')+(w.temp?' · '+esc(w.temp)+'°F':'')+(w.restr.length?' · '+esc(w.restr.join(' · ')):'')+(w.note?' · '+esc(w.note):'')+'</span></li>').concat(ALERTS.filter(a=>a.type==='WE').map(alrLi));
  setList('lstSnow',snow,'No snow, ice or pass reports for this area right now.');
  const fires=FIRES.map(f=>'<li>'+tag(f.rx?'rx':'fire',f.rx?'Prescribed':'Fire')+esc(f.name)+'<span class="m">'+(f.acres!=null?Math.round(f.acres).toLocaleString()+' acres · ':'')+(f.pct!=null?f.pct+'% contained · ':'')+f.dist.toFixed(0)+' mi away</span></li>');
  setList('lstFire',fires,'No active fires within '+Math.round(PASS.radiusKm/1.609344)+' miles in the NIFC feed.');
  const clos=ALERTS.filter(a=>a.type!=='RW'&&a.type!=='WE').sort((a,b)=>(isFullClosure(b)-isFullClosure(a))).map(alrLi);
  setList('lstClos',clos,'No closures, crashes or hazards reported in this area right now.');
  const work=ALERTS.filter(a=>a.type==='RW').map(alrLi).concat(CONDS.filter(isWorkCond).map(condWorkLi));
  setList('lstWork',work,'No work zones reported in this area right now.');
  for(const [id,deps] of [['lstCams',['cameras']],['lstSnow',['road weather','alerts']],['lstFire',['fires']],['lstClos',['alerts']],['lstWork',['alerts','road weather']]]){
    if(!deps.some(x=>failedFeeds.has(x))){
      const pe=deps.some(x=>partialFeeds.has(x))&&document.querySelector('#'+id+' ul .empty');
      if(pe)pe.textContent+=' Part of the agency feed did not load, so this list may be incomplete.';
      continue;
    }
    const el=document.getElementById(id);if(!el)continue;const ul=el.querySelector('ul'),empty=ul.querySelector('.empty');
    if(empty)empty.remove();
    ul.insertAdjacentHTML('beforeend','<li class="empty">Feed unavailable or incomplete. Check the agency links for current conditions.</li>');
    el.querySelector('.cnt').textContent='?';
  }
}
L.marker([PASS.lat,PASS.lon],{icon:L.divIcon({className:'',html:'<div class="poi-icon">★</div>',iconSize:[30,30],iconAnchor:[15,15]}),zIndexOffset:500}).bindTooltip('${p.markerLabel || `${p.name} · ${p.elev}`}',{direction:'top',offset:[0,-12]}).addTo(map);
document.getElementById('tgCam').onchange=e=>{showCam=e.target.checked;draw();};
document.getElementById('tgAlr').onchange=e=>{showAlr=e.target.checked;draw();};
const tgFire=document.getElementById('tgFire');if(tgFire)tgFire.onchange=e=>{showFire=e.target.checked;draw();};
const tgPlow=document.getElementById('tgPlow');if(tgPlow)tgPlow.onchange=e=>{showPlow=e.target.checked;draw();};
function liveNow(a){var n=Date.now();return !(a.t0>n)&&!(a.t1<n);}
// What is closed and how completely, clause by clause. A ramp, exit, connector, shoulder or rest area
// closure is never a highway closure, even when it says "full closure". Negations and "reopened"
// count as no closure. No stated extent is unspecified, not full. ChatGPT review 3, 2026-10-08.
function closureKind(t){var r={none:0,unspecified:1,partial:2,full:3},k='none';String(t||'').toLowerCase().split(/[.;]+/).forEach(function(c){if(!/clos/.test(c)||/\\b(no|not)\\s+(a\\s+)?(full\\s+)?(closure|closed)|\\breopen/.test(c))return;var feat=/(on-?ramp|off-?ramp|\\bramps?\\b|connector|rest area|shoulder)/.test(c)||/\\bexit\\b/.test(c.replace(/\\b(near|at|past|before|after|by|from|to|between)\\s+exit\\b/g,''));var full=/(all lanes (are )?closed|roadway is closed|full closure|closed in both directions|\\b(highway|hwy|road|roadway|route|pass|interstate|(i|us|sr|ca|or|wa|id|mt|ut|co|nv|az)-?\\s?\\d+[a-z]?)\\s+(is\\s+|are\\s+)?closed\\b)/.test(c);var x=feat?'partial':full?'full':/\\blanes?\\b/.test(c)?'partial':'unspecified';if(r[x]>r[k])k=x;});return k;}
function isFullClosure(a){if(!liveNow(a))return false;return a.type==='CL'&&closureKind(a.title+' '+(a.desc||''))==='full';}
// The red banner names this page's highway, so it counts only closures on it. Before 2026-12-23 it counted any closure in the
// radius: SR 410's winter closure showed on White Pass as "on US-12", a county road on Lookout Pass as "on I-90".
function ownRoad(a){var n=routeNum(PASS.route),m=routeNum(a.route);if(PASS.area||!n||!a.route)return true;if(m)return m===n;return new RegExp('\\\\b(I|US|SR|OR|ID|MT|CA|NV|UT|CO|WY|Hwy|Highway|Interstate|Route)[- ]?0*'+n+'\\\\b','i').test(a.title+' '+(a.desc||''))||/\\b(hwy|highway|fwy|freeway|interstate)\\b/i.test(a.route);}
Promise.all([loadCams(),loadAlerts(),PASS.area&&PASS.conds?loadConds():Promise.resolve([]),PASS.area?loadFires():Promise.resolve([]),PLOWS?loadPlows():Promise.resolve([])]).then(([c,a,w,f,pl])=>{CAMS=c.slice().sort(function(x,y){return (/airport/i.test(x.route||'')?1:0)-(/airport/i.test(y.route||'')?1:0);});ALERTS=a;CONDS=w;FIRES=f;PLOWLIST=pl;const kp=document.getElementById('keyPark');if(kp&&CAMS.some(x=>x.src))kp.hidden=false;(document.getElementById('statCams')||{}).textContent=CAMS.length;document.getElementById('statAlerts').textContent=alertCount();draw();renderLists();if(PLOWS)renderPlows();const fc=ALERTS.filter(a=>isFullClosure(a)&&ownRoad(a));if(fc.length){const fl=fc[0];const bn=document.getElementById('critBanner');bn.innerHTML=PASS.area?('⚠ '+fc.length+' full closure'+(fc.length>1?'s':'')+' within ${p.rMi || ''} miles: '+fc.slice(0,3).map(x=>esc(x.route||'road')+(x.mp>0?' near MP '+Math.round(x.mp):'')).join(', ')+'. Details in the closures list below.'):('⚠ CRITICAL: the ${p.name.replace(/^The /, '')} area has '+fc.length+' active full-closure alert'+(fc.length>1?'s':'')+' ${p.bannerWhere || `on ${p.route}`}'+(fl.mp>0?' near MP '+Math.round(fl.mp):'')+'. Tap a red marker for details.');bn.style.display='block';}}).catch(()=>{document.getElementById('coStatus').textContent='Live data is unavailable right now. Try again shortly.';});
if(SNOW){loadSnow().catch(()=>{document.getElementById('snAsOf').textContent='The station did not answer. Try again in a few minutes.';});loadForecast().catch(()=>{});loadAvy().catch(()=>{});}
</script>

${sp.js}
</body>
</html>`;
}

// Optional slugs on the command line write only those pages, e.g.
//   node scripts/gen-pass-pages.js cabbage-hill rainier-roads
// No slugs = every pass and area page, as before.
// The config is shared with scripts/gen-map-sheets.mjs (the printable maps), so the
// pages are only written when this file is run directly.
module.exports={PASSES,AREAS};
if(require.main===module){
const only=process.argv.slice(2);
let n=0;
for(const p of [...PASSES, ...AREAS]){
  if(only.length&&!only.includes(p.slug))continue;
  const dir=p.out||path.join('passes',p.slug);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),require('./lib/camera-pilot.cjs')(dir,require('./lib/pass-shortcuts.cjs')(dir,page(p))));
  n++;
  console.log('wrote '+dir+'/index.html  ('+p.name+', '+p.route+')');
}
console.log('\nGenerated '+n+' page'+(n===1?'':'s')+'.');
}
