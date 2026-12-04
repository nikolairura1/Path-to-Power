import json,pathlib,re,math
from collections import defaultdict
from shapely import make_valid,union_all
from shapely.geometry import shape,mapping
D=pathlib.Path('data/game')
def read(n):return json.loads((D/n).read_text())
def write(n,o):(D/n).write_text(json.dumps(o,separators=(',',':')))
def norm(s):return re.sub('[^a-z0-9]','',s.lower())
h=read('historical-counties-1902.json');index=read('index.json');terms=read('state-legislature-terms.json')
buckets=defaultdict(list);unit_count=defaultdict(int);pop=defaultdict(int);areas=defaultdict(list)
for c in index['counties']:
    for f in read(c['file'])['features']:
        uid=f['properties']['unit_id'];k=h['assignments'][uid]
        g=make_valid(shape(f['geometry']));buckets[k].append(g);unit_count[k]+=1;pop[k]+=h['population'][uid]
        area=max(.01,g.area*12364*math.cos(math.radians(g.centroid.y)))
        areas[k].append([uid,round(area,4)])
assert sum(unit_count.values())==9157 and sum(pop.values())==3048710
def merge(gs):
    g=union_all(gs,grid_size=.00001)
    if g.geom_type=='GeometryCollection':g=union_all([x for x in g.geoms if x.geom_type in ('Polygon','MultiPolygon')])
    assert not g.is_empty
    return g
geoms={k:merge(v) for k,v in buckets.items()}
write('historical-county-map.geojson',{'type':'FeatureCollection','features':[{'type':'Feature','properties':{'county':k,'units':unit_count[k],'population':pop[k]},'geometry':mapping(g)} for k,g in geoms.items()]})
for ch in ('house','senate'):
    districts=defaultdict(set)
    for t in terms:
        if t['session']==27 and t['chamber']==ch:districts[t['district']].update(norm(n) for n in t['counties'])
    groups=defaultdict(list)
    for k in buckets:
        ds=sorted((d for d,ns in districts.items() if k in ns),key=lambda d:(len(districts[d]),int(d)))
        groups[ds[0] if ds else 'unknown'].append((k,ds))
    fs=[]
    for d,items in groups.items():
        keys=[k for k,ds in items]
        fs.append({'type':'Feature','properties':{'district':d,'districts':d,'counties':keys,'units':sum(unit_count[k] for k in keys),'population':sum(pop[k] for k in keys),'memberships':dict(items)},'geometry':mapping(merge([geoms[k] for k in keys]))})
    assert sum(f['properties']['units'] for f in fs)==9157
    write('state-'+ch+'-1902.geojson',{'type':'FeatureCollection','features':fs})
    print(ch,'districts',len(fs),'unassigned historical counties',groups.get('unknown',[]))
print('Historical county groups',len(geoms))

# Area-based urbanization is a gameplay proxy, not measured historic density.
# Compact precincts are typically located in more densely settled areas.
profiles={}
for k,rows in areas.items():
    rows.sort()
    logs=sorted(math.log(max(.01,a)) for _,a in rows)
    median=logs[len(logs)//2]
    profiles[k]=[[uid,a,round(1/(1+math.exp((math.log(max(.01,a))-median)/1.4)),4)] for uid,a in rows]
assert sum(map(len,profiles.values()))==9157
write('precinct-economy-inputs.json',{'method':'Approximate polygon area in square kilometers and relative compactness within historical county; simulation proxy using modern precinct boundaries','counties':profiles})

write('state-1902.geojson',{'type':'Feature','properties':{'name':'Texas'},'geometry':mapping(merge(list(geoms.values())))})
