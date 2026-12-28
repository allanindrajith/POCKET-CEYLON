"""Write a real release walkthrough using Playwright video capture. Requires Playwright ffmpeg."""
import browser as app
from browser import sync_playwright,web,expect,press,os,read
from pathlib import Path
out=Path(os.getenv("CAPTURE_DIR","recordings"))
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
 screen={'width':1366,'height':768}
 p=b.new_page(viewport=screen,reduced_motion='reduce',record_video_dir=out,record_video_size=screen)
 p.on('pageerror',lambda e:print(e,flush=True))
 p.set_default_timeout(45000)
 expect.set_options(timeout=45000)
 def stop(sec=1250):p.mouse.move(2,2);p.wait_for_timeout(sec)
 def wait():
  expect(p.locator('.waitmap')).to_have_count(0)
  p.wait_for_function('!!document.querySelector(".diorama.done canvas")?.dataset.frames')
 def plan(n):
  p.wait_for_function("n=>JSON.parse(localStorage.getItem('pc-draft-v2')).stops.length===n",arg=n)
  p.wait_for_selector('.railCards')
  expect(p.locator('.waitmap')).to_have_count(0)
  p.locator('.body-scroll').evaluate("n=>n.scrollTop=0")
 p.goto(web);p.wait_for_selector('main.ready')
 stop(1850);p.locator('.wide-nav button').nth(1).click();wait();stop()
 p.locator('.browse4 [data-item="negombo"] .rowmain').click();wait();stop(1400)
 p.locator('.wide-nav button').nth(2).click()
 for k,v in [('From','Matara'),('To','Colombo')]:
  f=p.get_by_label(k,exact=True).first
  f.click();f.press_sequentially(v,delay=90);stop(250);f.press('Enter')
 plan(0);stop(2400)
 press(p,'Explore stops in 3D');wait();stop(1850);press(p,'Back to route');plan(0)
 for i,id in enumerate(['light','w195275709']):
  p.locator('.railCards [data-id="'+id+'"] button').first.click()
  wait();stop(900)
  c=p.locator('.diorama canvas').first
  box=c.bounding_box()
  x=box['x']+box['width']*.6;y=box['y']+box['height']*.54
  p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-160,y+22,steps=19);p.mouse.up();stop(1150)
  press(p,'Add stop');plan(i+1);stop(2150)
 press(p,'Preview journey');stop(950)
 press(p,'Play');stop(2950);press(p,'Pause')
 press(p,'3D route');p.wait_for_function("document.querySelector('.reliefStage.done canvas.land')?.dataset.frames>0");press(p,'Play');stop(2700);press(p,'Pause')
 press(p,'Next');wait();stop(1800)
 press(p,'Skip to arrival');wait();stop(2200)
 video=p.video
 p.close()
 print(video.path(),flush=True)
 b.close()
 app.server.shutdown()

