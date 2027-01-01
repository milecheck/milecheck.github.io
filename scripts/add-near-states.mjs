// State road conditions maps show alerts in every state and province in view, not only their own (Leah, 2026-12-31).
// The drawing is in assets/near-states.js. This wires it into each page's map script, and lets /closures/ show
// the whole US and Canada at once. Idempotent. Runs after sky-road-pages.mjs.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const TAG = '<!-- near-states --><script src="/assets/near-states.js?v=20261231"></script>\n';
// These pages need the map-kit.js that knows near:'XX', not a copy a visitor's browser kept.
const fresh = (t) => t.replace(/map-kit\.js\?v=[^"]+/g, 'map-kit.js?v=20261231b');
let n = 0; const skipped = [];
for (const d of readdirSync('road-conditions')) {
  const f = `road-conditions/${d}/index.html`; if (!existsSync(f)) continue;
  let s = readFileSync(f, 'utf8'); const o = s;
  if (s.includes('<!-- near-states -->')) { s = fresh(s); if (s !== o) { writeFileSync(f, s); n++; } continue; }
  if (!s.includes('MCRoadNow.feed(d)') || !s.includes('<!-- sky:js -->')) { skipped.push(d); continue; } // hub and province pages: older script
  const swap = (a, b, times = 1) => { const c = s.split(a).length - 1; if (c !== times) throw new Error(`${f}: ${c} of ${a.slice(0, 70)}`); s = s.split(a).join(b); };
  // Two parents, so the page's own switches cover the page's state and the others together.
  swap("var layer=L.layerGroup().addTo(map),workLayer=L.layerGroup(),", "var mainAll=L.layerGroup().addTo(map),workAll=L.layerGroup(),layer=L.layerGroup().addTo(mainAll),workLayer=L.layerGroup().addTo(workAll),");
  swap('workLayer.addTo(map);else map.removeLayer(workLayer)', 'workAll.addTo(map);else map.removeLayer(workAll)');
  swap("color:'#cf3320',layer:layer}", "color:'#cf3320',layer:mainAll}");
  swap("color:'#F59E0B',layer:workLayer}", "color:'#F59E0B',layer:workAll}");
  swap('window.mcExtraLayers={state:ST,', 'window.mcExtraLayers={near:ST,');
  swap("if(x.state!=='US-'+ST||x.isRx", 'if(x.isRx');
  swap('this state only, prescribed burns left out', 'prescribed burns left out');
  const pop = /\n {4}m\.bindPopup\(('<div class="fpop">.*<\/div>'),\{maxHeight:260,maxWidth:320\}\);\n/.exec(s); if (!pop) throw new Error(`${f}: popup`);
  swap(pop[0], '\n    m.bindPopup(popup(a),{maxHeight:260,maxWidth:320});\n');
  const rep = /var list=d\['incident-reports'\]\.map\(function\(r\)(\{.*?future:future\};\})\);/.exec(s); if (!rep) throw new Error(`${f}: report`);
  swap(rep[0], "var list=d['incident-reports'].map(report);");
  swap('var markers={};\nfunction render(list){', `function report(r)${rep[1].replace(/future:future\};\}$/, "future:future,end:ends(r)};}")}\nfunction ends(r){var v=r['end-time'];if(!v)return null;var d=typeof v==='number'?new Date(v<1e12?v*1000:v):new Date(v);return isNaN(d)?null:d;}\nfunction popup(a){return ${pop[1]};}\nvar markers={};\nfunction render(list){`);
  swap('load();loadPlows();setInterval(load,300000);', 'load();loadPlows();setInterval(load,300000);\nif(window.MCNearStates)MCNearStates({map:map,home:ST,worker:WORKER,parse:report,popup:popup,main:mainAll,work:workAll});\n');
  swap('More on the map: tap the layers button at the top left of the map.', 'Zoom out to see nearby states, or all of the US and Canada. For more, tap the layers button at the top left of the map.');
  swap('<!-- sky:js -->', TAG + '<!-- sky:js -->');
  s = fresh(s);
  if (s !== o) { writeFileSync(f, s); n++; }
}
{
  const f = 'closures/index.html'; let s = readFileSync(f, 'utf8');
  if (!s.includes('/* near-states */')) {
    const swap = (a, b, times = 1) => { const c = s.split(a).length - 1; if (c !== times) throw new Error(`${f}: ${c} of ${a.slice(0, 70)}`); s = s.split(a).join(b); };
    swap('"TX":[25.8,-106.7,36.5,-93.5]};', '"TX":[25.8,-106.7,36.5,-93.5],"BC":[48.3,-139.06,60,-114.03],"AB":[48.99,-120,60,-110],"MB":[49,-102,60,-89],"QC":[45,-79.8,62,-57.1]}; /* near-states */');
    const nm = /const NAMES=\{[^}]*\}/.exec(s)[0]; if (!/BC:/.test(nm)) swap(nm, nm.slice(0, -1) + ',BC:"British Columbia",AB:"Alberta",MB:"Manitoba",QC:"Quebec"}');
    swap("if(NAMES[c.st]) out.push('<a target=\"_blank\" rel=\"noopener\" href=\"/road-conditions/' + stSlug(c.st) + '/\">' + NAMES[c.st] + ' road conditions</a>');", "if(NAMES[c.st]) out.push('<a target=\"_blank\" rel=\"noopener\" href=\"/road-conditions/' + (c.st==='QC'?'canada':stSlug(c.st)) + '/\">' + (c.st==='QC'?'Canada':NAMES[c.st]) + ' road conditions</a>');");
    // Every place in view, six feeds at a time, drawing as they arrive.
    swap('{cache:"no-store"},pd=>', '{},pd=>');
    const a = s.indexOf('let busy=false;\nasync function loadClosures(){'), b = s.indexOf('let mvTimer=null;'); if (a < 0 || b < a) throw new Error('closures loader');
    s = s.slice(0, a) + `let run=0,LOADING=false;
async function loadClosures(){
  const me=++run, sts=statesInView(), lists={}, failed=new Set(), todo=sts.slice();
  const show=()=>{FAILED_STATES=failed;CLOSURES=Object.values(lists).flat();render();};
  LOADING=true;
  const one=async()=>{while(todo.length&&me===run){const st=todo.shift(),r=await closuresFor(st);if(!r.ok)failed.add(st);lists[st]=r.list||[];}};
  // What is already here goes up at once, so a pan never blanks the map.
  sts.forEach(st=>{if(clCache[st])lists[st]=clCache[st].list;}); show();
  const tick=setInterval(()=>{if(me===run)show();},500);
  await Promise.all([one(),one(),one(),one(),one(),one()]);
  clearInterval(tick);
  if(me===run){LOADING=false;show();}
}
` + s.slice(b);
    const g1 = s.indexOf('  if(z<5&&!PICKED){'), g2 = s.indexOf('  const b=map.getBounds();\n  const inView=CLOSURES'); if (g1 < 0 || g2 < g1) throw new Error('closures gate');
    s = s.slice(0, g1) + s.slice(g2);
    swap('function render(){\n  clLayer.clearLayers();', `const clCanvas=L.canvas({padding:.3,tolerance:('ontouchstart' in window)?10:3});\nfunction render(){\n  if(map._popup&&map.hasLayer(map._popup)&&map._popup._source&&clLayer.hasLayer(map._popup._source))return;\n  clLayer.clearLayers();`);
    swap(`L.marker([c.lat,c.lon],{icon:L.divIcon({className:'',html:'<div class="cl-ic">⛔</div>',iconSize:[26,26],iconAnchor:[13,13]})})`, "L.circleMarker([c.lat,c.lon],{renderer:clCanvas,mi:'closure',radius:7,color:'#fff',weight:1.5,fillColor:'#DC2626',fillOpacity:.95})");
    swap('Pick a state or zoom in. Closures load one state at a time.</span>', 'Loading closures…</span>');
    swap('  } else {\n    bs.className="bigstatus off";bs.textContent="";', '  } else if(LOADING&&!CLOSURES.length){\n    bs.className="bigstatus hint";bs.textContent="Loading closures…";\n  } else {\n    bs.className="bigstatus off";bs.textContent="";');
    swap('weather alerts for one state at a time.</p>', 'weather alerts for each state.</p>');
    if (/\bbusy\b/.test(s.slice(s.indexOf('let run=0,LOADING'), s.indexOf('let mvTimer')))) throw new Error('busy');
    writeFileSync(f, s); n++;
  }
  const t = fresh(s); if (t !== s) { writeFileSync(f, t); n++; }
}
console.log(`near states: ${n} pages changed, left alone: ${skipped.join(', ')}`);
