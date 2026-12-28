"""Replay the supplied Matara to Trincomalee scenario with synthetic, fixed public stops."""
import browser as a
from browser import ROOT,press,expect,read,web,standalone,os,sync_playwright
import json,subprocess,sys,time
from pathlib import Path
a.errors=[];a.external=[]
expect.set_options(timeout=38000)
src="""import {compose} from './src/atlas/plans.js'
console.log(JSON.stringify(compose(['matara','w1158896222','w503005407','trincomalee'],'Across the island')))"""
draft=subprocess.check_output(['node','--input-type=module','-e',src],text=True).strip()
out=Path(os.getenv('PROOF','screenshots'))
out.mkdir(exist_ok=True)
def exercise(b,mobile=False):
    w,h=(390,844) if mobile else (1536,865)
    url=standalone if '--offline' in sys.argv else web+'/'
    prefix='Phone-' if mobile else 'Desktop-'
    p=a.open_page(b,url+'#plan',"""window.calls=0
    Object.defineProperty(navigator,'geolocation',{get:()=>{window.calls++;throw Error('Automatic location must stay off')}})
    """,w,h)
    p.set_default_timeout(38000)
    def snap(name):
        p.mouse.move(5,5)
        p.wait_for_timeout(470)
        if '--shots' in sys.argv:
            p.screenshot(path=str(out/(prefix+name+'.jpg')),quality=90,timeout=45000)
        print(prefix,name,flush=True)
    def relief():
        p.wait_for_function("Number(document.querySelector('.reliefStage.done .land')?.dataset.frames)>0")
    def frame():
        p.wait_for_function("Number(document.querySelector('.diorama.done canvas')?.dataset.frames)>0")
    try:
        relief()
        snap('01-Planner')
        p.evaluate("s=>localStorage.setItem('pc-draft-v2',s)",draft)
        p.reload()
        expect(p.locator('.railCards')).to_be_visible()
        relief()
        print('Options',p.locator('.railCards strong').all_inner_texts(),flush=True)
        snap('02-Route')
        x=p.locator('.raisedPin[data-spot="green"]:visible')
        if x.count():x.first.click()
        else:
            p.locator('.railCards [data-id="green"] button').first.click()
            press(p,'3D route')
        expect(p.locator('.visitedTime b')).to_be_visible()
        relief()
        expect(p.locator('.raisedPin.chosen')).to_be_visible()
        expect(p.locator('.discovery h2')).to_have_text('Galle Face Green')
        snap('03-Galle-Face-Green')
        if '--quick' in sys.argv:return
        press(p,'Road map')
        expect(p.locator('.waitmap')).to_have_count(0)
        snap('04-Road-map')
        press(p,'Place model')
        frame()
        snap('05-Place')
        press(p,'3D route')
        relief()
        c=p.locator('canvas.land')
        old=int(c.get_attribute('data-frames'))
        c.press('ArrowLeft')
        p.wait_for_function("n=>+document.querySelector('.land').dataset.frames>n",arg=old)
        press(p,'Fit map')
        assert [s['id'] for s in read(p)['stops']]==['w1158896222','w503005407']
        press(p,'Add stop')
        expect(p.locator('.routeSummary')).to_be_visible()
        expect(p.locator('.railCards')).to_be_visible()
        relief()
        snap('06-Added')
        ids=[s['id'] for s in read(p)['stops']]
        print('Inserted',ids,read(p)['to'],flush=True)
        assert ids==['w1158896222','green','w503005407'] and read(p)['to']=='trincomalee'
        press(p,'Preview journey')
        press(p,'3D route')
        relief()
        press(p,'Next')
        frame()
        press(p,'Skip to arrival')
        expect(p.locator('.previewCard')).to_contain_text('Trincomalee')
        assert p.evaluate('window.calls')==0
        print('Arrived, device API untouched',flush=True)
    except Exception:
        print(p.locator('body').inner_text()[:550],a.errors,flush=True)
        p.screenshot(path=str(out/(prefix+'Failure.jpg')),quality=75)
        raise
    finally:p.close()
with sync_playwright() as pw:
    flags=['--disable-webgl'] if '--gpu' not in sys.argv else ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=flags+['--disable-dev-shm-usage'])
    try:
        if '--phone' not in sys.argv:exercise(b)
        if '--desktop' not in sys.argv:exercise(b,True)
    finally:
        b.close();a.server.shutdown()
        print('Errors',a.errors,'external',a.external)
    assert not a.errors and not a.external
