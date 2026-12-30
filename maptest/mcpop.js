// Shared map card (popup) builder for the smart map test pages. Used by maptest/compare and maptest/nav.
(function(){if(!document.getElementById('mcp-css')){const st=document.createElement('style');st.id='mcp-css';st.textContent='.mcp-chip{display:inline-flex;align-items:center;gap:5px;font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#fff;border-radius:4px;padding:2px 7px;margin-bottom:7px}\n.mcp-t{font-size:14px;font-weight:700;margin:0 20px 2px 0;overflow-wrap:anywhere}.mcp-v{font-size:26px;font-weight:800;line-height:1.1;margin:4px 0 2px;letter-spacing:-.01em}.mcp-v small{font-size:11px;font-weight:600;color:#5b6470;margin-left:5px;letter-spacing:0}\n.mcp-l{font-size:12px;font-weight:600;color:#14532d;margin-top:2px;overflow-wrap:anywhere}.mcp-d{font-size:12px;color:#44504a;margin-top:3px}.mcp-ln{border-top:1px solid #e3e7e4;padding-top:4px;margin-top:5px}.mcp-s{font-size:11px;font-style:italic;color:#7b857f;margin-top:7px}.mcp-i{display:block;width:100%;max-width:100%;margin-top:7px;border-radius:6px}';document.head.appendChild(st)}})();
window.MCPop=(function(){const E=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 function html(o){return '<div class="mcp-chip" style="background:'+E(o.color||'#475569')+'">'+E(o.chip||'')+'</div><div class="mcp-t">'+E(o.title)+'</div>'+(o.value?'<div class="mcp-v">'+E(o.value)+(o.unit?'<small>'+E(o.unit)+'</small>':'')+'</div>':'')+(o.loc?'<div class="mcp-l">'+E(o.loc)+'</div>':'')+(o.detail?'<div class="mcp-d">'+E(o.detail)+'</div>':'')+(o.lines&&o.lines.length?o.lines.map(function(l){return '<div class="mcp-d mcp-ln"><b>'+E(l.h)+'</b>'+(l.t?'<br>'+E(l.t):'')+'</div>'}).join(''):'')+(o.img?'<img class="mcp-i" src="'+E(o.img)+'" alt="Camera view" loading="lazy">':'')+(o.source?'<div class="mcp-s">'+E(o.source)+'</div>':'')}
 // Turns the {t,d} text the data layers carry into the card fields.
 function fromTD(t,d,color){const parts=String(d||'').split(/(?<=[.])\s+/).map(x=>x.replace(/\.$/,'')).filter(Boolean);let value='',unit='',loc='',detail=[],source='';
  parts.forEach((p,i)=>{if(/^(FHWA|OpenStreetMap|Source)/i.test(p)||/use the sign|use the tons/i.test(p)&&/FHWA/.test(p)){source=p.replace(/;\s*use the sign/i,'. Use the sign.')}
   else if(/under the bridge/i.test(p)&&!value){const m=p.match(/^(.*?)\s+under the bridge/i);value=m?m[1]:p;unit='under the bridge'}
   else if(/on the deck/i.test(p)){detail.push(p.replace(/on the deck/i,'on the deck'))}
   else if(i===0&&/ over /.test(p))loc=p;else detail.push(p)});
  if(/Use the tons on the sign/i.test(detail.join('. '))){detail=detail.filter(x=>!/Use the tons/i.test(x));source='Use the tons on the sign'}
  if(!loc&&!value&&detail.length)loc=detail.shift();
  return html({chip:/bridge/i.test(t)?'Bridge':/crash|closed|closure|work|hazard|wx|condition/i.test(t)?'Alert':'Place',color:color,title:t,value:value,unit:unit,loc:loc,detail:detail.join('. '),source:source})}
 return{html,fromTD}})();

// Popup safety net: every maplibre card on these test pages is always fully on screen and closable.
// Adds a 44px close X inside the card (sticky, so it stays put while the card scrolls), a Close button on tall
// cards, Escape to close, a max height (about 60% of the map), a 320px image cap on wide screens, and an auto-pan
// so the card clears the search bar and the map edges. Cards routed into the side panel (side-cards.js) are skipped.
(function(){
 if(document.getElementById('mcp-fit-css'))return;
 var st=document.createElement('style');st.id='mcp-fit-css';
 st.textContent='.maplibregl-popup{z-index:9}.maplibregl-popup-close-button{display:none!important}'
 +'.maplibregl-popup-content.mcp-fit{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding-top:10px}'
 +'.mcp-x{position:sticky;top:0;float:right;width:44px;height:44px;margin:-10px -10px -24px 6px;border:0;border-radius:0 12px 0 12px;background:rgba(255,255,255,.96);color:#111;font:400 30px/44px -apple-system,sans-serif;text-align:center;cursor:pointer;z-index:2;padding:0;box-shadow:-1px 1px 4px rgba(0,0,0,.18)}'
 +'.mcp-x:focus-visible{outline:3px solid #2563eb}'
 +'.mcp-cl{display:none;width:100%;min-height:44px;margin-top:10px;border:1px solid #cbd5d0;border-radius:8px;background:#f1f5f2;color:#111;font:700 14px -apple-system,sans-serif;cursor:pointer}'
 +'.mcp-fit.mcp-tall .mcp-cl{display:block}'
 +'.mcp-fit .mcp-t{margin-right:40px}.mcp-fit img{max-width:320px}@media(max-width:600px){.mcp-fit img{max-width:100%!important;width:100%!important}}';
 document.head.appendChild(st);
 function hook(){
  if(!window.maplibregl||maplibregl.Popup.prototype._mcFit)return !!window.maplibregl;
  var P=maplibregl.Popup.prototype,add=P.addTo;
  P.addTo=function(m){
   var r=add.call(this,m);
   try{if(m&&!m._mcSide&&this._map===m)setup(this,m)}catch(e){}
   return r};
  P._mcFit=true;return true}
 function inset(m){
  var c=m.getContainer(),cr=c.getBoundingClientRect(),top=12,bot=12;
  ['top','search','srch'].forEach(function(id){var el=document.getElementById(id);if(!el||el.offsetParent===null)return;var r=el.getBoundingClientRect();if(r.bottom>cr.top&&r.top<cr.top+cr.height*.4)top=Math.max(top,r.bottom-cr.top+12)});
  Array.prototype.forEach.call(c.querySelectorAll('input[type=search],input[type=text]'),function(el){var r=el.getBoundingClientRect();if(r.height&&r.bottom>cr.top&&r.top<cr.top+cr.height*.4&&el.offsetParent)top=Math.max(top,Math.min(r.bottom-cr.top+12,cr.height*.4))});
  return {cr:cr,top:top,bot:bot,side:12}}
 function fit(p,m,tries){
  var el=p.getElement&&p.getElement();if(!el||!p._map)return;
  var ct=el.querySelector('.maplibregl-popup-content'),I=inset(m),H=I.cr.height;
  ct.style.maxHeight=Math.max(140,Math.min(H*.6,H-I.top-I.bot))+'px';
  ct.classList.toggle('mcp-tall',ct.scrollHeight>ct.clientHeight+4||!!ct.querySelector('img'));
  var r=el.getBoundingClientRect(),dx=0,dy=0,L=I.cr.left+I.side,R=I.cr.right-I.side,T=I.cr.top+I.top,B=I.cr.bottom-I.bot;
  if(r.top<T)dy=r.top-T;else if(r.bottom>B)dy=r.bottom-B;
  var nt=r.top-dy,nb=r.bottom-dy;
  ['zm','loc','lay','vtog','layp'].forEach(function(id){var e=document.getElementById(id);if(!e||e.offsetParent===null)return;var q=e.getBoundingClientRect();if(q.width&&q.bottom>nt&&q.top<nb&&q.left>I.cr.left+I.cr.width*.4)R=Math.min(R,q.left-8)});
  if(r.left<L)dx=r.left-L;else if(r.right>R)dx=r.right-R;
  if(r.width>R-L)dx=Math.min(0,r.left-L);
  if(Math.abs(dx)>1||Math.abs(dy)>1)m.panBy([dx,dy],{duration:250,essential:true})}
 function setup(p,m){
  var el=p.getElement(),ct=el.querySelector('.maplibregl-popup-content');if(!ct||ct.querySelector('.mcp-x'))return;
  ct.classList.add('mcp-fit');
  var x=document.createElement('button');x.type='button';x.className='mcp-x';x.setAttribute('aria-label','Close');x.innerHTML='&times;';
  var cl=document.createElement('button');cl.type='button';cl.className='mcp-cl';cl.textContent='Close';
  var close=function(e){if(e){e.preventDefault();e.stopPropagation()}p.remove()};
  x.addEventListener('click',close);cl.addEventListener('click',close);x.addEventListener('touchend',function(e){close(e)},{passive:false});
  ct.insertBefore(x,ct.firstChild);ct.appendChild(cl);
  var esc=function(e){if(e.key==='Escape')p.remove()};document.addEventListener('keydown',esc);p.on('close',function(){document.removeEventListener('keydown',esc)});
  var go=function(){fit(p,m)};
  setTimeout(go,0);setTimeout(go,150);setTimeout(go,600);
  ct.querySelectorAll('img').forEach(function(im){if(!im.complete)im.addEventListener('load',function(){go()})});
  var rs=function(){go()};window.addEventListener('resize',rs);p.on('close',function(){window.removeEventListener('resize',rs)})}
 if(!hook())document.addEventListener('DOMContentLoaded',hook);
})();
