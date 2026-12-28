import browser as harness
from browser import open_page,web,sync_playwright,os,expect
from pathlib import Path
harness.errors=[];harness.external=[]
views=[(320,640),(390,844),(784,393),(820,1150),(1366,768),(1920,1080)]
def measure(p,mode,lang):
 bad=[]
 for w,h in views:
    p.set_viewport_size(dict(width=w,height=h))
    p.wait_for_timeout(150)
    result=p.evaluate("""()=>{
      const d=document.querySelector('.directory')
      const nodes=[...d.querySelectorAll('.directoryTop h2,.closeDir,.dirRoles button,.dirFilters select,.dirQuery,.dirTools button,.dirActs button,.dirMeta button,.centreAt,.osm,.bar-scale,.mapkeys')].filter(x=>x.offsetWidth&&getComputedStyle(x).visibility==='visible')
      const errors=[]
      for(const a of nodes){
        const r=a.getBoundingClientRect()
        if (r.top< -1||r.bottom>innerHeight+1||r.left< -1||r.right>innerWidth+1 || (a.tagName==='BUTTON'&&a.scrollWidth>a.offsetWidth+4))errors.push('overflow '+a.className+' '+a.innerText)
        for(const b of nodes.slice(nodes.indexOf(a)+1)){
          const y=b.getBoundingClientRect()
          if(Math.min(r.right,y.right)-Math.max(r.left,y.left)>3&&Math.min(r.bottom,y.bottom)-Math.max(r.top,y.top)>3)errors.push('overlap '+(a.className||a.innerText)+' / '+(b.className||b.innerText))
        }
      }
      return errors
    }""")
    if result:
       bad.append([w,h,lang,mode,result])
       if os.environ.get('DIAG_SCREEN'):p.screenshot(path='layouts/dir'+str(w)+lang+mode+'.png')
    print(w,h,lang,mode,result,flush=True)
 return bad
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
 p=open_page(b,web+'/#plan')
 p.set_default_timeout(55000)
 issues=[]
 for lang in ['en','si','ta']:
    p.locator('select.lang').select_option(lang)
    p.locator('.directoryButton').first.click()
    p.locator('.dirFilters select').first.select_option('Matara')
    issues.extend(measure(p,'pick',lang))
    point=p.locator('.dirQuery input')
    point.fill('5.94782, 80.54829')
    point.press('Enter')
    p.wait_for_selector('.matchNote')
    issues.extend(measure(p,'pin',lang))
    p.keyboard.press('Escape')
    expect(p.locator('.directory')).to_have_count(0)
 b.close()
 harness.server.shutdown()
 assert not harness.errors and not harness.external and not issues,issues
