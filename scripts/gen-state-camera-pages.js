// Generates /cameras/<state-slug>/index.html for each camera state — a live map
// of that state's highway cameras + SEO content, targeting "[state] traffic
// cameras / DOT cameras / road cameras". One template, per-state content below.
// Run: node scripts/gen-state-camera-pages.js
const fs = require('fs');
const path = require('path');
const SPON = require('./lib/sponsor-slot');
// Pages that also exist in Spanish (scripts/gen-es-camera-pages.mjs); keep the two lists equal.
const ES_PAGES = new Set(['florida', 'miami', 'orlando', 'tampa']);
const PT_PAGES = new Set(['florida', 'orlando']); // Brazilian Portuguese versions (2026-09-25) // one sponsor slot above the map (2026-09-15)
// Snowplows layer (2026-09-24). The Worker's /plows serves UT CO DE MT WV MI NE IN IA MN KS MB ND AK AB PA ON;
// each state's page gets the layer when that state's pass (plows + alert/camera/guide audit)
// is done. Utah first. Add the code here, then regenerate that one page:
//   node scripts/gen-state-camera-pages.js utah
// Feeds that mix plows with other maintenance trucks (assets/plows.js MIXED): count says trucks.
const MIXED_PLOW = new Set(['AB', 'AK']);
const PLOW_PAGES = new Set(['UT', 'NE', 'IN', 'IA', 'MN', 'KS', 'MB', 'AK', 'DE', 'MT', 'WV', 'MI', 'AB', 'PA', 'ON']); // every state the Worker serves plows for that has a camera page (CO and ND have no camera page); AB/PA/ON joined 2026-10-15

// bounds: [[minLat,minLon],[maxLat,maxLon]]  ·  notable = HTML (links to corridors/passes where they exist)
const STATES = [
  { slug:'washington', code:'WA', name:'Washington', dot:'WSDOT', title:'Where can I see WSDOT cameras? | MileCheck', h1:'WSDOT traffic cameras across Washington', bounds:'[[45.54,-124.85],[49,-116.91]]',
    blurb:`Washington State DOT runs one of the most-watched camera networks in the country, from the Seattle–Tacoma freeways to the mountain passes and the Washington State Ferries terminals.`,
    notable:`The big ones are <a href="../../corridors/i-5/">I-5</a> through the Seattle metro, <a href="../../corridors/i-90/">I-90</a> over <a href="../../passes/snoqualmie/">Snoqualmie Pass</a>, US-2 over <a href="../../passes/stevens/">Stevens Pass</a>, and the ferry-terminal cameras on Puget Sound.` },
  { slug:'oregon', title:'ODOT Traffic Cameras in Oregon | MileCheck', desc:'See live ODOT traffic cameras across Oregon on a map by route and mile marker. Check the road, snow and closures before you drive.', code:'OR', name:'Oregon', dot:'ODOT (TripCheck)', bounds:'[[41.99,-124.57],[46.29,-116.46]]',
    blurb:`Oregon DOT's TripCheck cameras cover the Willamette Valley, the Cascade passes, and the high desert of Eastern Oregon.`,
    notable:`Watch <a href="../../corridors/i-5/">I-5</a> from Portland south over <a href="../../passes/siskiyou/">Siskiyou Summit</a>, plus I-84 through the Columbia Gorge and the mountain passes on US-97 and US-26.`,
    crossLinkHtml:'<p class="sub" style="font-size:14px">Looking for Ohio\'s ODOT cameras? <a href="https://milecheckapp.com/cameras/ohio/">View the Ohio camera map</a>.</p>' },
  { slug:'california', title:'Caltrans Cameras Live Map | MileCheck', desc:'View live Caltrans highway cameras across California on a map. Filter by route to see current camera views.', code:'CA', name:'California', dot:'Caltrans (QuickMap)', bounds:'[[32.5,-124.5],[42,-114.1]]',
    blurb:`Caltrans operates thousands of cameras statewide — the most of any state on this map — covering everything from Bay Area and LA freeways to the Sierra Nevada passes.`,
    notable:`See <a href="../../corridors/i-5/">I-5</a> the length of the state including <a href="../../passes/grapevine/">the Grapevine</a>, <a href="../../corridors/i-80/">I-80</a> over <a href="../../passes/donner/">Donner Pass</a>, <a href="../../passes/cajon/">Cajon Pass</a> on I-15, and US-101 up the coast.`,
    // CTR test round 2, 2026-09-26: own SERP data showed the "caltrans cameras" query
    // ranking position 7.3 but converting at 0.4% CTR, worst gap on the site. Round 1
    // (same day) fixed a truncating title; this round changes the strategy instead of
    // just the length, leading with the agency name the query actually uses. Title/desc
    // drafted by ChatGPT per docs/emails/chatgpt-brief-camera-page-titles-2026-09-26.md,
    // approved by Leah. Kept as override so only CA changes.
    // Synced 2026-09-26 (later same day): round 2 had been hand-patched onto the built
    // HTML only, not this source array — a future full regen would have silently
    // reverted the live page back to round 1's wording. Now matches what's live.
    // Synced 2026-10-02: the same round 2 also hand-patched the H1 and og:title on the
    // built page (og:title without the "| MileCheck" suffix). They were never in this
    // array, so the 2026-10-02 postmile regen would have reverted them. Now they are.
    h1:'Caltrans cameras across California' },
  { slug:'utah', code:'UT', name:'Utah', dot:'UDOT', bounds:'[[37,-114.05],[42,-109.04]]',
    blurb:`Utah DOT's cameras cover the Wasatch Front, the canyons, and the interstate crossings of the high desert.`,
    notable:`Watch <a href="../../corridors/i-80/">I-80</a> through <a href="../../passes/parleys/">Parleys Canyon</a> toward Park City, I-15 up the Wasatch Front, and the Cottonwood and Provo canyon roads to the ski areas. In winter the Snowplows layer shows where UDOT's trucks are, each with the route and mile marker it is on and how long ago it reported.`,
    // 2026-09-26: "udot cameras" query converts at 1.6% CTR at position 4.5. The default
    // template already leads with "Utah" not "UDOT" — this leads with the agency name
    // instead. Per the same brief/approval as California above.
  },
  { slug:'montana', code:'MT', name:'Montana', dot:'MDT', bounds:'[[44.36,-116.05],[49,-104.04]]',
    blurb:`Most of Montana's cameras are its weather stations, along I-90, I-15, US-2 and MT-200, with up to four views at a site and each view tagged with the station's route and mile marker. The rest are MDT's own cameras and the border crossings. Winter wind and snow are the story on the open stretches.`,
    notable:`Watch <a href="../../corridors/i-90/">I-90</a> over Lookout, Homestake and Bozeman passes, I-15 from Monida Pass north to the border, US-2 along the Hi-Line, and <a href="../../corridors/i-94/">I-94</a> across the eastern plains. The weather-station views point along the road in each direction.` },
  { slug:'nebraska', code:'NE', name:'Nebraska', dot:'NDOT', bounds:'[[40,-104.05],[43,-95.31]]',
    blurb:`Nebraska DOT's cameras run the length of I-80 and the US highways that cross the state. On the plains the winter story is wind and blowing snow, and the cameras show it before the road report does.`,
    notable:`Watch <a href="../../corridors/i-80/">I-80</a> from Omaha to the Wyoming line, US-30 along the Platte, and US-81 and US-275 north from the interstate. In winter the Snowplows layer shows where NDOT's trucks are, each with the route and mile it reports, what material it is applying, and a photo from the truck's own camera where it sends one.` },
   { slug:'indiana', code:'IN', name:'Indiana', dot:'INDOT', bounds:'[[37.77,-88.10],[41.76,-84.78]]',
     blurb:`Indiana DOT's cameras follow the interstates that cross the state, I-65 and I-69 north to south, I-70 and I-74 east to west, and the I-465 loop around Indianapolis. The lake-effect corridor near Gary and South Bend has cameras on I-94 and the Toll Road.`,
     notable:`Watch I-65 from the Ohio River to Gary, <a href="../../corridors/i-70/">I-70</a> through Indianapolis, <a href="../../corridors/i-94/">I-94</a> and the <a href="../../corridors/i-80/">Toll Road</a> along Lake Michigan, and the I-465 loop. In winter the Snowplows layer shows where INDOT's trucks are, each with the route and mile it reports, what material it is applying, and a photo from the truck's own camera where it sends one.` },
   { slug:'iowa', code:'IA', name:'Iowa', dot:'Iowa DOT', bounds:'[[40.37,-96.64],[43.50,-90.14]]',
     blurb:`Iowa DOT's cameras run the length of I-80 from Council Bluffs to the Quad Cities and up I-35 through Des Moines, with more on I-29, I-380, US-20 and US-30. Most carry the mile marker in the camera name, and the weather stations on the open stretches have cameras of their own.`,
     notable:`Watch <a href="../../corridors/i-80/">I-80</a> across the state, I-35 north and south of Des Moines, I-29 along the Missouri, and I-380 between Iowa City and Cedar Rapids. In winter the Snowplows layer shows where Iowa DOT's trucks are, each with the route and mile it reports, what material it is applying, and a photo from the truck's own camera where it sends one.` },
   { slug:'minnesota', code:'MN', name:'Minnesota', dot:'MnDOT', bounds:'[[43.50,-97.21],[49.00,-89.60]]',
     blurb:`MnDOT's cameras are thickest in the Twin Cities, on I-94, I-35W and I-35E and the I-494 and I-694 beltways, and follow US-169, US-52 and US-61 out of the metro. Most carry the direction they face.`,
     notable:`Watch <a href="../../corridors/i-94/">I-94</a> from Moorhead to the Wisconsin line, I-35 through the metro and north to Duluth, and <a href="../../corridors/i-90/">I-90</a> across the south. In winter the Snowplows layer shows where MnDOT's trucks are, each with the route and mile it reports and a photo from the truck's own camera where it sends one.` },
   { slug:'kansas', code:'KS', name:'Kansas', dot:'KDOT', bounds:'[[37.00,-102.05],[40.00,-94.59]]',
     blurb:`KDOT's cameras follow I-70 across the state and I-35 and I-135 through Wichita and up to Salina, and the Kansas City Scout network covers the metro on both sides of the state line, I-435, I-635 and US-69.`,
     notable:`Watch <a href="../../corridors/i-70/">I-70</a> from Kansas City to the Colorado line, I-35 and I-135 through Wichita, and I-435 around Kansas City. In winter the Snowplows layer shows where KDOT's trucks are, each with the route and mile it reports and a photo from the truck's own camera where it sends one.` },
   { slug:'delaware', code:'DE', name:'Delaware', dot:'DelDOT', bounds:'[[38.45,-75.79],[39.84,-75.04]]',
     blurb:`DelDOT's cameras are live video, one stream per camera, on I-95 and I-495 through Wilmington, US-13 the length of the state and DE-1 down to the beaches. Tap a camera and it plays in place. Cameras on roads DelDOT names rather than numbers are not on this map.`,
     notable:`Watch <a href="../../corridors/i-95/">I-95</a> through Wilmington, DE-1 from Dover to Rehoboth on a summer Friday, and US-13 and US-113 down the middle of the state. DelDOT publishes where its plows are only while a snow event is on.` },
   { slug:'west-virginia', code:'WV', name:'West Virginia', dot:'WVDOT (WV511)', bounds:'[[37.20,-82.65],[40.64,-77.72]]',
     blurb:`West Virginia's cameras are live video from WV511, on the interstates that cross the mountains, I-64, I-77 and I-79, and on the US and state routes around Charleston, Morgantown and the Eastern Panhandle. Tap a camera and it plays in place. Some streams go offline for stretches, and the card says so when one does. Cameras on roads WVDOT names rather than numbers are not on this map.`,
     notable:`Watch I-64 and I-77 through Charleston and over the West Virginia Turnpike, I-79 from Morgantown south to Clarksburg, I-81 through Martinsburg in the Eastern Panhandle, and US-19 at the New River Gorge Bridge.` },
   { slug:'maryland', code:'MD', name:'Maryland', dot:'MDOT SHA (CHART)', bounds:'[[37.91,-79.49],[39.73,-75.04]]',
     blurb:`Maryland's cameras are live video from CHART, the State Highway Administration's traffic center, on I-95 between Washington and Delaware, the Baltimore and Capital beltways, US-50 out to the Eastern Shore and I-70 and I-68 across the west. The map shows only the cameras CHART reports as working, and most carry a mile marker. Tap a camera and it plays in place.`,
     notable:`Watch <a href="../../corridors/i-95/">I-95</a> through Baltimore and the tunnels, I-695 and I-495 around the two beltways, US-50 over the Bay Bridge (the WPL cameras are on the span itself), and I-68 through the western mountains in winter.` },
   { slug:'virginia', code:'VA', name:'Virginia', dot:'VDOT (511 Virginia)', bounds:'[[36.54,-83.68],[39.47,-75.24]]',
     blurb:`VDOT's cameras cover the interstates end to end, I-81 down the Shenandoah Valley, I-64 from the mountains to Hampton Roads, I-95 through Richmond and Northern Virginia, and I-66 and I-495 around Washington, plus the Hampton Roads tunnels. Most carry a mile marker. Cameras on roads VDOT names rather than numbers are not on this map.`,
     notable:`Watch I-81 through the Shenandoah Valley, I-64 over Afton Mountain and down to the Hampton Roads tunnels, <a href="../../corridors/i-95/">I-95</a> between Richmond and Washington, and I-77 over Fancy Gap near the North Carolina line.` },
   { slug:'kentucky', code:'KY', name:'Kentucky', dot:'KYTC (GoKY)', bounds:'[[36.50,-89.57],[39.15,-81.96]]',
     blurb:`Kentucky's cameras come through GoKY and are thickest around Louisville and Northern Kentucky, on I-64, I-65, I-71 and I-264, with more on I-75 south through Lexington and I-24 and I-69 in the west. Most carry the route and mile marker. Cameras on the named parkways and city streets are not on this map.`,
     notable:`Watch I-65 and I-64 through Louisville, I-71 and I-75 into Cincinnati, <a href="../../corridors/i-75/">I-75</a> at the Clays Ferry Bridge south of Lexington, and I-24 across the west.` },
   { slug:'arkansas', code:'AR', name:'Arkansas', dot:'ARDOT (IDrive Arkansas)', bounds:'[[33.00,-94.62],[36.50,-89.64]]',
     blurb:`ARDOT's cameras on IDrive Arkansas cover the interstates across the state, I-40 from Fort Smith through Little Rock to West Memphis, I-30 to Texarkana, I-49 up through the northwest and I-55 and I-57 in the northeast, plus the Little Rock loops and a few US and state highways.`,
     notable:`Watch I-40 through Little Rock and across the Delta to Memphis, I-30 southwest to Texarkana, I-49 through Fayetteville and Bentonville, and the I-430 and I-630 loops in Little Rock.` },
   { slug:'illinois', code:'IL', name:'Illinois', dot:'IDOT (Getting Around Illinois)', bounds:'[[36.97,-91.52],[42.51,-87.02]]',
     blurb:`IDOT's cameras are thickest in the Chicago area, on the Kennedy, Dan Ryan, Eisenhower and Edens and the I-294 and I-355 tollways, with more on I-55, I-57, I-74 and I-80 downstate. Cameras on roads IDOT names rather than numbers are not on this map.`,
     notable:`Watch <a href="../../corridors/i-90/">I-90</a> and <a href="../../corridors/i-94/">I-94</a> through Chicago, <a href="../../corridors/i-80/">I-80</a> across the south suburbs to the Quad Cities, I-55 toward St. Louis, and I-74 over the Illinois River in Peoria.` },
   { slug:'connecticut', code:'CT', name:'Connecticut', dot:'CTDOT (CTroads)', bounds:'[[40.98,-73.73],[42.05,-71.79]]',
     blurb:`CTDOT's cameras on CTroads follow I-95 along the shoreline from Greenwich to New London, I-84 from Danbury through Waterbury and Hartford, and I-91 up the Connecticut River valley, with more on Routes 2, 8, 9 and 15.`,
     notable:`Watch <a href="../../corridors/i-95/">I-95</a> through Stamford, Bridgeport and New Haven, I-84 through Waterbury and Hartford, I-91 from New Haven to the Massachusetts line, and Route 9 through Middletown.` },
   { slug:'massachusetts', code:'MA', name:'Massachusetts', dot:'MassDOT (Mass511)', bounds:'[[41.18,-73.51],[42.89,-69.93]]',
     blurb:`MassDOT's cameras on Mass511 follow the Mass Pike (I-90) across the state, I-95 and I-93 around Boston, I-495 around the suburbs and I-91 up the Connecticut River valley, with more on Route 2, Route 3 and US-6 out to the Cape.`,
     notable:`Watch <a href="../../corridors/i-90/">I-90</a> from the New York line to Boston, <a href="../../corridors/i-95/">I-95</a> and I-93 around the city, and Route 3 and US-6 toward the Sagamore Bridge on a summer Friday.` },
   { slug:'north-carolina', title:'NCDOT Cameras | MileCheck', desc:'View live NCDOT highway cameras across North Carolina on a map. Check current camera views on highways throughout the state.', code:'NC', name:'North Carolina', dot:'NCDOT (DriveNC)', bounds:'[[33.84,-84.32],[36.59,-75.46]]',
     blurb:`NCDOT's cameras on DriveNC run along I-40 from the mountains to Wilmington, I-85 and I-77 through Charlotte, I-95 down the east, I-26 and I-40 around Asheville, and the Raleigh and Charlotte beltways, with more on US and NC routes toward the coast. Most carry a mile marker.`,
     notable:`Watch I-40 through the Pigeon River Gorge and across the state, I-77 and I-85 through Charlotte, <a href="../../corridors/i-95/">I-95</a> down the east, and US-64 and NC-12 toward the Outer Banks.` },
   { slug:'idaho', title:'Idaho 511 Cameras Live | MileCheck', desc:'See live Idaho road cameras from 511 Idaho on a map by route and mile marker. Check snow, traffic and closures before you drive.', code:'ID', name:'Idaho', dot:'ITD (511 Idaho)', bounds:'[[42.00,-117.24],[49.00,-111.04]]',
     blurb:`ITD's cameras on 511 Idaho follow I-84 across the Snake River Plain through Boise, I-15 up the east side, I-90 across the panhandle, and US-95 north and south, with more on the mountain routes, SH-55 up the Payette River, SH-75 to Sun Valley, US-12 over Lolo Pass and US-93 over Lost Trail Pass. Cameras on Boise city streets are not on this map.`,
     notable:`Watch I-84 through Boise and across the plain, <a href="../../corridors/i-90/">I-90</a> across the panhandle to Montana, <a href="../../corridors/i-15/">I-15</a> north to Monida Pass, and SH-55 on the Payette River run to McCall.` },
   { slug:'british-columbia', code:'BC', country:'CA', name:'British Columbia', dot:'DriveBC (BC Ministry of Transportation)', bounds:'[[48.30,-139.06],[60.00,-114.03]]',
     blurb:`DriveBC's cameras cover the Trans-Canada (Highway 1) from Vancouver through the Fraser Canyon and the Rockies, the <a href="../../passes/sea-to-sky/">Sea-to-Sky (Highway 99)</a> to Whistler, the <a href="../../passes/coquihalla/">Coquihalla (Highway 5)</a>, Highway 97 through the Okanagan and Highway 16 across the north.`,
     notable:`Watch Highway 5 over the Coquihalla summit, Highway 1 through Rogers Pass, Highway 99 on the Sea-to-Sky, and Highway 3 over the Kootenay Pass in winter.` },
   { slug:'alberta', code:'AB', country:'CA', name:'Alberta', dot:'511 Alberta', bounds:'[[49.00,-120.00],[60.00,-110.00]]',
     blurb:`511 Alberta's cameras follow Highway 2 between Calgary and Edmonton, the Trans-Canada (Highway 1) west to Banff, Highway 16 (the Yellowhead) across the province, and the Anthony Henday (Highway 216) around Edmonton. Cameras on roads Alberta names rather than numbers, like Stoney Trail, are not on this map.`,
     notable:`Watch Highway 2 between Calgary and Edmonton, Highway 1 west through Canmore to Banff, Highway 16 toward Jasper, and Highway 63 north to Fort McMurray.` },
   { slug:'manitoba', code:'MB', country:'CA', name:'Manitoba', dot:'Manitoba 511', bounds:'[[49.00,-102.00],[60.00,-89.00]]',
     blurb:`Manitoba 511's cameras sit on the Trans-Canada (Highway 1) east and west of Winnipeg, Highway 75 south to the border at Emerson, the Perimeter Highway (100) around Winnipeg, and Highways 6 and 10 north.`,
     notable:`Watch Highway 1 across the prairie, Highway 75 to the US border, and the Perimeter around Winnipeg. In winter the Snowplows layer shows Manitoba's trucks that have reported in the last few hours.` },
   { slug:'ontario', title:'Ontario 511 Cameras Live | MileCheck', desc:'See live traffic cameras from Ontario 511 on a map by route and mile marker. Check Highway 401, the QEW or your own road before you drive.', code:'ON', country:'CA', name:'Ontario', dot:'Ontario 511', bounds:'[[41.68,-95.16],[56.86,-74.32]]',
     blurb:`Ontario 511's cameras run the length of Highway 401 from Windsor to the Quebec line, the QEW around the lake to Niagara, and Highways 400, 407 and 417, with more on Highways 11 and 17 across the north.`,
     notable:`Watch Highway 401 through Toronto, the QEW to the Niagara crossings, Highway 400 north to cottage country, and Highway 417 through Ottawa.` },
   { slug:'quebec', code:'QC', country:'CA', name:'Québec', dot:'Québec 511 (Transports Québec)', bounds:'[[44.99,-79.76],[62.58,-57.10]]',
     blurb:`Québec 511's cameras are live video, on Autoroutes 40 and 20 along the St. Lawrence, Autoroute 15 north to the Laurentians and south to the border, Autoroute 73 through Québec City, and Route 138 along the north shore. Tap a camera and it plays in place.`,
     notable:`Watch Autoroute 40 across Montréal, Autoroute 20 toward Québec City, Autoroute 15 to the Laurentians, and Route 138 along the north shore.` },
  { slug:'arizona', code:'AZ', name:'Arizona', dot:'ADOT (AZ511)', bounds:'[[31.33,-114.82],[37,-109.04]]',
    blurb:`Arizona DOT's AZ511 cameras cover the Phoenix and Tucson metros, the mountain routes to Flagstaff, and the desert interstates where summer dust storms strike.`,
    notable:`Watch <a href="../../corridors/i-10/">I-10</a> across the southern desert, I-17 up to Flagstaff, I-40 across the north, and the Phoenix-area Loop 101 and Loop 202.` },
  { slug:'nevada', code:'NV', name:'Nevada', dot:'NDOT (NVRoads)', bounds:'[[35,-120.01],[42,-114.04]]',
    blurb:`Nevada DOT's NVRoads cameras cover the Las Vegas and Reno metros and the long desert interstates between them.`,
    notable:`Watch I-15 from Las Vegas toward California, <a href="../../corridors/i-80/">I-80</a> across the north through Reno, and US-95 through the desert.` },
  { slug:'new-mexico', code:'NM', name:'New Mexico', dot:'NMDOT (NMRoads)', bounds:'[[31.33,-109.05],[37,-103]]',
    blurb:`NMDOT's NMRoads cameras cover the Albuquerque and Santa Fe metros and the long interstates across the state.`,
    notable:`Watch I-25 up La Bajada between Albuquerque and Santa Fe, I-40 across the Continental Divide and Santa Rosa, and <a href="../../corridors/i-10/">I-10</a> through Las Cruces.` },
  { slug:'texas', code:'TX', name:'Texas', dot:'TxDOT', bounds:'[[25.84,-106.65],[36.5,-93.51]]',
    blurb:`TxDOT's cameras cover Houston, Dallas-Fort Worth, San Antonio, Austin and El Paso, plus the interstates between them.`,
    notable:`Watch I-35 through Austin and San Antonio, <a href="../../corridors/i-10/">I-10</a> from El Paso to Houston, and I-45 between Dallas and Houston.` },
  { slug:'colorado', code:'CO', name:'Colorado', dot:'CDOT (COtrip)', bounds:'[[36.99,-109.06],[41.0,-102.04]]',
    blurb:`CDOT's COtrip cameras follow I-70 through the mountains and across the eastern plains, I-25 from Raton Pass to the Wyoming line, and the US and state routes over the passes. Most carry the mile marker in the camera name, with the direction it faces.`,
    notable:`Watch <a href="../../corridors/i-70/">I-70</a> at the <a href="../../passes/eisenhower/">Eisenhower Tunnel</a>, <a href="../../passes/vail/">Vail Pass</a> and <a href="../../passes/loveland/">Loveland Pass</a>, <a href="../../corridors/i-76/">I-76</a> northeast of Denver, I-25 through the Front Range, and US-550 and <a href="../../passes/wolf-creek/">Wolf Creek Pass</a> in the southwest.` },
  { slug:'oklahoma', code:'OK', name:'Oklahoma', dot:'ODOT (Oklahoma DOT)', bounds:'[[33.62,-103.0],[37.0,-94.43]]', blankRoute:true,
    sub:'Live Oklahoma DOT cameras on one map. The feed gives a location for each camera but no route or mile marker, so cameras are listed by where they sit on the map. Tap any camera for the latest image.',
    blurb:`Oklahoma DOT shares about 200 camera images. The feed has no route or mile marker for them, so they show as dots on the map and in the list as Oklahoma DOT cameras.`,
    notable:`Zoom to the metro you are driving through. <a href="../tulsa/">Tulsa</a> and <a href="../oklahoma-city/">Oklahoma City</a> have their own camera pages.` },
  { slug:'missouri', code:'MO', name:'Missouri', dot:'MoDOT', bounds:'[[35.99,-95.77],[40.61,-89.1]]',
    blurb:`MoDOT's cameras are mostly live video, concentrated around St. Louis and Kansas City, with more along the interstates between them.`,
    notable:`Watch <a href="../../corridors/i-70/">I-70</a> across the state between Kansas City and St. Louis, I-44 toward Springfield and Joplin, and I-55 south of St. Louis.` },
  { slug:'ohio', code:'OH', name:'Ohio', dot:'ODOT (OHGO)', bounds:'[[38.40,-84.82],[42.00,-80.52]]',
    blurb:`Ohio DOT's OHGO network is one of the densest camera systems in the Midwest, covering the Columbus, Cleveland, and Cincinnati metros and the interstates between them.`,
    notable:`Watch <a href="../../corridors/i-90/">I-90</a> and <a href="../../corridors/i-80/">I-80</a> (the Ohio Turnpike) across the north, plus I-70, I-71, I-75, and the I-270 and I-275 beltways.`,
    // 2026-09-26: Ohio and the Portland (Oregon DOT) page split the ambiguous "odot
    // cameras" query — Ohio converts at 1.4% CTR, Portland wins the same query at 3.4%.
    // Title now spells out OHGO instead of leaning on "ODOT" alone; a plain cross-link
    // sends anyone who meant Oregon to that page instead. Same brief/approval as above.
    sub:'View Ohio Department of Transportation (ODOT) cameras from OHGO on one map. Each is tagged with its route and mile marker — tap any camera for the latest image.',
    crossLinkHtml:'<p class="sub" style="font-size:14px">Looking for Oregon\'s ODOT cameras? <a href="https://milecheckapp.com/cameras/oregon/">View the Oregon camera map</a>.</p>' },
  { slug:'wisconsin', code:'WI', name:'Wisconsin', dot:'WisDOT (511WI)', bounds:'[[42.49,-92.89],[47.08,-86.80]]',
    blurb:`Wisconsin DOT's 511WI cameras cover the Milwaukee and Madison metros and the interstates where lake-effect and winter snow hit hard.`,
    notable:`Watch <a href="../../corridors/i-90/">I-90</a>, I-94, and I-43 through the southern half of the state.` },
  { slug:'new-york', code:'NY', name:'New York', dot:'NYSDOT (511NY)', bounds:'[[40.48,-79.77],[45.02,-71.86]]',
    blurb:`New York State DOT's 511NY cameras cover the New York City metro, the Thruway, and the snowy Great Lakes and Adirondack corridors upstate.`,
    notable:`Watch I-87 (the Thruway) and <a href="../../corridors/i-90/">I-90</a> across the state, plus <a href="../../corridors/i-95/">I-95</a> and the NYC-area crossings.` },
  { slug:'pennsylvania', title:'PA Traffic Cams | MileCheck', desc:'View live Pennsylvania traffic cameras from PennDOT on a map. Check current camera views on highways across the state.', code:'PA', name:'Pennsylvania', dot:'PennDOT (511PA)', bounds:'[[39.72,-80.52],[42.27,-74.69]]',
    blurb:`PennDOT's 511PA cameras cover the Philadelphia and Pittsburgh metros, the Pennsylvania Turnpike, and the mountain interstates in between — more than 1,300 highway cameras statewide.`,
    notable:`Watch I-76 (the Turnpike), <a href="../../corridors/i-80/">I-80</a> across the north, <a href="../../corridors/i-95/">I-95</a> through Philadelphia, and I-79 and I-81 through the mountains.` },
  { slug:'georgia', code:'GA', name:'Georgia', dot:'GDOT (511GA)', bounds:'[[30.36,-85.61],[35,-80.84]]',
    blurb:`Georgia DOT's 511GA network is heavy around metro Atlanta — one of the most camera-covered metros in the Southeast — plus the interstates statewide.`,
    notable:`Watch I-75, I-85, and the I-285 Perimeter through Atlanta, I-20 east–west, and <a href="../../corridors/i-95/">I-95</a> along the coast.` },
  { slug:'louisiana', code:'LA', name:'Louisiana', dot:'DOTD (511LA)', bounds:'[[28.93,-94.04],[33.02,-88.82]]',
    blurb:`Louisiana DOTD's 511LA cameras cover the New Orleans and Baton Rouge metros and the Gulf Coast interstates prone to hurricanes and flooding.`,
    notable:`Watch <a href="../../corridors/i-10/">I-10</a> and I-12 across the south, and I-49 up the middle of the state.` },
  { slug:'south-carolina', code:'SC', name:'South Carolina', dot:'SCDOT (511SC)', bounds:'[[32.03,-83.35],[35.22,-78.54]]',
    blurb:`South Carolina DOT's 511SC cameras cover the Upstate, the Midlands, and the coast, including the hurricane-evacuation interstates.`,
    notable:`Watch I-26 from the mountains to Charleston, <a href="../../corridors/i-95/">I-95</a> along the coast, and I-85 through the Upstate.` },
  { slug:'florida', code:'FL', name:'Florida', dot:'FDOT (FL511)', bounds:'[[24.40,-87.63],[31.00,-80.03]]',
    blurb:`Florida DOT's FL511 network is one of the largest on this map — thousands of cameras across the metros, the Turnpike, and the hurricane-prone coasts.`,
    notable:`Watch I-4 through Orlando and Tampa, <a href="../../corridors/i-95/">I-95</a> down the east coast, I-75 and <a href="../../corridors/i-10/">I-10</a>, and Florida's Turnpike.` },
  { slug:'michigan', code:'MI', name:'Michigan', dot:'MDOT (Mi Drive)', bounds:'[[41.70,-90.42],[48.30,-82.12]]',
    blurb:`Michigan DOT's Mi Drive cameras cover metro Detroit and the interstates across the Lower Peninsula, where lake-effect snow is the winter hazard.`,
    notable:`Watch I-75, I-94, and I-96 through Detroit, US-23, and the M-59 corridor.` },
  { slug:'alabama', code:'AL', name:'Alabama', dot:'ALDOT (ALGO Traffic)', bounds:'[[30.22,-88.47],[35.01,-84.89]]',
    blurb:`Alabama DOT's ALGO Traffic network covers the Birmingham, Montgomery, Huntsville, and Mobile metros and the interstates statewide.`,
    notable:`Watch I-65 north–south, I-20 and I-59 through Birmingham, I-85 to Montgomery, and <a href="../../corridors/i-10/">I-10</a> on the Gulf Coast.` },
  { slug:'south-dakota', code:'SD', name:'South Dakota', dot:'SDDOT (SD511)', bounds:'[[42.48,-104.06],[45.94,-96.43]]',
    blurb:`South Dakota DOT's SD511 cameras cover the interstate crossings of the plains, where ground blizzards and wind shut roads with no mountains in sight.`,
    notable:`Watch <a href="../../corridors/i-90/">I-90</a> east–west across the state and I-29 north–south.` },
  { slug:'alaska', code:'AK', name:'Alaska', dot:'AKDOT (511 Alaska)', bounds:'[[54.5,-170],[71.5,-129.5]]',
    blurb:`Alaska DOT's cameras cover the highways around Anchorage, Fairbanks, and the mountain routes between — where winter is long and conditions change fast.`,
    notable:`Watch the Glenn Highway, the Parks Highway toward Denali, and the Seward Highway south of Anchorage.` },
  { slug:'maine', code:'ME', name:'Maine', dot:'MaineDOT (511 Maine)', bounds:'[[43.06,-71.08],[47.46,-66.95]]',
    blurb:`Maine DOT's cameras cover the interstates and the coastal routes, where nor'easters and heavy snow are the winter concern.`,
    notable:`Watch <a href="../../corridors/i-95/">I-95</a> and I-295 through Portland and north, plus US-1 along the coast.` },
  { slug:'new-hampshire', code:'NH', name:'New Hampshire', dot:'NHDOT (New England 511)', bounds:'[[42.70,-72.56],[45.31,-70.70]]',
    blurb:`New Hampshire DOT's cameras cover the interstates and the White Mountain routes, some of the snowiest driving in New England.`,
    notable:`Watch I-93 through the state and the mountains, <a href="../../corridors/i-95/">I-95</a> on the seacoast, and I-89.` },
  { slug:'vermont', code:'VT', name:'Vermont', dot:'VTrans (New England 511)', bounds:'[[42.73,-73.43],[45.02,-71.46]]',
    blurb:`Vermont's cameras cover the interstates and the mountain gaps, where Green Mountain snow closes roads through the winter.`,
    notable:`Watch I-89 and I-91 through the state and its mountain passes.` },
  { slug:'tennessee', code:'TN', name:'Tennessee', dot:'TDOT (SmartWay)', bounds:'[[34.98,-90.31],[36.68,-81.65]]',
    blurb:`TDOT's SmartWay cameras cover the interstates end to end — I-40 across the state through Nashville and Knoxville, I-24 and I-65 through Nashville, and I-75 through Chattanooga — plus the fog-prone gorge where I-40 meets the North Carolina line. Most carry the route and mile marker.`,
    notable:`Watch <a href="../../corridors/i-40/">I-40</a> the length of the state and through the Smokies fog near the North Carolina line, <a href="../../corridors/i-65/">I-65</a> and I-24 through Nashville, and <a href="../../corridors/i-75/">I-75</a> through Knoxville and Chattanooga.` },
];

// Self-updating coverage token — scripts/apply-coverage-counts.mjs refreshes the number
// from data/coverage-ledger.json. Do NOT hardcode a count here again (drifted 25 vs 27, 2026-09-02,
// then 27 vs 42, 2026-09-26 — the JSON-LD FAQ strips the <!--cov--> comment markers at generation
// time, so a stale literal here bakes a stale number into every state page's structured data with
// no way for apply-coverage-counts.mjs to ever catch it afterward. Reading the ledger directly closes
// that gap for good.)
const LEDGER = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'coverage-ledger.json'), 'utf8'));
const HUB_CAMS = `<!--cov:cameras.us_states-->${LEDGER.feeds.cameras.us_states}<!--/cov-->`;
// JSON-LD cannot carry a comment marker, so the FAQ answer reads the ledger at build time.
const LEDGER_CAM_STATES = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'coverage-ledger.json'), 'utf8')).feeds.cameras.us_states;

// States that also have a /bridges/<slug>/ page — interlink camera pages to
// bridges (GSC 2026-08-13: /bridges/ converts at 27.4% CTR, 3x the homepage,
// but only 146 impressions site-wide — an indexing/interlink gap, not a
// content problem). Kept in sync manually with the bridges/ directory.
const BRIDGE_STATES = new Set(['washington','oregon','california','ohio','wisconsin',
  'new-york','pennsylvania','louisiana','south-carolina','florida','michigan','alabama','maine']);

// City-level camera pages (gen-city-camera-pages.js), grouped by state code —
// interlink state pages DOWN to their cities (2026-08-15: found the reverse link
// already existed — every city page links up to its state — but nothing linked
// down, so a search landing on the generic state page had no path to the more
// specific "Columbus traffic cameras" page Google actually needs for that query).
// Kept in sync manually with the CITIES array in gen-city-camera-pages.js.
const CITIES_BY_STATE = {
  WA: [{slug:'seattle', name:'Seattle'}, {slug:'spokane', name:'Spokane'}, {slug:'tacoma', name:'Tacoma'}, {slug:'olympia', name:'Olympia'}, {slug:'bellingham', name:'Bellingham'}, {slug:'vancouver-wa', name:'Vancouver, WA'}, {slug:'everett', name:'Everett'}, {slug:'bellevue', name:'Bellevue'}],
  OR: [{slug:'portland', name:'Portland'}, {slug:'eugene', name:'Eugene'}, {slug:'bend', name:'Bend'}],
  CA: [{slug:'los-angeles', name:'Los Angeles'}, {slug:'san-francisco', name:'San Francisco'},
       {slug:'sacramento', name:'Sacramento'}, {slug:'san-diego', name:'San Diego'}],
  NV: [{slug:'las-vegas', name:'Las Vegas'}, {slug:'reno', name:'Reno'}],
  AZ: [{slug:'phoenix', name:'Phoenix'}, {slug:'tucson', name:'Tucson'}],
  UT: [{slug:'salt-lake-city', name:'Salt Lake City'}, {slug:'ogden', name:'Ogden'}, {slug:'provo', name:'Provo'}, {slug:'st-george', name:'St. George'}],
  GA: [{slug:'atlanta', name:'Atlanta'}, {slug:'savannah', name:'Savannah'}],
  FL: [{slug:'orlando', name:'Orlando'}, {slug:'tampa', name:'Tampa'}, {slug:'miami', name:'Miami'}, {slug:'jacksonville', name:'Jacksonville'}, {slug:'fort-lauderdale', name:'Fort Lauderdale'}, {slug:'pensacola', name:'Pensacola'}, {slug:'tallahassee', name:'Tallahassee'}, {slug:'gainesville', name:'Gainesville'}, {slug:'daytona-beach', name:'Daytona Beach'}, {slug:'sarasota', name:'Sarasota'}, {slug:'fort-myers', name:'Fort Myers'}, {slug:'west-palm-beach', name:'West Palm Beach'}],
  MI: [{slug:'detroit', name:'Detroit'}, {slug:'grand-rapids', name:'Grand Rapids'}, {slug:'ann-arbor', name:'Ann Arbor'}, {slug:'kalamazoo', name:'Kalamazoo'}],
  OH: [{slug:'columbus', name:'Columbus'}, {slug:'cleveland', name:'Cleveland'}, {slug:'cincinnati', name:'Cincinnati'}, {slug:'dayton', name:'Dayton'}, {slug:'toledo', name:'Toledo'}, {slug:'akron', name:'Akron'}],
  WI: [{slug:'milwaukee', name:'Milwaukee'}, {slug:'madison', name:'Madison'}, {slug:'green-bay', name:'Green Bay'}],
  PA: [{slug:'pittsburgh', name:'Pittsburgh'}, {slug:'philadelphia', name:'Philadelphia'}, {slug:'harrisburg', name:'Harrisburg'}, {slug:'allentown', name:'Allentown'}, {slug:'scranton', name:'Scranton'}],
  NY: [{slug:'new-york-city', name:'New York City'}, {slug:'buffalo', name:'Buffalo'}, {slug:'rochester', name:'Rochester, NY'}, {slug:'syracuse', name:'Syracuse'}, {slug:'albany', name:'Albany'}, {slug:'long-island', name:'Long Island'}],
  LA: [{slug:'new-orleans', name:'New Orleans'}, {slug:'baton-rouge', name:'Baton Rouge'}, {slug:'lafayette', name:'Lafayette, LA'}, {slug:'shreveport', name:'Shreveport'}],
  AL: [{slug:'birmingham', name:'Birmingham'}, {slug:'mobile', name:'Mobile'}, {slug:'montgomery', name:'Montgomery'}],
  VA: [{slug:'washington-dc', name:'Washington DC'}, {slug:'roanoke', name:'Roanoke'}, {slug:'fredericksburg', name:'Fredericksburg'}],
  CO: [{slug:'denver', name:'Denver'}, {slug:'colorado-springs', name:'Colorado Springs'}],
  OK: [{slug:'oklahoma-city', name:'Oklahoma City'}, {slug:'tulsa', name:'Tulsa'}],
  AR: [{slug:'little-rock', name:'Little Rock'}],
  MS: [{slug:'jackson-ms', name:'Jackson, MS'}],
  SC: [{slug:'charleston', name:'Charleston, SC'}, {slug:'columbia-sc', name:'Columbia, SC'}, {slug:'greenville-sc', name:'Greenville, SC'}],
  MA: [{slug:'worcester', name:'Worcester'}, {slug:'springfield-ma', name:'Springfield, MA'}],
  NH: [{slug:'manchester-nh', name:'Manchester, NH'}],
  NE: [{slug:'lincoln', name:'Lincoln'}],
  SD: [{slug:'sioux-falls', name:'Sioux Falls'}],
  ND: [{slug:'fargo', name:'Fargo'}, {slug:'bismarck', name:'Bismarck'}],
  NC: [{slug:'greensboro', name:'Greensboro'}, {slug:'durham', name:'Durham'}, {slug:'asheville', name:'Asheville'}, {slug:'wilmington-nc', name:'Wilmington, NC'}],
  IN: [{slug:'fort-wayne', name:'Fort Wayne'}, {slug:'gary', name:'Gary'}],
  IA: [{slug:'cedar-rapids', name:'Cedar Rapids'}, {slug:'quad-cities', name:'Quad Cities'}],
  KS: [{slug:'kansas-city', name:'Kansas City'}],
  MN: [{slug:'saint-paul', name:'Saint Paul'}, {slug:'duluth', name:'Duluth'}, {slug:'rochester-mn', name:'Rochester, MN'}],
  ID: [{slug:'coeur-d-alene', name:'Coeur d’Alene'}],
  WY: [{slug:'cheyenne', name:'Cheyenne'}],
  AK: [{slug:'fairbanks', name:'Fairbanks'}],
  CA: [{slug:'bakersfield', name:'Bakersfield'}, {slug:'riverside', name:'Riverside'}, {slug:'san-jose', name:'San Jose'}, {slug:'oakland', name:'Oakland'}, {slug:'redding', name:'Redding'}, {slug:'stockton', name:'Stockton'}],
  QC: [{slug:'montreal', name:'Montreal'}, {slug:'quebec-city', name:'Quebec City'}, {slug:'gatineau', name:'Gatineau'}],
  TN: [{slug:'nashville', name:'Nashville'}, {slug:'memphis', name:'Memphis'}, {slug:'knoxville', name:'Knoxville'}, {slug:'chattanooga', name:'Chattanooga'}],
  MO: [{slug:'st-louis', name:'St. Louis'}, {slug:'springfield-mo', name:'Springfield, MO'}],
  MD: [{slug:'baltimore', name:'Baltimore'}, {slug:'annapolis', name:'Annapolis'}],
  DE: [{slug:'wilmington-de', name:'Wilmington, DE'}, {slug:'dover', name:'Dover, DE'}],
  WV: [{slug:'charleston-wv', name:'Charleston, WV'}],
  TX: [{slug:'austin', name:'Austin'}, {slug:'houston', name:'Houston'}, {slug:'dallas', name:'Dallas'}, {slug:'san-antonio', name:'San Antonio'}, {slug:'el-paso', name:'El Paso'}, {slug:'fort-worth', name:'Fort Worth'}, {slug:'lubbock', name:'Lubbock'}, {slug:'corpus-christi', name:'Corpus Christi'}, {slug:'mcallen', name:'McAllen'}, {slug:'laredo', name:'Laredo'}, {slug:'beaumont', name:'Beaumont'}],
  IL: [{slug:'chicago', name:'Chicago'}, {slug:'peoria', name:'Peoria'}],
  AB: [{slug:'calgary', name:'Calgary'}, {slug:'edmonton', name:'Edmonton'}],
  ON: [{slug:'toronto', name:'Toronto'}, {slug:'ottawa', name:'Ottawa'}, {slug:'hamilton', name:'Hamilton'}],
  BC: [{slug:'vancouver', name:'Vancouver'}, {slug:'surrey', name:'Surrey'}, {slug:'victoria', name:'Victoria'}],
};

// Canada pages (2026-09-25): a province entry sets country:'CA'. Kilometre
// markers, the ministry rather than "the DOT", no US-state hub count. A US
// entry gets exactly the strings the template always had.
// California (2026-10-02): Caltrans postmiles restart at every county line, so
// the number is a "postmile", not a mile marker, and the app labels it
// "PM 47.2 (Kern)" (src/utils/cameraLabel.ts). The page says the same thing.
// Every other state keeps the strings it always had.
function wording(s){
  const ca = s.country === 'CA';
  const pm = s.code === 'CA';
  return {
    marker: pm ? 'postmile' : ca ? 'kilometre marker' : 'mile marker',
    markerShort: pm ? 'PM' : ca ? 'km' : 'MP',
    markerNote: pm ? ' Caltrans postmiles restart at each county line, so every label carries the county.' : '',
    freeQ: ca ? `Are ${s.name} traffic cameras free?` : `Are ${s.name} DOT traffic cameras free?`,
    fromAgency: ca ? `straight from ${s.dot.split('(')[0].trim()}` : 'straight from the DOT',
    whereProvides: ca ? 'where the province provides it' : 'where the DOT provides it',
    beyond: ca ? `see <a href="../">every highway camera on MileCheck</a>` : `see <a href="../">every highway camera in ${HUB_CAMS} states</a>`,
    alerts: ca ? 'live road alerts where the province publishes them' : 'live state DOT feeds on your route',
  };
}

function faq(s){
  const w = wording(s);
  return [
    [`Where can I watch live ${s.name} traffic cameras?`,
      `Right here — the <a href="#comap">map above</a> shows live ${s.dot} highway cameras across ${s.name}, each tagged with its route and ${w.marker} so you know which stretch you're seeing. For cameras beyond ${s.name}, ${w.beyond}.`],
    [w.freeQ,
      `Yes. ${s.dot} publishes its traffic cameras publicly, and MileCheck puts them on one map, with no account needed. The <a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener">MileCheck app</a> also has a Cameras page that lists the cameras nearest you.`],
    [`Which highways have cameras in ${s.name}?`, s.notable],
    [`How often do ${s.name} traffic cameras update?`,
      `Most ${s.dot} cameras refresh every minute or two, ${w.fromAgency}. Open the app image full-size by tapping it on the map above. Weather, snow, and traffic can all change between refreshes, so always drive to the conditions you actually see.`],
  ];
}

function faqJsonLd(s){ return JSON.stringify({'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq(s).map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a.replace(/<[^>]+>/g,'')}}))}); }
function crumbJsonLd(s){ return JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'MileCheck','item':'https://milecheckapp.com/'},{'@type':'ListItem','position':2,'name':'Cameras','item':'https://milecheckapp.com/cameras/'},{'@type':'ListItem','position':3,'name':s.name+' Cameras','item':'https://milecheckapp.com/cameras/'+s.slug+'/'}]}); }


// Search titles (2026-10-15). Searchers type the agency: "caltrans cameras" had 4,397
// impressions and 20 clicks. Agency + "cameras" first, under 60 characters, brand
// appended only when it fits. Old copy and the new list: docs/chatgpt-review/camera-titles-2026-10-15.md
const agencyOf = (s) => s.dot.replace(/\s*\(.*\)$/, '');
function seoTitle(s){
  // 2026-10-29 winter pass: agency + cameras still lead (the query people type), then what they want in a storm.
  const t = `${agencyOf(s)} cameras and road conditions in ${s.name}`;
  return (t + ' | MileCheck').length < 66 ? t + ' | MileCheck' : t;
}
function seoDesc(s, w){
  return `Live ${agencyOf(s)} traffic cameras across ${s.name} on a map, by route and mile marker. Check the road, snow and closures before you drive.`;
}

function page(s){
  const w = wording(s);
  const plows = PLOW_PAGES.has(s.code);
  const sp = SPON.slot({ kind: 'cameras', slug: s.slug, state: s.code, name: s.name });
  const faqHtml=faq(s).map(([q,a])=>`    <details><summary>${q}</summary><p>${a}</p></details>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta name="apple-itunes-app" content="app-id=6759212851">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${s.title || seoTitle(s)}</title>
  <meta name="description" content="${s.desc || seoDesc(s, w)}">
  <link rel="canonical" href="https://milecheckapp.com/cameras/${s.slug}/">
${ES_PAGES.has(s.slug) ? `  <link rel="alternate" hreflang="en" href="https://milecheckapp.com/cameras/${s.slug}/">\n  <link rel="alternate" hreflang="es" href="https://milecheckapp.com/es/cameras/${s.slug}/">\n${PT_PAGES.has(s.slug) ? `  <link rel="alternate" hreflang="pt" href="https://milecheckapp.com/pt/cameras/${s.slug}/">\n` : ''}  <link rel="alternate" hreflang="x-default" href="https://milecheckapp.com/cameras/${s.slug}/">` : ''}
  <meta property="og:title" content="${s.ogTitle || s.title || seoTitle(s)}">
  <meta property="og:description" content="${s.desc || seoDesc(s, w)}">
  <meta property="og:image" content="https://milecheckapp.com/images/og-banner-light.png">
  <meta property="og:url" content="https://milecheckapp.com/cameras/${s.slug}/">
  <meta property="og:type" content="website">
  <link rel="icon" type="image/png" href="../../images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../../style.css">
  <link rel="stylesheet" href="/assets/vendor/leaflet@1.9.4/leaflet.css">
  <script src="/assets/vendor/leaflet@1.9.4/leaflet.js"></script>
  <link rel="stylesheet" href="/assets/vendor/leaflet-gesture-handling@1.2.2/leaflet-gesture-handling.min.css">
  <script src="/assets/vendor/leaflet-gesture-handling@1.2.2/leaflet-gesture-handling.min.js"></script>
  <script type="application/ld+json">${faqJsonLd(s)}</script>
  <script type="application/ld+json">${crumbJsonLd(s)}</script>
  <style>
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
    .co-wrap{max-width:1160px;margin:16px auto 0;padding:0 20px;}
    #comap{width:100%;height:66vh;min-height:460px;border-radius:16px;border:1px solid #E5E5E5;overflow:hidden;scroll-margin-top:76px;}
    .co-layers{position:absolute;left:12px;top:84px;z-index:850;background:rgba(255,255,255,.96);border:1px solid #E5E5E5;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.08);padding:10px 12px 6px;min-width:196px;font-size:13.5px;}
    .co-layers .lt{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5b6670;margin:0 0 4px;}
    .co-layer{display:flex;align-items:center;gap:9px;padding:6px 0;cursor:pointer;user-select:none;color:#0E1116;font-weight:600;position:relative;}
    .co-layer input{position:absolute;opacity:0;width:0;height:0;}
    .co-sw{flex:none;width:34px;height:20px;border-radius:10px;background:#cfd4da;position:relative;transition:background .15s;}
    .co-sw::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .15s;}
    .co-layer input:checked+.co-sw.cam{background:#0f7a4f;} .co-layer input:checked+.co-sw.plow{background:#0369A1;}
    .co-layer input:checked+.co-sw::after{left:16px;}
    .co-dot{width:10px;height:10px;border-radius:50%;display:inline-block;}
    .plow-icon{color:#0369A1;font-size:20px;line-height:22px;text-align:center;text-shadow:0 0 3px #fff,0 0 4px #fff,0 0 5px #fff;font-weight:900;}
    @media(max-width:600px){ .co-layers{top:auto;bottom:12px;min-width:0;padding:8px 10px 4px;font-size:13px;} }
    .co-bs{position:absolute;top:12px;left:56px;z-index:800;background:rgba(255,255,255,.94);border:1px solid #E5E5E5;border-radius:10px;padding:8px 14px;font-weight:800;font-size:14px;color:#0f7a4f;}
    .co-card{position:absolute;top:12px;right:12px;width:min(300px,44%);max-height:calc(100% - 24px);overflow:auto;z-index:900;background:#fff;border:1px solid #E5E5E5;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.20);padding:12px 14px;display:none;}
    .co-card .cx{position:absolute;top:8px;right:8px;border:0;background:#f0f0ee;border-radius:50%;width:26px;height:26px;cursor:pointer;font-size:16px;line-height:1;color:#5b6670;}
    .co-card .cc-title{font-weight:800;font-size:15px;padding-right:26px;line-height:1.3;}
    .co-card .cc-meta{font-size:12.5px;color:#5b6670;margin-top:3px;}
    .co-card img.cc-img,.co-card video.cc-img{width:100%;border-radius:8px;margin-top:8px;display:block;background:#f0f0ee;min-height:40px;}
    .co-guide{max-width:1000px;margin:40px auto 0;padding:0 20px;}
    .co-guide h2{font-size:26px;margin:0 0 6px;}
    .co-guide p{color:#3a444d;font-size:16px;line-height:1.65;margin:0 0 14px;}
    .co-guide a{color:#0f7a4f;font-weight:700;text-decoration:none;}
    .co-faq{max-width:1000px;margin:24px auto 0;padding:0 20px;}
    .co-faq h2{font-size:24px;margin:0 0 14px;}
    .co-faq details{border:1px solid #E5E5E5;border-radius:12px;background:#fff;padding:14px 18px;margin-bottom:10px;}
    .co-faq summary{font-weight:700;font-size:16px;line-height:24px;padding:10px 0;cursor:pointer;color:#0E1116;}
    .co-faq p{color:#3a444d;font-size:15px;line-height:1.6;margin:10px 0 0;}
    .co-faq a{color:#0f7a4f;font-weight:700;text-decoration:none;}
    .co-cta{max-width:1000px;margin:24px auto 40px;padding:26px 22px;border:1px solid #E5E5E5;border-radius:16px;background:linear-gradient(135deg,#f4fbf7,#ffffff);text-align:center;}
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
  <link rel="stylesheet" href="/assets/map-kit.css?v=20261229b">
  <script src="/assets/map-kit.js?v=20261229b" defer></script>
  <script src="/assets/plows.js"></script>
</head>
<body>

  <header class="site-header">
    <div class="container header-inner">
      <a href="../../index.html" class="brand" style="display:inline-flex;align-items:center;gap:9px;"><img src="../../assets/app-icon-60.png" alt="" style="width:28px;height:28px;border-radius:7px;flex-shrink:0;">MileCheck</a>
      <button class="nav-toggle" aria-label="Menu"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F1419" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>
      <nav class="primary-nav">
        <a href="../../index.html">Home</a>
        <a href="../../maps/">Maps</a>
        <a href="../../cameras/" class="active">Cameras</a>
        <a href="../../states/">United States</a>
        <a href="../../canada/">Canada</a>
        <a href="../../index.html#story">Story</a>
        <a href="../../index.html#b2b">B2B</a>
        <a href="../../blog/">Blog</a>
        <a href="/get/" class="nav-cta">Get the app</a>
      </nav>
    </div>
  </header>

  <div class="co-hero">
${sp.html}
${ES_PAGES.has(s.slug) ? `    <p class="lang-switch" style="font-size:12.5px;color:#5b6670;margin:0 0 8px"><b lang="en">English</b> · <a href="/es/cameras/${s.slug}/" hreflang="es" lang="es">Español</a>${PT_PAGES.has(s.slug) ? ` · <a href="/pt/cameras/${s.slug}/" hreflang="pt" lang="pt-BR">Português</a>` : ''}</p>\n` : ''}    <div class="eyebrow">Live traffic cameras · ${s.name} · ${s.dot}</div>
    <h1>${s.h1 || `${s.name} traffic cameras, live`}</h1>
    <p class="sub">${s.sub || `See the actual road before you drive it. Live ${s.dot} highway cameras across ${s.name} on one map, each tagged with its route and ${w.marker}. Tap any camera for the latest image.`}</p>
${s.crossLinkHtml || ''}
    <div class="co-stats">
      <div class="co-stat"><div class="n live" id="statCams">—</div><div class="l">live cameras in ${s.name}</div></div>
      <div class="co-stat"><div class="n" style="font-size:16px;padding-top:4px">${s.dot.split('(')[0].trim()}</div><div class="l">camera source</div></div>${plows ? `
      <div class="co-stat"><div class="n live" id="statPlows">—</div><div class="l">${s.dot.split('(')[0].trim()} ${MIXED_PLOW.has(s.code) ? 'trucks' : 'plows'} reporting</div><div class="l" id="plowCamNote" style="color:#0369A1;margin-top:4px"></div></div>` : ''}
    </div>
  </div>

  <div class="co-wrap">
    <div style="position:relative;">
      <div id="comap"></div>
      <div class="co-bs" id="coStatus">Loading live ${s.name} cameras…</div>${plows ? `
      <div class="co-layers" role="group" aria-label="Map layers">
        <div class="lt">Map layers</div>
        <label class="co-layer"><input type="checkbox" id="tgCam" checked><span class="co-sw cam"></span><span class="co-dot" style="background:#0f7a4f"></span>Cameras</label>
        <label class="co-layer"><input type="checkbox" id="tgPlow" checked><span class="co-sw plow"></span><span class="co-dot" style="background:#0369A1"></span>Snowplows</label>
      </div>` : ''}
      <div class="co-card" id="coCard"></div>
    </div>
  </div>

  <section class="co-guide">
    <h2>Live cameras across ${s.name}</h2>
    <p>${s.blurb}</p>
    <p>${s.notable}</p>
    <p>Every camera on this map comes straight from ${s.dot} and is tagged with the route and ${w.marker} ${w.whereProvides}, so you can tell exactly which stretch of road you're looking at.${w.markerNote} Tap a camera dot to open its latest image; tap the image to see it full-size.</p>
  </section>

  <section class="co-faq">
    <h2>${s.name} camera questions, answered</h2>
${faqHtml}
  </section>

  <div class="co-app" style="max-width:1000px;margin:16px auto 20px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border:1px solid #E4EAE6;border-radius:12px;background:#fff;box-sizing:border-box;font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif"><span style="flex:1 1 220px;font-size:14px;line-height:1.4;color:#2a333b"><b style="color:#0E1116">MileCheck app.</b> See your nearest mile marker and traffic camera, plus alerts along your route.</span><span style="display:flex;flex-wrap:wrap;gap:8px"><a href="https://apps.apple.com/us/app/milecheck/id6759212851" target="_blank" rel="noopener" style="background:#0E1116;color:#fff;border-radius:10px;padding:0 16px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none">App Store</a><a href="https://play.google.com/store/apps/details?id=app.milecheck.mobile" target="_blank" rel="noopener" style="background:#0E1116;color:#fff;border-radius:10px;padding:0 16px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none">Google Play</a></span></div>

  <p class="co-related">More: <a href="../">all highway cameras</a>${(CITIES_BY_STATE[s.code] || []).map(c => ` · <a href="../${c.slug}/">${c.name} cameras</a>`).join('')} · <a href="../../passes/">mountain passes</a> · <a href="../../corridors/">interstate corridors</a>${BRIDGE_STATES.has(s.slug) ? ` · <a href="../../bridges/${s.slug}/">${s.name} drawbridges</a>` : ''} · <a href="../../maps/">all maps</a></p>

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
            <li><a href="../">Highway cameras</a></li>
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
      <p class="footer-fineprint">&copy; 2026 MileCheck LLC. Camera data: ${s.dot} via MileCheck. Always drive to conditions and follow posted signs.</p>
      <p class="footer-fineprint footer-disclosure">MileCheck is a participant in the Amazon Services LLC Associates Program. As an Amazon Associate I earn from qualifying purchases.</p>
    </div>
  </footer>

${sp.js}
<script>(function(){var t=document.querySelector(".nav-toggle"),n=document.querySelector(".primary-nav");if(t&&n){t.addEventListener("click",function(){n.classList.toggle("open");});document.addEventListener("click",function(e){if(!e.target.closest(".header-inner"))n.classList.remove("open");})}})();</script>

<script>
const WORKER='https://api.milecheckapp.com';
const CODE=${JSON.stringify(s.code)};window.mcExtraLayers={state:CODE,fires:${['AB','BC','MB','ON','QC'].includes(s.code)?'false':'true'}};
const DOT=${JSON.stringify(s.dot.split('(')[0].trim())};const MKR=${JSON.stringify(w.markerShort)};
const PLOWS=${plows};
// Keep highway + ferry cameras; drop city-street cams (matches the main cameras page).
const ROAD_RE=/^(I|US|SR|SH|WA|OR|UT|MT|AZ|AL|NV|WI|NY|LA|GA|SC|CA|SD|FL|MI|VT|NH|ME|PA|NE|KS|IA|MN|IN|DE|WV|VA|KY|AR|IL|MA|NC|CT|OH|CO|ND|NM|NJ|OK|RI|TN|TX|MS|MO|HI|WY|QEW|BC|ON|AB|MB|A|R|M|Loop|\\d)[- ]?\\d*/i;
const AK_HWY_RE=/highway|cutoff|expressway/i;
const FERRY_RE=/ferr/i;
const TOUCH=('ontouchstart' in window);const RS=v=>TOUCH?Math.round(v*1.6):v;const map=L.map('comap',{gestureHandling:('ontouchstart' in window),scrollWheelZoom:true,preferCanvas:true,renderer:L.canvas({tolerance:('ontouchstart' in window)?14:6})});
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{attribution:'Esri, USGS · ${s.name} cameras: ${s.dot} via MileCheck',maxZoom:16}).addTo(map);
map.fitBounds(${s.bounds});
const camLayer=L.layerGroup().addTo(map);
const plowLayer=L.layerGroup().addTo(map);
let CAMS=[], PLOWLIST=[], showCam=true, showPlow=true;
function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
const cardEl=document.getElementById('coCard');
function showCard(html){if(window.stopStream)stopStream();cardEl.innerHTML='<button class="cx" aria-label="Close">×</button>'+html;cardEl.style.display='block';cardEl.querySelector('.cx').onclick=function(){cardEl.style.display='none';if(window.stopStream)stopStream();};}
function camCard(c){
${s.code === 'CA' ? `  // CA postmiles are county-relative, not statewide (I-5 runs ~796mi in CA;
  // the same route+postmile recurs in different counties), so the label is the
  // app's: "SR-99 · PM 21.1 (Kern)" — one decimal when fractional, county in
  // parentheses (src/utils/cameraLabel.ts, 2026-10-02).
  function fmtMile(m){var r=Math.round(m*10)/10;return r%1===0?String(r):r.toFixed(1);}
  var loc=esc(c.route||'')+(c.mp>0?' · '+MKR+' '+fmtMile(c.mp)+(c.county?' ('+esc(c.county)+')':''):'');` : `  // CA postmiles are county-relative, not statewide (I-5 runs ~796mi in CA;
  // the same route+MP recurs in different counties) — the county rides along
  // whenever the Worker sends one so the label doesn't read as a single
  // unambiguous statewide mile the way it does in every other state (2026-09-26).
  var loc=esc(c.route||'')+(c.county?' · '+esc(c.county)+' Co.':'')+(c.mp>0?' · '+MKR+' '+Math.round(c.mp):'');`}
  if(c.stream){return '<div class="cc-title">'+esc(c.title)+'</div><div class="cc-meta">'+loc+' · live video from '+DOT+'</div><video class="cc-img" id="ccVid" controls muted playsinline autoplay preload="none"'+(c.img?' poster="'+c.img+'" data-img="'+c.img+'"':'')+' aria-label="Live video: '+esc(c.title)+'"></video><div class="cc-meta">A live stream, a few seconds behind the road. Tap play if it does not start.</div>';}const bust=c.img+(c.img.includes('?')?'&':'?')+'t='+Date.now();return '<div class="cc-title">'+esc(c.title)+'</div><div class="cc-meta">'+loc+' · '+DOT+'</div><a href="'+c.img+'" target="_blank" rel="noopener" title="Open full image"><img class="cc-img" src="'+bust+'" alt="Live: '+esc(c.title)+'" onerror="this.alt=\\'image unavailable\\'"></a>';}
// HLS playback for stream cameras (DelDOT publishes video only, 2026-09-25): hls.js wherever the browser has Media Source Extensions (every desktop and Android browser), loaded once on the first stream card; iPhone Safari plays the playlist itself, with play retried once the metadata arrives (the first call stalled in testing). One player at a time; closing the card stops it.
var hlsInst=null,hlsLoading=null,streamGeneration=0;function loadHls(){if(window.Hls)return Promise.resolve();if(hlsLoading)return hlsLoading;hlsLoading=new Promise(function(res,rej){var sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.15/hls.min.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc);}).catch(function(e){hlsLoading=null;throw e;});return hlsLoading;}
function stopStream(){streamGeneration++;if(hlsInst){try{hlsInst.destroy();}catch(e){}hlsInst=null;}var v=document.getElementById('ccVid');if(v){try{v.pause();v.removeAttribute('src');v.load();}catch(e){}}}
function playStream(url){stopStream();var v=document.getElementById('ccVid');if(!v)return;var generation=streamGeneration;var current=function(){return generation===streamGeneration&&v.isConnected&&document.getElementById('ccVid')===v&&cardEl.style.display!=='none';};var go=function(){if(!current())return;try{var p=v.play();if(p&&p.catch)p.catch(function(){});}catch(e){}};var offline=function(){if(current())streamOffline();};var native=function(){if(!current())return;v.addEventListener('error',offline,{once:true});v.addEventListener('loadedmetadata',go,{once:true});try{v.src=url;go();}catch(e){offline();}};if(/[.]mp4([?]|$)|format=mp4/i.test(url)){v.loop=true;native();return;}loadHls().then(function(){if(!current())return;if(window.Hls&&Hls.isSupported()){hlsInst=new Hls({liveSyncDurationCount:3});hlsInst.loadSource(url);hlsInst.attachMedia(v);hlsInst.on(Hls.Events.MANIFEST_PARSED,go);hlsInst.on(Hls.Events.ERROR,function(ev,d){if(d&&d.fatal)offline();});}else{native();}}).catch(function(){if(!current())return;if(hlsInst){try{hlsInst.destroy();}catch(e){}hlsInst=null;}native();});}
// A stream the DOT has switched off answers with an empty playlist (WV511 sent 204 for most of its cameras on 2026-09-25). Say so instead of leaving a blank player.
function streamOffline(){stopStream();var v=document.getElementById('ccVid');if(!v)return;var snap=v.getAttribute('data-img');if(snap){var im=document.createElement('img');im.className='cc-img';im.alt='Traffic camera';im.src=snap+(snap.indexOf('?')<0?'?':'&')+'t='+Date.now();im.onerror=function(){im.alt='image unavailable';};v.replaceWith(im);return;}var d=document.createElement('div');d.className='cc-meta';d.textContent='This camera is offline right now. '+DOT+' switches some streams off for stretches.';v.replaceWith(d);}
function thin(items,cellPx){const z=map.getZoom();if(z>=11||items.length<80)return items;const cell=cellPx*360/(256*Math.pow(2,z));const seen=new Set(),out=[];for(const it of items){const k=Math.round(it.lat/cell)+'|'+Math.round(it.lon/cell);if(seen.has(k))continue;seen.add(k);out.push(it);}return out;}
function plowIcon(t){return MCPlows.icon(t,L);}
function plowCard(t){return MCPlows.card(t);}
function draw(){camLayer.clearLayers();plowLayer.clearLayers();const b=map.getBounds();const cferry=(r)=>FERRY_RE.test(r);if(showCam)thin(CAMS.filter(c=>b.contains([c.lat,c.lon])),16).forEach(c=>L.circleMarker([c.lat,c.lon],{radius:RS(5),color:'#fff',weight:1.5,fillColor:cferry(c.route)?'#1d6fd1':'#0f7a4f',fillOpacity:.95}).on('click',()=>{showCard(camCard(c));if(c.stream)playStream(c.stream);}).addTo(camLayer));if(PLOWS&&showPlow)PLOWLIST.forEach(t=>L.marker([t.lat,t.lon],{icon:plowIcon(t),zIndexOffset:500}).on('click',()=>showCard(plowCard(t))).addTo(plowLayer));const bits=[];if(showCam)bits.push(CAMS.length?'📷 '+CAMS.length+' live cameras':'no cameras loaded');if(PLOWS&&showPlow)bits.push('🚚 '+MCPlows.summary(PLOWLIST));document.getElementById('coStatus').textContent=bits.length?bits.join(' · ')+' in ${s.name}':'Toggle a layer to view ${s.name} data';}
const tgCam=document.getElementById('tgCam');if(tgCam)tgCam.onchange=e=>{showCam=e.target.checked;draw();};
const tgPlow=document.getElementById('tgPlow');if(tgPlow)tgPlow.onchange=e=>{showPlow=e.target.checked;draw();};
let _t=null;map.on('moveend',()=>{clearTimeout(_t);_t=setTimeout(draw,200);});
// The Worker occasionally 503s on the biggest camera states (cold cache); retry a few times.
async function fetchJSON(url,tries){for(let i=0;i<tries;i++){try{const r=await fetch(url);if(r.ok)return await r.json();}catch(e){}if(i<tries-1)await new Promise(res=>setTimeout(res,1200));}return null;}
fetchJSON(WORKER+'/cameras?state='+CODE,4).then(d=>{
  if(!d){document.getElementById('coStatus').textContent='Live cameras are busy right now — please refresh in a moment.';return;}
  CAMS=(d.cameras||[]).filter(c=>c.isActive!==false&&isFinite(+c.lat)&&+c.lat&&(c.imageUrl||c.streamUrl)&&(ROAD_RE.test((c.route||'').trim())||(${s.blankRoute?'true':'false'}&&!(c.route||'').trim())||FERRY_RE.test(c.route||'')||(CODE==='AK'&&AK_HWY_RE.test(c.route||'')))).map(c=>({lat:+c.lat,lon:+c.lon,title:c.title||'Traffic camera',route:(c.route||'').trim(),mp:c.mile,county:(c.county||'').trim(),img:c.imageUrl||'',stream:(c.streamUrl||'')}));
  document.getElementById('statCams').textContent=CAMS.length;
  draw();
});
if(PLOWS)fetchJSON(WORKER+'/plows?state='+CODE,3).then(d=>{const list=(d&&d.plows)||[];PLOWLIST=MCPlows.sort(list.filter(t=>isFinite(+t.lat)&&isFinite(+t.lon)).map(t=>MCPlows.normalize(t,DOT)));const st=document.getElementById('statPlows');if(st)st.textContent=PLOWLIST.filter(t=>!t.stale).length;const cn=document.getElementById('plowCamNote');if(cn)cn.textContent=MCPlows.cameraNote(PLOWLIST);draw();});
</script>

</body>
</html>`;
}

// Optional slugs on the command line write only those pages, e.g.
//   node scripts/gen-state-camera-pages.js utah
const only=process.argv.slice(2);
let n=0;
for(const s of STATES){
  if(only.length&&!only.includes(s.slug))continue;
  const dir=path.join('cameras',s.slug);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),require('./lib/camera-pilot.cjs')(dir,page(s)));
  n++;
  console.log('wrote cameras/'+s.slug+'/index.html  ('+s.name+', '+s.dot+')');
}
console.log(SPON.summary());
console.log('\nGenerated '+n+' state camera pages.');
