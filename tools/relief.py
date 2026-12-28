"""Build a regular height grid using Terrarium elevation, © Mapzen contributors."""
import numpy as np, math, sys, pathlib, subprocess, concurrent.futures, gzip
from PIL import Image
cache=pathlib.Path(sys.argv[1]);cache.mkdir(exist_ok=True)
def xy(a,b,z):
 return ((a+180)/360*2**z, (1-math.asinh(math.tan(math.radians(b)))/math.pi)/2*2**z)
def fetch(item):
 z,x,y=item;name=cache/f'{z}-{x}-{y}.png'
 for host in ['s3.amazonaws.com/elevation-tiles-prod','elevation-tiles-prod.s3.amazonaws.com']:
  try:
   if not name.exists():subprocess.check_call(['curl','-LfsS','--max-time','30',f'https://{host}/terrarium/{z}/{x}/{y}.png','-o',str(name)])
   data=np.asarray(Image.open(name).convert('RGB'),dtype=np.float32);assert data.shape==(256,256,3)
   return item,np.clip(data[:,:,0]*256+data[:,:,1]+data[:,:,2]/256-32768,0,2800)
  except Exception:name.unlink(missing_ok=True)
 return item,None
def cells(z):
 a,b=map(int,xy(79.5,10,z));c,d=map(int,xy(82.1,5.8,z))
 return [(z,x,y) for x in range(a,c+1) for y in range(b,d+1)]
with concurrent.futures.ThreadPoolExecutor(5) as pool:
 data=dict(pool.map(fetch,cells(9)+cells(8)))
print('available DEM tiles',sum(v is not None for v in data.values()),'missing',[k for k,v in data.items() if v is None])
out=np.zeros((2101,1301),dtype='<u2')
for z in [8,9]:
 xs=(79.5+np.arange(1301)*.002+180)/360*2**z
 ys=(1-np.arcsinh(np.tan(np.deg2rad(10-np.arange(2101)*.002)))/np.pi)/2*2**z
 for k in cells(z):
  if data[k] is None:continue
  _,x,y=k
  i=np.where(xs.astype(int)==x)[0];j=np.where(ys.astype(int)==y)[0]
  out[np.ix_(j,i)]=data[k][np.ix_(((ys[j]-y)*256).astype(int),((xs[i]-x)*256).astype(int))]
with open('public/relief.bin','wb') as f:f.write(gzip.compress(out.tobytes(),mtime=0))
print('Maximum',out.max())
