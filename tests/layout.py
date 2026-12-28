"""Run from the repository root. Layout diagnostics are written to a local layouts directory."""
import browser as bench
from browser import sync_playwright, os, web, expect
import json
bench.errors=[]
bench.external=[]
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl'])
click=bench.press
def ready(p):
    expect(p.locator('.waitmap')).to_have_count(0)
    p.wait_for_timeout(620)
p=b.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
p.on('pageerror',lambda e:print('ERROR',e,flush=True))
p.goto(web);p.wait_for_selector('.ready')
import os
os.makedirs('layouts',exist_ok=True)
def frame(what):
 for width,h in [(320,640),(390,844),(784,393),(820,1150),(1366,768),(1920,1080)]:
  p.set_viewport_size({'width':width,'height':h})
  for lg in ['en','si','ta']:
   p.locator('select.lang').select_option(lg)
   p.wait_for_timeout(480)
   details=p.evaluate("""()=>{const sel=s=>[...document.querySelectorAll(s)].filter(q=>!q.closest('[aria-hidden=true]')&&q.offsetWidth>2&&getComputedStyle(q).visibility!=='hidden');const errors=[];let keys=sel('header button,header .brand,.homeActions .action,.deskTop button,.intro h1,.switchLayer,.desk h2,select.lang,.pin span,.cityPin');for(let q of keys){let a=q.getBoundingClientRect();if(a.left< -1||a.right>innerWidth+1||a.top<0||a.bottom>innerHeight+2||q.scrollWidth>q.offsetWidth+3&&q.tagName!=='SELECT')errors.push('overflow '+q.className+' '+q.innerText.slice(0,16));for(let key of keys){if(key===q||key.contains(q)||q.contains(key))continue;let z=key.getBoundingClientRect();if(Math.min(a.right,z.right)-Math.max(a.left,z.left)>3&&Math.min(a.bottom,z.bottom)-Math.max(a.top,z.top)>3)errors.push('overlap '+key.innerText.slice(0,12)+'-'+q.innerText.slice(0,12))}}return [keys.length,errors.slice(0,5)]}""")
   print(what,width,lg,details,flush=True)
   if (width in [784,320] and lg=='ta') or details[1]:p.screenshot(path='layouts/'+what+str(width)+lg+'.jpg',quality=60,timeout=25000)
 p.locator('select.lang').select_option('en')
frame('island')
click(p,'Explore Colombo')
p.wait_for_selector('.diorama.done',timeout=24000)
ready(p);frame('colombo')
click(p,'Close panel')
p.locator('.homeActions button').first.click();p.locator('.sampleRoute').filter(has_text='Matara → Nuwara Eliya').click()
p.wait_for_selector('.routeSummary',timeout=24000)
ready(p);frame('route')
b.close()
pw.stop()
bench.server.shutdown()
assert not bench.errors and not bench.external
