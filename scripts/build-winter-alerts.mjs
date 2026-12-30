// Builds /data/holiday-winter-alerts.json: active NWS winter alerts near the 5 Christmas corridors.
// Run by the GitHub Action .github/workflows/holiday-winter-alerts.yml (hourly) once it is turned on.
import fs from 'node:fs';
const UA = 'MileCheck holiday-map (info@milecheckapp.com)';
const EVENTS = ['Winter Storm Warning','Winter Storm Watch','Winter Weather Advisory','Blizzard Warning','Ice Storm Warning'];
const CORR = ['i-5','i-40','i-70','i-80','i-90'];
const BUF_MI = 25;
const get = async u => { for (let t=0;t<3;t++){ const r=await fetch(u,{headers:{'User-Agent':UA,Accept:'application/geo+json'}}); if(r.ok) return r.json(); await new Promise(s=>setTimeout(s,1500)); } throw new Error('NWS fetch failed '+u); };
// corridor lines = data/christmas-corridor-lines.json, built from MileCheck mile marker data ([lat,lon] points)
const lines = JSON.parse(fs.readFileSync('data/christmas-corridor-lines.json','utf8'));
const R=3958.8, rad=x=>x*Math.PI/180;
function distSeg(p,a,b){ // equirectangular, fine at this scale
  const k=Math.cos(rad(p[0])), P=[p[1]*k,p[0]], A=[a[1]*k,a[0]], B=[b[1]*k,b[0]];
  const dx=B[0]-A[0], dy=B[1]-A[1], L=dx*dx+dy*dy; let t=L?((P[0]-A[0])*dx+(P[1]-A[1])*dy)/L:0; t=Math.max(0,Math.min(1,t));
  return Math.hypot(P[0]-A[0]-t*dx,P[1]-A[1]-t*dy)*rad(1)*R; }
const near=(pt,c)=>{const L=lines[c]; if(L.length<2) return distSeg(pt,L[0],L[0])<BUF_MI; for(let i=1;i<L.length;i++) if(distSeg(pt,L[i-1],L[i])<BUF_MI) return true; return false;};
function simplify(ring,tol=0.04){ const out=[ring[0]]; for(const p of ring){const q=out[out.length-1]; if(Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])>tol) out.push([+p[0].toFixed(3),+p[1].toFixed(3)]);} return out; }
// NWS zone shapes come as Polygon, MultiPolygon or GeometryCollection (a mix, sometimes with lines or points in it).
// A GeometryCollection has no .coordinates, and one of them stopped this job from Dec 22 to 23, 2026.
const polysOf = g => !g ? [] : g.type==='Polygon' ? [g.coordinates] : g.type==='MultiPolygon' ? g.coordinates : g.type==='GeometryCollection' ? (g.geometries||[]).flatMap(polysOf) : [];
const alerts = await get('https://api.weather.gov/alerts/active?event='+encodeURIComponent(EVENTS.join(',')));
const zoneCache={}, out=[], zones={};
for (const f of alerts.features) {
  const p=f.properties; const zs=[]; const corr=new Set();
  const geoms = f.geometry ? [[p.id,f.geometry]] : [];
  for (const z of (f.geometry?[]:p.affectedZones)) { zoneCache[z]??=await get(z).catch(()=>null); if(zoneCache[z]?.geometry) geoms.push([z.split('/').pop(),zoneCache[z].geometry]); }
  for (const [id,g] of geoms) { const polys=polysOf(g).filter(poly=>poly?.[0]?.length); if(!polys.length){ console.warn('no shape for',id,g.type); continue; }
    const cc=CORR.filter(c=>polys.some(poly=>poly[0].some(([lo,la])=>near([la,lo],c)))); if(!cc.length) continue; // keep only zones that touch a corridor
    cc.forEach(c=>corr.add(c)); zs.push(id); zones[id]??=polys.map(poly=>simplify(poly[0])); }
  if (!zs.length) continue;
  out.push({ event:p.event, level: /Warning/.test(p.event)?'warning':/Watch/.test(p.event)?'watch':'advisory',
    area:p.areaDesc, start:(p.onset||p.effective).slice(0,10), end:(p.ends||p.expires).slice(0,10), corridors:[...corr], zones:zs });
}
fs.mkdirSync('data',{recursive:true});
fs.writeFileSync('data/holiday-winter-alerts.json', JSON.stringify({updated:new Date().toISOString(), source:'National Weather Service, api.weather.gov/alerts/active', alerts:out, zones}));
console.log(out.length,'alerts near corridors of',alerts.features.length,'| zones fetched',Object.keys(zoneCache).length);
