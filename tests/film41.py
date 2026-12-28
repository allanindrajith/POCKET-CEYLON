"""Capture a visual walkthrough of the supplied scenario with public map records only."""
import browser as harness
from browser import web,expect,press,os,read,sync_playwright
from pathlib import Path
import subprocess,time

out=Path(os.getenv("CAPTURE_DIR","recordings"))
out.mkdir(exist_ok=True)
draft=subprocess.check_output(['node','--input-type=module','-e',"""
import {compose} from './src/atlas/plans.js'
console.log(JSON.stringify(compose(['matara','w1158896222','w503005407','trincomalee'],'Across the island')))
"""],text=True).strip()
screen={'width':1536,'height':864}

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
    p=b.new_page(viewport=screen,reduced_motion='reduce',record_video_dir=out,record_video_size=screen)
    base=time.monotonic()
    p.on('pageerror',lambda e:print('ERROR',e,flush=True))
    p.set_default_timeout(65000)
    expect.set_options(timeout=65000)
    def stop(label,ms=1500):
        p.mouse.move(5,6)
        print(round(time.monotonic()-base,2),label,flush=True)
        p.wait_for_timeout(ms)
    def board():
        p.wait_for_function("Number(document.querySelector('.reliefStage.done .land')?.dataset.frames)>0")
    def detail():
        p.wait_for_function("Number(document.querySelector('.diorama.done:not(.reliefStage) canvas')?.dataset.frames)>0")
    def orbit(canvas,dx,dy,steps):
        box=canvas.bounding_box()
        x=box['x']+box['width']*.61
        y=box['y']+box['height']*.52
        p.mouse.move(x,y)
        p.mouse.down()
        for i in range(1,steps+1):
            p.mouse.move(x+dx*i/steps,y+dy*i/steps)
            p.wait_for_timeout(41)
        p.mouse.up()
    try:
        p.add_init_script("localStorage.setItem('pc-draft-v2',"+repr(draft)+")")
        p.goto(web+'/#plan')
        p.wait_for_selector('.raisedPin[data-spot="green"]:visible')
        board()
        stop('Route',2050)
        p.locator('.raisedPin[data-spot="green"]').first.click()
        expect(p.locator('.visitedTime b')).to_be_visible()
        board()
        stop('Proposed stop',2300)
        orbit(p.locator('canvas.land'),-103,25,13)
        stop('Relief',1000)
        press(p,'Fit map')
        stop('Whole journey',1250)
        press(p,'Road map')
        expect(p.locator('.waitmap')).to_have_count(0)
        stop('Road',1550)
        press(p,'Place model')
        detail()
        stop('Galle Face Green',1350)
        orbit(p.locator('.diorama canvas').first,204,-13,20)
        stop('Waterfront',1400)
        press(p,'Add stop')
        expect(p.locator('.railCards')).to_be_visible()
        board()
        assert [s['id'] for s in read(p)['stops']]==['w1158896222','green','w503005407']
        stop('Added',2200)
        press(p,'Preview journey')
        press(p,'3D route')
        board()
        stop('Preview',680)
        press(p,'Play')
        p.wait_for_timeout(3200)
        press(p,'Pause')
        stop('Along the road',830)
        press(p,'Skip to arrival')
        expect(p.locator('.previewCard')).to_contain_text('Trincomalee')
        detail()
        stop('Arrival',2100)
        print('Finished',round(time.monotonic()-base,2))
    finally:
        video=p.video
        p.close()
        print(video.path(),flush=True)
        b.close()
        harness.server.shutdown()
