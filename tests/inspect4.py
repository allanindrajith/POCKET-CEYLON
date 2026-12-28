"""Inspect a served build with ATLAS_URL set to its origin. No private user coordinates."""
import browser as a
from browser import web,press,expect,os,sync_playwright
a.errors=[];a.external=[]
expect.set_options(timeout=55000)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=a.open_page(b,web+'/#area/delft')
 p.set_default_timeout(55000)
 p.wait_for_function("!!document.querySelector('.diorama.done canvas')?.dataset.frames")
 expect(p.locator('.waitmap')).to_have_count(0)
 print('Delft',p.locator('.desk h2').inner_text(),p.locator('.cityPin:visible').count(),flush=True)
 if os.environ.get('SHOTS'):p.screenshot(path='reports/district-images/delft.jpg',quality=77,timeout=65000)
 c=p.locator('.diorama canvas').first
 gl=c.evaluate("""c=>{const gl=c.getContext('webgl2');if(!gl)return false;const e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext();return !!e}""")
 print('WebGL 2 context loss',gl,flush=True)
 if gl:
  expect(p.locator('.switchLayer')).to_contain_text('Explore in 3D')
  expect(p.locator('.geo canvas').first).to_be_visible()
  press(p,'Explore in 3D')
  p.wait_for_function("!!document.querySelector('.diorama.done canvas')?.dataset.frames")
  expect(p.locator('.desk h2')).to_contain_text('Delft')
 p.locator('.wide-nav button').nth(2).click()
 p.locator('.coastSample').click()
 expect(p.locator('.routeSummary')).to_contain_text('166.1 km')
 expect(p.locator('.railCards')).to_be_visible()
 expect(p.locator('.coastal')).to_be_visible()
 highlighted=p.locator('.railCards .active strong').first.inner_text()
 assert highlighted
 press(p,'Explore stops in 3D')
 p.wait_for_function("!!document.querySelector('.diorama.done canvas')?.dataset.frames")
 press(p,'View in 3D')
 expect(p.locator('.discovery h2')).to_have_text(highlighted)
 p.wait_for_function("!!document.querySelector('.diorama.done canvas')?.dataset.frames")
 print('Matched selected card',highlighted,flush=True)
 press(p,'Back to route')
 expect(p.locator('.routeSummary')).to_be_visible()
 assert not a.read(p)['stops']
 p.locator('.railCards [data-id="light"] button').first.click()
 expect(p.locator('.discovery h2')).to_contain_text('Galle Fort Lighthouse')
 p.wait_for_function("!!document.querySelector('.diorama.done canvas')?.dataset.frames")
 print('Galle proposal',p.locator('.visitedTime').inner_text(),flush=True)
 p.locator('.diorama canvas').first.press('ArrowLeft')
 press(p,'Back to route')
 expect(p.locator('.routeSummary')).to_be_visible()
 assert not a.read(p)['stops']
 print('Errors',a.errors,'remote',a.external,flush=True)
 p.close()
 p=a.open_page(b,web+'/#plan',"""Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(ok,bad)=>bad({code:1})}})""",390,844)
 f=p.get_by_label('To',exact=True).first
 f.fill('Colombo');f.press('Enter')
 expect(p.get_by_text('Use my location',exact=True)).to_have_count(0)
 press(p,'Pin start')
 expect(p.locator('.crosshair')).to_be_visible()
 expect(p.locator('.dirMap canvas')).to_be_visible()
 press(p,'Close location picker')
 assert a.read(p)['to']=='colombo' and not a.read(p)['from']
 print('Phone pin cancellation preserved To')
 p.close();b.close();a.server.shutdown()
 assert not a.errors and not a.external

