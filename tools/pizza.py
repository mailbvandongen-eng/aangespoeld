# Zoek op poly.pizza en toon licentie/maker/driehoeken: python3 -I tools/pizza.py "<zoekterm>" [...]
import json, re, sys, urllib.parse, urllib.request
H = {'User-Agent': 'Mozilla/5.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=30).read().decode('utf8', 'replace')
def info(mid):
    p = get('https://poly.pizza/m/' + mid)
    m = lambda r: (re.search(r, p) or [None, '?'])[1]
    return dict(id=mid, titel=m(r'"Title":"([^"]*)"'), maker=m(r'"Creator":\{"Username":"([^"]*)"'), lic=m(r'"Licence":"([^"]*)"'),
                tris=m(r'"Tricount":(\d+)'), anim=m(r'"Animated":(true|false)'), glb=m(r'(https://static\.poly\.pizza/[a-f0-9-]+\.glb)'))
if __name__ == '__main__':
    gezien = set()
    for q in sys.argv[1:]:
        p = get('https://poly.pizza/search/' + urllib.parse.quote(q))
        for mid in dict.fromkeys(re.findall(r'href="/m/([A-Za-z0-9_-]+)"', p)):
            if mid in gezien: continue
            gezien.add(mid)
            try: i = info(mid)
            except Exception as e: print(mid, 'FOUT', e); continue
            print(f"{q[:10]:10} {i['id']:12} {i['lic']:8} {i['maker'][:16]:16} {i['tris']:>6} anim={i['anim']:5} | {i['titel']}", flush=True)
