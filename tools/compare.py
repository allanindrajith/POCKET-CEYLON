"""Start in tools. Inputs come from collect.py, npm run sample and the ADM2 reference."""
from pathlib import Path
import json,sys
from shapely.geometry import shape,Point
from shapely import STRtree
root=Path(__file__).resolve().parent.parent
data=Path(sys.argv[1]) if len(sys.argv)>1 else Path.cwd()
samples=json.loads((root/'reports/bends.json').read_text('utf8'))
roads={tuple(pt):None for leg in samples for pt in leg['samples']}
with (data/'roads.nd').open(encoding='utf8') as f:
    for row in f:
        id,t,nodes=json.loads(row)
        for node,x,y in nodes:
            if (x,y) in roads and roads[(x,y)] is None:
                roads[(x,y)]=id
catalog=json.loads((root/'src/atlas/data.json').read_text('utf8'))
ds=json.loads((data/'districts.json').read_text('utf8'))['features']
geoms=[shape(d['geometry']) for d in ds]
tree=STRtree(geoms)
review=[]
for p in catalog['places']+list(catalog['areas'].values()):
    centre=Point(p['x']/100000,p['y']/100000)
    matches=tree.query(centre,predicate='intersects')
    nearest=tree.nearest(centre)
    official=ds[nearest]['properties']['shapeName'].replace(' District','')
    placed=p['d'] if 'd' in p else catalog['areas'][p['area']]['d']
    if official.casefold()!=placed.casefold() or not len(matches):
        review.append([p['id'],p['name'],placed,official,round(centre.distance(geoms[nearest])*110500)])
out={'source':'Geofabrik Sri Lanka, OpenStreetMap, 23 Dec 2026','districtReference':'gbOpen LKA ADM2 2017','bendsAndApproaches':sum(len(l['samples']) for l in samples),'uniqueVertices':len(roads),'unmatched':sum(v is None for v in roads.values()),'districtReview':review,'wayReferences':[[x,y,ref] for (x,y),ref in roads.items()]}
(root/'reports/reference.json').write_text(json.dumps(out,ensure_ascii=False),'utf8')
print({k:v for k,v in out.items() if k!='wayReferences'})
if out['unmatched']:raise ValueError('Road geometry has unmatched samples')
