#!/usr/bin/env python3
"""Builds <state>/fuel3.pmtiles: US DOE AFDC fuel and charging sites, with EV charger records at the
same place merged into one pin (single-linkage within 30 m). Government data (AFDC, public).
Usage: build-fuel3.py WA OR FL ID MT   (needs tippecanoe; AFDC key via AFDC_KEY, default DEMO_KEY)
Input can be cached JSON in $AFDC_DIR/afdc-<ST>.json."""
import json,os,sys,math,subprocess,urllib.request,collections
KEY=os.environ.get('AFDC_KEY','DEMO_KEY');DIR=os.environ.get('AFDC_DIR','.')
CX={'J1772':'J1772','J1772COMBO':'CCS','CHADEMO':'CHAdeMO','TESLA':'Tesla','J3271':'NACS','NEMA1450':'NEMA 14-50','NEMA515':'NEMA 5-15','NEMA520':'NEMA 5-20'}
NONEV={'LPG':('LP','Propane'),'BD':('BD','Biodiesel'),'CNG':('CNG','Natural gas'),'RD':('RD','Renewable diesel'),'LNG':('LNG','LNG'),'E85':('E85','E85 ethanol'),'HY':('HY','Hydrogen')}
def load(st):
    p=os.path.join(DIR,'afdc-%s.json'%st)
    if not os.path.exists(p):
        u='https://developer.nlr.gov/api/alt-fuel-stations/v1.json?api_key=%s&fuel_type=all&state=%s&status=E&access=public&limit=all'%(KEY,st)
        open(p,'wb').write(urllib.request.urlopen(u,timeout=300).read())
    return json.load(open(p))['fuel_stations']
def ports(s):
    dc=s.get('ev_dc_fast_num') or 0;l2=s.get('ev_level2_evse_num') or 0;l1=s.get('ev_level1_evse_num') or 0
    return dc,l2,l1
def addr(s):return ', '.join(x for x in [(s.get('street_address') or '').strip(),(s.get('city') or '').strip()] if x)
def label(s):
    n=(s.get('ev_network') or '').strip()
    if n.lower() in('','non-networked'):return (s.get('station_name') or 'Charger').strip()
    if n=='Tesla':return 'Tesla Supercharger' if (s.get('ev_dc_fast_num') or 0) else 'Tesla Destination'
    return n.replace(' Network','')
def cluster(ev):
    # single linkage, 30 m, grid of ~30 m cells
    cell=30/111000.0;grid=collections.defaultdict(list)
    par=list(range(len(ev)))
    def f(i):
        while par[i]!=i:par[i]=par[par[i]];i=par[i]
        return i
    def key(s):return (int(s['latitude']/cell),int(s['longitude']/(cell/max(.2,math.cos(math.radians(s['latitude']))))))
    for i,s in enumerate(ev):grid[key(s)].append(i)
    for i,s in enumerate(ev):
        ky,kx=key(s)
        for dy in(-1,0,1):
            for dx in(-1,0,1):
                for j in grid.get((ky+dy,kx+dx),()):
                    if j<=i:continue
                    t=ev[j];dlat=(s['latitude']-t['latitude'])*111000;dlon=(s['longitude']-t['longitude'])*111000*math.cos(math.radians(s['latitude']))
                    if dlat*dlat+dlon*dlon<=900:par[f(j)]=f(i)
    g=collections.defaultdict(list)
    for i in range(len(ev)):g[f(i)].append(ev[i])
    return list(g.values())
def ev_feature(grp):
    lines=collections.OrderedDict()
    for s in sorted(grp,key=lambda s:-(sum(ports(s)))):
        dc,l2,l1=ports(s)
        if dc+l2+l1==0:dc,l2,l1=0,1,0  # AFDC row with no port count: count it as one port
        lab=label(s);L=lines.setdefault(lab,{'n':lab,'dc':0,'l2':0,'l1':0,'cx':[],'kw':0,'hr':''})
        L['dc']+=dc;L['l2']+=l2;L['l1']+=l1
        for u in s.get('ev_charging_units') or []:
            for k,c in (u.get('connectors') or {}).items():
                if (c.get('port_count') or 0)>0:
                    nm=CX.get(k,k)
                    if nm not in L['cx']:L['cx'].append(nm)
                    if (c.get('power_kw') or 0)>L['kw']:L['kw']=c['power_kw']
        if not L['cx']:
            for k in s.get('ev_connector_types') or []:
                nm=CX.get(k,k)
                if nm not in L['cx']:L['cx'].append(nm)
        if not L['hr']:L['hr']=(s.get('access_days_time') or '').split(';')[0].strip()[:40]
    LL=list(lines.values());dc=sum(l['dc'] for l in LL);l2=sum(l['l2'] for l in LL);l1=sum(l['l1'] for l in LL);tot=dc+l2+l1
    lat=sum(s['latitude'] for s in grp)/len(grp);lon=sum(s['longitude'] for s in grp)/len(grp)
    best=max(grp,key=lambda s:sum(ports(s)))
    title=LL[0]['n'] if len(LL)==1 else '%d chargers here'%tot
    if len(LL)==1 and tot>1:title=LL[0]['n']
    parts=[]
    if dc:parts.append('%d DC fast'%dc)
    if l2:parts.append('%d Level 2'%l2)
    if l1:parts.append('%d Level 1'%l1)
    p={'t':'EVF' if dc else 'EV','l':'DC' if dc else 'EV','n':title,'d':addr(best)+' · '+', '.join(parts),'k':tot,'dc':dc,'l2':l2,'l1':l1,'j':json.dumps(LL,separators=(',',':'))}
    return {'type':'Feature','geometry':{'type':'Point','coordinates':[round(lon,6),round(lat,6)]},'properties':p}
def build(st):
    rows=load(st);out=[];ev=[]
    for s in rows:
        if s.get('latitude') is None:continue
        ft=s.get('fuel_type_code')
        if ft=='ELEC':ev.append(s)
        elif ft in NONEV:
            l,w=NONEV[ft];out.append({'type':'Feature','geometry':{'type':'Point','coordinates':[s['longitude'],s['latitude']]},'properties':{'t':ft,'l':l,'n':(s.get('station_name') or 'Station').strip(),'d':addr(s)+' · '+w}})
    groups=cluster(ev);feats=[ev_feature(g) for g in groups]
    multi=sum(1 for g in groups if len(g)>1)
    d=os.path.join(os.path.dirname(os.path.abspath(__file__)),st.lower() if st!='WA' else '.');os.makedirs(d,exist_ok=True)
    gj=os.path.join(DIR,'fuel3-%s.geojsonl'%st)
    with open(gj,'w') as f:
        for x in out+feats:f.write(json.dumps(x,separators=(',',':'))+'\n')
    dst=os.path.join(d,'fuel3.pmtiles')
    subprocess.check_call(['tippecanoe','-q','--force','-o',dst,'-Z8','-z13','--no-tile-size-limit','--no-feature-limit','-r1','-l','fuel',gj])
    print(st,'EV rows',len(ev),'-> pins',len(feats),'merged pins',multi,'other fuel',len(out),'->',dst)
for st in sys.argv[1:]:build(st)
