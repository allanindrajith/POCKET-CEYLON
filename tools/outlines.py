"""Simplify the geoBoundaries gbOpen district outlines for atlas-scale display."""
from shapely.geometry import shape
from pathlib import Path
import json,sys
features=json.loads((Path(sys.argv[1])/'districts.json').read_text(encoding='utf8'))['features']
out={}
for f in features:
 name=f['properties']['shapeName'].removesuffix(' District')
 region=shape(f['geometry']).simplify(.0024,preserve_topology=True)
 parts=region.geoms if region.geom_type=='MultiPolygon' else [region]
 out[name]=[[[round(x*1e5),round(y*1e5)] for x,y in part.exterior.coords] for part in parts if part.area>1e-6]
Path('src/atlas/divisions.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf8')
