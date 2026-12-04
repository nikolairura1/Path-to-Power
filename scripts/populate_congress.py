import json, pathlib, urllib.request
from shapely.geometry import shape, mapping
from shapely import make_valid, union_all
from shapely.strtree import STRtree
from collections import defaultdict
D=pathlib.Path('data/game')
BASE='https://nikolairura1.github.io/congress-map/data/'
def get(name):
    with urllib.request.urlopen(BASE+name,timeout=120) as r: return json.load(r)
def save(name,obj):
    (D/name).write_text(json.dumps(obj,separators=(',',':')))
date='1902-11-05'
features=[f for f in get('congress-57.json')['features'] if str(f['properties']['state']).lower() in ('texas','tx')]
assert len(features)>=10, 'Texas congressional geography missing'
groups=defaultdict(list)
for f in features: groups[str(int(f['properties']['district']))].append(make_valid(shape(f['geometry'])))
keys=list(groups); geoms=[union_all(groups[k]) for k in keys]; tree=STRtree(geoms)
members=defaultdict(list)
for source in ('legislators-historical.json','legislators-current.json'):
    for p in get(source):
        for t in p.get('terms',[]):
            if t.get('state')!='TX' or not(t['start']<=date<t['end']): continue
            k=str(t.get('district',0)) if t['type']=='rep' else 'senate'
            item={'id':p['id']['bioguide'],'name':p['name'].get('official_full') or ' '.join(p['name'].get(x,'') for x in ('first','middle','last')).strip(),'party':t.get('party'),'start':t['start'],'end':t['end']}
            if item not in members[k]: members[k].append(item)
assert sum(len(members[k]) for k in keys)>=10,'Federal roster incomplete'
assign={}; polys=defaultdict(list); unmatched=[]
index=json.loads((D/'index.json').read_text())
for c in index['counties']:
    for f in json.loads((D/c['file']).read_text())['features']:
        g=make_valid(shape(f['geometry']))
        candidates=tree.query(g)
        scores=[(g.intersection(geoms[i]).area,int(i)) for i in candidates]
        if scores and max(scores)[0]>0: i=max(scores)[1]
        else:
            i=int(tree.nearest(g)); unmatched.append(f['properties']['unit_id'])
        k=keys[i];assign[f['properties']['unit_id']]=k;polys[k].append(g)
assert len(assign)==9157
assert len(unmatched)<100, 'Excessive unmatched geometry'
out=[]
for k,parts in polys.items():
    g=union_all(parts,grid_size=.00001).simplify(.001,preserve_topology=True)
    if g.geom_type=='GeometryCollection':g=union_all([x for x in g.geoms if x.geom_type in ('Polygon','MultiPolygon')])
    out.append({'type':'Feature','properties':{'district':k,'units':len(parts)},'geometry':mapping(g)})
save('congress-1902.geojson',{'type':'FeatureCollection','features':out})
save('congress-1902.json',{'date':date,'assignments':assign,'members':members,'source':BASE,'method':'Largest planar overlap with 57th Congress districts; nearest fallback for unmatched units; approximate modern precinct crosswalk','unmatched':unmatched})
print('Districts',len(out),'units',len(assign),'fallbacks',len(unmatched),'officeholders',sum(map(len,members.values())))
