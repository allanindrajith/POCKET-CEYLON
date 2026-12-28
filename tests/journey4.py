"""Run with --shots for release screenshots. The mobile run loads file: with networking disabled."""
import browser as bench
from browser import web,standalone,read,expect,press,sync_playwright,os,ROOT
from pathlib import Path
import re,sys,time,traceback,json
bench.errors=[];bench.external=[]
expect.set_options(timeout=45000)
def log(*s): print(*s,flush=True)
def wait(p): expect(p.locator('.waitmap')).to_have_count(0)
def settle(p):
 p.wait_for_function("document.querySelector('.diorama.done canvas')?.dataset.frames>0")
 wait(p)
def shot(p,name):
 if '--shots' not in sys.argv:return
 p.mouse.move(2,2)
 if '13-Two-stops' in name:p.wait_for_function('!document.querySelector(".notice")')
 p.wait_for_timeout(330)
 p.evaluate("()=>document.fonts.ready.then(()=>true)")
 p.screenshot(path=str(ROOT/'screenshots'/name)+'.png',timeout=80000)
def route(p,n=0):
 p.wait_for_function("n=>JSON.parse(localStorage.getItem('pc-draft-v2')).stops.length===n",arg=n)
 expect(p.locator('.routeSummary')).to_be_visible()
 expect(p.locator('.railCards')).to_be_visible()
 wait(p)
def timeline(p,n):
 p.locator('.timeline').evaluate("(x,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(x,n);x.dispatchEvent(new Event('input',{bubbles:true}))}",n)
 expect(p.locator('.timeline')).to_have_value(str(n))
def exercise(browser,url,phone):
 w,h=(390,844) if phone else (1366,768)
 label='Mobile' if phone else 'Desktop'
 p=bench.open_page(browser,url,width=w,height=h)
 p.set_default_timeout(52000)
 def capture(n):shot(p,label+'-'+n)
 try:
  log(label,'island',round(p.evaluate("performance.now()")),'ms')
  if '--later' not in sys.argv:capture('01-Island')
  if '--short' not in sys.argv:
   p.goto(url+'#browse')
   if not p.locator('.browse4').count():p.reload()
   settle(p)
   if '--later' not in sys.argv:capture('02-Destinations')
   for i,area in enumerate(['dehiwala','srijayewardenepurakotte','avissawella','negombo','galle','ella']):
    if '--later' in sys.argv and area!='ella':continue
    if area=='ella':p.locator('.browse4 input').first.fill('Ella')
    p.locator('.browse4 [data-item="'+area+'"] .rowmain').click()
    settle(p);capture('0'+str(i+3)+'-'+area)
    c=p.locator('.diorama canvas').first
    count=int(c.get_attribute('data-frames'))
    c.press('ArrowLeft')
    p.wait_for_function("i=>Number(document.querySelector('.diorama canvas').dataset.frames)>i",arg=count)
    assert p.locator('.cityPin').count()>0
    press(p,'Road map');wait(p)
    press(p,'Explore in 3D');settle(p)
    press(p,'Back');expect(p.locator('.browse4')).to_be_visible()
    log(label,area,'scene/rotate/map/back OK')
   press(p,'Close panel')
  p.locator('.homeActions .action').first.click()
  if '--short' not in sys.argv:
   p.locator('[aria-label="Browse From"]').first.click()
   point=p.locator('.dirQuery input')
   point.fill('5.94782, 80.54829')
   point.press('Enter')
   expect(p.locator('.matchNote')).to_contain_text('4 m')
   press(p,'Move pin')
   canvas=p.locator('.dirMap canvas').first
   canvas.focus();canvas.press('ArrowLeft');canvas.press('ArrowUp');canvas.press('Enter')
   expect(p.locator('.pickDetails')).to_contain_text('Map pin')
   expect(p.locator('.matchNote')).to_contain_text('Road match')
   capture('09-Adjust-pin-fixture')
   press(p,'Close location picker')
   assert not read(p)['from']
   log(label,'manual map adjustment and cancellation OK')
  t=time.perf_counter()
  for name,value in [('From','Matara'),('To','Colombo')]:
   f=p.get_by_label(name,exact=True).first;f.fill(value);f.press('Enter')
  route(p)
  direct=p.locator('.routeSummary').inner_text()
  log(label,'direct + suggestions ms',round(1000*(time.perf_counter()-t)),direct.replace('\n',' '))
  expect(p.locator('.coastal')).to_be_visible()
  capture('10-Matara-Colombo')
  p.locator('.coastal').click()
  route(p,1)
  assert read(p)['coastal'] and read(p)['stops'][0]['via']
  assert p.locator('.routeSummary').inner_text()!=direct
  log(label,'coast',p.locator('.routeSummary').inner_text().replace('\n',' '))
  press(p,'Fastest available');route(p)
  assert p.locator('.routeSummary').inner_text()==direct
  press(p,'Explore stops in 3D');settle(p)
  capture('11-Explore-stops')
  press(p,'Next place');settle(p);press(p,'Back to route')
  route(p);assert p.locator('.routeSummary').inner_text()==direct
  for i,spot in enumerate(['light','w195275709']):
   p.locator('.railCards [data-id="'+spot+'"] button').first.click()
   settle(p);expect(p.locator('.visitedTime b')).to_be_visible()
   assert read(p)['to']=='colombo' and len(read(p)['stops'])==i
   if i==0:
    capture('12-Lighthouse-comparison')
    old=p.locator('.visitedTime b').inner_text()
    p.locator('.discovery input').fill('30')
    expect(p.locator('.visitedTime b')).not_to_have_text(old)
    press(p,'Local guide · Lighthouse')
    expect(p.locator('.placeH')).to_have_text('Galle Fort Lighthouse');press(p,'Back')
    expect(p.locator('.visitedTime b')).to_be_visible()
   press(p,'Add stop');route(p,i+1)
   assert read(p)['to']=='colombo' and read(p)['stops'][i]['id']==spot
   log(label,spot,p.locator('.routeSummary').inner_text().replace('\n',' '))
  assert read(p)['stops'][0]['dwell']==30
  capture('13-Two-stops')
  press(p,'Save trip');press(p,'Preview journey')
  expect(p.locator('.timeline')).to_have_value('0')
  press(p,'Play');p.wait_for_function("+document.querySelector('.timeline').value>10");press(p,'Pause')
  timeline(p,800);wait(p);capture('14-On-the-road')
  press(p,'3D route');p.wait_for_function("document.querySelector('.reliefStage.done canvas.land')?.dataset.frames>0");capture('15-Terrain')
  press(p,'Next');settle(p)
  expect(p.locator('.previewCard')).to_contain_text('Galle Fort Lighthouse')
  capture('16-Visit')
  press(p,'Skip to arrival');settle(p)
  expect(p.locator('.previewCard')).to_contain_text('Colombo')
  assert p.locator('.timeline').input_value()=='10000'
  capture('17-Arrival')
  press(p,'Back');route(p,2)
  p.reload();route(p,2)
  assert read(p)['to']=='colombo' and [s['id'] for s in read(p)['stops']]==['light','w195275709']
  log(label,'PASS. Arrival, replay state, destination and visit order after reload')
 except Exception:
  log(p.locator('body').inner_text()[:550])
  if os.getenv('DIAG'):p.screenshot(path=os.getenv('DIAG')+label+'.png')
  raise
 finally:p.close()
with sync_playwright() as pw:
 args=['--disable-webgl','--disable-dev-shm-usage','--enable-precise-memory-info']
 if os.environ.get('USE_GL'):args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=args)
 try:
  if '--phone' not in sys.argv:exercise(b,web+'/',False)
  if '--desktop' not in sys.argv:exercise(b,standalone,True)
 finally:
  log('Script errors',bench.errors,'outside requests',bench.external)
  b.close();bench.server.shutdown()
 assert not bench.errors and not bench.external

