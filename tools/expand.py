"""Extend the 2.0 catalogue from real named OSM features. Run from the project root."""
from pathlib import Path
from collections import Counter,defaultdict
from shapely.geometry import shape,Point
from shapely import STRtree
import math,sys,json,re,unicodedata
base=Path(sys.argv[1])
target=Path('src/atlas')
def read(fn):return json.loads(Path(fn).read_text(encoding='utf8'))
def lines(fn):
 with open(base/(fn+'.nd'),encoding='utf8') as f:
  for line in f:yield json.loads(line)
def save(fn,value):(target/(fn+'.json')).write_text(json.dumps(value,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def norm(n):
 n=unicodedata.normalize('NFKC',n).casefold()
 n=re.sub(r"[^\w\u0b80-\u0bff\u0d80-\u0dff]","",n)
 return n.replace('waterfall','falls').replace('watrefall','falls').replace('viewpoint','view')
def clean(n):return ' '.join(n.split(';')[0].split())
def km(x,y,p):return math.hypot((p['x']-x)*.001103,(p['y']-y)*.001106)
def dist(p,q):return km(q['x'],q['y'],p)
def district(x,y):
 if not (7950000<=x<=8205000 and 585000<=y<=996000):return
 pt=Point(x/1e5,y/1e5)
 matches=tree.query(pt,predicate='intersects')
 idx=matches[0] if len(matches) else tree.nearest(pt)
 if len(matches) or geos[idx].distance(pt)<0.0035:return ds[idx]['properties']['shapeName'][:-9]
ds=read(base/'districts.json')['features']
geos=[shape(d['geometry']) for d in ds]
tree=STRtree(geos)
data=read('tools/seed.json')
areas=data['areas']
areas['galle'].update(name='Galle',aliases='gaalle|galle fort|galle city|ගාල්ල')
places=data['places']
province={a['d']:a['pr'] for a in areas.values()}
byname=defaultdict(list)
uids=set()
xy=set()
wd=set()
cells=defaultdict(list)
def record(p):
 uids.add(p['src'])
 xy.add((p['x'],p['y']))
 if p.get('wd'):wd.add(p['wd'])
 byname[norm(p['name'])].append(p)
 cells[p['x']//100,p['y']//100].append(p)
for p in places:record(p)
def nearby(x,y):
 for u in range(x//100-1,x//100+2):
  for v in range(y//100-1,y//100+2):
   yield from cells.get((u,v),[])
def duplicate(name,x,y,src,kind='',code=''):
 if src in uids or (x,y) in xy or code and code in wd:return True
 key=norm(name)
 if any(km(x,y,p)<(1.6 if kind else .48) for p in byname[key]):return True
 for p in nearby(x,y):
  if km(x,y,p)>.095:continue
  original=norm(p['name'])
  if key in original or original in key:return True
  if kind and p.get('kind')==kind and km(x,y,p)<.034:return True
 return False
def category(t,name):
 a=t.get('amenity');k=t.get('tourism');l=t.get('leisure');h=t.get('historic');m=t.get('man_made');n=t.get('natural')
 if a in ['school','university','college','hospital','bank','police','prison','military','courthouse','post_office','restaurant','cafe','parking'] or k in ['hotel','resort','chalet','guest_house','motel','apartment','hostel','camp_site']:return
 if m=='lighthouse':return 'Lighthouse'
 if n=='waterfall' or t.get('waterway')=='waterfall' or t.get('waterfall')=='yes':return 'Waterfall'
 if k in ['aquarium','museum','gallery','viewpoint']:return k.title()
 if n=='beach':return 'Beach'
 if n=='peak':return 'Peak'
 if n in ['rock','cliff','cave_entrance','spring','hot_spring','bay','blowhole','cape']:return 'Nature'
 if h in ['archaeological_site','ruins','memorial','monument','fort','castle','city_gate','heritage','manor','lighthouse','tower','martello_tower','tomb','stone','aircraft']:
  return {'archaeological_site':'Archaeology','castle':'Fort','martello_tower':'Fort','lighthouse':'Lighthouse','memorial':'Memorial','monument':'Monument','ruins':'Ruins','fort':'Fort'}.get(h,'Heritage')
 if l in ['garden','park','water_park'] or k in ['theme_park','picnic_site']:return 'Garden' if l=='garden' else 'Park'
 if k in ['attraction','artwork','attraction;viewpoint'] or m=='tower' and t.get('tower:type')=='observation':return 'Landmark'
 if k=='zoo':return 'Wildlife'
 if a=='marketplace':return 'Market'
 if a in ['theatre','arts_centre']:return 'Culture'
 if a=='place_of_worship' and (any(t.get(z) for z in ['wikidata','wikipedia','historic','heritage']) or re.search('purana|raja maha|rajama|ancient|historic|shrine|cathedral|basilica|kovil|mosque|devalaya|devasthana|cave|vihara|temple|church',name,re.I)):
  return {'buddhist':'Buddhist temple','christian':'Church','muslim':'Mosque','hindu':'Hindu temple'}.get(t.get('religion'),'Sacred site')
generic=set(map(norm,'Waterfall|Waterfalls|Water fall|Stupa|Temple|Buddhist Temple|Mosque|Jumma Mosque|Hindu Temple|Church|Catholic Church|Kovil|Buddha Statue|Market|Public Market|Vegetable Market|Fish Market|Sunday Fair|Saturday Fair|Park|Children’s park|View|Viewpoint|View point 1|Sunset point|Sunrise view|Sunset view|Scenic View|View Point 2|Rock|Falls|Beach|Museum|Garden|Ruins|Bridge|Lighthouse|Bus Stop|Bus Station|Hotel|Fuel Station|Hotel and Restaurant|School|Cafe|Restaurant|Railway station|Bakery|Public library|Old Building|Library|Monument|Playground|War Memorial|Clock tower|Supermarket|Cargills Food City|Food City|Keells|Sathosa|IOC|Ceypetco|Filling Station|Gas Station|Dialog|Car Park|Parking|Buddha|Mosque Masjid|Historical place|Hindu Kovil'.split('|')))
def good(n):
 return len(norm(n))>=3 and norm(n) not in generic and len(n)<100 and not re.search(r'https?:|www\.|\+94|@|\d{7}|^test$|unknown|^unnamed|^reserved|private |abandoned|^no name|^home$|^house$|closed permanently|^closed$|^bus halt$|^අනම්',n,re.I)
bad=r'hotel|resort|villa |guest house|travel agency|[Tt]ours?\b|safari jeep|tourism police|booking|restaurant|hostel|ticket office|restricted|no entry|military|off limits|army camp|navy camp|police station|cemetery|hospital|\bproposed\b|^access |^path to |^way to |^entrance|railway crossing|^parking|construction|^nice |^good |^beautiful |^great |^best |^secret spot|^sunset view|^view of |^lookout|^photo spot|^pool$|^panorama$'
bad+=r"|^natural rock|thor[a]na|exc(av|vt)|exc[v]|^danger|university|\bcollege\b|school|play ?ground|^children|^childrens|\bfield$|verde$|campo$|^natural habitat|^eco.?park|^urban park$|^birds park|^public beach|^coastal area|^awesome|^te[a] (factory|plantation)s?( view)?$|^correct location|^aqua|aquarium|transmission station|^secluded|^snork|\.district office|\boffice$|^bathing|^tree|^bat[s]?$|^tea shop|^view(point)? (of|to|on|over|rock)|^lake view|^bird view|^beach view|^view point|^river view|^railway view|^train view|^waterfall view|^secret|^starting|^scenic|^plantation|^beauty|^what|^4[5]0|\broad\b|^unit \d|terror|t[e]+rrror|^LTTE|drink beer|^spice garden|^spice island|^donation|^spice garden|^art point$|^tower$|^peak$|^turtle|^way |^tatoo|^rock$|^lagoon$|^tower$|^ship rock$|^fishamans|^dive |^surf |^crocodile|^elephant (riding|shaped|cruelty|bathing)|^tank|^tank \d|^ocean park bench|^eco maxi|^reef|^arch$|^my hom|\bhome$|^president|^lion foto|^donation|^god |^lower fall$|^big tree|^budha|^sunitha akka|^sunrise|^legale|^hanging bridge$|^train view|^bats|^mural[s]?$|^water pool|^water tank|^big game|^waterfall$|^elephant stables$|^secret|^beautiful|^bell$|^club|^elephant watching|^travel with|^delft island$|^idb|^ashram|^tea factory|^ruwanweli maha seya|^rawana waterfall|^for pw|^buddhist statue|guard lifesaving|^wow |^club |^police |^fl[o]wer|bungalow|^housing |^elephant stables|handmade|^house |^sanasa|^rafting|^sanjaya$|^baobab$|^m a n|^ajantha$|^red cross|^Jesus and Mary|^ground|^bathing pool|^boat|^surf|^a early|^gam[e] |^church$|^temple$|^Giant seated buddha|^sea turtle hatchery$|^national zoological gardens|^tea shop|^tea plantation|^monastery ruins$|^buddha shrine$|^upper terrace$|^upper viewing deck|^water wells|^independence square park|^turtle farm$|^bats |^turtles view|\bprivate|tamil tiger|^safari|^Dambulla Temple$|^comm?unity|^Millennium elephant|^Ko[s]goda sea turtle|satellite|^villa |^our home|^newparadise|^camp\b|^hanging bridge$|^world.s end \(plate 2|^water pool|^knuckles 2|^Dodanduwa Beach II|^nine arches bridge viewpoint|^kalthota doowili ella 2|^red bridge|^man made|^pidurutalagala|^little adam|^Elephant Transit Home$"
special={'w1165925845':('Ambuluwawa Tower','Landmark','Ambuluwaawa • Gampola Tower • අම්බුළුවාව'),'n254036900':('Sri Pada · Adam’s Peak','Peak','Sri Padaya • Samanala Kanda • Adams peak • ශ්‍රී පාදය • සිරිපාදය'),'n8666424739':('Horton Plains Visitor Center','Landmark','Horton Plains Visitor Centre'),'w658409583':('Pigeon Island marine park ticket office','Landmark','Pigeon Island National Park')}
exclude={'n5299675266','n3658042915','n5308356239','n1105822211','n4758373445','w439357706','w435272499'}
sacred={'Buddhist temple','Hindu temple','Mosque','Church','Sacred site'}
added_beaches=[p for p in places if p['kind']=='Beach']
candidates=[]
for n,x,y,src,t in lines('sights'):
 if src in exclude or src in uids or t.get('access') in ['no','private','customers','military','permit','employees','restricted','residents'] or t.get('foot')=='no' or any(t.get(k) for k in ('military','disused','abandoned','construction','proposed')) or t.get('building') in ['house','apartments','residential','detached','school','hospital','hotel']:continue
 n=clean(n)
 k=category(t,n)
 alt=''
 if src in special:n,k,alt=special[src]
 elif not k or k=='Aquarium' or not good(n) or re.search(bad,n,re.I):continue
 if k=='Landmark' and src not in special:
  if re.search(r'water ?fall| falls?$',n,re.I):k='Waterfall'
  elif re.search(r'bridge',n,re.I):k='Bridge'
  elif re.search(r'fort$',n,re.I):k='Fort'
  elif re.search(r'ruin',n,re.I):k='Ruins'
  elif not re.search(r'garden|cave|museum|temple|national park|waterfall|buddha|pekoe|lake|clock tower|tea|reservoir|tree|statue|conservation|urban|plantation|entrance|arch|rock|art |vihara|observ|viharaya|factory|dambana|spiral|steam|monument|heritage|historic|mirror wall|mural|house|ell[a]|hall|mouth|palace|antiquities|ancient|hot springs|ganga|gal |palama|ruins|light|lighthouse|blowhole|devale|beach|confluence|lagoon|monastery|seya|eco tourism|tower|maligawa|royal|vihare|factory|dambatenne|bastion|hiking|galpota|pokuna|sinharaja|demodera|coral|thupa|knuckles|haththi|bhathikabaya|udawalawe|rock|samanal|sathutu|kumara|kedara|Nam[a]l Uyana|dambulla',n,re.I):continue
 if k=='Beach' and any(norm(p['name'])==norm(n) and p['kind']==k and km(x,y,p)<6 for p in added_beaches):continue
 if k=='Beach':added_beaches.append(dict(name=n,x=x,y=y,kind=k))
 d=district(x,y)
 if not d:continue
 p=dict(id=src,name=n,x=x,y=y,kind=k,src=src,edition=3,district=d)
 for field,key in [('si','name:si'),('ta','name:ta'),('wd','wikidata'),('access','wheelchair'),('hours','opening_hours'),('accessTag','access'),('fee','fee'),('street','addr:street')]:
  if t.get(key):p[field]=t[key]
 if t.get('wikipedia','').startswith('en:'):p['wiki']=t['wikipedia'][3:]
 aliases=[z for z in [alt,t.get('alt_name'),t.get('name'),t.get('short_name')] if z and z!=n and len(z)<110]
 if aliases:p['aliases']=' | '.join(aliases)
 score=100*(src in special)+8*('wiki'in p)+5*('wd'in p)+2*('accessTag'in p)+('si'in p)+('ta'in p)+('hours'in p)+('street'in p)
 if k in sacred:score+=2*bool(re.search(r'purana|shrine|cathedral|basilica|cave|ancient|devasthana|rajama|raja maha',n,re.I))
 candidates.append((-score,p))
# Retain only a selection of locally distinctive religious architecture.
added=[];seenSacred=Counter();counts=Counter(areas[p['area']]['d'] for p in places)
for rank,p in sorted(candidates,key=lambda r:r[0]):
 x,y=p['x'],p['y'];d=p['district']
 if duplicate(p['name'],x,y,p['src'],p['kind'],p.get('wd')):continue
 if p['kind'] in sacred:
  if not p.get('wd') and not p.get('wiki') and (rank>=0 or seenSacred[d]>=14 or any(q.get('kind')==p['kind'] and dist(q,p)<2 for q in added)):continue
  seenSacred[d]+=1
 record(p);added.append(p);counts[d]+=1
# Select hubs with at least five additional attractions in the same district and within a local radius.
towns=read('tools/settlements.json')
old={r[6] for r in towns}
towns+= [r for r in lines('towns') if r[6] not in old and r[3] not in ('islet','island') and good(clean(r[0]))]
byD=defaultdict(list)
for p in added:byD[p['district']].append(p)
def closest(d,p):return min([a for a in areas.values() if a['d']==d],key=lambda a:dist(p,a))
districts={r[6]:district(*r[1:3]) for r in towns}
for d,pool in byD.items():
 hubs=[]
 for n,x,y,k,si,ta,src in towns:
  if k not in ['city','town','village','suburb'] or districts[src]!=d or not good(clean(n)):continue
  a=dict(name=clean(n),x=x,y=y,si=si,ta=ta,id='a'+src,src=src,d=d,pr=province[d],edition=3)
  if norm(n) in [norm(u['name']) for u in areas.values()] or dist(a,closest(d,a))<5:continue
  hubs.append((a,k))
 while True:
  choices=[]
  for a,k in hubs:
   if dist(a,closest(d,a))<5:continue
   local=[p for p in pool if dist(a,p)<9 and dist(a,p)<dist(p,closest(d,p))]
   if len(local)<5:continue
   s=sum(1/(1+dist(p,a)/4) for p in local)+(3 if k in ('city','town') else 0)
   choices.append((s,a,local))
  if not choices:break
  _,hub,ls=max(choices,key=lambda z:z[0])
  areas[hub['id']]=hub
  for p in ls:p['area']=hub['id'];pool.remove(p)
 for p in pool:p['area']=closest(d,p)['id']
for p in added:
 a=areas[p['area']]
 p['km']=round(dist(p,a),2)
 if p['area']=='delft':p['island']=True
 if p['area']=='colombo':p['zone']='More Colombo'
places.extend(sorted(added,key=lambda q:(q['km']>4,q['kind'] in sacred,q['km'])))
for a in areas.values():
 ps=[p for p in places if a['id'] in (p['area'],p.get('also'))]
 a['count']=len(ps)
 a['bounds']=[fn(p[k] for p in ps+[a]) for fn in [min,max] for k in ['x','y']]
 record(a)
save('data',data)
directory=[]
for n,x,y,k,si,ta,src in towns:
 d=district(x,y);n=clean(n)
 if not d and src not in old:continue
 hidden=not d or duplicate(n,x,y,src) or not good(n)
 if hidden and src not in old:continue
 directory.append([n,x,y,k,si,ta,src,d or '',int(hidden)])
 if not hidden:record(dict(name=n,x=x,y=y,src=src))
for n,x,y,k,si,ta,src in lines('services'):
 n=clean(n)
 if not good(n) or re.search(r'\bhome$|^residen|military|Air Force|^SLAF|^bus stop|^my |^not |^house |^our |^family home|^apartment|\bclosed\b|^mosque$|^restaurant$|^test',n,re.I) or duplicate(n,x,y,src) or (k=='Airport' and re.search('Air Force|Air Base|SLAF|military|airfield',n,re.I)):continue
 d=district(x,y)
 if not d:continue
 directory.append([n,x,y,k,si,ta,src,d,0])
 record(dict(name=n,x=x,y=y,src=src))
save('towns',directory)
print('Areas',len(areas),[a['name'] for a in areas.values() if a.get('edition')])
print('Sights',len(places),counts)
print('New types',Counter(p['kind'] for p in added))
print('Non-attraction locations',len(directory),Counter(r[-1] for r in directory))
