"""Run against the production output or the single-file offline release, using Playwright for Python."""
from pathlib import Path
import json, os, sys, re, tempfile
import browser as a
from browser import press, route_ready, open_page, read, expect, sync_playwright

a.errors, a.external = [], []
a.server.handle_error = lambda *args: None
site = a.standalone if '--offline' in sys.argv else a.web + '/'
gl = '--fallback' not in sys.argv
expect.set_options(timeout=48000)
example = json.loads((a.ROOT / 'examples' / 'Matara-Jaffna.json').read_text())['trip']
mock = "if(!localStorage.getItem('pc-draft-v2'))localStorage.setItem('pc-draft-v2',JSON.stringify(" + json.dumps(example) + "));"
watch = """window.testAudio=[]
if(window.AudioContext){
 const native=window.AudioContext
 window.AudioContext=class extends native{constructor(...args){super(...args); window.testAudio.push(this)}}
}"""
def enter(b, fragment, w=1366, h=768, extra=''):
    p = open_page(b, site+fragment, watch+'\n'+extra, w, h)
    p.set_default_timeout(50000)
    p.wait_for_selector('#arrival',state='detached')
    return p

def ready(p, model):
    sel = '.cw-player[data-status='+('ready' if gl else 'fallback')+'][data-model="'+model+'"]'
    p.locator(sel).wait_for()
    expect(p.locator('.cw-web canvas')).to_have_count(int(gl))
    assert p.locator('.cw-page').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
    return p.locator('.cw-web canvas')

def choose(p, label, model):
    p.locator('.cw-rail').get_by_role('button',name=label,exact=True).click()
    return ready(p,model)

def shot(p,name):
    folder=os.environ.get('WONDERS_PROOF')
    if folder:
        Path(folder).mkdir(exist_ok=True,parents=True)
        p.wait_for_timeout(350)
        p.screenshot(path=Path(folder)/(name+'.jpg'),quality=88)

def turn(p, el):
    before = el.get_attribute('data-orbit')
    r=el.bounding_box()
    x,y = r['x']+.43*r['width'],r['y']+.47*r['height']
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x+120,y+24,steps=5)
    expect(el).to_have_attribute('data-gesture','orbit')
    p.mouse.up()
    expect(el).not_to_have_attribute('data-orbit',before)
    assert not el.get_attribute('data-gesture')
    before=el.get_attribute('data-orbit')
    el.press('ArrowLeft')
    expect(el).not_to_have_attribute('data-orbit',before)

def audio_off(p):
    p.wait_for_function('()=>window.testAudio.every(c=>c.state==="closed")')
def overview(b,folder):
    p=enter(b,'#wonders')
    canvas=ready(p,'sri-pada')
    expect(p.locator('.cw-grid .cw-card')).to_have_count(60)
    shot(p,'peak')
    if gl:
        assert p.locator('.cw-toolbar [aria-label="Play"]').count()
        press(p,'Watch the sunrise')
        p.wait_for_function("()=>Number(document.querySelector('.cw-timeline input')?.value)>0")
        p.locator('.cw-timeline button').first.click()
        press(p,'Skip')
        expect(p.locator('.cw-timeline input')).to_have_value('1')
        p.locator('.cw-side button').last.click()
        press(p,'Shadow view')
        press(p,'Full screen')
        p.locator('.cw-full').wait_for()
        p.keyboard.press('Escape')
        expect(p.locator('.cw-full')).to_have_count(0)
        turn(p,canvas)
        press(p,'Model details')
        expect(p.locator('.cw-pin:visible').first).to_be_visible()
    else:
        press(p,'Next image')
        expect(p.locator('.cw-bottom')).to_contain_text('2/3')
        press(p,'Retry 3D')
        ready(p,'sri-pada')
    print('Signature scene',gl,flush=True)
    canvas=choose(p,'Elephants','elephant')
    if gl:
        turn(p,canvas)
        press(p,'Calf')
        p.locator('.cw-volume select').select_option('Drink')
        p.locator('.cw-toolbar [aria-label="Pause"]').click()
        press(p,'Herd')
        for direction in ['Landscape','Portrait']:
            press(p,'Take a postcard')
            with p.expect_download(timeout=55000) as download:
                press(p,direction)
            f = folder / download.value.suggested_filename
            download.value.save_as(f)
            assert f.stat().st_size>14000 and f.read_bytes()[:2]==b'\xff\xd8'
            print('Postcard',f.name,f.stat().st_size,flush=True)
    press(p,'Where to observe')
    expect(p.locator('.cw-rel')).to_contain_text('Wild habitat')
    expect(p.locator('.cw-rel')).to_contain_text('Managed care')
    p.locator('.cw-toolbar [aria-label="Sound"]').click()
    p.wait_for_function('()=>window.testAudio.some(c=>c.state==="running")')
    choose(p,'Waterfalls','dunhinda')
    audio_off(p)
    p.locator('.cw-browser aside').get_by_role('checkbox',name='Badulla',exact=True).check()
    expect(p.locator('.cw-card')).to_have_count(4)
    card=lambda x:p.locator('.cw-card[data-scene="'+x+'"]')
    card('dunhinda').locator('.cw-ico').click()
    card('dunhinda').locator('.cw-open').scroll_into_view_if_needed()
    pos=p.locator('.cw-page').evaluate('el=>el.scrollTop')
    card('dunhinda').locator('.cw-open').click()
    ready(p,'dunhinda')
    expect(p.locator('.cw-notes')).to_be_visible()
    assert p.url.endswith('#wonders/dunhinda')
    if gl:
        turn(p,canvas)
        p.locator('.cw-volume input').press('End')
        expect(p.locator('.cw-volume output')).to_have_text('1.60×')
    p.go_back()
    expect(p.locator('.cw-card')).to_have_count(4)
    assert abs(pos-p.locator('.cw-page').evaluate('el=>el.scrollTop'))<3
    for item in ['dunhinda','diyaluma']:
        card(item).locator('[aria-pressed].cw-link').click()
    expect(p.locator('.cw-duo h3')).to_have_count(2)
    shot(p,'comparison')
    p.locator('.cw-duo button').last.click()
    ready(p,'diyaluma')
    press(p,'Back to gallery')
    expect(p.locator('.cw-card')).to_have_count(4)
    p.go_forward()
    ready(p,'diyaluma')
    p.go_back()
    choose(p,'Beaches','mirissa')
    p.locator('.cw-browser aside').get_by_role('checkbox',name='Trincomalee').check()
    expect(p.locator('.cw-card')).to_have_count(1)
    expect(card('nilaveli')).to_be_visible()
    press(p,'Surprise me')
    ready(p,'nilaveli')
    p.go_back()
    choose(p,'Waterfalls','dunhinda')
    expect(p.locator('.cw-card')).to_have_count(4)
    p.locator('.cw-search input').fill('xxzzqq')
    expect(p.locator('.cw-none')).to_be_visible()
    choose(p,'Zoos & safari parks','dehiwala')
    card('dehiwala').locator('.cw-open').click()
    ready(p,'dehiwala')
    p.locator('.cw-related').first.click()
    ready(p,'turtle')
    p.go_back()
    choose(p,'Scenic walks','pekoe-trail')
    if gl:
        press(p,'Start walk')
        p.wait_for_function("()=>Number(document.querySelector('.cw-timeline input').value)>0")
        p.locator('.cw-timeline input').press('End')
        expect(p.locator('.cw-timeline input')).to_have_value('1')
        turn(p,canvas)
    p.reload()
    ready(p,'sri-pada')
    p.locator('.cw-title .cw-outline').click()
    expect(p.locator('.cw-card')).to_have_count(1)
    expect(card('dunhinda')).to_be_visible()
    p.goto(site+'#wonders/not-a-place')
    p.wait_for_function("()=>location.hash==='#wonders'")
    ready(p,'sri-pada')
    print('Wild / managed care, filtered gallery + Back + Forward, comparison, singleton, no results, zoo, walk, reload, invalid slug OK',flush=True)
    p.close()

def phone(b,w,h):
    p=enter(b,'#wonders',w,h)
    ready(p,'sri-pada')
    shot(p,'phone'+str(w))
    c=choose(p,'Elephants','elephant')
    shot(p,'herd'+str(w))
    if gl:
        press(p,'Interact')
        session=p.context.new_cdp_session(p)
        r=c.bounding_box()
        x,y=r['x']+.37*r['width'],r['y']+.5*r['height']
        def touch(event,offsets):
            session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[{'x':x+d,'y':y,'id':i} for i,d in enumerate(offsets)]})
        for a1,b1 in [([0],[44]),([0,65],[-29,100])]:
            old=c.get_attribute('data-orbit')
            touch('touchStart',a1)
            touch('touchMove',b1)
            touch('touchEnd',[])
            expect(c).not_to_have_attribute('data-orbit',old)
        press(p,'Scroll page')
    choose(p,'Waterfalls','dunhinda')
    p.locator('.cw-mobile-filter').click()
    p.locator('.cw-sheet').get_by_role('checkbox',name='Badulla').check()
    shot(p,'sheet'+str(w))
    expect(p.locator('.cw-sheet .cw-primary')).to_contain_text('4')
    p.locator('.cw-sheet .cw-primary').click()
    expect(p.locator('.cw-card')).to_have_count(4)
    press(p,'Open menu')
    expect(p.locator('.mobile-nav button').nth(4)).to_have_text('Wonders')
    p.close()
    print('Mobile',w,h,'filters, navigation, bounds and interaction OK',flush=True)

def route(b,folder):
    def enter_section(p):
        p.locator('.wide-nav button').nth(4).click()
        ready(p,'sri-pada')
        assert not p.locator('.desk').count()
        assert p.locator('audio').evaluate('el=>el.paused')
    def leave(p):
        p.go_back()
        expect(p.locator('.cw-page')).to_have_count(0)
        audio_off(p)
    def pdf(k):
        with p.expect_download(timeout=90000) as ev:
            p.locator('.pdfAction').first.click()
        target=folder/(k+'.pdf')
        ev.value.save_as(target)
        data=target.read_bytes()
        assert data.startswith(b'%PDF-1.7') and data.endswith(b'%%EOF\n')
        assert data.count(b'https://www.openstreetmap.org/?mlat='.hex().encode())==7
        return re.sub(rb'\d{14}',b'TIME',data)
    p=enter(b,'#plan',1920,1080,mock)
    route_ready(p)
    p.wait_for_selector('.routeCard')
    p.wait_for_selector('.reliefStage.done')
    original=pdf('before')
    c=p.locator('.reliefStage.done .land')
    for _ in range(3):press(p,'Zoom in')
    expect(c).to_have_attribute('data-zoom','2.048')
    p.wait_for_selector('.sightLayer .localSight.attraction:visible')
    p.wait_for_timeout(700)
    scroll=p.locator('.body-scroll').first
    position=scroll.evaluate('el=>el.scrollTop=Math.min(203,el.scrollHeight-el.clientHeight)')
    def state():
        return (read(p),p.locator('.routeSummary').first.inner_text(),c.get_attribute('data-zoom'),c.get_attribute('data-yaw'),
                scroll.evaluate('el=>el.scrollTop'),p.locator('.localSight:visible').all_inner_texts(),
                p.evaluate("Object.fromEntries(Object.entries(localStorage).filter(([k])=>/trip|bookmark|draft|private/.test(k)))"))
    before=state()
    print('Before',len(before[0]['stops']),before[1:5],before[5],flush=True)
    shot(p,'route')
    enter_section(p)
    target=choose(p,'Elephants','elephant')
    if gl: turn(p,target)
    choose(p,'Waterfalls','dunhinda')
    p.locator('.cw-browser aside').get_by_role('checkbox',name='Badulla').check()
    p.locator('.cw-card[data-scene=dunhinda] .cw-ico').click()
    p.locator('.cw-toolbar [aria-label="Sound"]').click()
    leave(p)
    route_ready(p)
    expect(c).to_have_attribute('data-zoom','2.048')
    p.wait_for_timeout(800)
    after=state()
    assert before==after,[(i, str(before[i])[:500],str(after[i])[:500]) for i in range(len(before)) if before[i]!=after[i]]
    print('Route, labels, storage, scroll, camera and schedule restored',flush=True)
    second=pdf('after')
    assert original==second,(len(original),len(second))
    print('Matching PDF with seven links',flush=True)
    press(p,'Road map')
    p.wait_for_selector('.waitmap',state='detached')
    press(p,'Zoom map in')
    press(p,'Zoom map in')
    def road():
        scale=p.locator('.worldpane .bar-scale').first
        scale.wait_for()
        p.wait_for_timeout(420)
        return scale.evaluate('el=>el.style.width+" "+el.textContent')
    scale=road()
    enter_section(p)
    leave(p)
    route_ready(p)
    assert scale==road()
    print('Road scale restored',scale,flush=True)
    press(p,'3D route')
    expect(c).to_have_attribute('data-zoom','2.048')
    press(p,'Fit map')
    pin=p.locator('.raisedPin:visible').filter(has_text='Bentota Beach')
    if pin.count():pin.first.click()
    else:p.locator('.railCards [data-id=bentota-beach] button').first.click()
    press(p,'Place model')
    model=p.locator('.diorama.done canvas[aria-label*="entota"]')
    model.wait_for()
    box=model.bounding_box()
    p.mouse.move(box['x']+box['width']*.44,box['y']+box['height']*.49)
    p.mouse.down()
    p.mouse.move(box['x']+box['width']*.58,box['y']+box['height']*.57,steps=4)
    p.mouse.up()
    p.wait_for_timeout(500)
    yaw=model.get_attribute('data-yaw')
    enter_section(p)
    leave(p)
    expect(model).to_have_attribute('data-yaw',yaw)
    assert read(p)==before[0]
    print('Bentota selection and yaw restored',yaw,flush=True)
    p.locator('.wide-nav button').nth(1).click()
    p.locator('.pickDistrict select').select_option('Matara')
    expect(p.locator('.browseCount')).to_contain_text('4 results')
    enter_section(p)
    leave(p)
    expect(p.locator('.browseCount')).to_contain_text('4 results')
    print('Destinations district restored',flush=True)
    p.locator('.wide-nav button').first.click()
    press(p,'Start island tour')
    press(p,'Next destination')
    expect(p.locator('#place-title')).to_have_text('Anuradhapura')
    enter_section(p)
    press(p,'Sound')
    leave(p)
    expect(p.locator('#place-title')).to_have_text('Anuradhapura')
    press(p,'Resume tour')
    p.wait_for_function("()=>!document.querySelector('audio').paused")
    press(p,'Pause tour')
    print('Paused island story, opt-in sound and resumption OK',flush=True)
    p.close()

def bench(b):
    for w,h in [(1366,768),(390,844)]:
        p=enter(b,'#wonders',w,h)
        for label,name in [('Sri Pada','sri-pada'),('Elephants','elephant'),('Waterfalls','dunhinda')]:
            c=ready(p,name) if name=='sri-pada' else choose(p,label,name)
            p.locator('.cw-toolbar [aria-label="Play"]').click()
            p.wait_for_timeout(2600)
            result=c.evaluate("""async el=>{
                const start=performance.now(),frame=+el.dataset.frame
                await new Promise(resolve=>setTimeout(resolve,5000))
                const f=+el.dataset.frame-frame,dt=performance.now()-start
                return [el.dataset.mode,el.width,el.height,f,dt,(f*1000/dt).toFixed(2)]
            }""")
            p.locator('.cw-toolbar [aria-label="Pause"]').click()
            print(w,h,name,result,flush=True)
        p.close()


if __name__=='__main__':
    with sync_playwright() as sp, tempfile.TemporaryDirectory() as temp:
        flags=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] if gl else ['--disable-webgl']
        b=sp.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=flags+['--disable-dev-shm-usage'])
        print('Chromium',b.version,site,flush=True)
        try:
            if '--route' in sys.argv: route(b,Path(temp))
            if '--overview' in sys.argv: overview(b,Path(temp))
            if '--phone' in sys.argv:
                for w,h in [(360,800),(390,844)]: phone(b,w,h)
            if '--bench' in sys.argv: bench(b)
        finally:
            print('Errors',a.errors,'external',a.external,flush=True)
            b.close()
        assert not a.errors and not a.external
