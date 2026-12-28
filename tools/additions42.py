"""Apply the reviewed 4.2 additions to a 4.1 atlas. Run from the project root.
Existing planner IDs are carried over to sight records, never copied into parallel results.
"""
from pathlib import Path
import csv,json
atlas=Path('src/atlas')
def load(p):
    return json.loads(Path(p).read_text('utf-8'))
def save(p,value):
    Path(p).write_text(json.dumps(value,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
data=load(atlas/'data.json')
delta=load('tools/additions42.json')
stories=load(atlas/'new-guides.json')
towns=load(atlas/'towns.json')
ps=data['places']
areas=data['areas']
byid={p['id']:p for p in ps}
old={'t'+t[6]:t for t in towns}
for id,edits in delta['corrections'].items():
    byid[id].update(edits)
promoted=set()
for p in delta['places']:
    id=p['id']
    assert stories[id] and p['district']==areas[p['area']]['d']
    if 'former'in p:
        promoted.add(id)
        if id not in byid:
            t=old[id]
            assert (t[6],t[3],t[1],t[2])==(p['src'],p['former'],p['x'],p['y'])
    if id not in byid:
        ps.append(p)
        byid[id]=p
    else:
        assert byid[id].get('edition')==42 and byid[id]['src']==p['src']
        byid[id].update(p)
towns=[t for t in towns if 't'+t[6] not in promoted]
assert len(ps)==len(byid)==len({(p['x'],p['y']) for p in ps})==len({p['src']for p in ps})
assert not {p['id']for p in ps}.intersection('t'+v[6]for v in towns)
for a in areas.values():
    local=[p for p in ps if a['id'] in (p['area'],p.get('also'))]
    a['count']=len(local)
    a['bounds']=[fn(p[k] for p in local+[a]) for fn in [min,max] for k in ('x','y')]
save(atlas/'data.json',data)
save(atlas/'towns.json',towns)
with open('reports/ADDITIONS.csv','w',encoding='utf-8-sig',newline='') as out:
    w=csv.writer(out)
    w.writerow(['ID','Name','District','Change','Longitude','Latitude','Source','Approach source','Further information','Checked','Story'])
    for id in stories:
        p=byid[id]
        src=p['src']
        w.writerow([id,p['name'],areas[p['area']]['d'],'Updated approach' if id in delta['corrections'] else 'Guide for planner point' if id in promoted else 'New place',p['x']/1e5,p['y']/1e5,p.get('evidence','https://www.openstreetmap.org/'+('way' if src.startswith('w')else'node')+'/'+src[1:]),p.get('entrySource',''),p.get('further',''),'2026-12-25',stories[id]])
print(len(ps),'sights,',len(promoted),'promotions,',len(areas)+len(ps)+sum(not t[8]for t in towns),'selectable points')

