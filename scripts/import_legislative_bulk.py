import json,re,pathlib,time
import requests
from bs4 import BeautifulSoup
D=pathlib.Path('data/game')
S=requests.Session()
S.headers['User-Agent']='PathToPower historical research/0.3'
BASE='https://lrl.texas.gov/legeLeaders/members/'
people=json.loads((D/'texas-characters-index.json').read_text())
byid={p['id']:p for p in people}
byname={p['name'].lower():p for p in people}
def get(url):
    r=S.get(url,timeout=120);r.raise_for_status();return BeautifulSoup(r.content,'html.parser')
def clean(t):return ' '.join(t.get_text(' ',strip=True).split())
def ident(tr):
    for a in tr.find_all('a',href=True):
        m=re.search(r'memberid=(\d+)',a['href'],re.I)
        if m:return 'tx-lrl:'+m[1]
    return None
def parts(td):
    return [x.strip() for x in td.stripped_strings if x.strip()]
def main():
    out=[]
    for session in (27,28):
        url=BASE+'membersearch.cfm?Committee=&RcountyID=&chamber=&city=&countyID=0&district=&first=&gender=&last=&leaderNote=&leg='+str(session)+'&party=&roleDesc='
        soup=get(url)
        roster=json.loads((D/f'texas-legislature-{session}.json').read_text())
        allowed={r['character_id']:r for r in roster}
        count=0
        for tr in soup.find_all('tr'):
            t=tr.find_all('td',recursive=False)
            if len(t)!=9:continue
            id=ident(tr)
            if id not in allowed:continue
            sessions=parts(t[5]);chambers=parts(t[3]);years=parts(t[4]);parties=parts(t[6])
            matches=[]
            for i,v in enumerate(sessions):
                nums=[int(n) for n in re.findall(r'\d+',v)]
                if nums and min(nums)<=session<=max(nums):matches.append(i)
            if len(matches)!=1:continue
            i=matches[0]
            ch=chambers[i] if len(chambers)==len(sessions) else (chambers[0] if len(chambers)==1 else '')
            if ch not in ('H','S'):continue
            # Only use single unambiguous district and county fields; exact
            # dates are supplemented separately below.
            district=clean(t[2])
            if not re.fullmatch(r'\d+',district):continue
            county=[x.strip() for x in clean(t[8]).split(',') if x.strip()]
            if not county:continue
            party=parties[i] if len(parties)==len(sessions) else (parties[0] if len(parties)==1 else '')
            party={'D':'Democrat','R':'Republican','P':'Populist'}.get(party,party)
            year=years[i] if len(years)==len(sessions) else ''
            out.append(dict(character_id=id,name=byid[id]['name'],chamber='house' if ch=='H' else 'senate',district=district,session=session,party=party,counties=county,profile_url=byid[id]['profile_url'],years=year,source=url,precision='session-level; exact service dates not verified'))
            count+=1
        print('Session',session,'county records',count)
        assert count>=100, 'Bulk roster parsing insufficient'
        time.sleep(5)
        exceptions=get(BASE+'partyListSession.cfm?leg='+str(session))
        for tr in exceptions.find_all('tr'):
            t=tr.find_all('td',recursive=False)
            if len(t)<4:continue
            m=re.fullmatch(r'([HS]) District (\d+)',clean(t[0]))
            if not m:continue
            p=byid.get(ident(tr)) or byname.get(clean(t[1]).lower())
            dates=clean(t[3])
            if not p or not re.fullmatch(r'\d{2}/\d{2}/\d{4}\s*-\s*\d{2}/\d{2}/\d{4}',dates):continue
            for r in out:
                if r['character_id']==p['id'] and r['session']==session:
                    r['dates']=dates;r['district']=m[2];r['precision']='exact dates from service exceptions table'
        time.sleep(5)
    (D/'state-legislature-terms.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
    print('Total',len(out))
if __name__=='__main__':main()
