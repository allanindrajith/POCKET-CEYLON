"""Mouse, touch, partial drag, overlay, return-navigation and collection regressions."""
import browser as a
from browser import ROOT,web,standalone,expect,press,os,sync_playwright
import sys, math
from pathlib import Path
a.errors=[];a.external=[]
expect.set_options(timeout=32000)
out=Path(os.getenv('PROOF','screenshots'))
out.mkdir(exist_ok=True)
site=standalone if '--offline' in sys.argv else web+'/'
def centre(p,sel):
 r=p.locator(sel).first.bounding_box()
 assert r,sel
 return r['x']+r['width']/2,r['y']+r['height']/2
def drag(p,x,y,dx,dy,button='left'):
 p.mouse.move(x,y);p.mouse.down(button=button);p.mouse.move(x+dx,y+dy,steps=6)
 p.mouse.up(button=button);p.wait_for_timeout(310)
 assert p.locator('[data-gesture]').count()==0
def delta(u,v,dx,dy,epsilon=2.2):
 assert math.dist((u[0]+dx,u[1]+dy),v)<epsilon,(u,v,(dx,dy))
def fresh(p,hash):
 p.goto(site+'#'+hash)
 p.reload()
 expect(p.locator('main.ready')).to_be_visible()
def frame(p):
 p.wait_for_function("Number(document.querySelector('.diorama.done canvas')?.dataset.frames)>0")
 p.wait_for_timeout(340)
def snap(p,tag):
 if '--shots' not in sys.argv:return
 p.mouse.move(1,1);p.wait_for_timeout(440)
 p.evaluate('()=>document.fonts.ready.then(()=>true)')
 p.screenshot(path=str(out/((('Phone-' if p.viewport_size["width"]<500 else 'Desktop-')+tag)+'.jpg')),quality=91)
def roadtest(p,sel):
 c=p.locator(sel).first
 expect(c).to_be_visible()
 expect(p.locator('.waitmap')).to_have_count(0)
 p.wait_for_timeout(640)
 r=c.bounding_box()
 def state():
  return c.evaluate("""c=>{
    const ctx=c.getContext('2d'),w=c.width,h=c.height, d=ctx.getImageData(0,0,w,h).data;
    let k=0;
    for(let i=0;i<d.length;i+=68) k=Math.imul(k^d[i]^d[i+1]<<8^d[i+2]<<16,16777619);
    return k
  }""")
 initial=state()
 x,y=r['x']+r['width']*.4,r['y']+r['height']*.52
 drag(p,x,y,88,46)
 moved=state()
 assert initial!=moved,('map did not pan',sel)
 p.mouse.wheel(0,-245);p.wait_for_timeout(360)
 assert state()!=moved,'zoom'
 c.press('r');p.wait_for_timeout(350)
 assert state()==initial,'road reset'
 p.mouse.dblclick(x-38,y+5)
 p.wait_for_timeout(300)
 assert state()!=initial,'double click'
 c.press('r')
 print('Pan, scroll, double click and reset',sel)
def mouse(b):
 p=a.open_page(b,site)
 try:
  p.wait_for_timeout(480)
  snap(p,'Island')
  pin='.pin[data-pin=colombo]'
  u=centre(p,pin)
  drag(p,1055,440,79,-38,'right')
  delta(u,centre(p,pin),79,-38)
  x,y=centre(p,pin)
  p.keyboard.down('Shift');drag(p,x,y,-46,20);p.keyboard.up('Shift')
  delta((x,y),centre(p,pin),-46,20)
  assert not p.locator('.desk').count(),'label drag opened a place'
  angle=p.locator('.needle').evaluate('e=>e.style.transform')
  drag(p,1045,412,49,24)
  assert p.locator('.needle').evaluate('e=>e.style.transform')!=angle
  press(p,'Reset view');p.wait_for_timeout(300)
  delta(u,centre(p,pin),0,0)
  p.mouse.move(*u)
  old=p.locator('.reef').evaluate('e=>e.style.transform')
  p.mouse.wheel(0,-170);p.wait_for_timeout(380)
  assert old!=p.locator('.reef').evaluate('e=>e.style.transform')
  press(p,'Reset view')
  print('Island left orbit, right pan, Shift label pan, reset and wheel OK')
  p.locator(pin).click()
  frame(p)
  snap(p,'Colombo')
  pair=p.locator('.diorama .cityPin:visible')
  assert pair.count()>=2
  def separation():
   return pair.evaluate_all('els=>{const [a,b]=els.map(e=>e.getBoundingClientRect());return [a.x-b.x,a.y-b.y]}')
  before=separation()
  drag(p,1092,489,64,16)
  assert math.dist(before,separation())>4
  press(p,'Reset town');p.wait_for_timeout(420)
  delta(before,separation(),0,0,3.1)
  drag(p,1092,489,48,-9,'right')
  delta(before,separation(),0,0,3.1)
  press(p,'Reset town');p.wait_for_timeout(420)
  print('Colombo local model rotates and pans independently of Plan OK')
  p.locator('.chipbar button').nth(1).click()
  expect(p.locator('.desk h2')).to_have_text('Pettah')
  p.wait_for_timeout(360);snap(p,'Pettah')
  fresh(p,'browse');frame(p)
  snap(p,'Discover')
  pin='.cityPin[data-spot=colombo]'
  u=centre(p,pin)
  second='.cityPin[data-spot=jaffna]'
  j=centre(p,second)
  drag(p,1080,473,42,28,'right')
  moved=centre(p,pin)
  assert math.dist(u,moved)>5
  # Translating the camera moves all markers together, even after a tilt.
  delta(j,centre(p,second),moved[0]-u[0],moved[1]-u[1])
  p.keyboard.down('Shift');drag(p,*moved,-20,-23);p.keyboard.up('Shift')
  after=centre(p,pin)
  assert math.dist(moved,after)>4
  delta(j,centre(p,second),after[0]-u[0],after[1]-u[1])
  press(p,'Reset town');p.wait_for_timeout(390)
  delta(u,centre(p,pin),0,0)
  expect(p.locator('.diorama .mode42')).to_have_count(0)
  drag(p,1080,473,72,1)
  end=centre(p,pin)
  assert math.dist(u,end)>10
  assert math.dist((j[0]+end[0]-u[0],j[1]+end[1]-u[1]),centre(p,second))>12
  press(p,'Reset town')
  print('Destinations right and Shift translate, left rotates by default OK')
  press(p,'Next place')
  p.locator('[data-featured=nine]').click();frame(p)
  expect(p.locator('.placeH')).to_have_text('Nine Arch Bridge')
  p.go_back();frame(p)
  expect(p.locator('.tile42').first).to_have_attribute('data-featured','nine')
  print('City miniature and collection position OK')
  collections(p)
  fresh(p,'plan');frame(p)
  pin='.raisedPin[data-spot=colombo]'
  u=centre(p,pin)
  drag(p,1020,480,51,-25)
  delta(u,centre(p,pin),51,-25)
  drag(p,*centre(p,pin),-26,12)
  delta(u,centre(p,pin),25,-13)
  assert not p.locator('.floatRoute').count(),'label drag opened a place'
  press(p,'Fit map');p.wait_for_timeout(330)
  north=p.locator('.northPointer')
  base=north.evaluate('e=>e.style.transform')
  drag(p,1040,463,57,-13,'right')
  assert base!=north.evaluate('e=>e.style.transform')
  press(p,'Fit map')
  drag(p,1036,460,48,23,'middle')
  delta(u,centre(p,pin),48,23)
  press(p,'Fit map');p.wait_for_timeout(380)
  drag(p,433,400,-160,-30)
  v=centre(p,pin)
  p.mouse.move(663,365);p.wait_for_timeout(200)
  delta(v,centre(p,pin),0,0)
  print('Route pan / right-drag / middle-drag / outside release OK')
  press(p,'Fit map');press(p,'Road map')
  roadtest(p,'.worldpane .geo:not(.mini) canvas')
  press(p,'Browse From')
  roadtest(p,'dialog .geo:not(.mini) canvas')
  f=p.locator('dialog [aria-label="Filter by type"]')
  f.select_option('Highlights')
  expect(p.locator('dialog')).to_contain_text('Lion Rock')
  f.select_option('New guides')
  p.get_by_label('Search all locations').fill('Adisham')
  expect(p.locator('dialog')).to_contain_text('Adisham')
  print('Planner filters OK')
 except:
  p.screenshot(path=str(out/'Error42.jpg'))
  print('Error in',p.url,a.errors[:2]);raise
 finally:p.close()
def collections(p):
 press(p,'Highlights')
 expect(p.locator('.browseCount')).to_contain_text('181')
 expect(p.locator('.waitmap')).to_have_count(0)
 snap(p,'Highlights')
 press(p,'New guides')
 expect(p.locator('.browseCount')).to_contain_text('105')
 p.locator('.browse4 input').first.fill('Adisham')
 p.locator('.pcRow .rowmain').first.click();frame(p)
 expect(p.locator('.placeH')).to_contain_text('Adisham')
 snap(p,'Adisham')
 p.keyboard.press('Escape')
 expect(p.locator('.browse4 input').first).to_have_value('Adisham')
 expect(p.locator('[data-collection="New guides"]')).to_have_attribute('aria-pressed','true')
 p.locator('.browse4 input').first.fill('Pallekele')
 p.locator('.pcRow .rowmain').first.click();frame(p)
 expect(p.locator('.placeH')).to_contain_text('Pallekele')
 snap(p,'Cricket')
 print('Highlights + new guides + place and back OK')
def phone(b):
 p=a.open_page(b,site,width=390,height=844)
 snap(p,'Island')
 fresh(p,'browse');frame(p);snap(p,'Discover')
 pin='.cityPin[data-spot=colombo]'
 u=centre(p,pin)
 dev=p.context.new_cdp_session(p)
 def touch(name,points):
  dev.send('Input.dispatchTouchEvent',dict(type='touch'+name,touchPoints=[dict(x=int(x),y=int(y),id=i+1)for i,(x,y)in enumerate(points)]))
  p.wait_for_timeout(110)
 touch('Start',[(243,226)]);touch('Move',[(266,204)]);touch('End',[])
 p.wait_for_timeout(170)
 assert math.dist(u,centre(p,pin))>3
 assert math.dist((u[0]+23,u[1]-22),centre(p,pin))>4
 press(p,'Reset town');p.wait_for_timeout(340)
 delta(u,centre(p,pin),0,0)
 touch('Start',[(156,225),(234,225)])
 touch('Move',[(134,225),(256,225)])
 touch('End',[]);p.wait_for_timeout(220)
 assert math.dist((195,225),centre(p,pin))>math.dist((195,225),u)
 assert not p.locator('[data-gesture]').count()
 press(p,'Reset town');p.wait_for_timeout(320)
 delta(u,centre(p,pin),0,0)
 print('Touch orbit and pinch OK')
 collections(p)
 fresh(p,'browse');frame(p)
 p.locator('.browse4 [data-item=colombo] .rowmain').click()
 frame(p);snap(p,'Colombo')
 p.locator('.chipbar button').nth(1).click()
 expect(p.locator('.desk h2')).to_have_text('Pettah')
 snap(p,'Pettah');p.close()
with sync_playwright() as pw:
 flags=['--disable-webgl'] if '--gpu' not in sys.argv else ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=flags+['--disable-dev-shm-usage'])
 try:
  if '--phone' not in sys.argv:mouse(b)
  if '--desktop' not in sys.argv:phone(b)
 finally:b.close()
 print('errors',a.errors[:5],'external',a.external[:5])
 assert not a.errors and not a.external

