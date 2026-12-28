"""Measure real draws and inspect the district sample in a single client session."""
import browser as lib
from browser import os,web,ROOT,press,expect,sync_playwright
import json,time,statistics
lib.errors=[];lib.external=[]
(ROOT/'reports'/'district-images').mkdir(exist_ok=True)
sample='arugambay anuradhapura ella kallady colombo galle negombo kirinde jaffna kalutara kandy mawanella pallai yapahuwa talaimannar sigiriya matara wellawaya mullaitivu nuwaraeliya minneriya kalpitiya ratnapura trincomalee vavuniya'.split()
inv=json.loads((ROOT/'src/atlas/data.json').read_text())['areas']
assert len({inv[k]['d'] for k in sample})==25
def report(*a):print(*a,flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--enable-precise-memory-info','--disable-dev-shm-usage'])
 p=lib.open_page(b,web+'/#browse')
 p.set_default_timeout(40000)
 expect.set_options(timeout=40000)
 def mem():
  return p.evaluate('Math.round(performance.memory.usedJSHeapSize/1048576)')
 sample_times=[]
 for i,id in enumerate(sample+['delft']):
  field=p.locator('.browse4 input[type=search]')
  field.fill(inv[id]['name'])
  target=p.locator('.browse4 [data-item="'+id+'"] .rowmain')
  target.wait_for()
  now=time.perf_counter()
  target.click()
  p.wait_for_function("Number(document.querySelector('.diorama.done canvas')?.dataset.frames)>0")
  sample_times.append(round(1000*(time.perf_counter()-now)))
  expect(p.locator('.waitmap')).to_have_count(0)
  c=p.locator('.diorama canvas').first
  pins=p.locator('button.cityPin:visible').count()
  if not pins:report('No pin in initial camera',id)
  if '--shots' in __import__('sys').argv:
   p.mouse.move(4,4)
   p.screenshot(path=str(ROOT/'reports'/'district-images'/(id+'.jpg')),quality=77,timeout=60000)
  assert id in p.url
  report(i+1,id,sample_times[-1],'ms',pins,'visible',mem(),'MiB')
  if i==4 or i==24:
   readings=p.evaluate("""async()=>{
    const c=document.querySelector('.diorama canvas')
    const start=performance.now(),initial=+c.dataset.frames
    while(performance.now()-start<2300){
      c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))
      await new Promise(ok=>requestAnimationFrame(ok))
    }
    return [(+c.dataset.frames-initial),Math.round(performance.now()-start)]
   }""")
   report('draw test',id,readings,'frames / ms')
  press(p,'Back')
  expect(p.locator('.browse4')).to_be_visible()
 report('Median ms',statistics.median(sample_times),'heap',mem(),'errors',lib.errors,lib.external)
 p.close();b.close();lib.server.shutdown()
 assert not lib.errors and not lib.external

