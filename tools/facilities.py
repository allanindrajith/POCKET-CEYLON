"""Build an offline list of named facilities from a Geofabrik OSM snapshot."""
import osmium, json, sys
from pathlib import Path
from shapely.geometry import Polygon,LineString
path = Path(sys.argv[1])
facilities = {
 'amenity':{'bus_station':'Bus station','ferry_terminal':'Ferry terminal','restaurant':'Restaurant','cafe':'Café','food_court':'Food court','fast_food':'Quick meal','fuel':'Fuel','charging_station':'EV charging','ice_cream':'Ice cream','bicycle_rental':'Bicycle rental','parking':'Parking','cinema':'Cinema','library':'Library'},
 'shop':{'bakery':'Bakery','mall':'Shopping centre','supermarket':'Supermarket','books':'Bookshop','craft':'Crafts','gift':'Gift shop','tea':'Tea shop'},
 'tourism':{'hotel':'Hotel','hostel':'Hostel','guest_house':'Guest house','motel':'Motel','camp_site':'Campsite','resort':'Resort','information':'Tourist information'},
 'railway':{'station':'Railway station','halt':'Railway halt'},
 'aeroway':{'terminal':'Airport terminal','aerodrome':'Airport'},
 'public_transport':{'station':'Station'},
 'highway':{'bus_stop':'Bus stop','rest_area':'Rest area','services':'Services'},
 'leisure':{'marina':'Marina','stadium':'Stadium'}}
fp=osmium.FileProcessor(path/'lk.pbf').with_locations('flex_mem').with_filter(osmium.filter.KeyFilter('name','name:en'))
with open(path/'services.nd','w',encoding='utf8') as out:
 for obj in fp:
  if obj.is_relation():continue
  t=dict(obj.tags)
  if t.get('access') in ['private','no','military','permit','employees'] or t.get('military') or t.get('disused') or t.get('abandoned') or t.get('construction') or t.get('aerodrome:type')=='military':continue
  name=t.get('name:en') or t.get('name','')
  kind=next((v[t[k]] for k,v in facilities.items() if t.get(k) in v),None)
  if not name or not kind:continue
  if kind=='Tourist information' and t.get('information') not in ('office','visitor_centre'):continue
  if obj.is_node():x,y=obj.location.lon,obj.location.lat
  else:
   try:
    pts=[(n.location.lon,n.location.lat) for n in obj.nodes]
    p=Polygon(pts).representative_point() if len(pts)>=4 and pts[0]==pts[-1] else LineString(pts).interpolate(.5,normalized=True)
    x,y=p.x,p.y
   except (ValueError,RuntimeError):continue
  out.write(json.dumps([name,round(x*1e5),round(y*1e5),kind,t.get('name:si',''),t.get('name:ta',''),obj.type_str()+str(obj.id)],ensure_ascii=False)+'\n')
