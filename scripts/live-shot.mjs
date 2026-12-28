import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { chromium } from 'playwright-core';
const T={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
http.createServer((q,r)=>{let f=path.join('.',decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/')||f==='.')f+='index.html';if(!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(8123);
const put=(n,s)=>{const b=zlib.gzipSync(s).toString('base64');for(let i=0,k=0;i<b.length;i+=3000,k++)console.log(`@@${n}@@${k}@@${b.slice(i,i+3000)}`);};
const b=await chromium.launch({channel:'chrome'});
for(const [n,u] of [['storm','/is-i-80-open-donner-pass/'],['donner','/passes/donner/'],['echo','/passes/echo-summit/']]){
 const c=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true,timezoneId:'America/Los_Angeles'}),p=await c.newPage();
 p.on('pageerror',e=>console.log('PAGEERR',n,e.message)); p.on('requestfailed',q=>{if(/ca\.gov|weather|milecheckapp/.test(q.url()))console.log('FAILED',n,q.url().slice(0,120),q.failure()?.errorText);});
 const t=Date.now(); await p.goto('http://localhost:8123'+u,{waitUntil:'domcontentloaded'}); await p.waitForTimeout(12000);
 console.log('LIVE',n,JSON.stringify(await p.$$eval('.mc-si',e=>e.map(x=>({read:x.dataset.read,text:x.innerText.replace(/\s+/g,' ').slice(0,900),imgs:[...x.querySelectorAll('img')].map(i=>i.naturalWidth)})))),'width',await p.evaluate(()=>document.documentElement.scrollWidth));
 put('live_'+n,await p.screenshot({type:'jpeg',quality:70}));
 const h=await p.$('.mc-si'); put('live_'+n+'_box',await h.screenshot({type:'jpeg',quality:70}));
 await c.close();}
await b.close(); process.exit(0);
