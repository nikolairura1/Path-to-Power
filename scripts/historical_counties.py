"""Derive 1900 census and 1902 jurisdiction crosswalks from Newberry AHCB."""
import json, pathlib, tempfile, re, zipfile, requests
import geopandas as gpd
import pandas as pd
from shapely import make_valid, union_all
from shapely.geometry import shape, mapping
from shapely.strtree import STRtree
from collections import defaultdict
D=pathlib.Path('data/game')
URL='https://publications.newberry.org/ahcb/downloads/gis/TX_AtlasHCB.zip'
def read(n):return json.loads((D/n).read_text())
def write(n,o):(D/n).write_text(json.dumps(o,separators=(',',':')))
def norm(n):return re.sub(r'[^a-z0-9]','',str(n).lower().removeprefix('tx ').removesuffix(' county'))
def main():
    with tempfile.TemporaryDirectory() as tmp:
        p=pathlib.Path(tmp)/'source.zip'
        r=requests.get(URL,timeout=180);r.raise_for_status();p.write_bytes(r.content)
        with zipfile.ZipFile(p) as z:
            files=[n for n in z.namelist() if n.lower().endswith('.shp') and 'count' in n.lower() and 'small' not in n.lower()]
        assert len(files)==1,files
        g=gpd.read_file(f'zip://{p}!{files[0]}')
    print('Historical fields',list(g.columns))
    cols={x.upper():x for x in g.columns}
    start=cols['START_DATE'];end=cols['END_DATE'];name=cols['NAME']
    g=g.to_crs(5070)
    census=read('census-1900.json');index=read('index.json')
    names={norm(v):k for k,v in census['county_names'].items()}
    units=[]
    for c in index['counties']:
        fs=read(c['file'])['features']
        units.extend((f['properties']['unit_id'],shape(f['geometry'])) for f in fs)
    ids=[x[0] for x in units]
    assert len(ids)==9157 and len(set(ids))==9157
    ug=gpd.GeoSeries([x[1] for x in units],crs=4326).to_crs(5070)
    def crosswalk(date):
        active=g[(pd.to_datetime(g[start],errors='coerce')<=date)&(pd.to_datetime(g[end],errors='coerce')>=date)]
        groups=defaultdict(list);labels={}
        for _,row in active.iterrows():
            k=norm(row[name]);groups[k].append(make_valid(row.geometry));labels[k]=str(row[name])
        keys=list(groups);geoms=[union_all(groups[k]) for k in keys];tree=STRtree(geoms)
        result={};fallbacks=[]
        for uid,geom in zip(ids,ug):
            geom=make_valid(geom)
            scores=[(geom.intersection(geoms[i]).area,int(i)) for i in tree.query(geom)]
            if scores and max(scores)[0]>0:i=max(scores)[1]
            else:i=int(tree.nearest(geom));fallbacks.append(uid)
            result[uid]=keys[i]
        assert len(result)==9157 and len(fallbacks)<100
        return result,labels,fallbacks
    census_map,labels0,f0=crosswalk(pd.Timestamp('1900-06-01'))
    county_map,labels2,f2=crosswalk(pd.Timestamp('1902-11-05'))
    buckets=defaultdict(list)
    for uid,k in census_map.items():buckets[k].append(uid)
    missing=[k for k in names if k not in buckets and census['county_totals'][names[k]]>0]
    assert not missing,('Unmatched census counties',missing)
    population={}
    for k,ls in buckets.items():
        if k not in names:raise ValueError('Historical county without census name: '+k)
        total=census['county_totals'][names[k]]
        q,rem=divmod(total,len(ls))
        for i,uid in enumerate(sorted(ls)):population[uid]=q+(i<rem)
    assert len(population)==9157 and sum(population.values())==3048710
    write('historical-counties-1902.json',{'source':URL,'attribution':'Atlas of Historical County Boundaries, Newberry Library','date':'1902-11-05','assignments':county_map,'names':labels2,'census_assignments':census_map,'census_names':labels0,'population':population,'nearest_fallbacks':{'1900':f0,'1902':f2},'method':'Maximum equal-area polygon overlap; uniform integer population allocation within 1900 counties; no modern population inputs'})
    print('Historical counties',len(set(county_map.values())),'population',sum(population.values()),'units',len(population))
if __name__=='__main__':main()
