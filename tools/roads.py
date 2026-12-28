import json,math,collections,os,gzip,re,struct
from shapely.geometry import LineString,shape
from shapely.ops import polygonize,linemerge,unary_union
out='../public/'
def read(fn):
 for l in open(fn+'.nd',encoding='utf8'):yield json.loads(l)
bad={'private','no','customers','delivery','forestry','agricultural','permit','military','emergency','use_sidepath'}
def mode(t):
 k=t['highway'];h=k.replace('_link','')
 d={'motorway':(0,83),'trunk':(1,52),'primary':(2,45),'secondary':(3,37),'tertiary':(4,32),'unclassified':(5,24),'residential':(6,18),'service':(7,11),'living_street':(7,13),'road':(7,16),'track':(8,9),'pedestrian':(9,0),'footway':(9,0),'path':(9,0),'steps':(10,0),'bridleway':(9,0),'cycleway':(9,0)}
 if h not in d or t.get('area')=='yes':return None
 cat,speed=d[h]; mt=next((t[a] for a in ['motorcar','motor_vehicle','vehicle','access'] if a in t),'')
 if cat==8 and t.get('surface') not in ['paved','concrete','asphalt','compacted']:speed=0
 if t.get('service') in ['driveway','drive-through'] and mt not in ('yes','public'):return None
 if cat==0 and k.endswith('link'):speed=36
 if t.get('surface') in ['gravel','dirt','ground','unpaved','sand','earth']:speed=min(speed,16)
 if t.get('maxspeed','').isdecimal():speed=min(speed,int(t['maxspeed']))
 if 7983500<=pt0[1]<=7996500 and 685000<=pt0[2]<=697000 and cat>0:speed=min(speed,24)
 if (abs(pt0[1]-8063504)<3000 and abs(pt0[2]-729312)<3000) or (abs(pt0[1]-8076699)<2500 and abs(pt0[2]-697397)<2500):speed=min(speed,23)
 if 8040000<pt0[1]<8110000 and 674000<pt0[2]<736000 and cat>0:speed=min(speed,32)
 on=t.get('oneway:motor_vehicle',t.get('oneway','yes' if t.get('junction')=='roundabout' or h=='motorway' else 'no'))
 md=(1 if on in ['yes','true','1'] else 2 if on=='-1' else 3) if speed>0 and mt not in bad else 0
 if t.get('foot',t.get('access')) not in bad and cat!=0 and t.get('motorroad')!='yes' and (h!='cycleway' or t.get('foot')=='yes'):md+=4
 if not md:return None
 return cat*16+md+(8 if t.get('toll')=='yes' or cat==0 else 0),speed
bar={}
for n,t in read('barriers'):
 if t.get('access') in bad:bar[n]=0
 elif t.get('barrier') in ('bollard','cycle_barrier','block','stile','kissing_gate','swing_gate','bus_trap','wall') or t.get('motor_vehicle') in bad:bar[n]=4
 elif t.get('barrier') in ['gate','lift_gate'] and t.get('access') not in ['public','yes','permissive','designated'] and 'toll' not in t:bar[n]=4
restr=collections.defaultdict(list)
for t,m in read('restrictions'):
 r=dict((a,b) for a,b,c in m)
 if any(a=='via' and c=='w' for a,b,c in m) or not all(a in r for a in ('from','via','to')):continue
 restr[r['via']].append([r['from'],r['to'],t['restriction'].startswith('only')])
count=collections.Counter(); streets=collections.defaultdict(list);names=[]
for i,t,pts in read('roads'):
 pt0=pts[0]
 if not mode(t):continue
 count.update(p[0] for p in pts)
print('nodes',len(count),flush=True)
b=bytearray()
def enc(n):
 while n>127:b.append(128|(n&127));n>>=7
 b.append(n)
def delta(n):enc(n*2 if n>=0 else -n*2-1)
index={};ix=0;inc=collections.defaultdict(list)
cx=cy=prev=0;points=0
for i,t,pts in read('roads'):
 pt0=pts[0];r=mode(t)
 if not r:continue
 code,sp=r;name=t.get('name:en') or t.get('name') or ''
 if name and 7984300<pt0[1]<7986500 and 693000<pt0[2]<694500 and re.search('cross st|main st|keyzer|front st',name,re.I):streets[name].append([i,[p[1:] for p in pts]])
 if name and (code//16<=4 or (7982600<pt0[1]<7994600 and 684600<pt0[2]<697000) or abs(pt0[1]-8054800)<4800 and abs(pt0[2]-595000)<4000 or abs(pt0[1]-8076800)<4500 and abs(pt0[2]-697400)<4000):
  mid=len(pts)//2;start=pts[mid-1];end=pts[mid]
  if len(name)<55:names.append([name,(start[1]+end[1])//2,(start[2]+end[2])//2,code//16])
 start=0;dist=0
 for j in range(1,len(pts)):
  n,x,y=pts[j];dist+=math.hypot(x-pts[j-1][1],y-pts[j-1][2])
  if j!=len(pts)-1 and count[n]<2 and n not in bar and n not in restr and dist<165:continue
  ps=pts[start:j+1];start=j;dist=0
  a=ps[0][0];z=ps[-1][0]
  f=code& (bar.get(a,7)|248) & (bar.get(z,7)|248)
  if f&7==0 or a==z:continue
  seq=[p[1:] for p in ps]
  if len(ps)>2:seq=[(int(X),int(Y)) for X,Y in LineString(seq).simplify(2.3 if f//16<5 else 3.5,preserve_topology=False).coords]
  if a in restr:inc[a].append([i,ix])
  if z in restr:inc[z].append([i,ix])
  ix+=1
  for node in (a,z):
   val=index.setdefault(node,len(index));delta(val-prev);prev=val
  b.extend([f,sp]);enc(len(seq));points+=len(seq)
  for x,y in seq:delta(x-cx);delta(y-cy);cx=x;cy=y
print('edges',ix,'junctions',len(index),'shape points',points)
bans=[]
for n,rs in restr.items():
 for a,z,only in rs:
  for wid,e in inc[n]:
   if wid!=a:continue
   for wid2,e2 in inc[n]:
    if (wid2==z)!=only and e!=e2:bans.append([index[n],e,e2])
header=json.dumps(dict(count=ix,n=len(index),size=points,bans=bans,date='2026-12-23')).encode()
with gzip.open(out+'roads.bin','wb',compresslevel=6) as file:file.write(struct.pack('<I',len(header))+header+b)
json.dump(streets,open('streets.json','w'))
print('bans',len(bans),'streets',list(streets))
coast=[];lines=[]
for k,arr in read('background'):
 if k==1:coast.append(LineString(arr))
 else:lines.append([k,arr])
polys=list(polygonize(linemerge(coast)))
print(len(polys),sum(p.area for p in polys))
if not polys or max(p.area for p in polys)<4e10:
 raise RuntimeError('Incomplete coastline in this extract. Use the full dated Sri Lanka PBF.')
else:factor=1
land=[[[round(x*factor),round(y*factor)] for x,y in p.exterior.coords] for p in polys if p.area*factor*factor>1600]
with gzip.open(out+'basemap.bin','wt',compresslevel=7) as file:json.dump(dict(land=land,lines=lines,roads=names),file,separators=(',',':'),ensure_ascii=False)
