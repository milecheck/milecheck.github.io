const S='AL AK AZ AR CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY BC AB ON'.split(' ');
const LANE=/\b(one|two|right|left|center|middle|single|outside|inside|\d+(?:st|nd|rd|th)?|\d+ of \d+) (?:\w+ )?lanes? (?:is |are |will be )?(?:closed|blocked|closure)|\blane (?:closure|closed|restriction)|\bshoulder (?:closed|closure|work)|alternating (?:lanes|traffic)|one[- ]lane (?:road|traffic|bridge)|open to one lane/i;
const FULL=/\b(?:road|roadway|highway|hwy|route|pass|bridge|all lanes|both directions|both lanes)\b[^.;]{0,40}\b(?:closed|closure|blocked)|closed (?:to (?:all )?traffic|in both|for (?:the )?(?:winter|season))|full closure|all (?:\w+ )?lanes|road closed|closed road|detour/i;
for(const s of S){try{const j=await (await fetch('https://api.milecheckapp.com/incidents?state='+s,{headers:{'User-Agent':'MileCheck-ClosureCheck/1.0'},signal:AbortSignal.timeout(60000)})).json();
const now=Date.now();const cl=(j['incident-reports']||[]).filter(a=>a['event-type-id']==='CL');
const bad=cl.filter(a=>{const t=[a.headline,a.description,a['impact-desc']].join(' | ');return LANE.test(t)&&!FULL.test(t)});
const old=cl.filter(a=>Date.parse(a['end-time']||'')<now);
console.log(s,j.source_status,'closures',cl.length,'lane-only words',bad.length,'past end',old.length);
for(const a of bad.slice(0,6))console.log('   ',a.location?.['route-id'],a.location?.['location-name'],'|',a.headline,'|',String(a.description).slice(0,220),'|',a['impact-desc'],'|',a['start-time'],a['end-time']);
}catch(e){console.log(s,'ERR',e.message)}}
