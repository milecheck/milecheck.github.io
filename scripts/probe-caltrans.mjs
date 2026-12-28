import zlib from 'node:zlib';
const UA='MileCheck-ClosureCheck/1.0 (+https://milecheckapp.com)';
const out=(n,v)=>{const b=zlib.gzipSync(typeof v==='string'?v:JSON.stringify(v)).toString('base64');for(let i=0,k=0;i<b.length;i+=20000,k++)console.log(`@@${n}@@${k}@@${b.slice(i,i+20000)}`);};
const get=async(n,u,f)=>{try{const r=await fetch(u,{headers:{'User-Agent':UA,Origin:'https://milecheckapp.com'},signal:AbortSignal.timeout(60000)});const h={};for(const k of ['access-control-allow-origin','cache-control','last-modified','date','content-type','age'])h[k]=r.headers.get(k);console.log('HEAD',n,r.status,u,JSON.stringify(h));const t=await r.text();let j;try{j=JSON.parse(t);}catch{j=t;}out(n,f?f(j):j);return j;}catch(e){console.log('ERR',n,u,e.message);}};
const road=/^(I-80|US-50)$/;
await get('cc3','https://cwwp2.dot.ca.gov/data/d3/cc/ccStatusD03.json');
await get('lcs3','https://cwwp2.dot.ca.gov/data/d3/lcs/lcsStatusD03.json',j=>({n:j.data.length,data:j.data.filter(x=>road.test((x.lcs.location.begin||{}).beginRoute||''))}));
await get('cms3','https://cwwp2.dot.ca.gov/data/d3/cms/cmsStatusD03.json',j=>({n:j.data.length,data:j.data.filter(x=>road.test(x.cms.location.route))}));
for(const s of ['CA','NV']){await get('inc'+s,'https://api.milecheckapp.com/incidents?state='+s,j=>({...j,'incident-reports':(j['incident-reports']||[]).filter(a=>/80|50/.test((a.location||{})['route-id']||''))}));}
await get('cond','https://api.milecheckapp.com/conditions?state=CA');
for(const [n,la,lo] of [['donner',39.3155,-120.3280],['echo',38.8131,-120.0297]]){
 const p=await get('pt_'+n,`https://api.weather.gov/points/${la},${lo}`);
 await get('al_'+n,`https://api.weather.gov/alerts/active?point=${la},${lo}`);
 if(p&&p.properties){await get('fc_'+n,p.properties.forecast);await get('gr_'+n,p.properties.forecastGridData,j=>{const q=j.properties;return {updateTime:q.updateTime,elevation:q.elevation,snowfallAmount:q.snowfallAmount,windGust:q.windGust,snowLevel:q.snowLevel,iceAccumulation:q.iceAccumulation};});}
}
for(const o of ['STO','REV']){const l=await get('list_'+o,`https://api.weather.gov/products/types/AFD/locations/${o}`,j=>(j['@graph']||[]).slice(0,2));const id=l&&l['@graph']&&l['@graph'][0].id;if(id)await get('afd_'+o,`https://api.weather.gov/products/${id}`);}
await get('raw','https://raw.githubusercontent.com/milecheck/milecheck.github.io/main/data/gas-prices.json',j=>typeof j);
await get('roads80','https://roads.dot.ca.gov/roadscell.php?roadnumber=80');
await get('roads50','https://roads.dot.ca.gov/roadscell.php?roadnumber=50');
