import { createRequire } from 'node:module';
const fix=createRequire(import.meta.url)('../assets/caltrans-lanes.js').fix;
const g=async u=>(await fetch(u,{headers:{'User-Agent':'MileCheck-ClosureCheck/1.0'}})).json();
const f=fix(await g('https://api.milecheckapp.com/incidents?state=CA'));
const m=new Map(f['incident-reports'].map(a=>[a.id,a]));
const rows=(await Promise.all([1,2,3,4,5,6,7,8,9,10,11,12].map(async d=>(await g(`https://cwwp2.dot.ca.gov/data/d${d}/lcs/lcsStatusD${String(d).padStart(2,'0')}.json`)).data))).flat().map(r=>r.lcs);
const now=Date.now()/1e3; let st={};
for(const l of rows){const c=l.closure,t=c.closureTimestamp;const act=+t.closureStartEpoch<=now&&(t.isClosureEndIndefinite==='true'||+t.closureEndEpoch>=now);if(!act)continue;const k=[c.code1097?.isCode1097,c.code1098?.isCode1098,c.code1022?.isCode1022].join('/');st[k]=(st[k]||0)+1;
 const a=m.get('CA-LCS-'+l.index); if(a&&a['event-type-id']==='CL') console.log(l.index,l.location.begin.beginRoute,l.location.travelFlowDirection,l.location.begin.beginLocationName,'|',c.typeOfClosure,c.lanesClosed,c.totalExistingLanes,c.facility,c.typeOfWork,'|',JSON.stringify([t,c.code1097,c.code1098,c.code1022,l.recordTimestamp]));}
console.log('active 1097/1098/1022',st);
const x=rows.find(l=>l.index.startsWith('C5HA'));console.log(JSON.stringify(x,null,1));
