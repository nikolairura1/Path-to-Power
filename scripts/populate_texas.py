import csv, io, json, pathlib, re, datetime, time
import requests
from bs4 import BeautifulSoup
from shapely.geometry import shape, mapping
from shapely import union_all, make_valid
from collections import defaultdict
D=pathlib.Path('data/game')
S=requests.Session()
S.headers['User-Agent']='PathToPower historical research/0.2'
def fetch(url):
    r=S.get(url,timeout=90);r.raise_for_status();return r
def read(n):return json.loads((D/n).read_text())
def save(n,o):(D/n).write_text(json.dumps(o,separators=(',',':'),ensure_ascii=False))
index=read('index.json')
source='https://gist.githubusercontent.com/py/c77fbd1198d017faded46a32ee382003/raw/population_by_county_by_decade_1900_to_2020.csv'
def census():
    rows=list(csv.DictReader(io.StringIO(fetch(source).text)))
    fields={re.sub(r'[^a-z0-9]','',k.lower()):k for k in rows[0]}
    print('Census columns:',fields)
    col=next((fields[k] for k in ('pop1900','population1900','1900','p1900') if k in fields),None)
    if not col:raise ValueError('Unknown 1900 population column')
    fips=fields['fips'];name=fields['name']
    counts={};names={}
    for r in rows:
        try:k=str(int(float(r[fips]))).zfill(5);v=int(float(r[col]))
        except (ValueError,TypeError):continue
        if k.startswith('48') and len(k)==5 and k!='48000' and v>=0:
            counts[str(int(k[-3:]))]=v;names[str(int(k[-3:]))]=r[name]
    assert 200<len(counts)<=254 and sum(counts.values())==3048710, (len(counts),sum(counts.values()))
    units={}; missing=[]
    for c in index['counties']:
        k=str(c['county']);features=read(c['file'])['features']
        if k not in counts:missing.append(k);continue
        # Uniform allocation within modern county: explicit provisional baseline.
        q,rem=divmod(counts[k],len(features))
        for i,f in enumerate(sorted(features,key=lambda f:f['properties']['unit_id'])):units[f['properties']['unit_id']]=q+(i<rem)
    assert sum(units.values())==sum(counts[k] for k in counts if k in {str(c['county']) for c in index['counties']})
    save('census-1900.json',{'source':source,'year':1900,'county_totals':counts,'county_names':names,'units':units,'unmatched_modern_counties':missing,'method':'Uniform integer allocation of historical county counts to modern VTDs sharing county FIPS; boundaries not yet reconciled; missing counties unknown.'})
    print('Census units',len(units),'population',sum(units.values()),'missing counties',missing)
def legislature():
    people=read('texas-characters-index.json');records=[]
    for p in people:
        url=p['profile_url']
        try:
            soup=BeautifulSoup(fetch(url).content,'html.parser')
            for table in soup.find_all('table'):
                headers=[x.get_text(' ',strip=True).lower() for x in table.find_all('th')]
                if not any('dates of service' in x for x in headers):continue
                for tr in table.find_all('tr'):
                    a=[x.get_text(' ',strip=True) for x in tr.find_all('td',recursive=False)]
                    if len(a)<8 or a[0] not in ('H','S'):continue
                    if not re.search(r'\b(?:27th|28th)\b',a[3]):continue
                    records.append({'character_id':p['id'],'name':p['name'],'chamber':'house' if a[0]=='H' else 'senate','district':a[1],'dates':a[2],'sessions':a[3],'party':a[4],'counties':[x.strip() for x in a[7].split(',') if x.strip()],'profile_url':url})
                break
        except requests.HTTPError as e:
            print('Profile error',p['id'],e)
            if e.response.status_code==429:break
        except Exception as e:print('Profile error',p['id'],e)
        time.sleep(3)
    assert len(records)>=120, len(records)
    save('state-legislature-terms.json',records)
    print('Dated terms',len(records))
if __name__=='__main__':
    for task in (census,):
        try:task()
        except Exception as e:print(task.__name__,'FAILED',e)
    assert (D/'census-1900.json').exists() or (D/'state-legislature-terms.json').exists()
