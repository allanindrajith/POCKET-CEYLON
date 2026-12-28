"""Compact, offline scene recipes from the supplied OpenStreetMap Sri Lanka extract.
Run from project root. Dependencies: osmium, numpy, shapely >=2, Pillow.
"""
import sys,osmium as o,json,math,gzip,collections
import numpy as np
from shapely import LineString,Polygon,STRtree,box,contains_xy,prepare,Point
from PIL import Image,ImageDraw
data=json.load(open('src/atlas/data.json')); areas=data['areas']
points=[*areas.values(),*data['places']]
bySrc={p.get('src'):p for p in points}
grid=collections.defaultdict(list)
# Expand the overview to include a true regional landmark in dispersed collections.
for a in areas.values():
 local=[p for p in data['places'] if p['area']==a['id']]
 distance=lambda p:max(abs(a['x']-p['x']),abs(a['y']-p['y']))
 pref={'srijayewardenepurakotte':'w307993496','avissawella':'n3416931209','wellawaya':local[0]['id'] if local else ''}
 target=next((p for p in local if p['id']==pref.get(a['id'])),None)
 if local:a['radius']=max(2100,round(1.55*(distance(target) if target else min(map(distance,local)))))
for i,p in enumerate(points):
 p['size']=p.get('radius',2100) if 'kind' not in p else 505 if p['kind'] in ['Beach','Peak','Waterfall','Wildlife','Viewpoint','Nature'] else 275
 x,y,r=p['x'],p['y'],p['size']
 for a in range((x-r)//500,(x+r)//500+1):
  for b in range((y-r)//500,(y+r)//500+1):grid[a,b].append(i)
houses=[[] for _ in points];roads=[];types=[];shapes={}
def add(t,c):
 if len(c)<2:return
 roads.append(LineString(c).simplify(6));types.append(t)
def pt(n):return round(n.lon*100000),round(n.lat*100000)
fp=o.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(o.filter.EntityFilter(o.osm.WAY))
for w in fp:
 t=w.tags; h=t.get('highway');build=t.get('building')
 key='w'+str(w.id)
 subject=key in bySrc
 if not (h or build or subject or t.get('natural') in ['coastline','water'] or t.get('waterway') or t.get('railway')=='rail'):continue
 try:
  a=pt(w.nodes[0].location)
  if build and not subject and (a[0]//500,a[1]//500) not in grid:continue
  c=[pt(n.location) for n in w.nodes]
 except:continue
 if len(c)<2:continue
 if subject:shapes[key]=c
 if build:
  x,y=[round(sum(q)/len(q)) for q in zip(*c[:-1])]
  lens=[(math.hypot(b[1]-a[1],b[0]-a[0]),math.atan2(b[1]-a[1],b[0]-a[0])) for a,b in zip(c,c[1:])]
  size,ang=max(lens)
  if size<4:continue
  for i in grid.get((x//500,y//500),()):
   p=points[i];u=x-p['x'];v=p['y']-y;d=math.hypot(u,v)
   if max(abs(u),abs(v))<p['size'] and (len(houses[i])<150 or i<189):
    houses[i].append([u,v,round(size),round(-ang*100),int(t.get('building:levels','1')) if t.get('building:levels','').isdigit() else 1])
 elif h in ['motorway','trunk','primary','secondary','tertiary','residential','unclassified','pedestrian','living_street','footway','path','service']:
  if h not in ['motorway','trunk','primary','secondary','tertiary'] and not any((x//500,y//500) in grid for x,y in c):continue
  add(0 if h in ['motorway','trunk','primary','secondary','tertiary'] else 1,c)
 elif t.get('natural')=='coastline':add(2,c)
 elif t.get('natural')=='water' or t.get('waterway')=='riverbank':add(3,c)
 elif t.get('waterway') in ['river','stream','canal']:add(4,c)
 elif t.get('railway')=='rail':add(5,c)
print(len(roads),'lines',len(shapes),'site outlines',flush=True)
tree=STRtree(roads)
base=json.load(gzip.open('public/basemap.bin'))
land=[Polygon(cc).buffer(0) for cc in base['land'] if len(cc)>=3]
for g in land:prepare(g)
polys=STRtree(land)
out={}
for i,p in enumerate(points):
 r=p['size'];x=p['x'];y=p['y'];k=500/r
 rect=box(x-r,y-r,x+r,y+r)
 def transform(coords):return [[round((u-x)*k),round((y-v)*k)] for u,v in coords]
 def near(l):return [g for g in getattr(l,'geoms',[l]) if g.geom_type=='LineString' and g.length>r*.02]
 lines=[];water=[]
 for j in tree.query(rect):
  ls=roads[j];t=types[j]
  if t==3 and ls.is_ring and ls.length>r*.3:
   w=Polygon(ls).buffer(0).intersection(rect)
   for g in getattr(w,'geoms',[w]):
    if g.geom_type=='Polygon' and g.area>r*r*.003:water.append(transform(g.simplify(r*.02).exterior.coords))
  if t==3:continue
  for seg in near(ls.intersection(rect)):
   lines.append((t,seg.length,transform(seg.simplify(r*.013).coords)))
 # Signed land mask with water and coastline
 ax=np.linspace(-r,r,25);xx,yy=np.meshgrid(x+ax,y-ax);mask=np.zeros(xx.shape,dtype=bool)
 for j in polys.query(rect):mask|=contains_xy(land[j],xx,yy)
 im=Image.fromarray(mask.astype('uint8'));draw=ImageDraw.Draw(im)
 for way in water:draw.polygon([(12+u*.024,12+v*.024) for u,v in way],fill=0)
 m=np.asarray(im).ravel()
 picked=[]
 for t in [2,4,5,0,1]:
  top=sorted((q for q in lines if q[0]==t),key=lambda q:-q[1])[:(14 if t==1 else 7)]
  picked.extend([[t,v] for _,_,v in top])
 homes=sorted(houses[i],key=lambda q:q[2]/(.5+math.hypot(*q[:2])/r),reverse=True)[:(48 if i<len(areas) else 19)]
 buildings=[[round(u*k),round(v*k),round(size*k),a,h] for u,v,size,a,h in homes]
 outline=shapes.get(p.get('src'),[])
 outline=transform(LineString(outline).simplify(r*.01).coords) if outline else []
 out[p['id']]=[r,picked,buildings,np.packbits(m).tobytes().hex() if not m.all() else '',outline]
 if i%500==0:print(i,flush=True)
raw=json.dumps(out,separators=(',',':')).encode()
with open('public/streets.bin','wb') as f:f.write(gzip.compress(raw,mtime=0))
print(len(out),len(raw))
