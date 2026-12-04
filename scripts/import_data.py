"""Fetch pinned source snapshots and produce normalized development data."""
import hashlib, json, re, time
from pathlib import Path
from urllib.parse import urljoin, urlparse, parse_qs
import requests
from bs4 import BeautifulSoup
import geopandas as gpd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "generated"
RAW.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)
SESSION = requests.Session()
SESSION.headers["User-Agent"] = "PathToPower historical research importer/0.1"
VTD = "https://data.capitol.texas.gov/dataset/4d8298d0-d176-4c19-b174-42837027b73e/resource/06157b97-40b8-43af-99d5-bd9b5850b15e/download/vtds20g_2020.zip"
LRL = "https://www.lrl.texas.gov/legeleaders/members/partyListSession.cfm?leg="
manifest = []

def fetch(url, name):
    p = RAW / name
    if not p.exists():
        r = SESSION.get(url, timeout=180)
        r.raise_for_status()
        p.write_bytes(r.content)
        time.sleep(1)
    manifest.append({"url":url,"file":name,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()})
    return p

def dump(name, obj):
    (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")

def geography():
    p = fetch(VTD, "vtds20g_2020.zip")
    g = gpd.read_file(f"zip://{p}")
    if g.crs is None or g.empty:
        raise ValueError("Missing CRS or empty VTD geometry")
    print("VTD fields:", list(g.columns))
    # Preserve source fields; select only a verified unique geographic key.
    fields = {str(c).upper():c for c in g.columns if c != g.geometry.name}
    key = next((fields[k] for k in ("GEOID20","GEOID","VTDKEY","CNTYVTD","CNTYVTD20","CNTYVTD2020") if k in fields and g[fields[k]].notna().all() and g[fields[k]].is_unique), None)
    if key is None:
        # Stable composite of county and district identifier if available.
        county = next((fields[k] for k in ("CNTY","COUNTY","COUNTYFP","COUNTYFP20","CNTYFP") if k in fields), None)
        vtd = next((fields[k] for k in ("VTD","VTD20","VTDST","VTDST20","VTD2020") if k in fields), None)
        if county is None or vtd is None:
            raise ValueError("Inspect VTD fields before selecting stable ID")
        ids = g[county].astype(str)+":"+g[vtd].astype(str)
    else:
        ids = g[key].astype(str)
    if ids.duplicated().any() or ids.isna().any():
        raise ValueError("Nonunique VTD IDs")
    g["unit_id"] = "tx2020:" + ids
    g = g.to_crs(4326)
    # Preserve full geometry for future topology and historical overlay.
    g.to_file(OUT / "texas-vtd-2020.geojson", driver="GeoJSON")
    dump("texas-vtd-metadata.json", {"vintage":"2020 general","units":len(g),"fields":list(g.columns),"source":VTD})
    print("VTD count:", len(g))

def rosters():
    people = {}
    for session in (27,28):
        url = LRL + str(session)
        page = BeautifulSoup(fetch(url,f"lrl-{session}.html").read_bytes(),"html.parser")
        roster = []
        chamber = party = None
        seen = set()
        for el in page.find_all(["h2","h3","a"]):
            label = el.get_text(" ",strip=True)
            if el.name=="h2":
                chamber = "house" if "House of Representatives" in label else "senate" if "Senate" in label else None
                party = None
            elif el.name=="h3":
                party = next((p for p in ("Democrat","Republican","Populist","Independent") if p.lower() in label.lower()), None)
            else:
                href = el.get("href","")
                target = urljoin(url,href)
                m = re.search(r"memberid=(\d+)",target,re.I)
                if not m or not label or m[1] in seen:
                    continue
                seen.add(m[1])
                ident="tx-lrl:"+m[1]
                people.setdefault(ident,{"id":ident,"name":label,"profile_url":target})
                roster.append({"character_id":ident,"session":session,"chamber":chamber,"party":party})
        if len(roster)<100:
            raise ValueError(f"Unexpected session {session} roster size {len(roster)}")
        dump(f"texas-legislature-{session}.json",roster)
        print("Session",session,"members",len(roster))
    dump("texas-characters-index.json",list(people.values()))

def main():
    try:
        geography()
        rosters()
    finally:
        dump("source-manifest.json",manifest)

if __name__=="__main__":
    main()
