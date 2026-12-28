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
  const {year,make,model,tire,customMake,customModel} = form.elements;
  const result = document.getElementById('fit-result');
  const compare = document.getElementById('compare');
  const note = document.getElementById('size-note');
  const links = [...document.querySelectorAll('[data-winter]')];
  for(let n = new Date().getFullYear()+1;n>=1980;n--) year.add(new Option(n,n));
  function options(field,names) {
    field.options.length=1;
    for(const name of names) field.add(new Option(name,name));
    field.add(new Option('Other (type your own)','other'));
  }
  options(make,Object.keys(models).sort());
  function show(field,visible) {
    field.disabled=!visible;
    field.parentElement.hidden=!visible;
    if(!visible) field.value='';
  }
  function changeMake() {
    show(customMake,make.value==='other');
    options(model,models[make.value] || []);
    model.disabled=!make.value;
    model.parentElement.hidden=make.value==='other';
    customModel.value='';
    show(customModel,make.value==='other');
    update();
  }
  // A car picked in the tire size lookup fills these in too.
  document.addEventListener('mc:tire-car',e=>{
    const c=e.detail,has=(f,v)=>[...f.options].some(o=>o.value===v);
    year.value=c.year;
    make.value=has(make,c.make)?c.make:'other';
    changeMake();
    if(make.value==='other'){customMake.value=c.make;customModel.value=c.model;}
    else if(has(model,c.model)) model.value=c.model;
    else{model.value='other';show(customModel,true);customModel.value=c.model;}
    update();
  });
  function update() {
    const size=tire.value.toUpperCase().replace(/\s/g,'');
    const valid=/^(?:LT|P|ST)?\d{3}\/\d{2}R\d{2}(?:\.5)?(?:LT)?$/.test(size);
    const vehicle=[year.value,customMake.disabled?make.value:customMake.value.trim(),
      customModel.disabled?model.value:customModel.value.trim()].filter(Boolean).join(' ');
    result.textContent = size && !valid ? 'Check the tire size. Try 225/65R17 or 295/75R22.5. Searches are still general.' :
      valid ? 'Chain and sock searches include '+size+'.' : '';
    note.textContent = valid ? 'Searching for '+size+'. Confirm fit on the manufacturer’s size chart before ordering.' :
      'Showing general searches. Add the tire size above to narrow them down.';
    for(const link of links) {
      const url=new URL(link.href);
      const term=link.dataset.winter==='tire' ? (valid?size:'') : link.dataset.winter==='vehicle' ? vehicle : '';
      url.searchParams.set('k',[link.dataset.query,term].filter(Boolean).join(' '));
      link.href=url.href;
      link.dataset.sized=valid && link.dataset.winter==='tire'?'yes':'no';
    }
    return !size || valid;
  }
  make.addEventListener('change',changeMake);
  model.addEventListener('change',()=>{show(customModel,model.value==='other');update();});
  form.addEventListener('input',update);
  form.addEventListener('reset',()=>setTimeout(changeMake,0));
  form.onsubmit=e=>{
    e.preventDefault();
    if(!update()){tire.focus();return;}
    compare.focus({preventScroll:true});
    compare.scrollIntoView();
    if(window.gtag) window.gtag('event','winter_compare',{has_size:tire.value.trim()?1:0});
  };
  changeMake();
  form.hidden=false;
})();
