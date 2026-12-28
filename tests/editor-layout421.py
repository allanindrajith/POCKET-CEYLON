"""Check both route edit rows, swap and the labels after switching app language."""
import browser as a
from browser import open_page,web,press,expect,os,sync_playwright
a.errors=[];a.external=[]
views=[(320,640),(390,844),(784,393),(820,1150),(1366,768),(1920,1080)]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
 try:
  p=open_page(b,web+'/#plan')
  p.locator('.sampleRoute').filter(has_text='Matara → Colombo').click()
  a.route_ready(p)
  press(p,'Edit route')
  for width,height in views:
   p.set_viewport_size(dict(width=width,height=height))
   for lang in ['en','si','ta']:
    p.locator('select.lang').select_option(lang)
    p.wait_for_timeout(400)
    result=p.evaluate("""()=>{
      const $=s=>document.querySelector(s),nodes=[...document.querySelectorAll('.points input,.points .openDirectory,.points .swap')]
      const errors=[]
      for(const a of nodes){
        const r=a.getBoundingClientRect()
        if(r.left<0 || r.right>innerWidth || r.width<44) errors.push([a.className,r.width])
        for(const b of nodes.slice(nodes.indexOf(a)+1)){
          const y=b.getBoundingClientRect()
          if(Math.min(r.right,y.right)-Math.max(r.left,y.left)>1 && Math.min(r.bottom,y.bottom)-Math.max(r.top,y.top)>1)errors.push('overlap')
        }
      }
      const text=[...document.querySelectorAll('.points input')].map(e=>e.value)
      if(text.join(' → ')!==$('.endpointStrip strong').textContent)errors.push('route heading')
      if(text.join(' > ')!==[...document.querySelectorAll('.floatRoute b')].map(e=>e.textContent).join(' > ')) errors.push('map heading')
      if($('.body-scroll').scrollWidth>$('.body-scroll').clientWidth+1) errors.push('panel overflow')
      return {text,errors}
    }""")
    print(width,height,lang,result,flush=True)
    assert not result['errors']
   p.locator('.points .swap').click()
   a.route_ready(p)
 finally:b.close()
assert not a.errors and not a.external,(a.errors,a.external)

