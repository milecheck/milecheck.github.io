// Phone-only, per-page, Eastern calendar day. This is a UX experiment, not authentication.
(function () {
  'use strict';
  const ios = /iPhone|iPod/i.test(navigator.userAgent);
  const android = /Android.*Mobile/i.test(navigator.userAgent);
  if (!ios && !android) return;
  const path = location.pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  const preview = new URLSearchParams(location.search).get('camera_preview') === '1';
  const key = 'mc.cam3.v1:' + path;
  const box = document.getElementById('coCard');
  const map = document.getElementById('comap');
  if (!box || !map) return;
  const duration = 180000;
  const campaign = 'cam3-' + path.slice(1,-1).replace('/','-');
  const link = ios ? 'https://apps.apple.com/app/apple-store/id6759212851?pt=128447811&amp;ct=' + campaign + '&amp;mt=8'
    : 'https://play.google.com/store/apps/details?id=app.milecheck.mobile&amp;referrer=' + encodeURIComponent('utm_source=milecheckapp.com&utm_medium=web&utm_campaign='+campaign);
  const eastern = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year:'numeric', month:'numeric', day:'numeric' });
  const day = time => eastern.format(time);
  // Eastern dates can be 23 or 25 hours long. Find the first instant of tomorrow.
  function nextMidnight(now) {
    let lo=now, hi=now+26*3600000;
    const today=day(now);
    while (hi-lo>1) {
      const mid=Math.floor((lo+hi)/2);
      if (day(mid)===today) lo=mid; else hi=mid;
    }
    return hi;
  }
  let start = 0, timer, startedHere = false, exposed = false, last = '';
  try { localStorage.getItem(key); } catch (_) { return; }
  function track(name, detail) {
    if (!preview && typeof window.gtag === 'function') window.gtag('event',name,{
      page_path:path,experiment:'mobile_cam_3m_v1',platform:ios?'ios':'android',placement:detail
    });
  }
  function read() {
    try {
      const n = Number(localStorage.getItem(key));
      return n>0 && n<=Date.now() && day(n)===day(Date.now()) ? n : 0;
    } catch (_) { return 0; }
  }
  function locked() { return preview || !!start && day(start)===day(Date.now()) && Date.now()-start>=duration; }
  function offer() {
    return '<div class="mc-limit"><strong>You’ve used today’s 3 minutes on this page.</strong><p>In the MileCheck app, open 3 cameras a day for free. Revisit those cameras all day. Premium includes unlimited cameras.</p><a data-cam-store href="'+link+'" target="_blank" rel="noopener">'+(ios?'View on the App Store':'Get it on Google Play')+'</a><small>Cameras reset at midnight Eastern. You can still use the map.</small></div>';
  }
  const css=document.createElement('style');
  css.textContent='.mc-clock,.mc-limit{font:14px/1.4 system-ui,sans-serif;color:#18342e;background:#eef7f3;padding:10px 12px;border-radius:9px}.mc-clock{margin:8px 0}.mc-limit p{margin:7px 0}.mc-limit small{display:block;margin-top:7px}.mc-limit a{display:block;background:#075841;color:white!important;text-align:center;padding:12px 8px;font-weight:700;border-radius:8px;text-decoration:none}#coCard:has(.mc-limit){width:calc(100% - 24px);max-width:360px;padding:30px 10px 10px}#coCard .mc-limit{background:white;padding:0}.mc-app-block{display:none!important}';
  document.head.appendChild(css);
  const note=document.createElement('div');
  note.className='mc-clock';
  const wrap=map.closest('.co-wrap') || map.parentElement;
  wrap.prepend(note);
  const views = new IntersectionObserver(entries=>{
    if (entries.some(e=>e.isIntersecting && e.intersectionRatio>=0.5)) record();
  },{threshold:0.5});
  function watchOffers() {
    views.disconnect();
    if (!exposed) document.querySelectorAll('.mc-limit').forEach(el=>views.observe(el));
  }
  function record() {
    if (exposed) return;
    exposed=true; views.disconnect();
    track('cam_limit_view',startedHere?'same_visit':'return');
  }
  function listOffer() {
    const list=document.getElementById('lstCams');
    if (!list) return;
    if (!list.querySelector('.mc-limit')) list.querySelector('h2').insertAdjacentHTML('afterend',offer());
    list.querySelector('.mc-limit').scrollIntoView({block:'center'});
    watchOffers();
  }
  function update() {
    clearTimeout(timer);
    start=read();
    const state=locked()?'limit':start?'active':'ready';
    if (state!==last) {
      last=state;
      if (state==='limit') {
        note.textContent='Camera time used for today. Tap a camera for app options.';
        document.querySelectorAll('#lstCams li[data-i] img').forEach(img=>img.remove());
        if (box.querySelector('.cc-img')) {
          if (typeof window.stopStream==='function') window.stopStream();
          box.querySelectorAll('video').forEach(v=>v.pause());
          for (const item of [...box.children]) if (!item.matches('.cx')) item.remove();
          box.insertAdjacentHTML('beforeend',offer());
          watchOffers();
        }
      } else {
        if (state==='ready') { exposed=false; startedHere=false; }
        document.querySelectorAll('#lstCams .mc-limit').forEach(el=>el.remove());
        if (box.querySelector('.mc-limit')) box.querySelector('.cx')?.click();
        note.textContent=state==='active'?'Cameras available here until '+new Date(start+duration).toLocaleTimeString([],{hour:'numeric',minute:'2-digit',second:'2-digit'})+'.':'On mobile, your first camera opens 3 minutes of viewing on this page. Resets at midnight Eastern.';
      }
    }
    if (start && !preview) {
      const midnight=nextMidnight(Date.now());
      timer=setTimeout(update,Math.max(50,Math.min(midnight,state==='active'?start+duration:Infinity)-Date.now()+20));
    }
  }
  function loaded(e) {
    const media=e.target;
    if (!media.matches?.('#coCard img.cc-img,#coCard video.cc-img,#lstCams li[data-i] img') || !media.isConnected) return;
    if (media.tagName==='IMG' && !media.naturalWidth) return;
    if (media.tagName==='VIDEO' && !media.videoWidth) return;
    if (preview) return;
    if (read()) { update(); return; }
    if (media.closest('#coCard') && box.style.display==='none') return;
    try { localStorage.setItem(key,String(Date.now())); } catch (_) { note.hidden=true; return; }
    startedHere=true;
    track('cam_window_start',media.closest('#lstCams')?'list':'map');
    update();
  }
  window.mcCameraPilot={locked,offer,listOffer};
  document.addEventListener('load',loaded,true);
  document.addEventListener('loadeddata',loaded,true);
  document.addEventListener('click',e=>{
    const a=e.target.closest('[data-cam-store]');
    if (a) track('cam_limit_store',a.closest('#lstCams')?'list':'map');
  },true);
  new MutationObserver(watchOffers).observe(box,{childList:true});
  window.addEventListener('storage',e=>{if(e.key===key||!e.key)update();});
  window.addEventListener('pageshow',update);
  document.addEventListener('visibilitychange',update);
  update();
  if (preview) {
    note.textContent='Preview only. Your camera time hasn’t changed.';
    box.innerHTML='<button type="button" class="cx" aria-label="Close">×</button>'+offer();
    box.querySelector('.cx').onclick=()=>{box.style.display='none';};
    box.style.display='block';
    window.addEventListener('load',()=>wrap.scrollIntoView({block:'center'}),{once:true});
  }
  track('cam_pilot_page',last);
})();
