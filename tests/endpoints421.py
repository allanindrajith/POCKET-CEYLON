"""Route edits must commit on the first click, with no blocking dialog or stale road."""
import browser as a
from browser import web,standalone,read,press,expect,sync_playwright,os
from pathlib import Path
import sys
a.errors=[]; a.external=[]
expect.set_options(timeout=34000)
out=Path(os.getenv('PROOF','screenshots'))
out.mkdir(exist_ok=True)
def run(b,phone):
 w,h=(390,844) if phone else (1366,768)
 url=standalone if '--offline' in sys.argv else web+'/'
 p=a.open_page(b,url+'#plan',width=w,height=h)
 p.set_default_timeout(30000)
 dialogs=[]
 p.on('dialog',lambda d:(dialogs.append(d.message),d.dismiss()))
 strip=p.locator('.endpointStrip')
 start=p.locator('.points [aria-label="From"]')
 end=p.locator('.points [aria-label="To"]')
 swap=p.locator('.points .swap')
 def shot(tag):
  if '--shots' not in sys.argv:return
  p.wait_for_timeout(460)
  p.screenshot(path=str(out/(('Phone-' if phone else 'Desktop-')+tag+'.jpg')),quality=91)
 def click(el):
  if phone:el.tap()
  else:el.click()
 def pick(f,query):
  click(f);f.fill(query)
  click(p.locator('.points .instantPick').first)
 def check(f,t,editing=True,road=True):
  expect(strip.locator('strong')).to_have_text(f+' → '+t)
  if editing:
   expect(start).to_have_value(f);expect(end).to_have_value(t)
  else:expect(start).to_have_count(0)
  expect(p.locator('.floatRoute b')).to_have_text([f,t])
  draft=read(p)
  assert draft['from']==f.lower().replace(' ','') and draft['to']==t.lower().replace(' ',''),draft
  assert draft['name']==f+' to '+t,draft['name']
  assert not dialogs,dialogs
  if road:
   a.route_ready(p)
   expect(p.locator('.raisedPin[data-spot="'+draft['from']+'"] i')).to_have_text('A')
   expect(p.locator('.raisedPin[data-spot="'+draft['to']+'"] i')).to_have_text('B')
 try:
  click(p.locator('.sampleRoute').filter(has_text='Matara → Colombo'))
  a.route_ready(p)
  click(strip)
  check('Matara','Colombo')
  shot('Edit-route')
  # Map arrow and summary must change before waiting for any route calculation.
  click(swap)
  check('Colombo','Matara',road=False)
  check('Colombo','Matara')
  shot('Reversed')
  press(p,'Undo');check('Matara','Colombo')
  click(end)
  assert end.evaluate("e=>e.selectionEnd-e.selectionStart") == len('Colombo')
  p.keyboard.type('Kandy')
  click(strip)
  check('Matara','Kandy',False)
  click(strip)
  pick(end,'Galle')
  check('Matara','Galle')
  print('One click swap, undo, typed Done and first result commit OK', w,flush=True)
  y=swap.bounding_box()['y']
  click(start);start.fill('Matale')
  expect(p.locator('.points .instantPick').first).to_be_visible()
  assert abs(y-swap.bounding_box()['y'])<3
  click(end)
  check('Matale','Galle',road=False)
  end.fill('Nuwara Eliya');end.press('Enter')
  check('Matale','Nuwara Eliya')
  start.fill('Matara');start.press('Tab')
  check('Matara','Nuwara Eliya')
  click(end);end.fill('Colombo')
  click(swap)
  check('Colombo','Matara')
  # A fast second request may overtake the first one. Do not wait for the old road.
  click(swap); click(swap)
  check('Colombo','Matara')
  print('Steady swap target, blur, Enter, Tab, swap while typing and fast changes OK', w,flush=True)
  click(end);end.fill('colombo');click(strip)
  expect(p.locator('#routeFieldError')).to_contain_text('different')
  assert read(p)['to']=='matara'
  end.fill('xxxxunknown');click(strip)
  expect(p.locator('#routeFieldError')).to_contain_text('matching')
  expect(end).to_have_value('xxxxunknown')
  assert read(p)['to']=='matara'
  if phone:click(p.locator('.routeFieldError button'))
  else:end.press('Escape')
  check('Colombo','Matara')
  click(start);start.fill('මාතර')
  click(end);end.fill('කොළඹ')
  click(strip)
  check('Matara','Colombo',False)
  click(strip);click(swap)
  check('Colombo','Matara')
  click(end);end.fill('මාතර');click(strip)
  check('Colombo','Matara',False)
  p.reload();check('Colombo','Matara',False)
  print('Rejected duplicate and unknown, Esc recovery, local name, reload OK',w,flush=True)
 except:
  p.screenshot(path=str(out/'endpoints-failure.png'))
  print('At failure',p.url,a.errors[:3],strip.all_inner_texts(),dialogs[:2],flush=True)
  raise
 finally:p.close()
with sync_playwright() as pw:
 flags=['--disable-webgl'] if '--gpu' not in sys.argv else ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=flags+['--disable-dev-shm-usage'])
 try:
  if '--phone' not in sys.argv:run(b,False)
  if '--desktop' not in sys.argv:run(b,True)
 finally:b.close()
assert not a.errors and not a.external,(a.errors,a.external[:2])
print('No JS errors or external requests')

