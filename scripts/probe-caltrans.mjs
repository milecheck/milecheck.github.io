import zlib from 'node:zlib';
const UA='MileCheck-ClosureCheck/1.0 (+https://milecheckapp.com)';
const out=(n,v)=>{const b=zlib.gzipSync(typeof v==='string'?v:JSON.stringify(v)).toString('base64');for(let i=0,k=0;i<b.length;i+=20000,k++)console.log(`@@${n}@@${k}@@${b.slice(i,i+20000)}`);};
const get=async(n,u,f)=>{try{const r=await fetch(u,{headers:{'User-Agent':UA,Origin:'https://milecheckapp.com'},signal:AbortSignal.timeout(60000)});const h={};for(const k of ['access-control-allow-origin','cache-control','last-modified','date','content-type','age'])h[k]=r.headers.get(k);console.log('HEAD',n,r.status,u,JSON.stringify(h));const t=await r.text();let j;try{j=JSON.parse(t);}catch{j=t;}out(n,f?f(j):j);return j;}catch(e){console.log('ERR',n,u,e.message);}};
const road=/^(I-80|US-50)$/;

await get('cc3','https://cwwp2.dot.ca.gov/data/d3/cc/ccStatusD03.json');
await get('lcs3','https://cwwp2.dot.ca.gov/data/d3/lcs/lcsStatusD03.json');
await get('cms3','https://cwwp2.dot.ca.gov/data/d3/cms/cmsStatusD03.json');
const c=await get('cctv3','https://cwwp2.dot.ca.gov/data/d3/cctv/cctvStatusD03.json',j=>({n:j.data.length,data:j.data.filter(x=>road.test(x.cctv.location.route))}));
for(const x of c.data.map(x=>x.cctv).filter(x=>road.test(x.location.route)&&((x.location.route==='I-80'&&+x.location.milepost>150)||(x.location.route==='US-50'&&+x.location.milepost>80)))){
 const u=x.imageData.static.currentImageURL;try{const r=await fetch(u,{method:'HEAD',headers:{'User-Agent':UA,Origin:'https://milecheckapp.com'},signal:AbortSignal.timeout(20000)});console.log('IMG',x.location.route,x.location.direction,x.location.milepost,x.location.locationName,x.inService,r.status,r.headers.get('last-modified'),r.headers.get('access-control-allow-origin'),r.headers.get('content-length'),u);}catch(e){console.log('IMGERR',u,e.message)}
}
for(const n of [80,50,89,267])await get('roads'+n,'https://roads.dot.ca.gov/roadscell.php?roadnumber='+n);
const d2=await get('cc10','https://cwwp2.dot.ca.gov/data/d10/cc/ccStatusD10.json',j=>j.data.slice(0,3));
