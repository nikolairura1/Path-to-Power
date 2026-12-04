"""Promote imported data without re-fetching upstream sources."""
import json, sys, shutil
from pathlib import Path
import geopandas as gpd

src, out = map(Path, sys.argv[1:3])
out.mkdir(parents=True, exist_ok=True)
g = gpd.read_file(src / "texas-vtd-2020.geojson")
assert len(g) == 9157 and g.unit_id.is_unique and g.unit_id.notna().all()
assert g.geometry.notna().all() and not g.geometry.is_empty.any()
# Preserve full-resolution source in the import artifact; browser geometry is
# a simplified display layer, not a legal boundary or topology authority.
g = g[["unit_id","CNTY","geometry"]].to_crs(4326)
g.geometry = g.geometry.simplify(0.00015, preserve_topology=True)
index = []
for county, part in g.groupby("CNTY", dropna=False):
    key = str(county)
    if not key.replace(".","").isalnum():
        raise ValueError("Unexpected county key: "+key)
    filename = "vtd-"+key+".geojson"
    part.to_file(out / filename, driver="GeoJSON")
    index.append({"county":key,"file":filename,"units":len(part),"bounds":part.total_bounds.tolist()})
assert sum(x["units"] for x in index)==len(g)
people = json.loads((src/"texas-characters-index.json").read_text())
ids = {p["id"] for p in people}
assert len(ids)==len(people)
stats={}
for n in (27,28):
    filename=f"texas-legislature-{n}.json"
    rows=json.loads((src/filename).read_text())
    assert all(r["character_id"] in ids for r in rows)
    stats[str(n)]={"records":len(rows),"missing_chamber":sum(not r.get("chamber") for r in rows),"missing_party":sum(not r.get("party") for r in rows)}
    shutil.copyfile(src/filename,out/filename)
for filename in ("texas-characters-index.json","source-manifest.json","texas-vtd-metadata.json"):
    shutil.copyfile(src/filename,out/filename)
(out/"index.json").write_text(json.dumps({"units":len(g),"counties":index,"unique_characters":len(ids),"rosters":stats,"historical_population_loaded":False,"historical_county_crosswalk_loaded":False},indent=2))
print(json.dumps({"units":len(g),"county_shards":len(index),"unique_characters":len(ids),"rosters":stats}))
