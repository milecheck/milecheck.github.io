(() => {
  const form = document.getElementById('winter-fit');
  const models = {
    Audi:[
      'A3','A4','A4 allroad','A5','A5 Sportback','A6','A6 allroad','A6 e-tron','A7','A8',
      'Q3','Q4 e-tron','Q4 Sportback e-tron','Q5','Q5 Sportback','Q6 e-tron','Q7','Q8','Q8 e-tron','Q8 Sportback e-tron',
      'S3','S4','S5','S6','S7','S8','SQ5','SQ6 e-tron','SQ7','SQ8','SQ8 e-tron',
      'RS 3','RS 5','RS 6 Avant','RS 7','RS Q8','TT','TTS','TT RS','R8','e-tron','e-tron Sportback','e-tron GT','RS e-tron GT'
    ],
    Chevrolet:['Silverado 1500','Silverado 2500HD','Suburban','Tahoe','Equinox'],
    Ford:['F-150','F-250','F-350','Escape','Explorer','Bronco','Transit'],
    GMC:['Sierra 1500','Sierra 2500HD','Yukon'], Honda:['CR-V','Pilot','Civic','Accord'],
    Hyundai:['Tucson','Santa Fe','Ioniq 5'], Jeep:['Wrangler','Grand Cherokee','Cherokee'],
    Kia:['Telluride','Sportage','Sorento'], Mazda:['CX-5','CX-50'], Nissan:['Rogue','Frontier','Pathfinder'],
    Ram:['1500','2500','3500'], Subaru:['Outback','Crosstrek','Forester','Ascent','Impreza'],
    Tesla:['Model Y','Model 3','Model X'], Toyota:['RAV4','Tacoma','4Runner','Tundra','Highlander','Camry','Prius'],
    Volkswagen:['Tiguan','Atlas','ID.4'], Volvo:['XC60','XC90','VNL'], Freightliner:['Cascadia','M2'],
    Kenworth:['T680','T880'], Peterbilt:['579','389'], International:['LT','RH']
  };
  const {year,make,model,tire} = form.elements;
  for(let n = new Date().getFullYear()+1;n>=1980;n--) year.add(new Option(n,n));
  const choices = (id, names) => document.getElementById(id).replaceChildren(...names.map(n=>new Option(n,n)));
  choices('makes',Object.keys(models).sort());
  make.oninput = () => {
    model.value='';
    const key = Object.keys(models).find(k => k.toLowerCase()===make.value.toLowerCase().trim());
    choices('models', models[key] || []);
  };
  const update = () => {
    const size = tire.value.trim().toUpperCase().replace(/\s/g,'');
    const valid = /^(?:LT|P|ST)?\d{3}\/\d{2}R\d{2}(?:\.5)?(?:LT)?$/.test(size);
    const vehicle = [year.value,make.value.trim(),model.value.trim()].filter(Boolean).join(' ');
    document.getElementById('fit-result').textContent = size && !valid ?
      'Check the tire code. Try 225/65R17 or 295/75R22.5. Searches are still general.' :
      [vehicle,valid?size:''].filter(Boolean).join(' · ') + (valid?' — Tire size added to Amazon searches. Verify fit before ordering.':vehicle?' — Add the tire size to narrow the chain and sock searches.':'');
    for(const link of document.querySelectorAll('[data-winter]')) {
      const url=new URL(link.href);
      const term = link.dataset.winter === 'tire' ? (valid?size:'') : vehicle;
      url.searchParams.set('k',[link.dataset.query,term].filter(Boolean).join(' '));
      link.href=url.href;
    }
  };
  form.addEventListener('input',update);
  form.addEventListener('reset',()=>setTimeout(()=>{choices('models',[]);update();},0));
  form.onsubmit = e => {e.preventDefault();update();};
  update();
})();
