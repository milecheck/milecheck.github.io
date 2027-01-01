// Generates top-level highway-reference guide pages (/mile-markers-vs-exit-numbers/, etc.)
// Clear, factual "answer" content — the format Google AI Overviews + ChatGPT/Claude cite,
// and that builds topical authority for the whole site. Run: node scripts/gen-guide-pages.js
const fs = require('fs');
const path = require('path');

const APP = 'https://apps.apple.com/us/app/milecheck/id6759212851';
const PLAY = 'https://play.google.com/store/apps/details?id=app.milecheck.mobile';

// ⚠️ DRIFT NOTE (2026-08-31): the LIVE chains-required-explained page has a hand-added
// "Les Schwab installs chains" paragraph NOT encoded here — regenerating that page would drop it.
// Before rerunning + committing an EXISTING page, git-diff it first. New pages are safe to generate.
const GUIDES = [
  {
    slug:'driving-in-the-us-foreign-visitor-guide', eyebrow:'Driving abroad',
    title:"Driving in the US as a Foreign Visitor: What Nobody Explains to You",
    h1:"Driving in the US as a foreign visitor: what nobody explains to you",
    lede:`Renting a car in the US is easy. Understanding what "mile marker 142" means, why the next town is 90 minutes away, or what an American 911 dispatcher actually needs from you &mdash; nobody hands you that at the rental counter. Here's what's different, and what to know before you're the one stuck on the shoulder.`,
    sections:[
      ["US highways mostly use mile markers, not kilometre posts",`Most of the world marks distance with a kilometre post. American highways instead use a small green sign called a <strong>mile marker</strong> (or milepost), placed roughly every mile along the shoulder, showing the distance in miles from a point of origin. On Interstates, the numbering usually restarts at the state line &mdash; but that pattern isn't universal, and real exceptions exist (Arizona's I-19 is signed in kilometres, not miles). On other roads, the system can vary. Because of that, the number alone isn't quite enough &mdash; give the route and the state too.<br><br>It isn't decorative. It's how a stranded driver, in a country with genuinely enormous distances between towns, tells someone exactly where they are. <a href="../what-is-my-mile-marker/">More on how mile markers work &rarr;</a>`],
      ["What to say if you call 911",`Don't assume the 911 operator can already see your exact location &mdash; coverage and system capabilities vary, especially in rural areas. Describe where you are and answer their questions. On a highway, give the state, the route number, your direction of travel, and the nearest mile marker you know:<ol class="steps">
        <li><strong>The state and route</strong> &mdash; "Arizona, I-40," "US-93," "State Route 87."</li>
        <li><strong>The direction you're travelling</strong> &mdash; northbound, southbound, eastbound, westbound.</li>
        <li><strong>The nearest mile marker</strong> &mdash; the number on the small green sign you last passed. If it's the last one you remember, say so &mdash; it may not be your exact current position.</li>
      </ol>Those details help pin your location on a highway that may run for a thousand miles, with no other reference point in sight. <a href="../report-location/">More on reporting your location &rarr;</a>`],
      ["Distances are bigger than they look on a map",`A US state can be the size of a small European country. "Just a few inches on the map" can mean two hours with nothing but highway &mdash; no town, no fuel station, sometimes no cell signal. Fill up well before the tank looks low, and don't assume the next exit has services just because there is a next exit.`],
      ["Speed limits and signs work differently",`US speed limits are posted in <strong>miles per hour</strong>, not kilometres per hour &mdash; a 70 mph sign is about 113 km/h, easy to misread at a glance if you're used to metric. Distance signs (to the next town, the next exit) are also in miles. Every rental dashboard in the US displays mph by default; if yours has a settings menu, most modern cars let you switch the digital display to km/h even though the posted signs stay in miles &mdash; know which one you're reading.`],
      ["What a state trooper wants when you're pulled over",`If a police vehicle with flashing lights comes up behind you, <strong>pull over to the right shoulder and stop</strong> &mdash; don't panic and stop in the lane. Turn off the engine, keep your hands visible on the wheel, and wait for the officer to approach before reaching for anything. Your driving licence, rental agreement, and &mdash; if your state and home country require it &mdash; an International Driving Permit should all be reachable without digging through the car. It's normal, not alarming &mdash; American troopers patrol highways routinely and most stops are for a minor traffic matter.`],
      ["Laws that change at the state line",`The US doesn't have one national traffic code &mdash; each state sets its own, and a few catch visitors off guard because they're the opposite of what "most states" do.<ul style="margin:0 0 14px;padding-left:20px;font-size:16px;line-height:1.7;color:#2a333b;">
        <li><strong>Turning right on red:</strong> allowed almost everywhere after a full stop, unless a sign says otherwise. <strong>New York City is the reverse</strong> &mdash; right on red is banned in all five boroughs unless a sign specifically permits it.</li>
        <li><strong>Pumping your own gas:</strong> normal everywhere except <strong>New Jersey</strong>, where self-serve is illegal statewide &mdash; an attendant pumps it for you, and they expect you to stay in the car.</li>
        <li><strong>Radar detectors:</strong> legal to carry in most states, but <strong>illegal in Virginia and Washington, D.C.</strong> even switched off in the glovebox. Illegal for commercial drivers everywhere.</li>
        <li><strong>Drink-driving limit:</strong> 0.08% blood alcohol almost nationwide &mdash; except <strong>Utah, at 0.05%</strong>, the strictest in the country.</li>
        <li><strong>Cannabis:</strong> legal for adults in many states, but it is <strong>illegal everywhere to drive under its influence</strong>, illegal to carry it across a state line even between two legal states, and illegal on federal land (national parks, military bases) regardless of state law.</li>
        <li><strong>Cell phones:</strong> most states now ban holding a phone at all while driving; a handful only ban texting. If your rental doesn't have hands-free built in, assume holding the phone is illegal until you check.</li>
      </ul>Every state has a <strong>move-over law</strong> protecting people stopped at the roadside &mdash; but which vehicles are covered, and exactly what's required, varies. All states require slowing for emergency vehicles at minimum; many extend that to any vehicle with hazard lights on. As a rule: change lanes away from a stopped vehicle with flashing or hazard lights if you can do it safely; if you can't, slow down instead. It's the law most visitors have never heard of and the one most likely to matter on a long highway drive.`],
      ["The one number worth saving before you drive",`<strong>911</strong> is the emergency number nationwide &mdash; police, fire, medical, all one number, and it works from any phone including a rental's, even without a US SIM. For a breakdown that isn't an emergency, your <strong>rental agreement's own roadside-assistance number</strong> comes first &mdash; save it before you leave the counter, not after you need it.`],
      ["Know your mile marker before you need it",`The single best thing you can do is not wait until something goes wrong to figure out where you are. The MileCheck app shows your exact route, direction, and nearest mile marker in real time as you drive, across all 50 states &mdash; no account required. If you ever do need to call for help, the answer is already on your screen.`],
    ],
    faq:[
      ["What is a mile marker on a US highway?",`A small green sign posted roughly every mile along the shoulder of a US highway, showing the distance along that road from its starting point or the state line. It's the main way American drivers &mdash; and 911 dispatchers &mdash; describe an exact location on a long highway.`],
      ["What should I tell 911 if I don't know exactly where I am in the US?",`Don't assume the operator can already see your exact location. Describe where you are and answer their questions &mdash; on a highway, give the state, route number, direction of travel, and the nearest mile marker you know. If it's the last one you passed, say so.`],
      ["Are US speed limits in miles or kilometres?",`Miles per hour. A posted "70" means 70 mph, roughly 113 km/h. Distance signs to the next town or exit are also in miles, not kilometres.`],
      ["Do I need an International Driving Permit to drive in the US?",`It depends on your home country and the state you're driving in &mdash; some accept a valid foreign licence alone, others expect an International Driving Permit alongside it. Check before you travel, and keep both with your rental agreement where you can reach them quickly.`],
      ["What do I do if I get pulled over by police in the US?",`Pull onto the right shoulder, stop, turn off the engine, and keep your hands visible on the wheel. Wait for the officer to approach before reaching for documents. It's a routine, common occurrence on American highways.`],
      ["Do US traffic laws vary by state?",`Yes &mdash; there's no single national code. Most rules are similar, but a few flip entirely: New York City bans right turns on red where most of the country allows them, New Jersey requires an attendant to pump your gas, and Utah's drink-driving limit (0.05%) is stricter than the 0.08% used almost everywhere else.`],
      ["Can I turn right on red in the US?",`Generally yes, after a full stop, unless a sign says otherwise &mdash; except in New York City, where it's banned in all five boroughs unless specifically signed to allow it.`],
      ["What is the move-over law in the US?",`Every state has one, but coverage varies. All states protect emergency vehicles at minimum; many extend that to any vehicle with hazard lights on, including a stranded driver. Change lanes away from a stopped vehicle if you can do it safely; if you can't, slow down instead.`],
      ["Is there an app that shows my exact location on US highways?",`Yes &mdash; MileCheck shows your current route, direction, and nearest mile marker in real time, in all 50 states, with no account required. It's built for exactly this: knowing precisely where you are on a highway with no other landmarks in sight.`],
    ],
    related:`<a href="../what-is-my-mile-marker/">What is my mile marker?</a> &middot; <a href="../report-location/">How to report your location in an emergency</a> &middot; <a href="../mile-markers-vs-exit-numbers/">Mile markers vs exit numbers</a> &middot; <a href="../breakdown-on-the-autobahn/">Broken down abroad? Germany's Autobahn guide</a> · <a href="/drive-into-canada/">Driving into Canada</a> · <a href="/drive-into-us-from-canada/">Driving into the US from Canada</a> · <a href="/will-my-phone-work-in-the-us/">Will my phone work in the US?</a>`,
  },
  {
    slug:'breakdown-on-the-autobahn', eyebrow:'Driving abroad',
    title:"Broken Down on the Autobahn? What to Do If You Don't Speak German",
    h1:"Broken down on the Autobahn: what to do if you don't speak German",
    lede:`A flat tyre in a country whose language you don't speak is most people's worst road-trip fear. Germany has an unusually good answer to it — and it isn't your phone. Here's the order to do things in, and the one roadside device that solves both the language problem and the "where am I" problem in a single button press.`,
    sections:[
      ['First: make yourself safe, in this order',`Do all of this <strong>before</strong> you call anyone. It takes under a minute and it is the part that actually keeps you alive.<ol class="steps">
        <li><strong>Hazard lights on</strong> — the moment you notice the problem, before you even start slowing.</li>
        <li><strong>Get onto the hard shoulder</strong> and turn the wheels to the right, so the car can't be pushed back into the traffic lane.</li>
        <li><strong>High-visibility vest ON, before you open the door.</strong> In Germany the driver is legally required to wear one. Keep it in the cabin, not the boot — a vest in the boot is a vest you have to stand in traffic to reach.</li>
        <li><strong>Get out on the passenger side</strong>, never into the traffic lane, and take everyone with you.</li>
        <li><strong>Wait behind the guardrail.</strong> Never in the car, and never standing in front of it.</li>
        <li><strong>Then</strong> put out the triangle and call for help — in that order.</li>
      </ol>`],
      ['The warning triangle: 150 m back, or "four posts"',`At motorway speeds the triangle needs to go far further back than instinct suggests, and the roadside gives you a way to measure it.<ol class="steps">
        <li>On the Autobahn, put it <strong>at least 150 metres</strong> behind the car.</li>
        <li>The white guide posts (<em>Leitpfosten</em>) stand <strong>50 metres apart</strong> — so walk back <strong>four posts</strong>.</li>
        <li><strong>Walk behind the guardrail</strong>, not along the lane, and <strong>carry the triangle in front of you</strong> so traffic sees it before it sees you.</li>
      </ol>`],
      ['Use the orange SOS post, not your mobile',`This is the part most visitors don't know. Germany's Autobahnen have orange emergency call posts (<em>Notrufs&auml;ulen</em>) roughly <strong>every 2 kilometres</strong>, and they are the best tool available to a driver who doesn't speak the language.<br><br>When you press the button, <strong>the post transmits its own exact location automatically</strong>. You do not have to describe where you are, spell a road name, or read a number to anyone &mdash; which is exactly the part that goes wrong when you and the operator don't share a language. Staff answering these calls include speakers of languages other than German.<br><br><strong>To find the nearest one:</strong> look at those same white guide posts. Each carries a small <strong>black arrow pointing toward the closest emergency phone</strong>. Follow the arrows &mdash; behind the guardrail, never along the traffic lane.`],
      ['If you would rather call',`Germany's national breakdown service is the ADAC, and you do not have to be a member to be helped (non-members pay for the callout). From a foreign mobile, dial <strong>+49 89 22 22 22</strong>. From a German number it's <strong>089 20 20 40 00</strong>. The ADAC's breakdown app handles German and English by voice.<br><br>Driving a rental? <strong>Call the breakdown number on your rental agreement first.</strong> Recovery is their contract, and calling someone else can complicate who pays.<br><br>For a medical emergency, fire, or a crash with injuries, the number is <strong>112</strong> &mdash; the same across the whole EU.`],
      ['Why 112 usually already knows where you are',`Germany uses <strong>Advanced Mobile Location</strong>. When you dial 112 from a smartphone, the handset quietly sends your GPS position to the control centre and keeps updating it. So for a genuine emergency you are far less lost than you feel &mdash; the system is doing the locating for you.<br><br>That is precisely why the SOS post matters for a <em>breakdown</em>: a flat tyre isn't a 112 call, and the post gives a breakdown service the same automatic precision.`],
      ['The German equivalent of a mile marker',`If you ever do need to say where you are &mdash; no signal, no post in sight &mdash; look again at the guide posts. Many carry a small plate called a <em>Stationszeichen</em>, showing the road number and your position along it. They appear every 50 to 100 metres on classified roads, which makes them considerably denser than American mile markers.<br><br>That plate is the number to read out. It is the German answer to "what mile marker are you at?" &mdash; the question every dispatcher, in every country, is really asking.`],
      ['Before you cross the next border',`Do not assume Germany's rules travel with you. Vest, triangle and first-aid-kit requirements differ country to country, and so does who you call &mdash; each country has its own breakdown service even though 112 works EU-wide. Check the specifics each time you cross, and keep your rental's breakdown number somewhere you can reach without unlocking a phone.`],
    ],
    faq:[
      ["What do I do if I break down on the Autobahn and don't speak German?",`Get safe first &mdash; hazard lights, high-vis vest on before you exit, leave by the passenger side, wait behind the guardrail. Then use an orange emergency call post (Notrufs&auml;ule); they sit about every 2 km and transmit their own exact location when you press the button, so you never have to describe where you are. Black arrows on the white roadside guide posts point to the nearest one.`],
      ['How far apart are the emergency phones on the Autobahn?',`Roughly every 2 kilometres. The white guide posts along the shoulder carry a small black arrow pointing toward the nearest one, so you always know which way to walk.`],
      ['How far back does the warning triangle go on the Autobahn?',`At least 150 metres. The white guide posts are 50 metres apart, so walking back four posts puts you at about the right distance.`],
      ['What number do I call for a breakdown in Germany?',`The ADAC is +49 89 22 22 22 from a foreign mobile, or 089 20 20 40 00 from a German one, and it helps non-members for a fee. If you're in a rental, call the breakdown number on your rental agreement first. For injuries, fire or a crash, dial 112.`],
      ['Does 112 work in English in Germany?',`112 is the emergency number across the EU and German control centres are used to foreign callers. You also benefit from Advanced Mobile Location, which sends your phone's GPS position to the control centre automatically. For a non-urgent breakdown, though, the roadside SOS post is the surer route, because it removes the need to describe your location at all.`],
      ['Does Germany have mile markers?',`Not mile markers, but something denser. Many guide posts carry a Stationszeichen plate showing the road number and your position along it, every 50 to 100 metres on classified roads. That's the number to read out if you ever have to say where you are.`],
    ],
    related:`<a href="../report-location/">How to report your location in an emergency</a> &middot; <a href="../what-is-my-mile-marker/">What is my mile marker?</a> &middot; <a href="../mile-markers-vs-exit-numbers/">Mile markers vs exit numbers</a> &middot; <a href="../driving-in-the-us-foreign-visitor-guide/">Driving in the US as a foreign visitor</a>`,
  },
  {
    slug:'mile-markers-vs-exit-numbers', eyebrow:'Highway basics',
    title:"Mile Markers vs Exit Numbers: What's the Difference?",
    h1:"Mile markers vs exit numbers: what's the difference?",
    lede:`Both count distance along a highway, but they answer different questions. A mile marker tells you your exact position anywhere on the road; an exit number only appears at interchanges. On most modern interstates they line up — but they're not the same thing.`,
    sections:[
      ['Mile markers = your continuous position',`A mile marker (or milepost) is a small green sign along the shoulder, posted roughly every mile, counting up from 0 at the southern or western edge of the state. It tells you exactly where you are at any point — between towns, between exits, in the middle of nowhere. That's why 911 and tow trucks ask for it. <a href="../what-is-my-mile-marker/">More on how mile markers work →</a>`],
      ['Exit numbers = only at interchanges',`An exit number only appears where you can get on or off the highway. On most US interstates, exit numbers are <strong>mile-based</strong>: the exit number matches the nearest mile marker, so Exit 34 sits at about mile 34. That means exit numbers and mile markers climb together — a handy cross-check.`],
      ['Why some highways number exits sequentially',`A few older highways used <strong>sequential</strong> (consecutive) exit numbering — Exit 1, Exit 2, Exit 3 — regardless of mileage. Most have converted to the mile-based system, but you may still see sequential numbering on some toll roads and older state routes, where the exit number won't match a mile marker.`],
      ['Which one should you use?',`For telling someone exactly where you are — a dispatcher, a tow, a friend — the <strong>mile marker</strong> is the better answer, because it works anywhere, not just at an interchange. The MileCheck app shows your exact mile marker in real time as you drive, so you always have that precise number ready.`],
    ],
    faq:[
      ['Do exit numbers match mile markers?',`On most US interstates, yes — exit numbers are mile-based, so Exit 34 is at about mile marker 34. Some older highways use sequential exit numbering that doesn't match mileage.`],
      ['What is the difference between a mile marker and an exit number?',`A mile marker shows your continuous position along the highway, posted every mile. An exit number only appears at interchanges. Where mile-based numbering is used, an exit number roughly equals the nearest mile marker.`],
      ['Why do some highways have sequential exit numbers?',`Older systems numbered exits consecutively (1, 2, 3…) instead of by mileage. Most states have switched to mile-based exit numbers, but some toll roads and older routes still use the sequential style.`],
      ['How do I find my mile marker between exits?',`Watch for the small green mile marker signs on the shoulder, or use a GPS app like <a href="`+APP+`" target="_blank" rel="noopener">MileCheck</a>, which shows your exact mile marker continuously — even with no exit or sign nearby.`],
    ],
    related:`<a href="../what-is-my-mile-marker/">What is my mile marker?</a> · <a href="../can-google-maps-show-mile-markers/">Can Google Maps show mile markers?</a> · <a href="../how-interstates-are-numbered/">How interstates are numbered</a> · <a href="../report-location/">Report your location</a>`,
  },
  {
    slug:'how-interstates-are-numbered', eyebrow:'Highway basics',
    title:"How Interstate Highways Are Numbered (the System Explained)",
    h1:"How US interstate highways are numbered",
    lede:`The interstate numbering system isn't random — once you know the pattern, you can tell a highway's direction and roughly where it is in the country just from its number.`,
    sections:[
      ['Odd vs even: direction',`<strong>Odd-numbered</strong> interstates run <strong>north–south</strong> (I-5, I-95). <strong>Even-numbered</strong> interstates run <strong>east–west</strong> (I-10, I-90). It's the opposite of the US Highway grid in some regions, but the interstate rule is consistent nationwide.`],
      ['Low to high: location',`Numbers <strong>increase from west to east</strong> and <strong>from south to north</strong>. So I-5 hugs the West Coast and I-95 runs up the East Coast; I-10 crosses the southern states and I-90 crosses the north. A one- or two-digit number tells you roughly which part of the country a route is in.`],
      ['Three-digit interstates: loops and spurs',`A three-digit interstate is an auxiliary route tied to a two-digit "parent." The <strong>first digit</strong> tells you which: an <strong>even</strong> first digit means a <strong>loop or beltway</strong> that connects to the parent at both ends (like I-495 around Washington, DC), while an <strong>odd</strong> first digit means a <strong>spur</strong> that connects at just one end (like I-395). The last two digits are the parent route.`],
      ['Mile markers reset at the state line',`On every interstate, mile markers count up from 0 at the state's southern or western edge and reset at each state line — so the same mile number appears in every state the highway passes through. That's why a location is always given as route plus mile plus state.`],
    ],
    faq:[
      ['Are odd interstates north-south or east-west?',`Odd-numbered interstates run north–south (like I-5 and I-95). Even-numbered interstates run east–west (like I-10 and I-90).`],
      ['What do 3-digit interstate numbers mean?',`Three-digit interstates are auxiliary routes off a two-digit parent. An even first digit is a loop or beltway (connects at both ends); an odd first digit is a spur (connects at one end).`],
      ['Why does I-95 have a high number and I-5 a low one?',`Interstate numbers increase from west to east. I-5 runs up the West Coast (low number) and I-95 up the East Coast (high number). Even numbers work the same south-to-north.`],
      ['What is the difference between a loop and a spur interstate?',`A loop (or beltway) rejoins its parent interstate at both ends and usually circles a city. A spur connects to the parent at only one end and dead-ends into a destination.`],
    ],
    related:`<a href="../mile-markers-vs-exit-numbers/">Mile markers vs exit numbers</a> · <a href="../corridors/">Interstate corridors</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'us-highways-vs-interstates', eyebrow:'Highway basics',
    title:"US Highways vs Interstates: What's the Difference?",
    h1:"US highways vs interstates: what's the difference?",
    lede:`They're both numbered highways with shields and mile markers, but they're two separate systems built decades apart — and their numbers run in opposite directions across the map.`,
    sections:[
      ['Two systems, two eras',`The <strong>US Highway system</strong> (US Routes) came first, established in 1926. The <strong>Interstate Highway System</strong> began in 1956 as a network of high-speed, limited-access freeways. Many US routes are older two-lane roads that run right through towns; interstates are built to a uniform freeway standard — divided, grade-separated, no stoplights or cross traffic.`],
      ['How to tell them apart',`An <strong>interstate</strong> uses the red-white-and-blue shield and is written "I-5" or "I-90." A <strong>US route</strong> uses the plain black-and-white shield and is written "US-2" or "US-101." A US route can be anything from a full freeway to a small-town main street with traffic lights; an interstate is always a controlled-access freeway.`],
      ['The numbering runs opposite ways',`Both systems use the same direction rule — <strong>odd numbers run north–south, even numbers run east–west</strong> — but the low-to-high order is <strong>reversed</strong> between them. Interstate numbers increase <strong>west to east and south to north</strong> (I-5 on the West Coast, I-95 on the East Coast). US route numbers do the opposite, increasing <strong>east to west and north to south</strong> (US-1 down the East Coast, US-101 on the West Coast; US-2 near the Canadian border). That's why an interstate and a US route with similar numbers can be on opposite sides of the country. <a href="../how-interstates-are-numbered/">More on how interstates are numbered →</a>`],
      ['Mile markers work the same on both',`Whether you're on an interstate or a US route, mile markers count up from 0 at the state's southern or western edge and reset at each state line. So "US-97 at mile 154 in Oregon" pinpoints you exactly the same way "I-84 at mile 210" does. The MileCheck app reads your mile marker on both systems in real time.`],
    ],
    faq:[
      ["What's the difference between a US highway and an interstate?",`Interstates are limited-access freeways built to a uniform national standard (I-5, I-90), using the red-white-blue shield. US highways are an older system (US-2, US-101) with the black-and-white shield that can be freeways or ordinary roads with intersections and traffic lights.`],
      ['Is US-101 an interstate?',`No. US-101 is a US route, not an interstate — it uses the black-and-white US shield. It runs along the West Coast and is a US highway despite being a major road.`],
      ['Why do US route numbers go the opposite way from interstates?',`Interstate numbers increase west-to-east and south-to-north; US route numbers increase east-to-west and north-to-south. The two systems were numbered in opposite orders, so a US route and an interstate with similar numbers can be on opposite coasts.`],
      ['Why are interstates called interstates?',`Congress first authorized an interstate network in 1944, and the Federal-Aid Highway Act of 1956, signed by President Eisenhower, funded its construction. The official name is the Dwight D. Eisenhower National System of Interstate and Defense Highways. A road does not have to cross a state line to be an interstate; it has to belong to that system.`],
      ['Is every highway an interstate?',`No. Every interstate is a highway, but "highway" also covers US routes, state routes, and other major roads. The difference is the system a road belongs to and the standards it is built to.`],
      ['Do US highways have mile markers?',`Yes. US routes use the same mile-marker system as interstates — markers count up from the state's southern or western edge and reset at each state line.`],
    ],
    related:`<a href="../how-interstates-are-numbered/">How interstates are numbered</a> · <a href="../mile-markers-vs-exit-numbers/">Mile markers vs exit numbers</a> · <a href="../highway-sign-colors/">Highway sign colors</a>`,
  },
  {
    slug:'highway-sign-colors', eyebrow:'Highway basics',
    title:"What Highway Sign Colors Mean (Green, Blue, Brown & More)",
    h1:"What highway sign colors mean",
    lede:`Every color on a US highway sign has a specific job, set by the federal Manual on Uniform Traffic Control Devices. Once you know the code, a sign's color tells you what it's for before you even read the words.`,
    sections:[
      ['Green — guide and direction',`Green signs are <strong>guide signs</strong>: directions, distances, exit information, and street names. The small green <strong>mile marker</strong> signs on the shoulder are green for the same reason — they're telling you where you are. <a href="../what-is-my-mile-marker/">More on mile markers →</a>`],
      ['Blue — motorist services',`Blue signs point to <strong>services for travelers</strong> — gas, food, lodging, hospitals, and rest areas, usually near exits.`],
      ['Brown — recreation and culture',`Brown signs mark <strong>parks, campgrounds, historic sites, scenic areas, and cultural points of interest.</strong>`],
      ['Red, yellow, and orange — stop, warn, work',`<strong>Red</strong> signs mean stop or prohibition (stop, yield, wrong way, do not enter). <strong>Yellow</strong> signs are general warnings (curves, merges, animal crossings, slippery when wet). <strong>Orange</strong> signs mean <strong>construction and work zones</strong> — expect crews, lane shifts, and changed conditions ahead.`],
      ['White and yellow-green — rules and people',`<strong>White</strong> signs with black lettering are <strong>regulatory</strong> — speed limits, lane use, turn restrictions. Bright <strong>fluorescent yellow-green</strong> signs warn of <strong>pedestrians, schools, and bike crossings.</strong>`],
    ],
    faq:[
      ['What do green highway signs mean?',`Green signs are guide signs — they show directions, distances, exits, and mile markers. Mile marker signs are green because they tell you your location.`],
      ['What color are mile marker signs?',`Mile marker (milepost) signs are green, the color used for all guide and location signs on US highways.`],
      ['What do blue highway signs mean?',`Blue signs point to motorist services — gas stations, food, lodging, hospitals, and rest areas.`],
      ['What does an orange highway sign mean?',`Orange signs mark construction and work zones. They warn of crews, lane closures, and changed conditions ahead.`],
    ],
    related:`<a href="../what-is-my-mile-marker/">What is my mile marker?</a> · <a href="../how-interstates-are-numbered/">How interstates are numbered</a> · <a href="../cameras/">Live highway cameras</a>`,
  },
  {
    slug:'chains-required-explained', eyebrow:'Winter driving',
    title:"What \"Chains Required\" Means (Traction Laws Explained)",
    h1:"What \"chains required\" means — traction laws explained",
    lede:`When snow and ice hit a mountain pass, state transportation departments post traction and chain requirements that can change within the hour. Here's what the levels mean and how to check before you climb.`,
    sections:[
      ['What "chains required" means',`When a "chains required" restriction is in effect, you must put tire chains — or another approved traction device — on your tires before you continue past the checkpoint. It's not a suggestion; it's enforced, and troopers turn back vehicles without them. The rule kicks in when the roadway is snow-covered or icy enough that ordinary tires can't hold.`],
      ['R1, R2, R3 and other levels',`States use different labels, but the idea is the same — escalating requirements as conditions worsen. California's widely-copied system is a good example: <strong>R1</strong> means chains or snow tires are required; <strong>R2</strong> means chains are required on all vehicles except four-wheel/all-wheel drive with snow tires on all four wheels; <strong>R3</strong> means chains are required on <strong>every</strong> vehicle, no exceptions. Other states post "traction tires advised," "traction tires required," and "chains required" in a similar ladder.`],
      ['It changes fast — check before you go',`Pass conditions can go from bare pavement to chains-required within an hour as a storm moves in. The requirement you saw this morning may not be the one in effect this afternoon. Always follow the posted signs at the pass, and check the live cameras and DOT reports before you leave — see current <a href="../passes/">mountain pass conditions</a> for <a href="../passes/snoqualmie/">Snoqualmie</a>, <a href="../passes/donner/">Donner</a>, and more.`],
      ['Be ready before the pass',`Carry chains that fit your tires whenever you drive a mountain route in winter, and know how to put them on before you need to — the shoulder of a snowy pass in the dark is a bad place to learn. The MileCheck app shows your exact mile marker as you climb, so if you do have to stop, you know precisely where you are.`],
    ],
    faq:[
      ['What does "chains required" mean?',`It means you must install tire chains or an approved traction device before continuing past the checkpoint. It's enforced, and vehicles without chains are turned back.`],
      ['What are R1, R2, and R3 chain controls?',`In California's system: R1 = chains or snow tires required; R2 = chains required except for 4WD/AWD with snow tires on all four wheels; R3 = chains required on all vehicles with no exceptions. Other states use similar escalating levels.`],
      ['Do all-wheel-drive cars need chains?',`Often not at the lower levels (like R1/R2) if they have snow tires on all four wheels — but at the highest level (R3), chains are required on every vehicle. Always follow the posted restriction, which can change with conditions.`],
      ['How do I know if chains are required on a pass?',`Check the posted signs at the pass, the state DOT's pass report, and the live cameras before you go. See current <a href="../passes/">mountain pass conditions</a> for the pass on your route.`],
    ],
    related:`<a href="../passes/">Mountain pass conditions</a> · <a href="../cameras/">Live highway cameras</a> · <a href="../corridors/i-80/">I-80 (Donner Pass)</a>`,
  },
  {
    slug:'three-digit-interstate-numbers', eyebrow:'Highway basics',
    title:"What 3-Digit Interstate Numbers Mean (Loops vs Spurs)",
    h1:"What do 3-digit interstate numbers mean?",
    lede:`A three-digit interstate like I-405 or I-295 isn't a separate highway — it's a short auxiliary route tied to a two-digit parent. The first digit tells you whether it loops back or dead-ends.`,
    sections:[
      ['The last two digits name the parent',`Every three-digit interstate borrows its last two digits from a two-digit <strong>parent</strong> interstate. I-405, I-205, and I-505 are all auxiliary routes off I-5; I-495 and I-295 branch from I-95. The three-digit number just marks a spur or loop of that parent, almost always in or around a city. <a href="../how-interstates-are-numbered/">More on how interstates are numbered →</a>`],
      ['Even first digit = a loop or beltway',`By convention, an <strong>even</strong> first digit means the route is a <strong>loop</strong> (or beltway): it leaves the parent interstate and rejoins it at the other end, usually circling a metro area. I-495 around Washington, DC and I-405 around Seattle and Los Angeles are classic loops — get on, and it will bring you back to the parent.`],
      ['Odd first digit = a spur',`An <strong>odd</strong> first digit means a <strong>spur</strong>: it connects to the parent at only one end and dead-ends into a destination — a downtown, an airport, a port. I-395 and I-195 are spurs. They take you somewhere and stop, rather than looping back.`],
      ['A strong hint, not an iron rule',`The loop/spur pattern holds for most three-digit interstates, but it isn't enforced everywhere — a few routes break it. And because only the last two digits have to match the parent, the <strong>same three-digit number can be reused</strong> in different states, so there is more than one I-495. Use the first digit as a strong hint, not a guarantee. However you're routed, the MileCheck app reads your exact mile marker on the interstate in real time.`],
    ],
    faq:[
      ['What do the three digits on an interstate mean?',`The last two digits name the two-digit parent interstate; the first digit tells you the type. An even first digit is a loop or beltway that rejoins the parent, and an odd first digit is a spur that connects at one end and dead-ends.`],
      ['Is I-405 a loop or a spur?',`I-405 is a loop. Its even first digit (4) marks it as a bypass that leaves I-5 and rejoins it, routing around the city.`],
      ['Why is there more than one I-495?',`Only the last two digits of a three-digit interstate must match its parent, so the same number can be reused for different auxiliary routes in different states. Several I-495s exist across the country.`],
      ['What is the parent of a 3-digit interstate?',`It's the two-digit interstate formed by the last two digits. I-280's parent is I-80; I-405's parent is I-5.`],
    ],
    related:`<a href="../how-interstates-are-numbered/">How interstates are numbered</a> · <a href="../us-highways-vs-interstates/">US highways vs interstates</a> · <a href="../corridors/">Interstate corridors</a>`,
  },
  {
    slug:'road-street-avenue-difference', eyebrow:'Road basics',
    title:"Road vs Street vs Avenue: What Road Names Mean",
    h1:"Road, street, avenue, drive: what the suffixes mean",
    lede:`Street, avenue, boulevard, lane, court — the word at the end of a road name usually follows a loose convention about what kind of road it is. They're traditions, not strict laws, but the patterns are real.`,
    sections:[
      ['Street vs avenue: the grid',`Traditionally, a <strong>street</strong> and an <strong>avenue</strong> run perpendicular to each other in a city grid — in many cities the streets run one direction and the avenues cross them. Both are public roads with buildings facing them; the pairing is about orientation, not size.`],
      ['Boulevard, drive, lane, way',`A <strong>boulevard</strong> is a wide, multi-lane road, often with a landscaped median. A <strong>drive</strong> tends to be a longer road that winds to follow the natural terrain — a hillside or a shoreline. A <strong>lane</strong> is narrow, historically rural. A <strong>way</strong> is a small side road branching off a larger one.`],
      ['Court, place, terrace: the dead ends',`A <strong>court</strong> (or <strong>cul-de-sac</strong>) ends in a loop with no through traffic. A <strong>place</strong> is usually a short road or dead end with no outlet. A <strong>terrace</strong> follows the top of a slope. These names hint that you won't pass through to somewhere else.`],
      ['Conventions, not rules',`Here's the honest part: none of this is legally binding. Developers and city planners follow the conventions loosely, and plenty of roads break them — you'll find a "Street" that curves and an "Avenue" with no grid at all. The suffix is a helpful hint about a road's character, not a guarantee. Out on the highway the naming is far stricter — and MileCheck reads your exact mile marker on any numbered route in real time. <a href="../how-interstates-are-numbered/">See how highways are numbered →</a>`],
    ],
    faq:[
      ["What's the difference between a street and an avenue?",`By tradition, streets and avenues run perpendicular to each other in a city grid — often streets one direction and avenues crossing them. Both are public roads lined with buildings, so the difference is orientation, not size. It's a convention, not a law.`],
      ['What is the difference between a road, a drive, and a lane?',`"Road" is the generic term for any route between two places. A "drive" usually winds to follow the terrain. A "lane" is a narrow, historically rural road. These are loose naming conventions rather than strict rules.`],
      ['Does a street always run east-west and an avenue north-south?',`Only where a city says so. Sequim, Washington, requires north-south roads to be avenues and east-west roads to be streets. Washington, D.C. uses avenues for diagonal roads named after states. Many cities have no direction rule at all, so check the local map instead of guessing from the suffix.`],
      ['Does a court mean a dead end?',`Usually yes. A court or cul-de-sac ends in a loop or closed end with no through traffic. "Place" and "terrace" often signal a dead end or no-outlet road as well.`],
      ['Are road name suffixes official rules?',`No. Street, avenue, boulevard and the rest follow common conventions that planners apply loosely. Many roads don't match the traditional meaning, so treat the suffix as a hint, not a guarantee.`],
    ],
    related:`<a href="../how-interstates-are-numbered/">How interstates are numbered</a> · <a href="../highway-sign-colors/">Highway sign colors</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'runaway-truck-ramps', eyebrow:'Highway basics',
    title:"What Are Runaway Truck Ramps? (How They Work)",
    h1:"What are runaway truck ramps?",
    lede:`On steep mountain downgrades you'll see signs for a "runaway truck ramp" — an emergency escape lane built to stop a truck that has lost its brakes. Here's how they work and why they're there.`,
    sections:[
      ['Why they exist',`A fully loaded truck descending a long, steep grade can overheat and lose its brakes — a failure called brake fade. A runaway truck ramp (or escape ramp) is a dedicated lane, usually branching uphill off the right shoulder, that gives a brakeless truck a safe place to stop instead of hurtling into traffic at the bottom of the grade.`],
      ['How they stop a truck',`Most ramps use an <strong>arrester bed</strong> — a long pit of loose gravel or sand, often on an uphill slope. The deep, loose material grabs the wheels and drags the truck to a halt through rolling resistance, while the incline lets gravity help. Some ramps use a steep uphill grade alone, or a pile of sand as the arrestor.`],
      ["Where you'll find them",`They appear on notorious long descents — mountain passes and grades where the road drops steadily for miles. Signs warn well in advance ("Runaway truck ramp, 1 mile"), so a driver already in trouble knows one is coming and where it is.`],
      ['What it means for every driver',`Even if you never use one, the presence of runaway ramps is a signal: you're on a serious grade. Gear down, keep your speed in check, and give trucks room — a heavy vehicle can't stop the way you can. MileCheck shows your exact mile marker as you descend, so if you ever have to report a problem or a stopped vehicle, you know precisely where you are. <a href="../passes/">See current mountain pass conditions →</a>`],
    ],
    faq:[
      ['What is a runaway truck ramp?',`It's an emergency escape lane on a steep downgrade, built to stop a truck that has lost its brakes. It usually branches off the right side and uses a bed of loose gravel or sand, often uphill, to bring the vehicle safely to a stop.`],
      ['How does a runaway truck ramp stop a truck?',`Most use an arrester bed of deep, loose gravel or sand on an uphill slope. The loose material and the incline together drag the truck to a halt through rolling resistance and gravity.`],
      ['Why do trucks lose their brakes on downgrades?',`Long, steep descents force the brakes to work continuously until they overheat and fade. Truckers gear down to use engine braking, but an escape ramp is the backup if the brakes fail anyway.`],
      ['Can a car use a runaway truck ramp?',`No. They're built and reserved for trucks and heavy vehicles in a genuine brake emergency. A car should never pull onto one to park or turn around — the loose surface can trap a light vehicle, and a real runaway truck may need it.`],
    ],
    related:`<a href="../chains-required-explained/">What "chains required" means</a> · <a href="../passes/">Mountain pass conditions</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'left-exit-vs-right-exit', eyebrow:'Highway basics',
    title:"Left Exit vs Right Exit: What the Exit Tab Tells You",
    h1:"Left exit vs right exit: what the exit tab tells you",
    lede:`That little "EXIT" tab on top of a green highway sign does more than number the exit — which side it sits on tells you whether you'll leave from the left lane or the right. Here's how to read it.`,
    sections:[
      ['The exit tab',`The small tab mounted on top of a big green guide sign carries the exit number. It's called the <strong>exit tab</strong>, and where it sits on the sign is a deliberate signal set by the federal sign manual (the MUTCD) — not just decoration.`],
      ['Right side = right exit',`By default the exit tab sits on the <strong>right</strong> of the sign, and the great majority of exits leave from the right lane. If the tab is on the right or centered, plan to be in the right-hand lanes to take the ramp.`],
      ['Left side = left exit',`When the tab is placed on the <strong>left</strong> of the sign — often with the words "LEFT EXIT" — the ramp leaves from the <strong>left</strong> lane instead. Left exits are less common and easy to miss, which is exactly why the tab moves to the left to warn you to get over early.`],
      ['The number is usually your mile marker',`The number on the tab is usually the exit's mile marker, so it also tells you how far along the highway you are. For your continuous position between exits, watch the small green mile markers — or let MileCheck read your exact mile marker in real time as you drive. <a href="../mile-markers-vs-exit-numbers/">Mile markers vs exit numbers →</a>`],
    ],
    faq:[
      ['What does the exit tab on a highway sign mean?',`It shows the exit number, and its position signals the exit side. A tab on the right (the default) means a right-lane exit; a tab on the left means the ramp leaves from the left lane.`],
      ['How do I know if an exit is on the left?',`Look at the exit tab on the sign. If it's placed on the left side, often labeled "LEFT EXIT," the ramp leaves from the left lane. A right or centered tab means a normal right-side exit.`],
      ['Why are some highway exits on the left?',`Left exits usually come from the road's design — older interchanges, express/local lane splits, or geography. Because drivers expect right exits, signs move the exit tab to the left to warn them in advance.`],
      ['Is the exit number the same as the mile marker?',`On most US interstates, yes — exit numbers are mile-based, so the number on the tab is about the same as the nearest mile marker. Some older highways use sequential numbering that doesn't match mileage.`],
    ],
    related:`<a href="../mile-markers-vs-exit-numbers/">Mile markers vs exit numbers</a> · <a href="../highway-sign-colors/">Highway sign colors</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'what-is-511', eyebrow:'Road conditions',
    title:"What is 511 and how do you check road conditions?",
    h1:"What is 511?",
    lede:`511 is the phone number the FCC set aside in 2000 for traveler information. States run their own 511 phone lines, websites or apps.`,
    sections:[
      ["Is MileCheck the same as 511?",`MileCheck is a private company, not a government agency or a 511 service. There is no single national 511 feed. MileCheck reads live state DOT feeds from all 50 states (some publish work zones only) plus British Columbia, Alberta and Manitoba. It shows closures, crashes, roadwork and cameras by route and mile marker.`],
      ["Find your state's 511 site",`State road information services go by different names, including 511NY, FL511, TripCheck in Oregon and KanDrive in Kansas. Not every state has a full 511 service.</p>
<style>.t511{width:100%;border-collapse:collapse;font-size:15px;margin:8px 0 22px}.t511 th,.t511 td{text-align:left;padding:0 8px 0 0;border-bottom:1px solid #E5E5E5;vertical-align:middle}.t511 thead th{padding:10px 8px 10px 0}.t511 a{display:inline-block;padding:11px 0;min-height:44px;box-sizing:border-box;margin-right:12px}</style>
<table class="t511"><thead><tr><th scope="col">State or province</th><th scope="col">Its own road site</th><th scope="col">On MileCheck</th></tr></thead><tbody>
<tr><th scope="row">Alabama</th><td><a href="https://algotraffic.com" target="_blank" rel="noopener">ALGO Traffic</a></td><td><a href="/road-conditions/alabama/" aria-label="Alabama road conditions">Conditions</a> <a href="/cameras/alabama/" aria-label="Alabama cameras">Cameras</a></td></tr>
<tr><th scope="row">Alaska</th><td><a href="https://511.alaska.gov" target="_blank" rel="noopener">AK 511</a></td><td><a href="/road-conditions/alaska/" aria-label="Alaska road conditions">Conditions</a> <a href="/cameras/alaska/" aria-label="Alaska cameras">Cameras</a></td></tr>
<tr><th scope="row">Arizona</th><td><a href="https://az511.gov" target="_blank" rel="noopener">AZ511</a></td><td><a href="/road-conditions/arizona/" aria-label="Arizona road conditions">Conditions</a> <a href="/cameras/arizona/" aria-label="Arizona cameras">Cameras</a></td></tr>
<tr><th scope="row">Arkansas</th><td><a href="https://www.idrivearkansas.com" target="_blank" rel="noopener">IDrive Arkansas</a></td><td><a href="/road-conditions/arkansas/" aria-label="Arkansas road conditions">Conditions</a> <a href="/cameras/arkansas/" aria-label="Arkansas cameras">Cameras</a></td></tr>
<tr><th scope="row">California</th><td><a href="https://quickmap.dot.ca.gov/" target="_blank" rel="noopener">Caltrans QuickMap</a></td><td><a href="/road-conditions/california/" aria-label="California road conditions">Conditions</a> <a href="/cameras/california/" aria-label="California cameras">Cameras</a></td></tr>
<tr><th scope="row">Colorado</th><td><a href="https://www.cotrip.org" target="_blank" rel="noopener">COtrip</a></td><td><a href="/road-conditions/colorado/" aria-label="Colorado road conditions">Conditions</a></td></tr>
<tr><th scope="row">Connecticut</th><td><a href="https://portal.ct.gov/dot" target="_blank" rel="noopener">CTroads</a></td><td><a href="/road-conditions/connecticut/" aria-label="Connecticut road conditions">Conditions</a> <a href="/cameras/connecticut/" aria-label="Connecticut cameras">Cameras</a></td></tr>
<tr><th scope="row">Delaware</th><td><a href="https://deldot.gov/traffic" target="_blank" rel="noopener">DelDOT</a></td><td><a href="/road-conditions/delaware/" aria-label="Delaware road conditions">Conditions</a> <a href="/cameras/delaware/" aria-label="Delaware cameras">Cameras</a></td></tr>
<tr><th scope="row">Florida</th><td><a href="https://fl511.com" target="_blank" rel="noopener">FL511</a></td><td><a href="/road-conditions/florida/" aria-label="Florida road conditions">Conditions</a> <a href="/cameras/florida/" aria-label="Florida cameras">Cameras</a></td></tr>
<tr><th scope="row">Georgia</th><td><a href="https://511ga.org" target="_blank" rel="noopener">511GA</a></td><td><a href="/road-conditions/georgia/" aria-label="Georgia road conditions">Conditions</a> <a href="/cameras/georgia/" aria-label="Georgia cameras">Cameras</a></td></tr>
<tr><th scope="row">Hawaii</th><td><a href="https://hidot.hawaii.gov/" target="_blank" rel="noopener">Hawaii DOT</a></td><td><a href="/road-conditions/hawaii/" aria-label="Hawaii road conditions">Conditions</a></td></tr>
<tr><th scope="row">Idaho</th><td><a href="https://511.idaho.gov" target="_blank" rel="noopener">511 Idaho</a></td><td><a href="/road-conditions/idaho/" aria-label="Idaho road conditions">Conditions</a> <a href="/cameras/idaho/" aria-label="Idaho cameras">Cameras</a></td></tr>
<tr><th scope="row">Illinois</th><td><a href="https://www.gettingaroundillinois.com/" target="_blank" rel="noopener">Getting Around Illinois</a></td><td><a href="/road-conditions/illinois/" aria-label="Illinois road conditions">Conditions</a> <a href="/cameras/illinois/" aria-label="Illinois cameras">Cameras</a></td></tr>
<tr><th scope="row">Indiana</th><td><a href="https://indot.carsprogram.org/" target="_blank" rel="noopener">INDOT TrafficWise</a></td><td><a href="/road-conditions/indiana/" aria-label="Indiana road conditions">Conditions</a> <a href="/cameras/indiana/" aria-label="Indiana cameras">Cameras</a></td></tr>
<tr><th scope="row">Iowa</th><td><a href="https://511ia.org/" target="_blank" rel="noopener">511 Iowa</a></td><td><a href="/road-conditions/iowa/" aria-label="Iowa road conditions">Conditions</a> <a href="/cameras/iowa/" aria-label="Iowa cameras">Cameras</a></td></tr>
<tr><th scope="row">Kansas</th><td><a href="https://www.kandrive.gov/" target="_blank" rel="noopener">KanDrive</a></td><td><a href="/road-conditions/kansas/" aria-label="Kansas road conditions">Conditions</a> <a href="/cameras/kansas/" aria-label="Kansas cameras">Cameras</a></td></tr>
<tr><th scope="row">Kentucky</th><td><a href="https://goky.ky.gov/" target="_blank" rel="noopener">GoKY</a></td><td><a href="/road-conditions/kentucky/" aria-label="Kentucky road conditions">Conditions</a> <a href="/cameras/kentucky/" aria-label="Kentucky cameras">Cameras</a></td></tr>
<tr><th scope="row">Louisiana</th><td><a href="https://www.511la.org/" target="_blank" rel="noopener">511LA</a></td><td><a href="/road-conditions/louisiana/" aria-label="Louisiana road conditions">Conditions</a> <a href="/cameras/louisiana/" aria-label="Louisiana cameras">Cameras</a></td></tr>
<tr><th scope="row">Maine</th><td><a href="https://newengland511.org/" target="_blank" rel="noopener">New England 511</a></td><td><a href="/road-conditions/maine/" aria-label="Maine road conditions">Conditions</a> <a href="/cameras/maine/" aria-label="Maine cameras">Cameras</a></td></tr>
<tr><th scope="row">Maryland</th><td><a href="https://chart.maryland.gov/" target="_blank" rel="noopener">CHART</a></td><td><a href="/road-conditions/maryland/" aria-label="Maryland road conditions">Conditions</a> <a href="/cameras/maryland/" aria-label="Maryland cameras">Cameras</a></td></tr>
<tr><th scope="row">Massachusetts</th><td><a href="https://www.mass511.com" target="_blank" rel="noopener">Mass511</a></td><td><a href="/road-conditions/massachusetts/" aria-label="Massachusetts road conditions">Conditions</a> <a href="/cameras/massachusetts/" aria-label="Massachusetts cameras">Cameras</a></td></tr>
<tr><th scope="row">Michigan</th><td><a href="https://mdotjboss.state.mi.us/MiDrive" target="_blank" rel="noopener">Mi Drive</a></td><td><a href="/road-conditions/michigan/" aria-label="Michigan road conditions">Conditions</a> <a href="/cameras/michigan/" aria-label="Michigan cameras">Cameras</a></td></tr>
<tr><th scope="row">Minnesota</th><td><a href="https://511mn.org/" target="_blank" rel="noopener">511MN</a></td><td><a href="/road-conditions/minnesota/" aria-label="Minnesota road conditions">Conditions</a> <a href="/cameras/minnesota/" aria-label="Minnesota cameras">Cameras</a></td></tr>
<tr><th scope="row">Mississippi</th><td><a href="https://www.mdottraffic.com/" target="_blank" rel="noopener">MDOTtraffic</a></td><td><a href="/road-conditions/mississippi/" aria-label="Mississippi road conditions">Conditions</a></td></tr>
<tr><th scope="row">Missouri</th><td><a href="https://traveler.modot.org/" target="_blank" rel="noopener">MoDOT Traveler</a></td><td><a href="/road-conditions/missouri/" aria-label="Missouri road conditions">Conditions</a> <a href="/cameras/missouri/" aria-label="Missouri cameras">Cameras</a></td></tr>
<tr><th scope="row">Montana</th><td><a href="https://www.511mt.net" target="_blank" rel="noopener">MDT 511</a></td><td><a href="/road-conditions/montana/" aria-label="Montana road conditions">Conditions</a> <a href="/cameras/montana/" aria-label="Montana cameras">Cameras</a></td></tr>
<tr><th scope="row">Nebraska</th><td><a href="https://www.511.nebraska.gov/" target="_blank" rel="noopener">Nebraska 511</a></td><td><a href="/road-conditions/nebraska/" aria-label="Nebraska road conditions">Conditions</a> <a href="/cameras/nebraska/" aria-label="Nebraska cameras">Cameras</a></td></tr>
<tr><th scope="row">Nevada</th><td><a href="https://www.nvroads.com" target="_blank" rel="noopener">NVRoads</a></td><td><a href="/road-conditions/nevada/" aria-label="Nevada road conditions">Conditions</a> <a href="/cameras/nevada/" aria-label="Nevada cameras">Cameras</a></td></tr>
<tr><th scope="row">New Hampshire</th><td><a href="https://newengland511.org/" target="_blank" rel="noopener">New England 511</a></td><td><a href="/road-conditions/new-hampshire/" aria-label="New Hampshire road conditions">Conditions</a> <a href="/cameras/new-hampshire/" aria-label="New Hampshire cameras">Cameras</a></td></tr>
<tr><th scope="row">New Jersey</th><td><a href="https://www.511nj.org/" target="_blank" rel="noopener">511NJ</a></td><td><a href="/road-conditions/new-jersey/" aria-label="New Jersey road conditions">Conditions</a></td></tr>
<tr><th scope="row">New Mexico</th><td><a href="https://nmroads.com/" target="_blank" rel="noopener">NMRoads</a></td><td><a href="/road-conditions/new-mexico/" aria-label="New Mexico road conditions">Conditions</a> <a href="/cameras/new-mexico/" aria-label="New Mexico cameras">Cameras</a></td></tr>
<tr><th scope="row">New York</th><td><a href="https://511ny.org" target="_blank" rel="noopener">511NY</a></td><td><a href="/road-conditions/new-york/" aria-label="New York road conditions">Conditions</a> <a href="/cameras/new-york/" aria-label="New York cameras">Cameras</a></td></tr>
<tr><th scope="row">North Carolina</th><td><a href="https://www.ncdot.gov/travel-maps/traffic-travel/Pages/default.aspx" target="_blank" rel="noopener">DriveNC</a></td><td><a href="/road-conditions/north-carolina/" aria-label="North Carolina road conditions">Conditions</a> <a href="/cameras/north-carolina/" aria-label="North Carolina cameras">Cameras</a></td></tr>
<tr><th scope="row">North Dakota</th><td><a href="https://travel.dot.nd.gov/" target="_blank" rel="noopener">NDRoads</a></td><td><a href="/road-conditions/north-dakota/" aria-label="North Dakota road conditions">Conditions</a></td></tr>
<tr><th scope="row">Ohio</th><td><a href="https://www.ohgo.com/" target="_blank" rel="noopener">OHGO</a></td><td><a href="/road-conditions/ohio/" aria-label="Ohio road conditions">Conditions</a> <a href="/cameras/ohio/" aria-label="Ohio cameras">Cameras</a></td></tr>
<tr><th scope="row">Oklahoma</th><td><a href="https://www.oktraffic.org/" target="_blank" rel="noopener">OK Traffic</a></td><td><a href="/road-conditions/oklahoma/" aria-label="Oklahoma road conditions">Conditions</a></td></tr>
<tr><th scope="row">Oregon</th><td><a href="https://tripcheck.com" target="_blank" rel="noopener">TripCheck</a></td><td><a href="/road-conditions/oregon/" aria-label="Oregon road conditions">Conditions</a> <a href="/cameras/oregon/" aria-label="Oregon cameras">Cameras</a></td></tr>
<tr><th scope="row">Pennsylvania</th><td><a href="https://www.511pa.com" target="_blank" rel="noopener">511PA</a></td><td><a href="/road-conditions/pennsylvania/" aria-label="Pennsylvania road conditions">Conditions</a> <a href="/cameras/pennsylvania/" aria-label="Pennsylvania cameras">Cameras</a></td></tr>
<tr><th scope="row">Rhode Island</th><td><a href="https://www.dot.ri.gov/" target="_blank" rel="noopener">RIDOT</a></td><td><a href="/road-conditions/rhode-island/" aria-label="Rhode Island road conditions">Conditions</a></td></tr>
<tr><th scope="row">South Carolina</th><td><a href="https://www.511sc.org/" target="_blank" rel="noopener">511SC</a></td><td><a href="/road-conditions/south-carolina/" aria-label="South Carolina road conditions">Conditions</a> <a href="/cameras/south-carolina/" aria-label="South Carolina cameras">Cameras</a></td></tr>
<tr><th scope="row">South Dakota</th><td><a href="https://www.sd511.org/" target="_blank" rel="noopener">SD511</a></td><td><a href="/road-conditions/south-dakota/" aria-label="South Dakota road conditions">Conditions</a> <a href="/cameras/south-dakota/" aria-label="South Dakota cameras">Cameras</a></td></tr>
<tr><th scope="row">Tennessee</th><td><a href="https://smartway.tn.gov/traffic" target="_blank" rel="noopener">SmartWay</a></td><td><a href="/road-conditions/tennessee/" aria-label="Tennessee road conditions">Conditions</a> <a href="/cameras/tennessee/" aria-label="Tennessee cameras">Cameras</a></td></tr>
<tr><th scope="row">Texas</th><td><a href="https://drivetexas.org/" target="_blank" rel="noopener">DriveTexas</a></td><td><a href="/road-conditions/texas/" aria-label="Texas road conditions">Conditions</a> <a href="/cameras/texas/" aria-label="Texas cameras">Cameras</a></td></tr>
<tr><th scope="row">Utah</th><td><a href="https://udottraffic.utah.gov" target="_blank" rel="noopener">UDOT Traffic</a></td><td><a href="/road-conditions/utah/" aria-label="Utah road conditions">Conditions</a> <a href="/cameras/utah/" aria-label="Utah cameras">Cameras</a></td></tr>
<tr><th scope="row">Vermont</th><td><a href="https://newengland511.org/" target="_blank" rel="noopener">New England 511</a></td><td><a href="/road-conditions/vermont/" aria-label="Vermont road conditions">Conditions</a> <a href="/cameras/vermont/" aria-label="Vermont cameras">Cameras</a></td></tr>
<tr><th scope="row">Virginia</th><td><a href="https://511.vdot.virginia.gov/" target="_blank" rel="noopener">511 Virginia</a></td><td><a href="/road-conditions/virginia/" aria-label="Virginia road conditions">Conditions</a> <a href="/cameras/virginia/" aria-label="Virginia cameras">Cameras</a></td></tr>
<tr><th scope="row">Washington</th><td><a href="https://wsdot.wa.gov/travel/real-time/map" target="_blank" rel="noopener">WSDOT</a></td><td><a href="/road-conditions/washington/" aria-label="Washington road conditions">Conditions</a> <a href="/cameras/washington/" aria-label="Washington cameras">Cameras</a></td></tr>
<tr><th scope="row">West Virginia</th><td><a href="https://wv511.org/" target="_blank" rel="noopener">WV511</a></td><td><a href="/road-conditions/west-virginia/" aria-label="West Virginia road conditions">Conditions</a> <a href="/cameras/west-virginia/" aria-label="West Virginia cameras">Cameras</a></td></tr>
<tr><th scope="row">Wisconsin</th><td><a href="https://511wi.gov/" target="_blank" rel="noopener">511WI</a></td><td><a href="/road-conditions/wisconsin/" aria-label="Wisconsin road conditions">Conditions</a> <a href="/cameras/wisconsin/" aria-label="Wisconsin cameras">Cameras</a></td></tr>
<tr><th scope="row">Wyoming</th><td><a href="https://wyoroad.info" target="_blank" rel="noopener">WYDOT</a></td><td><a href="/road-conditions/wyoming/" aria-label="Wyoming road conditions">Conditions</a></td></tr>
<tr><th scope="row">Alberta</th><td><a href="https://511.alberta.ca" target="_blank" rel="noopener">511 Alberta</a></td><td><a href="/road-conditions/alberta/" aria-label="Alberta road conditions">Conditions</a> <a href="/cameras/alberta/" aria-label="Alberta cameras">Cameras</a></td></tr>
<tr><th scope="row">Manitoba</th><td><a href="https://www.manitoba511.ca" target="_blank" rel="noopener">Manitoba 511</a></td><td><a href="/road-conditions/manitoba/" aria-label="Manitoba road conditions">Conditions</a> <a href="/cameras/manitoba/" aria-label="Manitoba cameras">Cameras</a></td></tr>
<tr><th scope="row">Ontario</th><td><a href="https://511on.ca" target="_blank" rel="noopener">Ontario 511</a></td><td><a href="/cameras/ontario/" aria-label="Ontario cameras">Cameras</a></td></tr>
</tbody></table>
<p>Each state decides what it publishes. <a href="/road-conditions/">See road conditions for all 50 states</a>.`],
      ["When should I use 511 and when should I use MileCheck?",`Use your state's own road site for information directly from the state. Use MileCheck to check road conditions by route and mile marker across states. MileCheck state pages check the feed about every five minutes, though some states publish work zones only. If the information differs, trust the state's own site.`],
      ['What 511 is',`511 is a national, three-digit phone and web service for <strong>traveler information</strong>. The Federal Communications Commission set it aside in 2000 so every state could offer road conditions, crash and construction alerts, weather, and closures through one easy-to-remember number. Most states run their own 511 phone line, website, and app.`],
      ['What you can get from it',`A typical 511 service reports <strong>current road conditions</strong> (dry, wet, snow, ice), <strong>closures and construction</strong>, <strong>crashes and incidents</strong>, <strong>mountain-pass and chain requirements</strong>, and often <strong>live traffic cameras</strong>. Coverage focuses on interstates and major state highways — the roads a DOT actively monitors.`],
      ["The catch: it's split across 50+ systems",`Here's the friction: <strong>every state runs its own 511</strong>, with its own phone tree, website, app, and data format. Cross a state line and you're on a different system. Plan a trip through three states and that's three 511 sites to check — there's no single national feed a driver can just glance at.`],
      ['MileCheck brings it into one place',`MileCheck pulls normalized state DOT feeds from all 50 states (some publish work zones only), British Columbia, Alberta and Manitoba into one app — closures, crashes, construction, weather, chain controls, and cameras — on a single map, tied to your exact mile marker as you drive. It's the 511 idea without the 50 different websites. <a href="../cameras/">Browse live highway cameras →</a>`],
    ],
    faq:[
      ['What is 511 used for?',`511 is a free US traveler-information service. It reports road conditions, closures, construction, crashes, weather, mountain-pass status, and often live cameras for a state's highways, by phone or online.`],
      ['Is 511 free to call?',`Yes. 511 is the FCC's national traveler-information number and is free to call in participating states. Standard mobile minutes may apply, but there's no service charge.`],
      ['Does every state have 511?',`Most do, but each state runs its own 511 phone line, website, and app with its own coverage and format. A few states don't operate a full 511 service, and there is no single national system.`],
      ['Is there an app that combines 511 from every state?',`State 511 services are separate. MileCheck combines normalized state DOT feeds and cameras from all 50 states (some publish work zones only) (plus British Columbia, Alberta and Manitoba) into one app, tied to your live mile marker.`],
      ["How do I check 511 road conditions online?",`Find your state in the table above and open its road site. You can also check road conditions by route and mile marker on MileCheck.`],
      ["Should I call 511 or 911?",`Call 511 for traveler information where the service is available. For an emergency, call 911.`],
    ],
    related:`<a href="../cameras/">Live highway cameras</a> · <a href="../chains-required-explained/">What "chains required" means</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'check-road-conditions-before-a-trip', eyebrow:'Road trips',
    title:"How to Check Road Conditions Before a Road Trip",
    h1:"How to check road conditions before a road trip",
    lede:`Before a long drive — especially over mountain passes or in winter — a few minutes checking conditions can save you from a closure, a chain requirement, or a white-knuckle surprise. Here's a simple pre-trip routine.`,
    sections:[
      ['Start with the DOT or 511 for each state',`Your first stop is the state transportation department (DOT) or its 511 service for <strong>every state your route crosses</strong>. They post closures, construction, crashes, and mountain-pass and chain status for the highways you'll actually be on. <a href="../what-is-511/">More on 511 →</a>`],
      ['Look at live traffic cameras',`A road report tells you the status; a <strong>camera</strong> shows you the reality — how much snow is actually on the pass, whether traffic is crawling. Check cameras at the choke points on your route, especially summits and known bottlenecks. <a href="../cameras/">Browse live highway cameras →</a>`],
      ['Check the weather along the route, not just the ends',`Weather at your start and destination can be fine while the pass in the middle is in a storm. Look at the forecast for the <strong>high points and passes</strong> on your route, and watch for wind, ice, and snow level — the details that decide whether a mountain highway stays open.`],
      ["Know your position once you're rolling",`Conditions change mid-drive. Once you're on the road, MileCheck shows your exact mile marker in real time plus live state DOT feeds and the nearest camera on your route — so a closure or chain control ahead isn't a surprise, and if you need help you know precisely where you are. Works offline, on CarPlay and Android Auto.`],
    ],
    faq:[
      ['How do I check road conditions for a road trip?',`Check the state DOT or 511 service for every state on your route for closures and pass status, look at live traffic cameras at the summits and bottlenecks, and review the weather forecast for the high points along the way — not just your start and end.`],
      ['How do I know if a mountain pass is open?',`Check the state DOT's pass report and live cameras for that pass. They post current conditions, chain requirements, and any closures, which can change within an hour during a storm.`],
      ["What's the best way to check road conditions while driving?",`Use a hands-free app. MileCheck shows your live mile marker, state DOT feeds, and the nearest camera on your route on CarPlay or Android Auto, so you get closures and chain controls ahead without stopping.`],
      ['Should I check road conditions in summer too?',`Yes. Summer brings construction, wildfires and smoke, crashes, and heat-related closures. Roadwork and conditions affect drives year-round, not just in winter.`],
    ],
    related:`<a href="../what-is-511/">What is 511?</a> · <a href="../cameras/">Live highway cameras</a> · <a href="../passes/">Mountain pass conditions</a>`,
  },
  {
    slug:'what-is-black-ice', eyebrow:'Winter driving',
    title:"What Is Black Ice — and How to Drive on It",
    h1:"What is black ice, and how do you drive on it?",
    lede:`Black ice is a thin, nearly invisible layer of ice that looks like harmless wet pavement — which is exactly what makes it so dangerous. Here's how to spot it and what to do if you hit it.`,
    sections:[
      ["Why it's called black ice",`Black ice is a thin, transparent sheet of ice. It isn't actually black — it's clear, so you see the dark pavement right through it and it just looks <strong>wet</strong>. That camouflage is the danger: drivers don't slow down for what looks like a damp patch.`],
      ['Where and when it forms',`It forms when a thin layer of water freezes — after rain or melting snow refreezes, and in the <strong>early morning and overnight</strong> as temperatures drop. Watch for it on <strong>bridges and overpasses</strong> (they lose heat from above and below, so they freeze first), in <strong>shaded spots</strong>, and near the bottom of hills where water collects.`],
      ['How to spot it',`When it's cold enough to freeze, look for pavement that appears <strong>wet or glossy</strong>, especially on bridges and shaded stretches. If the road still looks wet but spray has stopped coming off other cars' tires, that "water" may be ice. Any time it's near or below freezing, treat suspiciously shiny pavement as ice.`],
      ['What to do if you hit it',`Don't panic and don't slam the brakes — hard braking can throw you into a skid. <strong>Ease off the gas, keep the wheel straight, and let the car slow on its own.</strong> If you start to slide, steer gently in the direction you want the front of the car to go. The best defense is prevention: slow down, leave extra following distance, and be especially careful on bridges. MileCheck's live state DOT feeds flag icy conditions ahead, and your exact mile marker means that if you do end up stopped, you can report precisely where you are.`],
    ],
    faq:[
      ['What is black ice?',`Black ice is a thin, transparent layer of ice on the road. It's clear rather than black, so the dark pavement shows through and it looks like ordinary wet road — which makes it hard to see and easy to hit at speed.`],
      ['Where does black ice form most often?',`On bridges and overpasses (they freeze first because they lose heat from above and below), in shaded areas, and low spots where water pools. It's most common overnight and in the early morning when temperatures drop.`],
      ['What should you do if you hit black ice?',`Stay calm, ease off the accelerator, and keep the steering wheel straight — don't brake hard. Let the vehicle slow on its own, and if it slides, steer gently in the direction you want to go.`],
      ['How can you tell if the road has black ice?',`When it's near or below freezing, watch for pavement that looks wet or glossy, especially on bridges and in shade. If the road looks wet but no spray is coming off other tires, it may be ice.`],
    ],
    related:`<a href="../chains-required-explained/">What "chains required" means</a> · <a href="../passes/">Mountain pass conditions</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'steep-grade-signs-explained', eyebrow:'Highway basics',
    title:"What Steep Grade Signs Mean (6% Grade Ahead)",
    h1:"What steep grade signs mean",
    lede:`A yellow sign warning of a "6% GRADE" and "TRUCKS USE LOWER GEAR" tells you the road ahead drops steeply for a distance. Here's what the percentage means and how to descend safely. To see where the long grades are, open the <a href="../grades/"><strong>steep grades map</strong></a>. It shows 410 long climbs on interstates and US routes by mile marker.`,
    sections:[
      ['What the percentage means',`The number is the road's <strong>grade</strong> — how many feet it rises or falls per 100 feet of distance. A <strong>6% grade</strong> means the road drops 6 feet for every 100 feet you travel. It sounds small, but over several miles it adds up to a long, demanding descent, which is why anything around 5–7% earns a warning sign.`],
      ['Why the signs warn trucks',`A heavy truck descending a long grade builds speed and heats its brakes. Ride the brakes the whole way down and they can overheat and fade — lose their grip entirely. That's why the signs say <strong>"trucks use lower gear"</strong>: gearing down lets the engine do the braking, so the brakes stay cool and ready.`],
      ['How to descend safely',`Whatever you're driving, <strong>shift to a lower gear before you start down</strong>, not partway through. Let engine braking hold your speed, and use the brakes in firm, brief applications rather than riding them continuously. Keep extra distance from the vehicle ahead — a heavy truck can't slow or stop the way a car can.`],
      ['Runaway ramps are the backup',`On the steepest, longest descents you'll also see signs for a <a href="../runaway-truck-ramps/">runaway truck ramp</a> — an emergency escape lane for a vehicle that has lost its brakes. Their presence is a signal you're on a serious grade. MileCheck shows your exact mile marker as you descend, so if you ever need to report a problem, you know precisely where you are.`],
    ],
    faq:[
      ['What does a 6% grade sign mean?',`It means the road descends (or climbs) 6 feet for every 100 feet of horizontal distance. Over several miles that's a long, steep descent, which is why grades around 5–7% get warning signs.`],
      ['Why do steep grade signs say trucks use lower gear?',`Heavy trucks that ride their brakes down a long grade can overheat them until they fade. Shifting to a lower gear lets the engine slow the truck, keeping the brakes cool and effective.`],
      ['How do you drive down a steep grade safely?',`Shift into a lower gear before you start the descent, let engine braking control your speed, apply the brakes in short firm bursts instead of riding them, and leave extra following distance.`],
      ['What is a runaway truck ramp?',`An emergency escape lane on a steep downgrade, filled with loose gravel or sand, that stops a truck whose brakes have failed. Signs warn of them in advance on the steepest descents.`],
    ],
    related:`<a href="../grades/">Steep grades map</a> · <a href="../runaway-truck-ramps/">Runaway truck ramps</a> · <a href="../chains-required-explained/">What "chains required" means</a> · <a href="../passes/">Mountain pass conditions</a>`,
  },
  {
    slug:'dragging-trailer-chains-wildfire', eyebrow:'Road safety',
    title:"Can Dragging Trailer Chains Start a Wildfire?",
    h1:"Can dragging trailer chains start a wildfire?",
    lede:`Yes — safety chains left hanging too low scrape the pavement and throw sparks, and on a dry, windy day those sparks start roadside fires. It's one of the most common preventable wildfire causes, and it's easy to avoid.`,
    sections:[
      ['How chains start fires',`Trailer <strong>safety chains</strong> connect the trailer to the tow vehicle as a backup if the hitch fails. If they're too long or hooked so they hang low, they drag on the road as you drive — and steel on pavement throws a shower of <strong>sparks.</strong> Along a dry grassy shoulder in summer, one spark is all it takes. Fire agencies count dragging chains among the top preventable causes of roadside wildfires every year.`],
      ['Cross them and keep them short',`The fix is simple: <strong>cross the safety chains</strong> in an X under the trailer tongue and hook them back to the tow vehicle. Crossing them cradles the tongue if the coupler ever comes loose, and — done right — keeps the chains up off the ground. Leave just enough slack to turn corners, and <strong>no more.</strong> If a chain still drags, shorten it (twist a link or take up length on the hook) so it can't reach the pavement.`],
      ["Chains aren't the only spark source",`Anything metal dragging behind a vehicle can do it — a loose strap with a buckle, a dropped exhaust part, or a <strong>blown tire riding on the bare rim.</strong> A hot catalytic converter or exhaust parked over dry grass can ignite it too. On high fire-danger days, walk around your trailer before you leave and glance back now and then to be sure nothing's dragging. <a href="../roadside-wildfire-causes/">More on what starts roadside fires →</a>`],
      ["Know what's burning on your route",`If a fire does start ahead — from any cause — you want to know before you drive into the smoke. MileCheck shows active wildfires and closures on your route in real time, tied to your exact mile marker, so you can reroute or report a new fire with a precise location. <a href="../fire/">See the live wildfire map →</a>`],
    ],
    faq:[
      ['Can dragging trailer chains really start a fire?',`Yes. Safety chains hanging low enough to scrape the pavement throw sparks, and on dry vegetation those sparks can ignite a wildfire. It's a leading preventable cause of roadside fires in fire-prone states.`],
      ['How should trailer safety chains be attached?',`Cross them in an X under the trailer tongue and connect them to the tow vehicle. Crossing cradles the tongue if the hitch fails and helps keep the chains off the ground. Leave only enough slack to turn corners.`],
      ['How do I keep my trailer chains from dragging?',`Shorten them so they can't reach the road — twist links, take up slack on the hook, or cross them under the tongue. Leave just enough length to turn, and check that nothing drags before you drive off.`],
      ['What should I do if I see a roadside fire start?',`Get to a safe distance and report it with a precise location — your mile marker and route. Apps like MileCheck show your exact mile marker and the active fires on your route so you can give responders an accurate spot.`],
    ],
    related:`<a href="../roadside-wildfire-causes/">What causes roadside wildfires</a> · <a href="../report-location/">Report your location</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'roadside-wildfire-causes', eyebrow:'Road safety',
    title:"What Causes Roadside Wildfires (and How to Avoid One)",
    h1:"What causes roadside wildfires — and how to avoid starting one",
    lede:`A surprising share of wildfires start right along the highway, sparked by vehicles and equipment. Most are completely preventable. Here are the common causes and the simple habits that keep you from starting one.`,
    sections:[
      ['Dragging chains and metal parts',`Trailer <strong>safety chains</strong> hung too low scrape the road and throw sparks — a top preventable cause. So does any metal dragging behind a vehicle: a loose tie-down, a dropped exhaust part, or a <strong>blown tire riding on the bare rim.</strong> Cross and shorten trailer chains so they can't reach the pavement, and pull over promptly for a flat. <a href="../dragging-trailer-chains-wildfire/">More on trailer chains and fire →</a>`],
      ['Hot vehicle parts on dry grass',`A car's <strong>catalytic converter and exhaust run hot enough to ignite dry grass</strong> just by parking over it. Don't pull a hot vehicle onto dry vegetation on the shoulder or at a pullout — park on gravel, dirt, or pavement instead.`],
      ['Sparks, loose loads, and cigarettes',`Equipment dragged or run along a dry shoulder throws sparks, an improperly secured load can drop metal that sparks on the road, and a tossed cigarette is a classic roadside ignition. On <strong>red-flag (high fire-danger) days</strong>, take extra care: secure your load, skip spark-throwing roadside work, and never toss anything burning from a vehicle.`],
      ["Know what's burning on your route",`Even when you do everything right, fires start. MileCheck shows active wildfires and closures on your route in real time, tied to your exact mile marker — so you can avoid driving into smoke, reroute around a closure, and report a new fire with a precise location. <a href="../fire/">See the live wildfire map →</a>`],
    ],
    faq:[
      ['What is the most common cause of roadside wildfires?',`Vehicle-related sparks — especially dragging trailer safety chains and blown tires riding on bare rims — plus hot exhaust parts on dry grass and tossed cigarettes. Most are preventable.`],
      ['Can parking on dry grass start a fire?',`Yes. A vehicle's catalytic converter and exhaust get hot enough to ignite dry grass underneath. Park on gravel, dirt, or pavement instead of dry vegetation, especially in fire season.`],
      ['What is a red-flag warning?',`A red-flag warning means weather conditions — often hot, dry, and windy — make wildfires far more likely to start and spread. On those days, take extra care with anything that can throw a spark.`],
      ['How can I see wildfires near a highway?',`MileCheck shows active wildfires and closures along your route in real time, tied to your live mile marker, so you can reroute around smoke or report a new fire with a precise location.`],
    ],
    related:`<a href="../dragging-trailer-chains-wildfire/">Can dragging chains start a wildfire?</a> · <a href="../report-location/">Report your location</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'winter-car-prep-checklist', eyebrow:'Winter driving',
    title:"How to Get Your Car Ready for Fall and Winter",
    h1:"How to get your car ready for fall and winter",
    lede:`Before the first cold snap, an hour of prep makes winter driving safer and heads off the breakdowns that always seem to happen in the worst weather. Here's a straightforward checklist.`,
    sections:[
      ['Tires and traction',`Cold weather is hard on tires. Check your <strong>tread depth</strong> and <strong>tire pressure</strong> — pressure drops as temperatures fall, and worn tread loses grip on snow and ice. If you drive mountain or snowy routes, consider <strong>winter (snow) tires</strong>, and carry <strong>chains</strong> for passes that require them. <a href="../chains-required-explained/">What "chains required" means →</a>`],
      ['Battery, fluids, and wipers',`Cold saps battery power, so have a weak <strong>battery</strong> tested before it strands you. Top off <strong>antifreeze/coolant</strong> to the right mix, switch to <strong>winter windshield washer fluid</strong> rated for freezing temperatures, and replace worn <strong>wiper blades</strong> — you'll use them constantly in slush and snow. Keeping the fuel tank fuller than usual reduces condensation and gives you a buffer.`],
      ['Lights, heat, and defrost',`Days are short and storms are dark. Check that all your <strong>lights</strong> work and the lenses are clear, and confirm your <strong>heater, defroster, and rear-window defogger</strong> all work before you need them. Clear snow and ice off the <em>whole</em> car — roof included — before you drive.`],
      ['Pack a winter kit, and know your route',`Keep a cold-weather kit in the car: <strong>ice scraper, blanket, gloves, flashlight, jumper cables, some food and water,</strong> and a phone charger. Before a winter drive, check conditions and passes on your route — and once you're moving, MileCheck shows your exact mile marker plus live state DOT feeds and cameras, so a closure or chain control ahead isn't a surprise, and if you're stuck you can report exactly where you are. <a href="../check-road-conditions-before-a-trip/">How to check road conditions →</a>`],
    ],
    faq:[
      ['How do I prepare my car for winter?',`Check tire tread and pressure (and consider snow tires or chains), test a weak battery, top off coolant and switch to winter washer fluid, replace worn wipers, confirm lights and defrosters work, and pack a cold-weather emergency kit.`],
      ['When should I get my car ready for winter?',`In the fall, before the first hard freeze or snow. It's far easier to test a battery, swap tires, and top off fluids on a mild day than after you're already stranded in the cold.`],
      ['Do I need winter tires?',`If you regularly drive in snow, ice, or over mountain passes, winter tires grip noticeably better than all-seasons. If not, good all-season tread plus chains for the passes may be enough — check your route's requirements.`],
      ['What should I keep in my car in winter?',`An ice scraper, a blanket, gloves, a flashlight, jumper cables, some food and water, and a phone charger. Keeping the fuel tank fuller also helps if you're delayed or stuck.`],
    ],
    related:`<a href="../chains-required-explained/">What "chains required" means</a> · <a href="../what-is-black-ice/">What is black ice?</a> · <a href="../check-road-conditions-before-a-trip/">Check road conditions</a>`,
  },
  {
    slug:'best-fall-road-trips', eyebrow:'Road trips',
    title:"The Best Fall Road Trips in the US (Foliage Drives)",
    h1:"The best fall road trips in the US",
    lede:`When the leaves turn, a handful of American highways become some of the most beautiful drives on earth. Here are the best fall road trips by region — plus a note on timing, because peak color (and the first mountain snow) waits for no one.`,
    sections:[
      ['Northeast — first to turn',`New England peaks earliest, roughly <strong>late September to mid-October.</strong> The <strong>Kancamagus Highway (NH-112)</strong> through New Hampshire's White Mountains is the classic — about 35 miles of blazing color with no gas stations, so fill up first. <strong>Vermont's Route 100</strong> runs the spine of the Green Mountains, and the <strong>Mohawk Trail (MA-2)</strong> in Massachusetts winds through hardwood forest. These are rural, two-lane, and often out of cell range — know your route before you lose signal.`],
      ['The Appalachians — the main event',`Mid-October is peak for the southern mountains. The <strong>Blue Ridge Parkway</strong> — 469 miles across Virginia and North Carolina — is the definitive American fall drive, and <strong>Skyline Drive</strong> through Shenandoah is its northern companion. Farther south, <strong>Newfound Gap Road (US-441)</strong> climbs through Great Smoky Mountains National Park. Elevation matters here: the color peaks weeks apart between the valley floor and the ridgelines.`],
      ['The Great Lakes and the Mississippi',`The upper Midwest turns in early-to-mid October. In Michigan, <strong>M-22</strong> and the <strong>Tunnel of Trees (M-119)</strong> hug Lake Michigan under a canopy of color. The <strong>Great River Road</strong> follows the Mississippi through Minnesota, Wisconsin, and Iowa — hundreds of miles of river bluffs and small towns.`],
      ['The Rockies and the West — timing matters most',`Western color is about <strong>aspens</strong>, and it comes early — <strong>late September</strong> in the high country. Colorado's <strong>Million Dollar Highway (US-550)</strong> through the San Juans and Montana's <strong>Going-to-the-Sun Road</strong> in Glacier are stunners — but Going-to-the-Sun ⚠️ <strong>closes with the first heavy snow, sometimes in September</strong>, so check before you go. Oregon's <strong>Columbia River Gorge (US-30 / I-84)</strong>, California's <strong>US-395</strong> along the Eastern Sierra, and Utah's <strong>Scenic Byway 12</strong> round out the West. These high routes cross passes that can go from foliage to chains-required in a single storm — <a href="../check-road-conditions-before-a-trip/">check conditions before you climb</a> and carry <a href="../chains-required-explained/">chains if the pass requires them.</a>`],
    ],
    faq:[
      ['When is the best time for a fall foliage road trip?',`It depends on latitude and elevation. New England and the high Rockies peak earliest (late September to mid-October), the southern Appalachians peak in mid-to-late October, and lower elevations later still. Higher and farther north turns first.`],
      ['What is the most famous fall road trip in the US?',`The Blue Ridge Parkway, a 469-mile route through Virginia and North Carolina, is the best-known American fall drive. New Hampshire's Kancamagus Highway and Vermont's Route 100 are the iconic New England drives.`],
      ['Do mountain roads close in the fall?',`Some do. High-elevation routes like Glacier's Going-to-the-Sun Road close with the first heavy snow, sometimes as early as September, and mountain passes can require chains during fall storms. Always check the road's status and pass conditions before you go.`],
      ['How do I stay found on remote scenic drives?',`Many fall routes are rural with no cell service. Note your route and watch the mile markers, or use an app like MileCheck that shows your exact mile marker offline — so you always know where you are and can report it if you need help.`],
    ],
    related:`<a href="../check-road-conditions-before-a-trip/">Check road conditions</a> · <a href="../chains-required-explained/">What "chains required" means</a> · <a href="../passes/">Mountain pass conditions</a>`,
  },
  {
    slug:'highway-driving-tips-for-new-drivers', eyebrow:'New drivers',
    title:"Highway Driving Tips for New Drivers",
    h1:"Highway driving tips for new drivers",
    lede:`The freeway is where new drivers feel the least ready — higher speeds, faster decisions, merging traffic. None of it is hard once you know the habits. Here's what matters most for driving highways with confidence.`,
    sections:[
      ['Merging: match the speed',`The number-one highway skill is <strong>merging.</strong> Use the on-ramp to get up to the speed of traffic <em>before</em> you merge — a slow, hesitant merge is more dangerous than getting up to speed. Signal, find a gap, and blend in smoothly; don't stop at the end of the ramp unless traffic is actually stopped. And when you're already on the highway, a car merging in is <em>your</em> cue to make room where you safely can.`],
      ['Space and lane discipline',`Leave room. A good rule is the <strong>three-second following distance</strong>: when the car ahead passes a fixed point, it should take you at least three seconds to reach it — more in rain, snow, or at night. <strong>Keep right except to pass</strong> — the left lane is for passing, not cruising. Signal early, check your mirrors <em>and</em> your blind spot before every lane change, and move over a lane for stopped vehicles and emergency crews when you can.`],
      ['Read the road ahead',`Highways give you plenty of warning if you look for it. <strong>Know your exit before you need it</strong> — exit numbers are usually the mile marker, so if your exit is 132 and you're at mile 128, you have about four miles. Watch the <a href="../highway-sign-colors/">sign colors</a> (green means directions and exits) and the <a href="../left-exit-vs-right-exit/">exit tab</a> to know which side your exit leaves from. If you miss it, <strong>never back up or cross the median</strong> — just take the next one.`],
      ['If something goes wrong',`If your car has trouble, <strong>signal, ease onto the right shoulder</strong> as far as you safely can, turn on your hazards, and if it's safe, get out on the side away from traffic. Then report exactly where you are — the single most useful thing you can give a dispatcher or a tow is your <strong>route, direction, and mile marker.</strong> MileCheck shows your exact mile marker in real time, so a nervous new driver on the shoulder can read off precisely where they are. <a href="../report-location/">How to report your location →</a>`],
    ],
    faq:[
      ['What is the most important highway skill for new drivers?',`Merging. Use the on-ramp to match the speed of traffic before you merge, then signal, find a gap, and blend in smoothly. A slow, hesitant merge is more dangerous than getting up to speed.`],
      ['How much following distance should a new driver keep?',`At least three seconds behind the car ahead — when it passes a fixed point, it should take you three full seconds to reach the same spot. Double it in rain, snow, or darkness.`],
      ['Which lane should new drivers use on the highway?',`Stay in the right lanes and keep left only to pass. The left lane is for passing; cruising in it is unsafe and, in many places, discouraged or against the law. Move back to the right after you pass.`],
      ['What should you do if you miss your highway exit?',`Keep going and take the next exit. Never stop, back up, or cross the median to reach a missed exit — it's extremely dangerous. Exits come regularly, so a missed one only costs a few minutes.`],
    ],
    related:`<a href="../highway-sign-colors/">Highway sign colors</a> · <a href="../left-exit-vs-right-exit/">Left exit vs right exit</a> · <a href="../report-location/">Report your location</a>`,
  },
  {
    slug:'highway-tips-for-new-cdl-drivers', eyebrow:'CDL drivers',
    title:"Highway Tips for New CDL Drivers",
    h1:"Highway tips for new CDL drivers",
    lede:`Driving a commercial truck on the highway is a different job from driving a car — longer stopping distances, mountain grades, crosswinds, and a whole language of location you're expected to speak. Here's what new CDL drivers should master first.`,
    sections:[
      ['Learn to talk in mile markers',`The trucking industry runs on <strong>route, direction, and mile marker.</strong> Dispatchers, brokers, DOT, and law enforcement all describe location that way — "I-80 westbound, mile 142" — and a driver who can't report their position quickly loses time and looks green. Learn to read the small green mile-marker signs and always know your route, your direction, and your nearest mile. It's the single most useful habit on the road. <a href="../what-is-my-mile-marker/">More on mile markers →</a>`],
      ['Space and stopping distance',`A loaded truck can take the length of a football field or more to stop from highway speed — far longer than a car. <strong>Leave a much bigger following gap</strong> (a common rule is one second for every 10 feet of vehicle length below 40 mph, and add a second above that), look far ahead so you can slow gradually instead of braking hard, and never make sudden lane changes. Signal early and hold it — other drivers need time to react to something your size.`],
      ['Grades, gears, and mountains',`Long mountain descents are where trucks get into trouble. <strong>Gear down before the grade, not partway down</strong>, and let engine braking hold your speed so the brakes don't overheat and fade — that's what the <a href="../steep-grade-signs-explained/">6% grade signs</a> and <a href="../runaway-truck-ramps/">runaway truck ramps</a> are about. In winter, know when a pass requires <a href="../chains-required-explained/">chains</a>, and cross your trailer <a href="../dragging-trailer-chains-wildfire/">safety chains up off the pavement</a> so they can't drag and throw sparks.`],
      ['Wind, weather, and reading ahead',`A high-profile trailer catches wind like a sail. A strong <strong>crosswind</strong> — wind blowing across your direction of travel — can push a light or empty trailer out of its lane, and it's worst on bridges and open stretches. Slow down and keep a firm grip when it's gusty. Before a run, check conditions and passes on your route; MileCheck shows your live mile marker, state DOT feeds, cameras, and a <strong>crosswind warning</strong> as you drive — so grades, closures, and dangerous wind aren't a surprise, and if you're stopped you can report exactly where you are.`],
    ],
    faq:[
      ["What's the most important highway skill for a new truck driver?",`Managing space and stopping distance. A loaded truck needs far more room to stop than a car, so leave a large following gap, look well ahead, and avoid sudden braking or lane changes.`],
      ['How do truckers report their location?',`By route, direction, and mile marker — for example "I-80 westbound, mile 142." Dispatchers, brokers, and DOT all use that format, so knowing your nearest mile marker at all times is an essential habit.`],
      ['How do you drive a truck safely down a steep grade?',`Gear down before you start the descent, let engine braking control your speed, and use the brakes in short firm applications instead of riding them, so they don't overheat and fade. Watch for runaway truck ramps on the steepest grades.`],
      ['How dangerous is crosswind for a truck?',`A strong crosswind can push a high-profile trailer — especially a light or empty one — out of its lane, and it's worst on bridges and open country. Slow down, hold the wheel firmly, and be ready for gusts.`],
    ],
    related:`<a href="../what-is-my-mile-marker/">What is my mile marker?</a> · <a href="../steep-grade-signs-explained/">Steep grade signs</a> · <a href="../runaway-truck-ramps/">Runaway truck ramps</a>`,
  },
  {
    slug:'highway-tips-for-new-snowplow-drivers', eyebrow:'Snowplow operators',
    title:"Highway Tips for New Snowplow Drivers",
    h1:"Highway tips for new snowplow drivers",
    lede:`Plowing highways is some of the most demanding driving there is — slow, precise work in the worst conditions, on long overnight shifts. Here's what matters most for new snowplow operators (your agency's training always comes first).`,
    sections:[
      ['Before you roll: inspect and learn your route',`Winter starts before the snow. Do a real <strong>pre-trip inspection</strong> — cutting edge and blade wear, hydraulics and plow controls, lights and beacons, tires and chains, and the spreader (calibrated for the right application rate?). Just as important: <strong>learn your route in daylight and in summer.</strong> Know where the guardrails, medians, manhole covers, raised markers, tight turns, and problem spots are before they're buried — and if you're new, <strong>ride along with an experienced operator first.</strong>`],
      ['Plow at a controlled speed',`The biggest rookie mistake is going too fast. Most plowing is done <strong>well below highway speed</strong> — pushing too fast throws snow too far (burying what you just cleared, or blasting the cars beside you), reduces your control, worsens the blinding snow cloud, and beats up the equipment. <strong>Keep pace with the storm</strong> so it doesn't get ahead of you, but never outrun your own visibility. Steady clears better than fast.`],
      ["Mind the wing — and what's hidden under the snow",`A <strong>wing plow</strong> reaches well beyond the truck into the next lane, so always know where your blade and wing edges are — near guardrails, mailboxes, parked cars, and traffic. Under fresh snow, curbs, manhole covers, and debris are invisible until you hit them. Slow down near curbs and driveways, and <strong>lift the blade over railroad tracks, bridge expansion joints, and raised pavement markers</strong> so you don't shatter your cutting edge or snag an obstacle.`],
      ["You're the slow-moving vehicle",`A plow moves far slower than traffic and throws a <strong>snow cloud</strong> that blinds the drivers behind you — most winter plow crashes are vehicles rear-ending the plow or trying to pass it. Run your lights and beacons, watch your mirrors constantly, and don't let cars pass on your <strong>wing (right) side</strong>, where the blade and thrown snow are. Remember: the road <em>behind</em> your plow is better than the road ahead of it, so give impatient drivers room rather than boxing them in.`],
      ['Treat bridges first, and spread smart',`<strong>Bridges and overpasses freeze first</strong> — they lose heat from above and below — so hit them and the ramps early. When you spread, use the <strong>right amount of material</strong> for the conditions: over-salting wastes money and runs off into waterways, while pre-wetting salt helps it stick instead of bouncing off the road. And watch where your snow goes — don't bury sidewalks, driveways, or cleared intersections, and never leave a windrow across an open driving lane.`],
      ['The long shift: fatigue, backing, and your location',`Plow shifts run long — often 12 hours, overnight, in the dark. <strong>Fatigue is a top hazard:</strong> eat, hydrate, take your breaks, and don't push through a zero-visibility whiteout when you can't see the road. <strong>Backing up is high-risk</strong> — the blind spots are huge, so go slow, sound your horn, and use a spotter when you can. And log <strong>where you plowed and what you spread</strong> as you go: MileCheck keeps your exact mile marker on screen and records the trip and material — sand, salt, or brine — so your documentation isn't from memory, and if you slide off you can report precisely where you are. <a href="../report-location/">How to report your location →</a>`],
    ],
    faq:[
      ['How fast should you drive a snowplow?',`Much slower than normal traffic — most plowing is done well below highway speed. Going too fast throws snow too far, reduces control, worsens the blinding snow cloud, and can damage the equipment. Keep pace with the storm without outrunning your own visibility.`],
      ['What should a new snowplow driver watch out for?',`Hidden obstacles under the snow (curbs, manhole covers, debris), the reach of the wing plow near guardrails and mailboxes, vehicles trying to pass on the wing side, and pedestrians or stuck cars. Lift the blade over railroad tracks and bridge joints to protect the cutting edge.`],
      ['Why do snowplows treat bridges first?',`Bridges and overpasses lose heat from above and below, so they freeze before the rest of the road. Treating them and the ramps first keeps the iciest, most dangerous spots from catching drivers off guard.`],
      ['Why is it dangerous to drive behind a snowplow?',`Plows move slowly and throw a cloud of snow that can blind following drivers, and the road behind the plow is usually better than the road ahead of it. Stay well back, be patient, and don't pass unless it's clearly safe — especially not on the wing side.`],
      ['What makes snowplow driving so tiring?',`Long overnight shifts, constant concentration in low visibility, hidden obstacles, and a wide wing plow to manage. Fatigue is a leading hazard, so eating, hydrating, taking breaks, and not pushing through whiteouts matter as much as any driving skill.`],
    ],
    related:`<a href="../what-is-my-mile-marker/">What is my mile marker?</a> · <a href="../what-is-black-ice/">What is black ice?</a> · <a href="../chains-required-explained/">What "chains required" means</a>`,
  },
  {
    slug:'highway-tips-for-new-tow-truck-drivers', eyebrow:'Tow operators',
    title:"Highway Tips for New Tow Truck Drivers",
    h1:"Highway tips for new tow truck drivers",
    lede:`Towing means working at the roadside — often on a live highway shoulder in traffic — which is one of the most dangerous places to do a job. Here's what matters most for new tow operators (your company's training and local move-over laws come first).`,
    sections:[
      ['Get the location right, fast',`Half the job is getting to the right spot. Dispatch gives you a location in <strong>route, direction, and mile marker</strong> — "I-5 southbound, mile 142" — and you relay your own position the same way. Being fluent in mile markers gets you there faster and keeps everyone coordinated. MileCheck shows your exact mile marker in real time plus the nearest DOT camera, so you can read the scene before you arrive. <a href="../what-is-my-mile-marker/">More on mile markers →</a>`],
      ['The shoulder is the danger zone',`Most tow-operator injuries happen at the roadside, struck by passing traffic. Wear your high-visibility gear, position the truck to <strong>shield your work area</strong> with its lights and mass, set out cones or flares where allowed, and stay aware of traffic the entire time. Work from the side away from live lanes whenever you can, and never turn your back on moving traffic.`],
      ['Move-over laws and approaching a scene',`Every US state has a <strong>move-over law</strong> requiring drivers to move over for stopped emergency and service vehicles with their lights on, or slow down when they can't (<a href="../move-over-laws/">what each state requires</a>) — but not everyone obeys it, so protect yourself as if they won't. Approach a disabled vehicle slowly, park to protect the scene, and size up the situation before you get out: traffic, footing, and where the driver and passengers are standing.`],
      ['The load and the long haul',`Secure every hookup and check your rigging before you pull — a shifting load at highway speed is a disaster. Know your truck's height, weight, and stopping distance; a tow truck with a vehicle in tow stops much slower than you'd expect. And on long recoveries far from town, your <strong>mile marker</strong> is what pins the exact spot for dispatch, the customer, and law enforcement.`],
    ],
    faq:[
      ['What is the most dangerous part of being a tow truck driver?',`Working at the roadside. Most tow-operator injuries come from being struck by passing traffic on the shoulder, so high-visibility gear, protective truck positioning, and constant traffic awareness matter more than anything.`],
      ['What is a move-over law?',`A law requiring drivers to change lanes away from stopped emergency and service vehicles, including tow trucks, that have their lights on, or slow down when they can't. Every US state has one, though the specifics and enforcement vary — so tow operators protect themselves as if drivers won't comply.`],
      ['How do tow operators find a stranded vehicle?',`By route, direction, and mile marker — the location dispatch provides and the driver reports. Knowing mile markers, and using tools that show them live, gets the operator to the exact spot faster.`],
      ['How should a tow truck approach a disabled vehicle on the highway?',`Slowly and deliberately — park to shield the work area with the truck's lights and mass, size up the traffic and footing before getting out, and stay clear of live lanes. Never turn your back on moving traffic.`],
    ],
    related:`<a href="../what-is-my-mile-marker/">What is my mile marker?</a> · <a href="../report-location/">Report your location</a> · <a href="../check-road-conditions-before-a-trip/">Check road conditions</a>`,
  },
  {
    slug:'driving-a-car-vs-a-truck', eyebrow:'Highway basics',
    title:"Driving a Car vs a Semi-Truck: The Key Differences",
    h1:"Driving a car vs a semi-truck: the key differences",
    lede:`A loaded semi-truck — a big rig or 18-wheeler, not a pickup — isn't just a bigger car. It stops, turns, sees, and climbs so differently that it surprises new drivers and matters to everyone sharing the road. Here's how a full-size commercial truck really differs from a car.`,
    sections:[
      ['Stopping distance',`The biggest difference is <strong>stopping.</strong> A loaded truck can take the length of a football field or more to stop from highway speed — far longer than a car. That's why trucks leave big following gaps, and why cutting in front of one and braking is so dangerous: the truck simply can't stop as fast. Give trucks room, especially when you merge in front of them.`],
      ['Blind spots',`Trucks have huge <strong>blind spots</strong> — often called "no-zones" — directly behind, immediately in front, and along both sides, especially the right. The rule of thumb: <strong>if you can't see the driver's mirrors, they can't see you.</strong> Don't linger alongside a truck; pass decisively on the left and move back to where the driver can see you.`],
      ['Turning and width',`A truck needs far more room to turn. A right turn often requires the driver to <strong>swing wide</strong> — sometimes into the next lane — so never try to squeeze up the right side of a truck that's turning right. Trucks are also wider and taller, which is why they're kept off some lanes, low bridges, and steep or winding routes cars take for granted.`],
      ['Hills, wind, and momentum',`Weight changes everything on a grade. Trucks <strong>climb slowly</strong> and must <strong>gear down to control speed on the way down</strong> so the brakes don't overheat — that's what <a href="../steep-grade-signs-explained/">grade signs</a> and <a href="../runaway-truck-ramps/">runaway ramps</a> are for. A high trailer also catches <strong>crosswind</strong> like a sail. Whatever you drive, MileCheck shows your exact mile marker, live road alerts, and the nearest camera — the same road, read for your vehicle.`],
    ],
    faq:[
      ['What is the biggest difference between driving a car and a truck?',`Stopping distance. A loaded truck can take the length of a football field or more to stop from highway speed — far longer than a car — which is why trucks need large following gaps and extra room when merging.`],
      ['Why do trucks have such big blind spots?',`Their size and high seating position create large "no-zones" directly behind, right in front, and along both sides. If you can't see the truck driver's mirrors, they can't see you.`],
      ['Why do trucks swing wide to turn?',`A long truck needs extra room to bring its trailer around a corner, so drivers often swing wide, sometimes into an adjacent lane, especially on right turns. Never try to pass a turning truck on the side it is turning toward.`],
      ['Is driving a truck harder than driving a car?',`It's a different skill. Trucks require managing much longer stopping distances, large blind spots, wide turns, grades, and crosswinds — which is why a commercial driver's license and training are required to drive one.`],
    ],
    related:`<a href="../highway-tips-for-new-cdl-drivers/">Highway tips for new CDL drivers</a> · <a href="../steep-grade-signs-explained/">Steep grade signs</a> · <a href="../runaway-truck-ramps/">Runaway truck ramps</a>`,
  },
  {
    slug:'highway-vs-freeway-vs-expressway', eyebrow:'Highway basics',
    title:"Highway vs Freeway vs Expressway: What's the Difference?",
    h1:"Highway vs freeway vs expressway: what's the difference?",
    lede:`People use these words interchangeably, but they don't all mean the same thing — and the lines blur by region. Here's the general distinction between a highway, a freeway, and an expressway.`,
    sections:[
      ['Highway is the umbrella term',`<strong>Highway</strong> is the broad word for any major public road built for through traffic between places. Every freeway and expressway is a highway, but so is a two-lane US route through the countryside. When people say "highway," they just mean a main road — it says nothing about stoplights or speed.`],
      ['Freeway: no stops, no cross traffic',`A <strong>freeway</strong> is a highway with <strong>full access control</strong>: no traffic lights, no intersections, no cross traffic. You get on and off only by ramps, and the opposing directions are separated. Interstates are freeways. The name comes from "free-flowing," not "free of tolls" — some freeways are tolled.`],
      ['Expressway: mostly free-flowing, with exceptions',`An <strong>expressway</strong> sits in between. It's built for higher speeds with limited access, but it may still have an occasional at-grade intersection, signal, or cross street — things a true freeway never has. In practice the terms overlap, and some states use "expressway" for roads others would call freeways.`],
      ['Why the words blur',`Usage is regional — Californians say "freeway," much of the East and South says "highway" or "expressway," and official road names don't always match the engineering definition. What matters for driving is the actual road: does it have cross traffic and signals, or not? Whatever you're on, MileCheck shows your exact mile marker, live alerts, and the nearest camera.`],
    ],
    faq:[
      ['What is the difference between a highway and a freeway?',`Highway is the general term for any major through road. A freeway is a specific kind of highway with full access control — no intersections, signals, or cross traffic, entered only by ramps. All freeways are highways, but not all highways are freeways.`],
      ['Is an expressway the same as a freeway?',`Not quite. A freeway has no at-grade intersections or signals at all. An expressway is also built for high-speed, limited-access travel but may keep an occasional intersection or light. The terms overlap and vary by region.`],
      ["Does \"freeway\" mean it's free of tolls?",`No. "Freeway" refers to free-flowing traffic with no cross streets or signals, not to cost. Some freeways charge tolls.`],
      ['Are interstates freeways?',`Yes. Interstate highways are built to freeway standards — fully access-controlled, with no intersections or cross traffic, entered and exited only by ramps.`],
    ],
    related:`<a href="../us-highways-vs-interstates/">US highways vs interstates</a> · <a href="../how-interstates-are-numbered/">How interstates are numbered</a> · <a href="../highway-sign-colors/">Highway sign colors</a>`,
  },
  {
    slug:'why-no-interstate-50-or-60', eyebrow:'Highway basics',
    title:"Why Is There No Interstate 50 or Interstate 60?",
    h1:"Why is there no Interstate 50 or Interstate 60?",
    lede:`Look at a US interstate map and you'll find I-40 and I-70 — but no I-50 or I-60. It's not an oversight. The numbers were deliberately skipped, and the reason is about avoiding confusion.`,
    sections:[
      ['Two road systems share the same numbers',`The US has two separate numbered systems: the older <strong>US routes</strong> and the newer <strong>interstates</strong>. Both use one- and two-digit numbers, so the same number can exist in each. Usually that's fine because the two roads are far apart.`],
      ['I-50 and I-60 would collide with US-50 and US-60',`But <strong>US-50 and US-60</strong> are major east–west highways that run right across the middle of the country — exactly where an east–west I-50 or I-60 would fall (interstate numbers climb south to north, so 50 and 60 land mid-map). Signing an "I-50" near "US-50" in the same region would confuse drivers, so planners simply <strong>avoided those numbers.</strong>`],
      ["It's a guideline, not an airtight law",`The rule of thumb is to not duplicate a two-digit interstate and US route in the same part of the country. It's followed closely for big cross-country numbers like 50 and 60, though the system isn't perfectly consistent everywhere. The result is the gap you notice on the map.`],
      ['Reading the rest of the grid',`The rest of interstate numbering is very logical once you know it — odd numbers run north–south, even run east–west, and they climb from west to east and south to north. <a href="../how-interstates-are-numbered/">See how interstates are numbered →</a> Wherever you are on the grid, MileCheck shows your exact mile marker in real time.`],
    ],
    faq:[
      ['Why is there no Interstate 50?',`To avoid confusion with US Route 50, a major east–west highway across the middle of the country — right where an east–west Interstate 50 would fall. Planners skipped the number rather than sign both in the same region.`],
      ['Why is there no Interstate 60?',`Same reason as I-50: US-60 is a major mid-country east–west route, and an Interstate 60 would run through the same area, so the number was avoided to prevent confusion.`],
      ['Are other interstate numbers skipped too?',`The guiding rule is to avoid giving a two-digit interstate the same number as a US route in the same region. I-50 and I-60 are the most famous gaps because US-50 and US-60 are prominent mid-country routes.`],
      ["Is 'Interstate 60' a real highway?",`No. There is no Interstate 60 in the US system — the number was intentionally not used. (It's also the title of a 2002 movie, which is fictional.)`],
    ],
    related:`<a href="../how-interstates-are-numbered/">How interstates are numbered</a> · <a href="../three-digit-interstate-numbers/">3-digit interstate numbers</a> · <a href="../us-highways-vs-interstates/">US highways vs interstates</a>`,
  },
  {
    slug:'loneliest-road-in-america', eyebrow:'Road trips',
    title:"The Loneliest Road in America: US-50 Across Nevada",
    h1:"The loneliest road in America: US-50 across Nevada",
    lede:`In 1986, Life magazine called US-50 across Nevada "The Loneliest Road in America" — as a warning. Nevada leaned in, and it's now one of the most memorable drives in the country. Here's what to know before you go.`,
    sections:[
      ['Where it got the name',`A 1986 <strong>Life</strong> magazine article dubbed the Nevada stretch of <strong>US-50</strong> the loneliest road in America, warning of "no points of interest" and saying drivers needed "survival skills." Nevada turned the insult into a tourism campaign — complete with a survival guide and passport stamps at the towns along the way.`],
      ['What the drive is actually like',`US-50 crosses the wide-open <strong>Great Basin</strong> — long, straight stretches over one mountain range and valley after another, with small towns (Fallon, Austin, Eureka, Ely) spaced far apart and almost nothing in between. It's beautiful in a stark, big-sky way, and genuinely remote.`],
      ['Come prepared',`Treat the remoteness seriously: <strong>fuel up at every town</strong> (the gaps between gas can be long), carry water, and don't count on cell service for miles at a stretch. Tell someone your route. Because signal is spotty, know your route and watch the mile markers — a paper map or an offline app beats a dead phone.`],
      ['Knowing where you are out there',`On an empty highway, your <strong>mile marker</strong> is how you tell anyone where you are — a tow, a ranger, a friend. MileCheck shows your exact mile marker even offline, so on a road this empty you always know your spot. <a href="../report-location/">How to report your location →</a>`],
    ],
    faq:[
      ['What is the Loneliest Road in America?',`US Route 50 across Nevada, named "The Loneliest Road in America" by Life magazine in 1986 for its long, remote stretches through the Great Basin, with small towns far apart and little in between.`],
      ['Why is US-50 in Nevada called the loneliest road?',`Because of how remote and empty it is — long straight stretches across desert basins and mountain ranges, with towns spaced far apart and almost no services between them. A 1986 Life article gave it the nickname.`],
      ['Is it safe to drive the Loneliest Road?',`Yes, with preparation. Fuel up in every town, carry water, don't rely on cell service, and tell someone your route. The main challenge is the remoteness, not the road itself.`],
      ['How long is the Loneliest Road?',`The Nevada section of US-50 runs roughly 400 miles across the state. US-50 overall is a coast-to-coast route, but the "loneliest" nickname refers specifically to the Nevada stretch.`],
    ],
    related:`<a href="../best-fall-road-trips/">Best fall road trips</a> · <a href="../check-road-conditions-before-a-trip/">Check road conditions</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a>`,
  },
  {
    slug:'what-are-rumble-strips', eyebrow:'Highway basics',
    title:"What Are Rumble Strips For?",
    h1:"What are rumble strips for?",
    lede:`That sudden loud BRRRP when your tires drift onto grooved pavement is a rumble strip — one of the cheapest, most effective safety features on the highway. Here's what they do.`,
    sections:[
      ['A wake-up you feel and hear',`Rumble strips are grooved or raised patterns cut into the pavement that make a loud <strong>rumble and vibration</strong> when your tires cross them. The whole point is to grab the attention of a driver who's <strong>drifting</strong> — drowsy, distracted, or looking away — and snap them back before they leave the road.`],
      ['Shoulder and centerline',`They show up in two main places. <strong>Shoulder</strong> rumble strips warn you when you're drifting off the right edge toward the shoulder or a ditch. <strong>Centerline</strong> rumble strips run down the middle of a two-lane road and warn you when you're drifting into oncoming traffic — one of the deadliest kinds of crash.`],
      ['Why they work so well',`Run-off-road and head-on crashes are among the most severe, and a huge share involve a driver who simply drifted out of their lane. Rumble strips are inexpensive to install and cut those crashes dramatically — which is why highway agencies use them so widely.`],
      ['What to do when you hit one',`If you hit a rumble strip you didn't mean to, <strong>don't jerk the wheel.</strong> Ease back into your lane smoothly and treat it as the warning it is — if you're tired, that drift is your signal to rest. On a long empty highway, MileCheck keeps your exact mile marker on screen, so if you do pull off to call for help, you know precisely where you are.`],
    ],
    faq:[
      ['What are rumble strips for?',`They alert a driver who is drifting out of their lane — from drowsiness, distraction, or looking away — with a loud rumble and vibration, giving a chance to correct before running off the road or crossing into oncoming traffic.`],
      ['What is the difference between shoulder and centerline rumble strips?',`Shoulder rumble strips run along the road's edge and warn you when you drift off the right side. Centerline rumble strips run down the middle of a two-lane road and warn you when you drift toward oncoming traffic.`],
      ['What should you do if you hit a rumble strip?',`Don't jerk the wheel. Steer smoothly back into your lane, and take the rumble as a warning — if you're drowsy or distracted, it's a sign to refocus or pull over and rest.`],
      ['Do rumble strips actually prevent crashes?',`Yes. They significantly reduce run-off-road and head-on crashes, which are among the deadliest, and they cost little to install — which is why they're used so widely.`],
    ],
    related:`<a href="../what-is-black-ice/">What is black ice?</a> · <a href="../highway-driving-tips-for-new-drivers/">Highway tips for new drivers</a> · <a href="../highway-sign-colors/">Highway sign colors</a>`,
  },
  {
    slug:'zipper-merge-explained', eyebrow:'Road safety',
    title:"What Is a Zipper Merge (and Why You Should Use It)",
    h1:"What is a zipper merge?",
    lede:`When a lane closes ahead, most drivers merge early and leave the closing lane empty — and it actually makes the backup worse. The zipper merge is the fix, and traffic engineers want you to use it.`,
    figure:`<svg viewBox="0 0 720 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Regular merge versus zipper merge. In a regular early merge everyone crowds into one lane and the closing lane sits unused, making a longer line. In a zipper merge both lanes stay full to the merge point and cars alternate in.">
 <defs><pattern id="hz" width="14" height="14" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#f4a52a"/><rect width="7" height="14" fill="#c47d12"/></pattern></defs>
 <text x="360" y="24" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="17" font-weight="800" fill="#0E1116">REGULAR MERGE</text>
 <rect x="16" y="40" width="688" height="64" rx="4" fill="#333b44"/>
 <rect x="548" y="40" width="156" height="32" fill="url(#hz)"/>
 <line x1="16" y1="72" x2="548" y2="72" stroke="#ffffff" stroke-width="3" stroke-dasharray="15 12"/>
 <text x="626" y="60" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#0E1116">LANE CLOSED</text>
 <text x="300" y="61" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#c47d12">&#8592;  UNUSED ROAD  &#8594;</text>
 <g><rect x="34" y="46" width="46" height="24" rx="6" fill="#d64545"/><rect x="62" y="50" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
 <path d="M86 58 Q110 62 120 78" fill="none" stroke="#0E1116" stroke-width="2.5"/>
 <g fill="#d64545">
  <g><rect x="30" y="78" width="46" height="24" rx="6"/><rect x="58" y="82" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="94" y="78" width="46" height="24" rx="6"/><rect x="122" y="82" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="158" y="78" width="46" height="24" rx="6"/><rect x="186" y="82" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="222" y="78" width="46" height="24" rx="6"/><rect x="250" y="82" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="286" y="78" width="46" height="24" rx="6"/><rect x="314" y="82" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="350" y="78" width="46" height="24" rx="6"/><rect x="378" y="82" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="414" y="78" width="46" height="24" rx="6"/><rect x="442" y="82" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="478" y="78" width="46" height="24" rx="6"/><rect x="506" y="82" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
 </g>
 <text x="360" y="182" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="17" font-weight="800" fill="#0E1116">ZIPPER MERGE</text>
 <rect x="16" y="196" width="688" height="64" rx="4" fill="#333b44"/>
 <rect x="548" y="196" width="156" height="32" fill="url(#hz)"/>
 <line x1="16" y1="228" x2="548" y2="228" stroke="#ffffff" stroke-width="3" stroke-dasharray="15 12"/>
 <text x="626" y="216" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#0E1116">LANE CLOSED</text>
 <g fill="#d64545">
  <g><rect x="30" y="202" width="46" height="24" rx="6"/><rect x="58" y="206" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="94" y="202" width="46" height="24" rx="6"/><rect x="122" y="206" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="158" y="202" width="46" height="24" rx="6"/><rect x="186" y="206" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="222" y="202" width="46" height="24" rx="6"/><rect x="250" y="206" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="286" y="202" width="46" height="24" rx="6"/><rect x="314" y="206" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="350" y="202" width="46" height="24" rx="6"/><rect x="378" y="206" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="414" y="202" width="46" height="24" rx="6"/><rect x="442" y="206" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
  <g><rect x="478" y="202" width="46" height="24" rx="6"/><rect x="506" y="206" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
 </g>
 <g fill="#0f7a4f">
  <g><rect x="30" y="234" width="46" height="24" rx="6"/><rect x="58" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
  <g><rect x="94" y="234" width="46" height="24" rx="6"/><rect x="122" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
  <g><rect x="158" y="234" width="46" height="24" rx="6"/><rect x="186" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
  <g><rect x="222" y="234" width="46" height="24" rx="6"/><rect x="250" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
  <g><rect x="286" y="234" width="46" height="24" rx="6"/><rect x="314" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
  <g><rect x="350" y="234" width="46" height="24" rx="6"/><rect x="378" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
  <g><rect x="414" y="234" width="46" height="24" rx="6"/><rect x="442" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
  <g><rect x="478" y="234" width="46" height="24" rx="6"/><rect x="506" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
 </g>
 <path d="M508 213 Q532 220 540 232" fill="none" stroke="#0E1116" stroke-width="2.5"/>
 <polygon points="540,240 533,224 548,226" fill="#0E1116"/>
 <g><rect x="548" y="234" width="46" height="24" rx="6" fill="#d64545"/><rect x="576" y="238" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
 <g><rect x="602" y="234" width="46" height="24" rx="6" fill="#0f7a4f"/><rect x="630" y="238" width="12" height="16" rx="3" fill="#bfe6d4"/></g>
 <g><rect x="656" y="234" width="46" height="24" rx="6" fill="#d64545"/><rect x="684" y="238" width="12" height="16" rx="3" fill="#f6d5d5"/></g>
 <text x="300" y="284" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#0f7a4f">Both lanes used to the merge point — then take turns</text>
</svg><figcaption>A <strong>regular</strong> merge crowds everyone into one lane and leaves the closing lane unused, making the line longer. A <strong>zipper</strong> merge keeps <strong>both lanes full</strong> to the merge point, then alternates — cutting backups by as much as half (<a href="https://itre.ncsu.edu/itre-studying-how-zipper-merges-reduce-congestion-at-sites-across-north-carolina/">NC State ITRE</a>).</figcaption>`,
    sections:[
      ['What a zipper merge is',`A <strong>zipper merge</strong> is what you do when a lane is closing for construction or a crash and traffic is heavy: drivers use <strong>both lanes all the way to the merge point</strong>, then take turns — one car from each lane, alternating like the teeth of a zipper — to blend into the open lane. Nobody races ahead and nobody merges a mile early; everyone just takes their turn at the front.`],
      ['Why merging early is actually worse',`It feels polite to merge early and line up in one lane, but in heavy traffic it <strong>lengthens the backup</strong> (you're using only half the road), creates a big speed difference between the packed lane and the empty one, and breeds the road rage that comes when someone seems to "skip ahead." Transportation researchers have measured it: studies by <a href="https://itre.ncsu.edu/itre-studying-how-zipper-merges-reduce-congestion-at-sites-across-north-carolina/">NC State's Institute for Transportation Research and Education (ITRE)</a> and state DOTs find the zipper merge can <strong>cut the length of a backup by as much as half</strong> at a lane closure, while keeping traffic moving more smoothly and fairly.`],
      ['When to use it (and when early merging is fine)',`The zipper merge is for <strong>slow, congested traffic</strong> when a lane closes. When traffic is light and moving at highway speed, there's plenty of room to merge early and it doesn't matter. The rule of thumb: <strong>if traffic is backing up, use both lanes to the merge point and take turns;</strong> if it's free-flowing, merge whenever it's safe and convenient.`],
      ['How to do it right',`Two habits make it work. If you're in the <strong>closing lane</strong>, stay in it up to the merge point, then merge one at a time — you're not cutting, you're using the road as designed. If you're in the <strong>through lane</strong>, let one car in ahead of you at the merge point; alternating is the whole point. MileCheck shows lane closures and construction on your route in real time, tied to your mile marker, so you know a merge is coming and where — no last-second surprise.`],
    ],
    faq:[
      ['What is a zipper merge?',`When a lane closes in heavy traffic, drivers use both lanes up to the merge point and then alternate one at a time into the open lane, like the teeth of a zipper. It uses the full road and keeps the backup shorter.`],
      ['Is it rude to drive up to the merge point?',`No — in heavy traffic it's exactly what traffic engineers recommend. Using both lanes to the merge point and taking turns is the zipper merge; merging a mile early actually makes the backup longer and traffic more aggressive.`],
      ['When should you not zipper merge?',`When traffic is light and moving at highway speed. Then there's ample room to merge early and it makes no difference. The zipper merge matters most when traffic is slow and backing up.`],
      ['Does the zipper merge really reduce backups?',`Yes. Research from NC State's Institute for Transportation Research and Education (ITRE) found the zipper merge can cut backup length by as much as half at a lane closure. Using both lanes to the merge point keeps traffic shorter, reduces the speed difference between lanes, and cuts the aggression early merging causes — which is why many state DOTs actively promote it.`],
    ],
    related:`<a href="../highway-driving-tips-for-new-drivers/">Highway tips for new drivers</a> · <a href="../check-road-conditions-before-a-trip/">Check road conditions</a> · <a href="../highway-sign-colors/">Highway sign colors</a>`,
  },
  {
    slug:'sand-vs-salt-vs-brine', eyebrow:'Winter driving',
    title:"Sand vs Salt vs Brine: How Roads Are Treated for Winter",
    h1:"Sand vs salt vs brine: how roads are treated for winter",
    lede:`When a winter storm hits, crews reach for one of three tools — salt, sand, or brine. They work in completely different ways, and knowing the difference explains a lot about what you're driving on.`,
    sections:[
      ['Salt: melts the ice',`<strong>Salt</strong> (rock salt) is the workhorse. It <strong>lowers the freezing point of water</strong>, so ice and snow melt instead of bonding to the pavement. It needs a little moisture and traffic to get working, and it loses effectiveness in extreme cold — below roughly <strong>15°F</strong>, plain salt struggles. It's cheap and effective in most winter conditions, which is why you see it everywhere.`],
      ['Sand: adds traction',`<strong>Sand doesn't melt anything.</strong> It's spread on top of packed snow and ice to give your tires something to grip — pure traction. Crews use it when it's <strong>too cold for salt to work</strong>, or for immediate grip on a hill, a curve, or an intersection. The trade-off is cleanup: sand has to be swept up later and can clog storm drains.`],
      ['Brine: prevents ice before it forms',`<strong>Brine</strong> is salt already dissolved in water — the liquid you see sprayed on the road in stripes <strong>before</strong> a storm arrives. Because it's already wet, it works immediately and sticks to the pavement, keeping snow and ice from <strong>bonding</strong> in the first place — that's called anti-icing. It uses less salt overall and is often cheaper and easier on the environment than dry salt, which is why more agencies pre-treat with it.`],
      ['Which one, and why it matters to you',`Crews mix and match based on temperature, timing, and the road: brine to pre-treat before a storm, salt to melt during it, sand for traction when it's too cold to melt anything. Knowing what's down helps you read the road — a salted road is melting, a sanded one is likely icy underneath. Snowplow and DOT crews log <strong>what they spread and where</strong> for their records; MileCheck's trip log captures the material (sand, salt, or brine) and the mile markers, so that documentation isn't from memory. <a href="../highway-tips-for-new-snowplow-drivers/">More for snowplow operators →</a>`],
    ],
    faq:[
      ['What is the difference between salt and sand on roads?',`Salt melts ice by lowering water's freezing point, so it removes snow and ice. Sand doesn't melt anything — it sits on top of ice and snow to give tires traction. Salt clears the road; sand provides grip when it's too cold to melt.`],
      ['What is road brine?',`Brine is salt dissolved in water, sprayed on roads before a storm. Because it's already liquid, it works immediately and keeps snow and ice from bonding to the pavement — a strategy called anti-icing. It uses less salt than dry rock salt.`],
      ['Why do crews use sand instead of salt sometimes?',`Salt loses effectiveness in extreme cold (below about 15°F) and needs moisture and traffic to work. When it's too cold for salt to melt ice, crews spread sand for immediate traction instead.`],
      ['Why do roads get sprayed before it even snows?',`That's brine — an anti-icing treatment applied before the storm so snow and ice can't bond to the pavement. Pre-treating makes the eventual plowing and salting far more effective and uses less material overall.`],
    ],
    related:`<a href="../highway-tips-for-new-snowplow-drivers/">Highway tips for new snowplow drivers</a> · <a href="../what-is-black-ice/">What is black ice?</a> · <a href="../chains-required-explained/">What "chains required" means</a>`,
  },
  {
    slug:'who-maintains-the-roads', eyebrow:'Highway basics',
    title:"Who Maintains the Roads? Federal, State, County & City",
    h1:"Who maintains the road you're driving on?",
    lede:`The interstate, the county road, the city street, and the road through a national park are all run by different agencies — and it's not always the one you'd guess. Here's who's responsible for what.`,
    sections:[
      ['State DOTs run the highways',`Each state's <strong>Department of Transportation (DOT)</strong> maintains the interstates, US highways, and state routes within its borders — paving, plowing, signing, and posting the mile markers. State DOTs are also who publish the live road-condition and closure data. The <strong>federal government (FHWA)</strong> funds the Interstate System and sets the standards, but it doesn't do the day-to-day maintenance — the states do. (This is exactly why MileCheck works: it pulls together the data 50 state DOTs publish for their highways.)`],
      ['Counties and cities run the local roads',`Below the state system, <strong>county</strong> governments maintain county and rural roads, and <strong>city</strong> public-works departments maintain local streets, signals, and signs in town. That's why a pothole on the interstate goes to the state DOT, but one on your street goes to the city. It's also why detailed live road data usually stops at the state-highway level — local streets aren't centrally reported.`],
      ['The "other" roads: federal land, tribal, and toll',`Some roads answer to none of the above. Roads inside <strong>national parks</strong> (National Park Service) and <strong>national forests</strong> (US Forest Service) are run by those federal agencies. <strong>Tribal</strong> roads on reservations are managed with the Bureau of Indian Affairs. And many <strong>toll roads and turnpikes</strong> are run by a separate toll authority or turnpike commission — not the state DOT — which is why they sometimes have their own signage, apps, and rules.`],
      ['Buses and trains: transit and rail',`Transit is separate again. <strong>Buses</strong> and light rail are run by local or regional <strong>transit agencies.</strong> Passenger <strong>rail</strong> splits up: Amtrak runs intercity trains, regional authorities run commuter rail, and the tracks themselves are mostly owned by private <strong>freight railroads</strong>, overseen federally by the FRA. That's why a highway agency can't tell you when a train will clear a crossing — it's a completely different owner.`],
      ['Who enforces vs who maintains',`A DOT builds and maintains roads; it doesn't write tickets. <strong>Enforcement</strong> is a separate job: <strong>state police or highway patrol</strong> work the highways, <strong>county sheriffs</strong> cover unincorporated areas, and <strong>city police</strong> handle local streets. The rules for the <strong>vehicles</strong> themselves are split too — your state DMV handles registration and licensing, while the federal NHTSA sets vehicle-safety standards.`],
      ['Why it matters on the road',`Knowing who runs a road tells you who to call and what data exists. State-maintained highways are monitored, signed with mile markers, and reported live — which is what MileCheck reads. Off the state system, that coverage thins out. Wherever you are, your mile marker on a highway (or your exact coordinates anywhere) is how you tell someone precisely where you are. <a href="../report-location/">How to report your location →</a>`],
    ],
    faq:[
      ['Who maintains interstate highways?',`The state DOT maintains the interstates within its borders — paving, plowing, signing, and mile markers. The federal government (FHWA) funds and sets standards for the Interstate System but doesn't do the maintenance; the states do.`],
      ["What's the difference between a state, county, and city road?",`State DOTs run interstates, US highways, and state routes. County governments maintain county and rural roads. Cities maintain local streets, signals, and signs. Which agency you contact about a road depends on which of them owns it.`],
      ['Who maintains roads in national parks?',`The federal agency that manages the land — the National Park Service in national parks, the US Forest Service in national forests, and similar agencies elsewhere. These roads are not run by the state DOT.`],
      ['Who is responsible for railroad crossings?',`The railroad that owns the tracks — mostly private freight railroads — along with federal oversight from the FRA. Highway agencies don't control train traffic, which is why they can't tell you when a crossing will clear.`],
      ['Does the DOT give out tickets?',`No. A DOT builds and maintains roads; it doesn't enforce traffic laws. That's the job of the state police or highway patrol on highways, county sheriffs in unincorporated areas, and city police on local streets.`],
    ],
    related:`<a href="../us-highways-vs-interstates/">US highways vs interstates</a> · <a href="../what-is-my-mile-marker/">What is my mile marker?</a> · <a href="../report-location/">Report your location</a>`,
  },
];
// Decision guides ("should I…" pages), drafted by ChatGPT from a brief and source-checked by Claude.
GUIDES.push(...require('./guides/decision-guides-2026-09.cjs'));
GUIDES.push(...require('./guides/decision-guides-batch-2-2026-09.cjs'));
GUIDES.push(...require('./guides/decision-guides-batch-3-canada-2026-09.cjs'));
GUIDES.push(...require('./guides/translations-pa-pt-2026-09.cjs'));
GUIDES.push(...require('./guides/rent-a-car-in-orlando-2026-09-25.cjs'));
// Articles from the Codex batch of 2026-10-02 (copy as written, sourced inline, no FAQ).
GUIDES.push(...require('./guides/articles-2026-10-02.cjs'));
// Fall cross-country guides from HeyCatch Reddit catches, 2026-10-02.
GUIDES.push(...require('./guides/fall-drives-2026-10-02.cjs'));
// Parking brake guide, 2026-10-03 (ChatGPT copy, sources checked by Claude).
GUIDES.push(...require('./guides/parking-brake-2026-10-03.cjs'));
// Move Over laws, 2026-10-03 (ChatGPT copy from Claude's sourced brief, numbers checked by Claude).
GUIDES.push(...require('./guides/move-over-laws-2026-10-03.cjs'));
// Late-November corridor pages for Thanksgiving 2026 (sourced brief, ChatGPT copy).
GUIDES.push(...require('./guides/late-november-2026-10-27.cjs'));

// Language-aware routing (2026-09-25). A guide object may carry lang:'fr' (or 'es', …).
// Identity is lang+slug: English lives at /<slug>/, others at /<lang>/<slug>/.
const baseOf = g => (g.lang && g.lang!=='en') ? `${g.lang}/${g.slug}` : g.slug;
const L = {
  en:{home:'Home',maps:'Maps',cams:'Cameras',us:'United States',ca:'Canada',story:'Story',blog:'Blog',get:'Get the app',
      ctaH:'Know exactly where you are — live',
      ctaP:'Your mile marker shows even offline. Live state DOT feeds and the nearest camera on your route are part of MileCheck Premium and need a connection to update. Runs on CarPlay and Android Auto.',
      qa:'Questions, answered',rel:'Related:',tag:'Mile markers in all 50 US states.',getH:'Get the app',learn:'Learn more',
      mm:'What is my mile marker?',hc:'Highway cameras',mp:'Mountain passes',am:'All maps',help:'Help &amp; legal',fb:'Send feedback',pp:'Privacy policy',
      fine:'Always drive to conditions and follow posted signs.',
      checked:c=>`Facts checked ${c}. Every number links to its source; prices and rules change, so confirm the day you travel.`},
  // pa / pt template strings written by Claude 2026-09-25 — flagged for the native-speaker read.
  pa:{home:'ਮੁੱਖ ਪੰਨਾ',maps:'ਨਕਸ਼ੇ',cams:'ਕੈਮਰੇ',us:'ਅਮਰੀਕਾ',ca:'ਕੈਨੇਡਾ',story:'ਸਾਡੀ ਕਹਾਣੀ',blog:'ਬਲੌਗ',get:'ਐਪ ਲਓ',
      ctaH:'ਹਾਈਵੇ ਉੱਤੇ ਆਪਣੀ ਥਾਂ ਜਾਣੋ',
      ctaP:'MileCheck ਤੁਹਾਡਾ ਨੇੜਲਾ mile marker ਦਿਖਾਉਂਦੀ ਹੈ। ਲਾਈਵ state DOT feeds ਅਤੇ ਨੇੜਲਾ ਕੈਮਰਾ MileCheck Premium ਵਿੱਚ ਹਨ ਅਤੇ ਇਹਨਾਂ ਲਈ ਇੰਟਰਨੈੱਟ ਚਾਹੀਦਾ ਹੈ। CarPlay ਅਤੇ Android Auto ਉੱਤੇ ਚੱਲਦੀ ਹੈ। ਐਪ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਹੈ।',
      qa:'ਸਵਾਲ ਅਤੇ ਜਵਾਬ',rel:'ਹੋਰ ਪੜ੍ਹੋ:',tag:'ਅਮਰੀਕਾ ਦੇ ਸਾਰੇ 50 ਸੂਬਿਆਂ ਵਿੱਚ mile marker।',getH:'ਐਪ ਲਓ',learn:'ਹੋਰ ਜਾਣੋ',
      mm:'ਮੇਰਾ mile marker ਕਿੱਥੇ ਹੈ?',hc:'ਹਾਈਵੇ ਕੈਮਰੇ',mp:'ਪਹਾੜੀ ਦੱਰੇ',am:'ਸਾਰੇ ਨਕਸ਼ੇ',help:'ਮਦਦ',fb:'ਸਾਨੂੰ ਲਿਖੋ',pp:'Privacy policy',
      fine:'ਹਮੇਸ਼ਾ ਹਾਲਾਤ ਮੁਤਾਬਕ ਚਲਾਓ ਅਤੇ ਸੜਕ ਦੇ ਸਾਈਨ ਮੰਨੋ।',
      checked:c=>`ਜਾਣਕਾਰੀ ${c} ਵਿੱਚ ਜਾਂਚੀ ਗਈ। ਨਿਯਮ ਬਦਲਦੇ ਹਨ, ਜਾਣ ਵਾਲੇ ਦਿਨ ਦੁਬਾਰਾ ਵੇਖੋ।`},
  pt:{home:'Início',maps:'Mapas',cams:'Câmeras',us:'Estados Unidos',ca:'Canadá',story:'Nossa história',blog:'Blog',get:'Baixar o app',
      ctaH:'Saiba exatamente onde você está na rodovia',
      ctaP:'O MileCheck mostra o marco de milha mais próximo, mesmo sem sinal. Alertas ao vivo dos DOTs e a câmera mais próxima fazem parte do MileCheck Premium e precisam de conexão. Funciona no CarPlay e no Android Auto. O aplicativo está em inglês.',
      qa:'Perguntas frequentes',rel:'Leia também:',tag:'Marcos de milha nos 50 estados dos EUA.',getH:'Baixar o app',learn:'Saiba mais',
      mm:'Qual é o meu marco de milha? (em inglês)',hc:'Câmeras nas rodovias',mp:'Passagens de montanha',am:'Todos os mapas',help:'Ajuda e termos',fb:'Fale conosco',pp:'Política de privacidade',
      fine:'Dirija sempre de acordo com as condições e siga a sinalização.',
      checked:c=>`Informações verificadas em ${c}. Regras e preços mudam, confirme no dia da viagem.`},
  fr:{home:'Accueil',maps:'Cartes',cams:'Caméras',us:'États-Unis',ca:'Canada',story:'Notre histoire',blog:'Blogue',get:'Obtenir l’application',
      ctaH:'Sachez exactement où vous êtes, en direct',
      ctaP:'MileCheck affiche votre borne en milles ou en kilomètres, même hors connexion. Les alertes routières en direct et la caméra la plus proche font partie de MileCheck Premium et demandent une connexion. Fonctionne avec CarPlay et Android Auto. L’application est en anglais.',
      qa:'Vos questions',rel:'À lire aussi :',tag:'Bornes en milles dans les 50 États américains.',getH:'Obtenir l’application',learn:'En savoir plus',
      mm:'Quelle est ma borne? (en anglais)',hc:'Caméras routières',mp:'Cols de montagne',am:'Toutes les cartes',help:'Aide et mentions légales',fb:'Nous écrire',pp:'Politique de confidentialité',
      fine:'Adaptez toujours votre conduite aux conditions et respectez la signalisation.',
      checked:c=>`Faits vérifiés en ${c}. Chaque chiffre renvoie à sa source. Les prix et les règles changent, vérifiez le jour du départ.`},
};

function faqJsonLd(g){ return JSON.stringify({'@context':'https://schema.org','@type':'FAQPage','mainEntity':g.faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a.replace(/<[^>]+>/g,'')}}))}); }
function articleJsonLd(g){ return JSON.stringify({'@context':'https://schema.org','@type':'Article','headline':g.h1,'author':{'@type':'Organization','name':'MileCheck'},'publisher':{'@type':'Organization','name':'MileCheck'},'inLanguage':g.lang||'en','mainEntityOfPage':'https://milecheckapp.com/'+baseOf(g)+'/'}); }

// Breadcrumb trail for search results (2026-09-25). Guides have no index page, so the
// trail is MileCheck › guide. Other generators use the same MileCheck root name.
function breadcrumbJsonLd(g){ const h=g.h1.replace(/<[^>]+>/g,''); return JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'MileCheck','item':'https://milecheckapp.com/'},{'@type':'ListItem','position':2,'name':g.title||h,'item':'https://milecheckapp.com/'+baseOf(g)+'/'}]}); }

// Affiliate placements (2026-09-25, Leah approved the programs). One box per page, above the
// app CTA, English pages only. rel=sponsored per Google's rules for paid links. Disclosure is
// always on the same box as the link, never in a footer.
const DISCOVER_CARS='https://www.discovercars.com/?a_aid=milecheck';
const AFF_DISCLOSE='MileCheck earns a commission if you book through this link.';
// Baja Bound agreement (2018 PDF, read 2026-09-25): link only, no insurance advice (we are not
// an agent), prominent disclosure, and the Baja Bound name never in titles/meta/keywords.
const BAJA_BOUND='https://www.bajabound.com/quote/?r=milecheckapp';
const bbLink=(t)=>`<a href="${BAJA_BOUND}" target="_blank" rel="sponsored nofollow noopener">${t}</a>`;
const affRental=(lead)=>({h:'Comparing rental prices',p:`${lead} <a href="${DISCOVER_CARS}" target="_blank" rel="sponsored nofollow noopener">Search rentals on Discover Cars</a>.`});
const AFFILIATE_BOX={
  'rental-car-canada-mexico': {h:'Comparing rental prices',p:`Discover Cars compares rental companies in one search. Check the cross-border rules on the specific car before you book. <a href="${DISCOVER_CARS}" target="_blank" rel="sponsored nofollow noopener">Search rentals on Discover Cars</a>.</p><p>Driving into Mexico also needs a Mexican auto policy. Baja Bound sells them online. ${bbLink('Get a quote from Baja Bound')}.`,note:'MileCheck earns a commission if you book or request a quote through these links.'},
  'mexico-car-insurance': {h:'Getting a Mexico policy',p:`Baja Bound sells Mexican auto insurance online. Check what your rental company or your own insurer requires before you buy. ${bbLink('Get a quote from Baja Bound')}.`,note:'MileCheck earns a commission when you request a quote through this link.'},
  'rental-car-toll-pass': affRental('Discover Cars compares rental companies in one search. Toll pass fees differ by company, so check them on the booking page.'),
  'rental-car-insurance-credit-card': affRental('Discover Cars compares rental companies in one search and sells its own coverage. Compare it with your card before you buy anything at the counter.'),
  'rent-a-car-in-nyc': affRental('If you decide a car makes sense, Discover Cars compares rental companies in one search.'),
  'drive-or-fly-los-angeles-las-vegas': affRental('If you drive, Discover Cars compares rental companies in one search.'),
  'drive-or-fly-seattle-portland': affRental('If you drive, Discover Cars compares rental companies in one search.'),
  'drive-or-fly-orlando-miami': affRental('If you drive, Discover Cars compares rental companies in one search.'),
  'driving-in-the-us-foreign-visitor-guide': affRental('Discover Cars compares rental companies in one search.'),
  'drive-into-canada': affRental('If you rent a car in the US, check the rental company\'s cross-border rules for the specific car before you book. Discover Cars compares rental companies in one search.'),
  'drive-into-us-from-canada': affRental('If you rent a car in Canada for a US trip, check the rental company\'s cross-border rules for the specific car before you book. Discover Cars compares rental companies in one search.'),
  // Airalo eSIM card for 'will-my-phone-work-in-canada' and the border pages is prepared but OFF
  // until the Impact application (submitted 10/8) is approved and Leah has the tracking link.
  // To turn on: set AIRALO_URL and add the entry below to AFFILIATE_BOX.
  //   'will-my-phone-work-in-canada': {h:'If your plan does not cover Canada',p:`Airalo sells prepaid eSIM data plans by country. Check that your phone is unlocked and supports eSIM first. <a href="${AIRALO_URL}" target="_blank" rel="sponsored nofollow noopener">See Airalo Canada plans</a>.`,note:'MileCheck earns a commission if you buy through this link.'},
  'rent-a-car-in-orlando': affRental('Discover Cars compares rental companies in one search, including Orlando pickup locations.'),
};

function page(g){
  // Multi-language guides. A guide's translated locales, beyond English — the site has
  // no site-wide i18n, so this stays a per-guide registry rather than a generic system
  // (Leah, 2026-09-02: high-intent safety content people search for in their own
  // language). Each translated page lives at /<lang>/<slug>/ as its own hand-built HTML
  // file (not generated) and MUST be kept in sync with this registry — add the language
  // code here, and it appears in the toggle and hreflang on the English page.
  const TRANSLATIONS = {
    'breakdown-on-the-autobahn': { es: true },
    'driving-in-the-us-foreign-visitor-guide': { es: true, fr: true },
  };
  const LANG_LABEL = { en: 'EN', pa: 'ਪੰਜਾਬੀ', es: 'ES', fr: 'FR', de: 'DE', pt: 'PT', zh: 'ZH', vi: 'VI', ko: 'KO', ar: 'AR' };
  const lang = g.lang || 'en';
  const T = L[lang] || L.en;
  const base = baseOf(g);
  const R = lang==='en' ? '../' : '../../';
  const pairLangs = GUIDES.filter(o=>o.slug===g.slug && (o.lang||'en')!=='en').map(o=>o.lang);
  const hasEn = GUIDES.some(o=>o.slug===g.slug && (o.lang||'en')==='en') || fs.existsSync(path.join(g.slug,'index.html'));
  const allLangs = [...new Set([...(hasEn?['en']:[]), ...Object.keys(TRANSLATIONS[g.slug]||{}), ...pairLangs])];
  const locales = allLangs.length>1 ? allLangs : null;
  const urlFor = l => l==='en' ? `https://milecheckapp.com/${g.slug}/` : `https://milecheckapp.com/${l}/${g.slug}/`;
  const hreflangHtml = locales
    ? locales.map(l=>`  <link rel="alternate" hreflang="${l}" href="${urlFor(l)}">
`).join('')
      + `  <link rel="alternate" hreflang="x-default" href="${urlFor(hasEn?'en':lang)}">
`
    : '';
  // Toggle pills at the top of the article — not a footnote link. Current language is
  // the highlighted pill; every other available translation is a plain link next to it.
  const langSwitchHtml = locales
    ? `    <div class="lang-switch"><span class="lang-switch-globe">&#127760;</span>`
      + locales.map(l=> l===lang ? `<span class="lang-pill active">${LANG_LABEL[l]||l.toUpperCase()}</span>`
          : `<a href="${l==='en'?'/'+g.slug+'/':'/'+l+'/'+g.slug+'/'}" class="lang-pill" hreflang="${l}">${LANG_LABEL[l]||l.toUpperCase()}</a>`).join('')
      + `</div>
`
    : '';
  const langLinkHtml = ''; // superseded by langSwitchHtml

  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const secHtml=g.sections.map(([h,p])=>/^\s*<(!--|p|table|ul|ol|div|figure|h3)/.test(p) ? `    <h2>${h}</h2>\n    ${p}` : `    <h2>${h}</h2>\n    <p>${p}</p>`).join('\n');
  const faqHtml=g.faq.map(([q,a])=>`      <details><summary>${q}</summary><p>${a}</p></details>`).join('\n');
  const t=esc(g.title)+' | MileCheck';
  const desc=esc(g.desc || g.lede.replace(/<[^>]+>/g,'').slice(0,155));
  const figHtml=g.figure?`    <figure class="gfig">${g.figure}</figure>\n`:'';
  const figCss=g.figure?`\n    .gfig{margin:6px 0 24px;}\n    .gfig svg{width:100%;height:auto;display:block;border:1px solid #E5E5E5;border-radius:12px;background:#fff;}\n    .gfig figcaption{font-size:13px;color:#5b6670;text-align:center;margin-top:8px;line-height:1.5;}`:'';
  return `<!DOCTYPE html>
<html lang="${({fr:'fr-CA',pt:'pt-BR'})[lang]||lang}">
<head>
<!-- ga4 --><script async src="https://www.googletagmanager.com/gtag/js?id=G-CDMSB5630W"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-CDMSB5630W',{anonymize_ip:true});document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'';if(/apps\\.apple\\.com|play\\.google\\.com|testflight\\.apple\\.com/.test(h)){gtag('event','store_click',{store:/apple/.test(h)?'app_store':'google_play',page_path:location.pathname});}else if(/^https?:/.test(h)&&!h.includes(location.hostname)){gtag('event','outbound_click',{link_url:h,page_path:location.pathname});}},{capture:true});</script><!-- /ga4 -->
  <meta name="apple-itunes-app" content="app-id=6759212851">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t}</title>
  <meta name="description" content="${desc}">
  <link rel="canonical" href="https://milecheckapp.com/${base}/">
${hreflangHtml}  <meta property="og:title" content="${t}">
  <meta property="og:description" content="${desc}">
  <meta property="og:image" content="https://milecheckapp.com/images/og-banner-light.png">
  <meta property="og:url" content="https://milecheckapp.com/${base}/">
  <meta property="og:type" content="article">
  <link rel="icon" type="image/png" href="${R}images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${R}style.css">
${g.faq && g.faq.length ? `  <script type="application/ld+json">${faqJsonLd(g)}</script>\n` : ''}  <script type="application/ld+json">${articleJsonLd(g)}</script>
  <script type="application/ld+json">${breadcrumbJsonLd(g)}</script>
  <style>
    .art{max-width:760px;margin:0 auto;padding:34px 20px 40px;}
    .art .eyebrow{font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#0f7a4f;margin-bottom:6px;}
    .art h1{font-size:clamp(28px,5vw,42px);line-height:1.12;margin:0 0 14px;}
    .art .lede{font-size:18px;line-height:1.6;color:#3a444d;margin:0 0 22px;}
    .art h2{font-size:23px;margin:30px 0 8px;}
    .art p{font-size:16px;line-height:1.7;color:#2a333b;margin:0 0 14px;}
    .art a{color:#0f7a4f;font-weight:700;text-decoration:none;}
    .art a:hover{text-decoration:underline;}
    .art strong{color:#0E1116;}
    /* Numbered steps. Safety instructions get read under stress, on a roadside,
       one-handed — they must scan as 1-2-3, never as a paragraph (Leah, 2026-09-02).
       The global reset strips list margins/markers, so these are set explicitly. */
    .art ol.steps{list-style:none;counter-reset:step;margin:0 0 18px;padding:0;}
    .art ol.steps li{counter-increment:step;position:relative;padding:0 0 0 46px;margin:0 0 14px;font-size:16px;line-height:1.65;color:#2a333b;}
    .art ol.steps li::before{content:counter(step);position:absolute;left:0;top:1px;width:30px;height:30px;border-radius:50%;background:#0f7a4f;color:#fff;font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;}
    .art ol.steps li strong{color:#0E1116;}
    @media(max-width:520px){ .art ol.steps li{padding-left:40px;} .art ol.steps li::before{width:26px;height:26px;font-size:14px;} }
    .cta{border:1px solid #E5E5E5;border-radius:16px;background:linear-gradient(135deg,#f4fbf7,#ffffff);padding:24px 22px;margin:28px 0;text-align:center;}
    .cta h3{font-size:21px;margin:0 0 8px;}
    .cta p{font-size:15.5px;color:#3a444d;margin:0 auto 14px;max-width:520px;}
    .cta .btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;}
    .cta .btns a{display:inline-block;padding:11px 20px;border-radius:10px;font-weight:700;font-size:14.5px;text-decoration:none;}
    .cta .btns a.primary{background:#0f7a4f;color:#fff;}
    .cta .btns a.ghost{border:1px solid #0F1419;color:#0F1419;}
    .faq details{border:1px solid #E5E5E5;border-radius:12px;background:#fff;padding:14px 18px;margin-bottom:10px;}
    .faq summary{font-weight:700;font-size:16px;cursor:pointer;}
    .faq p{margin:10px 0 0;}
    .g-related{color:#5b6670;font-size:14px;margin-top:26px;}
    .aff{border:1px solid #E5E5E5;border-radius:14px;padding:16px 18px;margin:26px 0 0;background:#fff;}
    .aff h3{font-size:17px;margin:0 0 6px;}
    .aff p{font-size:15.5px;margin:0 0 6px;}
    .aff .aff-note{font-size:12.5px;color:#5b6670;margin:0;}
    .g-dated{font-size:13px;color:#5b6670;margin:2px 0 10px;}
    .g-checked{font-size:13px;color:#5b6670;border-left:3px solid #E5E5E5;padding-left:10px;margin:14px 0 4px;}
    /* Language toggle — pills at the top of the article, current language
       highlighted. Not a footnote link (Leah, 2026-09-02). */
    .lang-switch{display:flex;align-items:center;gap:6px;margin:0 0 16px;}
    .lang-switch-globe{font-size:14px;opacity:.55;margin-right:2px;}
    .lang-pill{display:inline-block;padding:4px 11px;border-radius:20px;font-size:12.5px;font-weight:800;letter-spacing:.02em;text-decoration:none;border:1px solid #E5E5E5;color:#5b6670;}
    a.lang-pill:hover{text-decoration:none;border-color:#0f7a4f;color:#0f7a4f;}
    .lang-pill.active{background:#0f7a4f;color:#fff;border-color:#0f7a4f;}
    .g-related a{color:#0f7a4f;font-weight:700;text-decoration:none;}${figCss}
  </style>
</head>
<body>

  <header class="site-header">
    <div class="container header-inner">
      <a href="${R}index.html" class="brand" style="display:inline-flex;align-items:center;gap:9px;"><img src="${R}assets/app-icon-60.png" alt="" style="width:28px;height:28px;border-radius:7px;flex-shrink:0;">MileCheck</a>
      <button class="nav-toggle" aria-label="Menu"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F1419" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>
      <nav class="primary-nav">
        <a href="${R}index.html">${T.home}</a>
        <a href="${R}maps/">${T.maps}</a>
        <a href="${R}cameras/">${T.cams}</a>
        <a href="${R}states/">${T.us}</a>
        <a href="${R}canada/">${T.ca}</a>
        <a href="${R}index.html#story">${T.story}</a>
        <a href="${R}index.html#b2b">B2B</a>
        <a href="${R}blog/">${T.blog}</a>
        <a href="/get/" class="nav-cta">${T.get}</a>
      </nav>
    </div>
  </header>

  <article class="art">
${langSwitchHtml}    <div class="eyebrow">${g.eyebrow}</div>
${g.dated ? `    <p class="g-dated"><time datetime="${g.dated[0]}">${g.dated[1]}</time></p>\n` : ''}    <h1>${g.h1}</h1>
    <p class="lede">${g.lede}</p>
${(g.checked && !g.dated) ? `    <p class="g-checked">${T.checked(g.checked)}</p>\n` : ''}
${figHtml}${secHtml}

${(lang==='en' && AFFILIATE_BOX[g.slug]) ? `    <aside class="aff"><h3>${AFFILIATE_BOX[g.slug].h}</h3><p>${AFFILIATE_BOX[g.slug].p.replace(/<a href="(https:\/\/www\.(discovercars|bajabound)\.com[^"]*)"/g,(m,u,pn)=>`<a onclick="window.gtag&&gtag('event','affiliate_click',{partner:'${pn}',placement:'guide-box',page_path:location.pathname})" href="${u}"`)}</p><p class="aff-note">${AFFILIATE_BOX[g.slug].note||AFF_DISCLOSE}</p></aside>\n` : ''}
    <div class="cta">
      <h3>${T.ctaH}</h3>
      <p>${T.ctaP}</p>
      <div class="btns">
        <a class="primary" href="${APP}" target="_blank" rel="noopener">iOS App Store</a>
        <a class="ghost" href="${PLAY}" target="_blank" rel="noopener">Google Play</a>
      </div>
    </div>

${g.faq && g.faq.length ? `    <h2 style="margin-top:34px">${T.qa}</h2>
    <div class="faq">
${faqHtml}
    </div>
` : ''}
${g.related ? `    <p class="g-related">${T.rel} ${g.related}</p>` : ''}
  </article>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col footer-col-brand">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;"><img src="${R}assets/app-icon-60.png" alt="MileCheck" style="width:36px;height:36px;border-radius:9px;flex-shrink:0;"><p class="footer-brand" style="margin-bottom:0;">MileCheck</p></div>
          <p class="footer-tagline">${T.tag}</p>
        </div>
        <div class="footer-col">
          <p class="footer-label">${T.getH}</p>
          <ul class="footer-list">
            <li><a href="${APP}" target="_blank" rel="noopener">iOS App Store</a></li>
            <li><a href="${PLAY}" target="_blank" rel="noopener">Google Play</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <p class="footer-label">${T.learn}</p>
          <ul class="footer-list">
            <li><a href="${R}what-is-my-mile-marker/">${T.mm}</a></li>
            <li><a href="${R}cameras/">${T.hc}</a></li>
            <li><a href="${R}passes/">${T.mp}</a></li>
            <li><a href="${R}maps/">${T.am}</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <p class="footer-label">${T.help}</p>
          <ul class="footer-list">
            <li><a href="mailto:feedback@milecheckapp.com">${T.fb}</a></li>
            <li><a href="https://milecheckapp.com/milecheck-privacy/">${T.pp}</a></li>
          </ul>
        </div>
      </div>
      <p class="footer-fineprint">&copy; 2026 MileCheck LLC. ${T.fine}</p>
      <p class="footer-fineprint footer-disclosure">MileCheck is a participant in the Amazon Services LLC Associates Program. As an Amazon Associate I earn from qualifying purchases.</p>
    </div>
  </footer>

<script>(function(){var t=document.querySelector(".nav-toggle"),n=document.querySelector(".primary-nav");if(t&&n){t.addEventListener("click",function(){n.classList.toggle("open");});document.addEventListener("click",function(e){if(!e.target.closest(".header-inner"))n.classList.remove("open");})}})();</script>
</body>
</html>`;
}

const ONLY=process.argv.slice(2).filter(a=>!a.startsWith('-'));
let n=0;
for(const g of GUIDES){
  if(ONLY.length && !ONLY.includes(g.slug)) continue;
  const dir=baseOf(g);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),page(g));
  n++;
  console.log('wrote '+baseOf(g)+'/index.html  ('+g.title+')');
}
console.log('\nGenerated '+n+' guide pages.');
