import osmium as o, json, time, collections, math,os
from shapely.geometry import LineString,Polygon,shape
from shapely import simplify
t0=time.time()
rd=open('roads.nd','w');poi=open('sights.nd','w');pl=open('towns.nd','w');bg=open('background.nd','w');ct=collections.Counter()
def write(f,obj):f.write(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
def pt(loc):return (round(loc.lon*100000),round(loc.lat*100000))
def guide(typ,x,p,t):
 n=t.get('name:en') or t.get('name','')
 if not n:return
 if t.get('place') in ['town','city','village','hamlet','suburb','neighbourhood','island','islet','locality']:
  write(pl,[n,*p,t['place'],t.get('name:si',''),t.get('name:ta',''),typ+str(x.id)])
 if any(k in t for k in ('historic','tourism','waterfall','wikipedia','heritage','attraction','ruins')) or t.get('natural') in ('beach','cave_entrance','peak','hot_spring','waterfall','spring','rock','cliff','bay','cape') or t.get('waterway')=='waterfall' or t.get('aeroway')=='aerodrome' or t.get('amenity') in ('marketplace','place_of_worship','theatre','arts_centre','townhall','library','ferry_terminal') or t.get('leisure') in ('park','garden','nature_reserve','marina','stadium','water_park') or t.get('man_made') in ('lighthouse','tower','pier','bridge') or t.get('boundary') in ('protected_area','national_park') or t.get('railway') in ('station','halt') or t.get('highway')=='pedestrian' or t.get('shop')=='mall':
  write(poi,[n,*p,typ+str(x.id),t])
fp=o.FileProcessor('lk.pbf').with_locations('flex_mem').with_filter(o.filter.KeyFilter('name','name:en','highway','natural','waterway','landuse','leisure','railway','place','restriction','boundary','barrier'))
barr=open('barriers.nd','w');res=open('restrictions.nd','w')
for x in fp:
 if x.is_node():
  t=dict(x.tags);p=pt(x.location);guide('n',x,p,t)
  if 'barrier' in t:write(barr,[x.id,t])
 elif x.is_way():
  t=dict(x.tags)
  try:
   coords=[pt(n.location) for n in x.nodes]
  except:continue
  if not coords:continue
  if 'name' in t or 'name:en' in t:
   a=coords[len(coords)//2] if coords[0]!=coords[-1] else [round(sum(c[i] for c in coords[:-1])/max(1,len(coords)-1)) for i in [0,1]]
   guide('w',x,a,t)
  if 'highway' in t:
   h=t['highway'];ct[h]+=1
   if h in ['construction','proposed','raceway','abandoned','platform','bus_stop','elevator'] or len(coords)<2:continue
   keep=['highway','access','foot','motorcar','motor_vehicle','vehicle','oneway','oneway:foot','junction','surface','toll','maxspeed','name:en','name','ref','service','area','bridge','route','oneway:motor_vehicle','motorroad']
   write(rd,[x.id,{k:t[k] for k in keep if k in t},[[n.ref,*p] for n,p in zip(x.nodes,coords)]])
  else:
   k=0
   if t.get('natural')=='coastline':k=1
   elif t.get('natural')=='water' or t.get('waterway')=='riverbank': k=2
   elif t.get('waterway') in ['river','canal']:k=3
   elif t.get('natural') in ['wood','wetland'] or t.get('landuse')=='forest' or t.get('boundary')=='national_park':k=4
   elif t.get('leisure') in ('park','garden','pitch','golf_course','nature_reserve'):k=5
   elif t.get('railway')=='rail':k=6
   elif t.get('natural')=='beach': k=7
   elif t.get('landuse')=='residential':k=8
   if k and len(coords)>1:
    line=LineString(coords)
    if k in [2,4,5,7,8] and (line.length < (220 if k in [2,4,8] else 65) or coords[0]!=coords[-1]):continue
    if k==4 and line.length<1000:continue
    if k==8 and line.length<1300:continue
    write(bg,[k,[[int(a),int(b)] for a,b in line.simplify(4 if k in [5,7] else 9,preserve_topology=False).coords]])
 elif x.is_relation():
  t=dict(x.tags)
  if 'restriction' in t:write(res,[t,[(n.role,n.ref,n.type) for n in x.members]])
print(ct,time.time()-t0)
