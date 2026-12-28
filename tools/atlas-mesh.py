"""Create a compact coastline and level-of-detail surface from the bundled OSM and DEM data.
Run from the project root with numpy, scipy and shapely 2. No network access required."""
import gzip, json
from pathlib import Path
import numpy as np
import shapely
from shapely.geometry import Polygon
from scipy.spatial import Delaunay
from scipy.ndimage import gaussian_filter
root = Path('public')
m=json.loads(gzip.decompress((root/'basemap.bin').read_bytes()))
dem=np.frombuffer(gzip.decompress((root/'relief.bin').read_bytes()),dtype='<u2').reshape((2101,1301))
dem=gaussian_filter(dem.astype(float),1.25)
def elevation(coords):
    xy=np.array(coords)
    return dem[np.clip(np.rint((1000000-xy[:,1])/200).astype(int),0,2100),np.clip(np.rint((xy[:,0]-7950000)/200).astype(int),0,1300)]
rng=np.random.default_rng(2401)
pts=[];faces=[];shore=[]
for loop in m['land']:
    if len(loop)<4: continue
    poly=Polygon(loop)
    if poly.area<150000: continue
    poly=poly.buffer(0).simplify(200,preserve_topology=True)
    if poly.geom_type!='Polygon' or not poly.area: continue
    x0,y0,x1,y1=poly.bounds
    outer=np.array(poly.exterior.coords[:-1]).round().astype(int)
    samples=[outer]
    if poly.area>30000000:
        for spacing,level in [(3250,-1),(1780,190),(1430,810)]:
            ip=np.mgrid[x0:x1:spacing,y0:y1:spacing].reshape(2,-1).T
            ip+=rng.uniform(-0.43,0.43,size=ip.shape)*spacing
            ip=ip.round().astype(int)
            valid=shapely.contains_xy(poly,ip[:,0],ip[:,1])&(elevation(ip)>level)
            samples.append(ip[valid])
    xy=np.concatenate(samples)
    z=elevation(xy)
    z[:len(outer)]=0
    if len(xy)<3: continue
    off=len(pts)
    ix=Delaunay(xy).simplices if len(xy)>3 else np.array([[0,1,2]])
    mid=xy[ix].mean(axis=1)
    keep=shapely.contains_xy(poly,mid[:,0],mid[:,1])
    shore.append([off,len(outer)])
    pts.extend(np.column_stack([xy,z.round().astype(int)]).tolist())
    faces.extend((off+ix[keep,::-1]).tolist())
out={'v':pts,'f':faces,'coast':shore}
(root/'atlas.bin').write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),mtime=0))
print(len(pts),'vertices',len(faces),'triangles',len(shore),'shorelines')
