// Keep WSDOT restrictions intact. Older Worker responses lack direction labels.
(() => {
  const el = id => document.getElementById(id);
  const rows = el('clRows'), status = el('clStatus');
  const text = value => String(value || '').replace(/<[^>]*>/g, ' ').trim();
  const relevant = line => /\b(chains?|traction|oversize|closed|closure)\b/i.test(line) && !/chain[- ]?link/i.test(line);
  const make = (tag, cls, value) => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = value;
    return node;
  };
  async function read(path, key) {
    const response = await fetch('https://api.milecheckapp.com/' + path + '?state=WA', {cache:'no-store',signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw Error(path);
    const data = await response.json();
    if (!Array.isArray(data[key])) throw Error(key);
    return data[key];
  }
  function report(name, lines, updated) {
    const box = make('div','sc-row','');
    box.append(make('div','rt',name));
    for (const line of new Set(lines)) box.append(make('div','sub',line));
    const date = Date.parse(updated);
    if (Number.isFinite(date)) box.append(make('small','', 'WSDOT updated ' + new Date(date).toLocaleString('en-US',{timeZone:'America/Los_Angeles',dateStyle:'medium',timeStyle:'short'}) + ' PT'));
    return box;
  }
  async function load() {
    const [passes, incidents] = await Promise.allSettled([read('conditions','road-weather-reports'),read('incidents','incident-reports')]);
    const reports = [];
    let incomplete = !passes.value?.length || !incidents.value;
    for (const r of passes.value || []) {
      if (!r?.['location-name']) { incomplete = true; continue; }
      const lines = ['restriction-one','restriction-two'].map(key => {
        const dir = text(r[key+'-direction']), rule = text(r[key]);
        return rule && dir ? dir + ': ' + rule : rule;
      }).filter(Boolean);
      const surface = text(r['road-surface-condition']);
      if (relevant(surface)) lines.push(surface);
      if (lines.some(relevant)) reports.push(report(text(r['location-name']), lines, r['date-updated']));
    }
    for (const r of incidents.value || []) {
      if (!r) continue;
      const lines = [r.headline,r.description,r['impact-desc']].map(text).filter(Boolean);
      if (lines.some(l => /\b(chains?|traction)\b/i.test(l) && relevant(l)))
        reports.push(report(text(r.location?.['route-id']) || 'WSDOT incident',lines,r['date-updated']));
    }
    rows.replaceChildren(...reports);
    status.className = 'sc-status' + (incomplete?' err':reports.length?' on':'');
    status.textContent = incomplete ? 'Some WSDOT data is unavailable. Check the pass and direction before you leave.' :
      reports.length ? 'WSDOT restrictions by pass and road' : 'No matching reports loaded. Check your pass directly.';
    el('clWhen').textContent = 'Checked ' + new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  }
  load();
  setInterval(load,300000);
})();
