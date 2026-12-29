(() => {
  const el = id => document.getElementById(id);
  const key = 'mc.ski.saved.v1';
  let saved = new Set();
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data)) saved = new Set(data);
  } catch {}
  const save = el('ski-save');
  if (save) {
    const update = () => {
      const on = saved.has(location.pathname);
      save.setAttribute('aria-pressed', String(on));
      save.textContent = on ? '★ Saved on this device' : '☆ Save resort';
    };
    update();
    save.onclick = () => {
      const next = new Set(saved);
      if (next.has(location.pathname)) next.delete(location.pathname);
      else next.add(location.pathname);
      try {
        localStorage.setItem(key, JSON.stringify([...next]));
        saved = next;
        update();
        el('ski-result').textContent = saved.has(location.pathname) ? 'Find it in All ski roads on this browser.' : 'Removed from saved resorts.';
      } catch { el('ski-result').textContent = 'Storage unavailable. Bookmark this page instead.'; }
    };
    el('ski-share').onclick = async () => {
      const url = location.origin + location.pathname;
      try {
        if (navigator.share) await navigator.share({title:document.title,url});
        else {
          await navigator.clipboard.writeText(url);
          el('ski-result').textContent = 'Link copied.';
        }
      } catch (err) { if (err.name !== 'AbortError') el('ski-result').textContent = url; }
    };
    el('ski-buttons').hidden = false;
  }
  const search = el('ski-query');
  if (!search) return;
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const regions = new Set([...document.querySelectorAll(".sk-row")].map(a => norm(a.dataset.region || "")));
  const boxes = [...document.querySelectorAll('.sk-states .sk-rows')].map(box => {
    const info = box.previousElementSibling, h = info.previousElementSibling;
    return {box,info,h,items:[...box.querySelectorAll('a.sk-row')].map(a => ({
      a, text:norm(h.textContent+' '+a.firstElementChild.textContent+' '+(a.dataset.region||'')),
    }))};
  });
  const toggle = el('ski-only');
  const filter = () => {
    const q = norm(search.value), only = toggle.getAttribute('aria-pressed') === 'true';
    let count = 0;
    for (const {box,info,h,items} of boxes) {
      let shown = 0;
      for (const {a,text} of items) {
        const star = saved.has(a.pathname);
        a.classList.toggle('ski-star',star);
        a.hidden = (regions.has(q) ? norm(a.dataset.region) !== q : !text.includes(q)) || (only && !star);
        if (!a.hidden) shown++;
      }
      box.hidden = h.hidden = !shown;
      info.hidden = !shown || !!q || only;
      count += shown;
    }
    el('ski-result').textContent = count ? count+' resort'+(count===1?'':'s') :
      only ? 'No matches. Turn off Saved or save a resort on its road page.' : 'No matches. Try a highway number or state.';
  };
  search.oninput = filter;
  toggle.onclick = () => {toggle.setAttribute('aria-pressed',String(toggle.getAttribute('aria-pressed') !== 'true'));filter();};
  window.addEventListener('pageshow',()=>{try{const items=JSON.parse(localStorage.getItem(key));if(Array.isArray(items))saved=new Set(items);}catch{}filter();});
  el('ski-buttons').hidden = false;
  filter();
})();

// Use the site's app card events. Never send search terms or saved lists.
(() => {
  const card = document.querySelector('[data-ski-app]');
  const track = (name, fields = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', name, {page_path: location.pathname, ...fields});
  };
  if (card && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
        observer.disconnect();
        track('app_card_shown');
      }
    }, {threshold: 0.5});
    observer.observe(card);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (card && card.contains(link) && ['apps.apple.com','play.google.com'].includes(link.hostname))
      track('app_card_click', {store: link.hostname});
    if (link.matches('.sk-states a.sk-row')) track('ski_resort_select', {resort: link.pathname});
  });
})();
