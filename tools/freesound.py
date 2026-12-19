# Zoek op Freesound (CC0/CC-BY): python3 -I tools/freesound.py "<zoekterm>" [max]
import json, sys, urllib.parse, urllib.request
tok = open('/root/.geheim/freesound-token').read().strip()
q = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 8
flt = 'license:("Creative Commons 0" OR "Attribution")'
u = 'https://freesound.org/apiv2/search/text/?' + urllib.parse.urlencode({'query': q, 'filter': flt, 'fields': 'id,name,license,username,duration,avg_rating,num_downloads', 'sort': 'rating_desc', 'page_size': n, 'token': tok})
r = json.load(urllib.request.urlopen(u))
for s in r['results']:
    print(s['id'], round(s['duration'], 1), 'CC0' if 'zero' in s['license'] else 'BY', round(s['avg_rating'], 1), s['num_downloads'], s['username'], '|', s['name'])
