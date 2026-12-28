"""Use python tests/zoom61.py [--offline] [--gl] after building.
Only local assets and a temporary browser profile are used."""
import json, os, sys, tempfile, re
from pathlib import Path
import browser as a
from browser import expect, open_page, press, read, route_ready, sync_playwright

a.errors, a.external = [], []
a.server.handle_error = lambda *args: None
expect.set_options(timeout=50000)
site = a.standalone if '--offline' in sys.argv else a.web + '/'
example = json.loads((a.ROOT / 'examples' / 'Matara-Jaffna.json').read_text())['trip']
mock = "if(!localStorage.getItem('pc-draft-v2'))localStorage.setItem('pc-draft-v2',JSON.stringify(" + json.dumps(example) + "));"
out = os.getenv('ZOOM_PROOF')

def snap(p, name):
    if not out:
        return
    folder=Path(out)
    folder.mkdir(exist_ok=True, parents=True)
    p.mouse.move(0, 0)
    p.wait_for_timeout(480)
    p.screenshot(path=folder/(name+'.jpg'),quality=90)

def save_pdf(p, target, selector, maps):
    with p.expect_download(timeout=80000) as event:
        p.locator(selector).first.click()
    event.value.save_as(target)
    data = target.read_bytes()
    assert data.startswith(b'%PDF-1.7') and data.endswith(b'%%EOF\n')
    assert b'/Type /Outlines' in data
    assert data.count(b'https://www.openstreetmap.org/?mlat='.hex().encode()) == maps
    assert data.count(b'/Dest [') >= maps+2
    return data

def centre(el):
    r=el.bounding_box()
    return r['x']+r['width']/2, r['y']+r['height']/2

def rotate(p):
    pin=p.locator('.raisedPin:visible').filter(has_text='Bentota Beach')
    if pin.count():
        pin.first.click()
    else:
        p.locator('.railCards [data-id=bentota-beach] button').first.click()
    press(p,'Place model')
    canvas=p.locator('.diorama.done canvas[aria-label*="entota"]')
    expect(canvas).to_have_attribute('data-yaw',re.compile(r'^-?[0-9.]+$'))
    if '--gl' in sys.argv:
        assert canvas.evaluate("el => Boolean(el.getContext('webgl2'))")
        print('Bentota uses WebGL 2.',flush=True)
    press(p,'Nearby places')
    dialog=p.locator('.sightBrowser')
    expect(dialog.locator('output')).to_have_text('36')
    expect(dialog).to_contain_text('15 km')
    press(p,'Close places')
    snap(p,'model')
    # A label may disappear during rotation. It must never turn the drag into a click.
    pin=p.locator('.cityPin:visible').first
    start=centre(pin)
    x,y=centre(canvas)
    before=canvas.get_attribute('data-yaw')
    p.mouse.move(*start)
    p.mouse.down()
    p.mouse.move(start[0]+90,start[1]+25,steps=4)
    expect(canvas).to_have_attribute('data-gesture','orbit')
    p.mouse.move(100,y,steps=4)
    p.mouse.up()
    expect(canvas).not_to_have_attribute('data-yaw',before)
    assert not canvas.get_attribute('data-gesture')
    # A pan-only toggle should be reset by the same control as the camera.
    press(p,'Pan model')
    press(p,'Reset town')
    expect(canvas).to_have_attribute('data-yaw', '-0.3200')
    expect(p.get_by_role('button',name='Pan model',exact=True)).to_be_visible()
    # Abort mid-drag as if the window lost focus, then start another drag.
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x+64,y+20,steps=3)
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    assert not canvas.get_attribute('data-gesture')
    p.mouse.up()
    p.wait_for_timeout(350)
    for button, shift in [('left',False),('right',False),('left',True),('left',False)]:
        before=canvas.get_attribute('data-yaw')
        if shift:
            p.keyboard.down('Shift')
        p.mouse.move(x-80,y-20)
        p.mouse.down(button=button)
        p.mouse.move(x+50,y+10,steps=5)
        turn=button=='left' and not shift
        expect(canvas).to_have_attribute('data-gesture','orbit' if turn else 'pan')
        p.mouse.up(button=button)
        if shift:
            p.keyboard.up('Shift')
        if turn:
            expect(canvas).not_to_have_attribute('data-yaw',before)
        else:
            expect(canvas).to_have_attribute('data-yaw',before)
        assert not canvas.get_attribute('data-gesture')
    snap(p,'turned')
    press(p,'Back to route')
    route_ready(p)
    assert len(read(p)['stops'])==5
    print('Bentota label drag, outside release, interrupted drag, reset, rotate, pan and 36 nearby places passed.',flush=True)

def plan(browser, tmp):
    p = open_page(browser,site+'#plan',mock,width=1530,height=864)
    p.set_default_timeout(55000)
    route_ready(p)
    p.wait_for_selector('.routeCard')
    p.wait_for_selector('.reliefStage.done')
    rotate(p)
    if '--model-only' in sys.argv:
        p.close()
        return
    p.wait_for_selector('.routeCard')
    c=p.locator('.reliefStage.done .land')
    c.wait_for()
    press(p,'Zoom in')
    expect(p.locator('.localSight.attraction:visible').first).to_be_visible()
    snap(p,'first-zoom')
    for _ in range(2):
        press(p,'Zoom in')
    z=format(1.27**3,'.3f')
    expect(c).to_have_attribute('data-zoom',z,timeout=12000)
    n=int(p.locator('.mapPlaces b').inner_text().replace(',',''))
    assert n>p.locator('.localSight:visible').count()
    assert p.locator('.localSight.attraction:visible').count()>=3
    assert p.locator('.sightDot:visible').count()>0
    snap(p,'route')
    p.locator('.sightDot:visible').first.click()
    expect(p.locator('.bubble')).to_be_visible()
    press(p,'Dismiss place')
    press(p,'Places in view')
    dialog=p.locator('.sightBrowser')
    assert dialog.locator('option').count()>10
    dialog.get_by_role('button',name=re.compile(r'^Show more')).click()
    expect(dialog.locator('.pcRow')).to_have_count(48)
    dialog.get_by_label('District',exact=True).select_option('Kandy')
    dialog.get_by_label('Interests',exact=True).select_option('Culture')
    dialog.locator('input').fill('Temple of the Tooth')
    row=dialog.locator('[data-item=tooth]')
    expect(row).to_be_visible()
    row.locator('.savePc').click()
    snap(p,'filter')
    row.locator('.rowmain').click()
    expect(p.locator('.bubble')).to_contain_text('Temple of the Tooth')
    assert len(read(p)['stops'])==5
    p.locator('.bubble .gold').click()
    p.wait_for_function("()=>JSON.parse(localStorage.getItem('pc-draft-v2')).stops.some(s=>s.id==='tooth')")
    route_ready(p)
    expect(c).to_have_attribute('data-zoom',z,timeout=12000)
    expect(p.locator('.mapPlaces')).to_be_visible()
    assert len(read(p)['stops'])==6
    snap(p,'added')
    print('Stop added and camera retained',z,flush=True)
    pdf=save_pdf(p,tmp/'guide.pdf','.pdfAction',8)
    assert 'Temple of the Tooth'.encode('utf-16-be').hex().encode() in pdf
    press(p,'Road map')
    p.wait_for_selector('.waitmap',state='detached')
    press(p,'Zoom map in')
    press(p,'Places in view')
    expect(dialog.locator('.pcRow').first).to_be_visible()
    p.keyboard.press('Escape')
    expect(dialog).to_have_count(0)
    press(p,'3D route')
    expect(c).to_have_attribute('data-zoom',z,timeout=12000)
    press(p,'Fit map')
    expect(p.locator('.mapPlaces')).to_be_hidden()
    expect(p.locator('.localSight:visible')).to_have_count(0)
    p.locator('.wide-nav button').nth(3).click()
    save_pdf(p,tmp/'bookmark.pdf','[aria-label="Download places PDF"]',1)
    p.close()
    print('Off-route pins, district/interest/search, selected stop, zoom after route edit and view switch, eight map links and bookmark PDF passed.',flush=True)

def phone(browser):
    p=open_page(browser,site+'#plan',mock,width=390,height=844)
    p.set_default_timeout(55000)
    route_ready(p)
    p.wait_for_selector('.reliefStage.done')
    press(p,'Zoom in')
    expect(p.locator('.sightLayer .localSight.attraction:visible').first).to_be_visible()
    control=p.locator('.mapPlaces')
    expect(control).to_be_visible()
    assert control.evaluate("""el => {
        const r=el.getBoundingClientRect()
        return [...document.querySelectorAll('.raisedPin,.localSight')].every(pin => {
          if (getComputedStyle(pin).visibility==='hidden' || !pin.offsetWidth) return true
          const b=pin.getBoundingClientRect()
          return b.left >= r.right || b.right <= r.left || b.top >= r.bottom || b.bottom <= r.top
        })
    }"""), 'The places control covers a route or attraction label'
    snap(p,'phone')
    press(p,'Places in view')
    d=p.locator('.sightBrowser')
    expect(d.locator('.rowmain').first).to_be_visible()
    assert d.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    snap(p,'phone-list')
    d.locator('.rowmain').first.click()
    expect(p.locator('.bubble')).to_be_visible()
    assert len(read(p)['stops'])==5
    p.close()
    print('Phone viewport list, opening a place and unchanged route passed.',flush=True)

with sync_playwright() as sp, tempfile.TemporaryDirectory() as temp:
    opts = ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] if '--gl' in sys.argv else ['--disable-webgl']
    b = sp.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'), args=opts+['--disable-dev-shm-usage'])
    try:
        plan(b, Path(temp))
        if '--model-only' not in sys.argv:
            phone(b)
    finally:
        b.close()
    assert not a.errors and not a.external, (a.errors,a.external)
    print('No external requests or uncaught browser exceptions.')
