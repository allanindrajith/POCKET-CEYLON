"""Offline lookup of named public facilities with mapped street addresses."""
import osmium as osm
import gzip
import json
import sys

source = sys.argv[1] if len(sys.argv)>1 else 'lk.pbf'
addresses = {}
stream = osm.FileProcessor(source).with_locations('flex_mem').with_filter(osm.filter.KeyFilter('addr:street'))
for obj in stream:
    tags = dict(obj.tags)
    if not obj.is_node() and not obj.is_way():
        continue
    if tags.get('access') in {'private','no','military','customers'}:
        continue
    if tags.get('amenity') not in {'bus_station','museum','library','cafe','restaurant','arts_centre','marketplace','fast_food','theatre','townhall','post_office','public_bath','ferry_terminal','ice_cream','bank','cinema'} and tags.get('tourism') not in {'museum','hotel','attraction','information','guest_house','gallery','aquarium','theme_park'}:
        continue
    name = tags.get('name:en') or tags.get('name')
    number = tags.get('addr:housenumber','').strip()
    if not name or not number or len(number)>18 or len(name)>110:
        continue
    desc = ', '.join(filter(bool,[name,number+' '+tags['addr:street'],tags.get('addr:city')]))
    if obj.is_node():
        p = obj.location
    else:
        if len(obj.nodes)==0: continue
        p = obj.nodes[0].location
    if p.valid():
        addresses[desc] = [round(p.lon*100000),round(p.lat*100000)]
with gzip.open('../public/addresses.bin','wt',encoding='utf8') as f:
    json.dump([[k,*v] for k,v in sorted(addresses.items())],f,ensure_ascii=False,separators=(',',':'))
print(len(addresses),'public facility addresses')
