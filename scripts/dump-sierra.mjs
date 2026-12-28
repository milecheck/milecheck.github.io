import fs from 'fs'; import zlib from 'zlib'; import {createRequire} from 'module'; const S=createRequire(import.meta.url)('../assets/sierra-live.js');
const put=(n,s)=>{const b=zlib.gzipSync(s).toString('base64');for(let i=0,k=0;i<b.length;i+=3000,k++)console.log(`@@${n}@@${k}@@${b.slice(i,i+3000)}`);};
for(const [n,f] of [['donner','passes/donner'],['echo','passes/echo-summit'],['storm','is-i-80-open-donner-pass']])put(n,fs.readFileSync(f+'/index.html'));
for(const k of ['roads80','roads50']){const r=await fetch(`https://roads.dot.ca.gov/roadscell.php?roadnumber=${k.slice(5)}`);put(k,await r.text());}
const cams=S.ROADS; for(const k of ['donner','echo'])for(const [name,id] of cams[k].cams){const r=await fetch(`https://cwwp2.dot.ca.gov/data/d3/cctv/image/${id}/${id}.jpg`);const b=Buffer.from(await r.arrayBuffer());console.log('CAM',id,r.status,r.headers.get('last-modified'),b.length);if(b.length<90000)put('cam_'+id,b);}
for(const [k,u] of [['ccraw','https://cwwp2.dot.ca.gov/data/d3/cc/ccStatusD03.json'],['al','https://api.weather.gov/alerts/active?zone=CAZ072,CAZ069']]){const r=await fetch(u,{headers:{'user-agent':'milecheck-status-check'}});put(k,await r.text());}
