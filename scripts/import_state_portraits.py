"""Resolve original archival image URLs; no image redistribution."""
import json, pathlib, re, time
from urllib.parse import urljoin, urlparse, urlencode
import requests
from bs4 import BeautifulSoup
D=pathlib.Path('data/game')
rows=json.loads((D/'state-legislature-terms.json').read_text())
known={r['character_id'].split(':')[-1]:r for r in rows}
out={}
for session in (27,28):
    url='https://lrl.texas.gov/legeLeaders/members/membersearch.cfm?'+urlencode({'Committee':'','RcountyID':'','chamber':'','city':'','countyID':0,'district':'','first':'','gender':'','last':'','leaderNote':'','leg':session,'party':'','roleDesc':''})
    resp=requests.get(url,timeout=90,headers={'User-Agent':'PathToPower historical research/0.4'})
    resp.raise_for_status()
    soup=BeautifulSoup(resp.content,'html.parser')
    for a in soup.find_all('a',href=True):
        m=re.search(r'memberid=(\d+)',a['href'],re.I)
        img=a.find('img',src=True)
        if not m or not img or m[1] not in known:continue
        src=urljoin(resp.url,img['src'])
        if urlparse(src).scheme!='https' or urlparse(src).hostname not in ('lrl.texas.gov','www.lrl.texas.gov'):continue
        if not re.search(r'\.(jpg|jpeg|png)(?:\?|$)',src,re.I):continue
        if 'Headshot of' not in img.get('alt',''):continue
        out.setdefault(m[1],src)
    time.sleep(5)
assert len(out)>=100, f'Only {len(out)} archival portrait URLs resolved; source may be blocking access'
(D/'state-portraits.json').write_text(json.dumps(out,indent=2))
print('Resolved',len(out),'of',len(known),'portrait URLs')
