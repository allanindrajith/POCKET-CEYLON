"""Restore the Delft coastline omitted by the low-resolution base layer. Run before registering scenes."""
import gzip,json,sys,numpy as np
from shapely.geometry import shape,Polygon
from shapely import contains_xy
records=json.load(open('src/atlas/data.json',encoding='utf-8'))
coords=[records['areas']['delft']]+[p for p in records['places'] if p['area']=='delft']
# Use the Jaffna polygon from the same geoBoundaries comparison source.
a=coords[0]
features=json.load(open(sys.argv[1],encoding='utf-8'))['features']
parts=[g for d in features if 'Jaffna' in d['properties']['shapeName'] for g in shape(d['geometry']).geoms]
island=next(g for g in parts if contains_xy(g,a['x']/1e5,a['y']/1e5))
coast=Polygon([(round(x*1e5),round(y*1e5))for x,y in island.exterior.coords])
def update(name,fn):
 path='public/'+name+'.bin'
 data=json.load(gzip.open(path))
 fn(data)
 raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
 with open(path,'wb') as f:f.write(gzip.compress(raw,mtime=0))
def ground(data):
 for p in coords:
  rec=data[p['id']]
  v=np.linspace(-rec[0],rec[0],25)
  x,y=np.meshgrid(p['x']+v,p['y']-v)
  rec[3]=np.packbits(contains_xy(coast,x,y)).tobytes().hex()
  print(p['name'],contains_xy(coast,x,y).sum(),'land samples')
def backdrop(data):
 ring=[[int(x),int(y)] for x,y in coast.simplify(4).exterior.coords]
 if ring not in data['land']:data['land'].append(ring)
update('streets',ground)
update('basemap',backdrop)
