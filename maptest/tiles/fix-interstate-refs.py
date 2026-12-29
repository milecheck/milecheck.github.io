import sys, gzip, json, collections
from pmtiles.reader import Reader, MmapSource, all_tiles
from pmtiles.writer import write as pmwrite
from pmtiles.tile import zxy_to_tileid, tileid_to_zxy, Compression
import mapbox_vector_tile as mvt
from shapely.geometry import shape, mapping
from shapely.ops import unary_union

def varint(b,i):
    r=0;s=0
    while True:
        c=b[i];i+=1;r|=(c&0x7f)<<s;s+=7
        if not c&0x80: return r,i
def enc_varint(n):
    o=bytearray()
    while True:
        c=n&0x7f;n>>=7
        if n: o.append(c|0x80)
        else: o.append(c);return bytes(o)
def split_layers(b):
    i=0;out=[]
    while i<len(b):
        k,j=varint(b,i);assert k>>3==3 and k&7==2,k
        l,j2=varint(b,j);out.append(b[j2:j2+l]);i=j2+l
    return out
def layer_name(raw):
    i=0
    while i<len(raw):
        k,i=varint(raw,i)
        if k>>3==1: l,i=varint(raw,i);return raw[i:i+l].decode()
        if k&7==0: _,i=varint(raw,i)
        elif k&7==2: l,i=varint(raw,i);i+=l
        else: raise Exception
def tol(z): return min(6.0,max(1.0,25.0/(40075016.0/(2**z*4096))))
def process(z,x,y,raw,stats,log):
    layers=split_layers(raw)
    names=[layer_name(l) for l in layers]
    if 'roads' not in names or z<8: return None
    TOL=tol(z)
    t=mvt.decode(raw,default_options={'y_coord_down':True})
    feats=t['roads']['features']
    I=[]
    for f in feats:
        if f['properties'].get('c')=='interstate': I.append(shape(f['geometry']))
    if not I: return None
    for f in feats: f['_g']=shape(f['geometry'])
    ibuf=unary_union([g.buffer(TOL) for g in I])
    changed=0
    Ifeats=[f for f in feats if f['properties'].get('c')=='interstate']
    for f in feats:
        p=f['properties']
        if p.get('c') in ('state','us') and p.get('ref'):
            g=f['_g']
            if g.length==0: continue
            fr=g.intersection(ibuf).length/g.length
            if fr>=0.8:
                # best interstate by overlap
                best=max(Ifeats,key=lambda q:q['_g'].buffer(TOL).intersection(g).length)
                bp=best['properties']
                log.append((z,p.get('c'),p.get('ref'),p.get('n'),bp.get('ref'),bp.get('n')))
                stats[(p['c'])]+=1
                p['c']='interstate';p['ref']=bp['ref'];p['n']=bp['n']
                changed+=1
    if not changed: return None
    newfeats=[{'geometry':mapping(f['_g']) if False else f['geometry'],'properties':f['properties']} for f in feats]
    nb=mvt.encode([{'name':'roads','features':newfeats}],default_options={'extents':t['roads'].get('extent',4096),'y_coord_down':True})
    newlayer=split_layers(nb)[0]
    out=bytearray()
    for l,n in zip(layers,names):
        use=newlayer if n=='roads' else l
        out+=enc_varint((3<<3)|2)+enc_varint(len(use))+use
    return bytes(out)

src,dst=sys.argv[1],sys.argv[2]
fh=open(src,'rb');r=Reader(MmapSource(fh));hdr=r.header();meta=r.metadata()
stats=collections.Counter();log=[];ntiles=0;nch=0
tiles=[]
for (z,x,y),data in all_tiles(MmapSource(open(src,'rb'))):
    ntiles+=1
    comp=hdr['tile_compression']
    raw=gzip.decompress(data) if data[:2]==b'\x1f\x8b' else data
    new=process(z,x,y,raw,stats,log)
    if new is not None:
        nch+=1; data=gzip.compress(new,9)
    tiles.append((zxy_to_tileid(z,x,y),data))
tiles.sort()
with pmwrite(dst) as w:
    for tid,d in tiles:
        z,x,y=tileid_to_zxy(tid); w.write_tile(tid,d)
    h=dict(hdr)
    for k in ('addressed_tiles_count','tile_entries_count','tile_contents_count','root_offset','root_length','metadata_offset','metadata_length','leaf_directory_offset','leaf_directory_length','tile_data_offset','tile_data_length'): h.pop(k,None)
    w.finalize(h,meta)
json.dump({'tiles':ntiles,'changed_tiles':nch,'by_class':dict(stats),'log':log},open(dst+'.log.json','w'))
print(src,'tiles',ntiles,'changed tiles',nch,dict(stats))
