"""Chromium checks for zoom discovery, guide audio, saved copies, privacy and the model viewer.
Run after building both editions. Set CHROMIUM_EXECUTABLE for a custom browser.
"""
import os, sys, tempfile, re
from pathlib import Path
import browser as a
from browser import open_page, expect, press, read, route_ready, sync_playwright
a.errors, a.external = [], []
a.server.handle_error=lambda *args:None
expect.set_options(timeout=50000)
site=a.standalone if '--offline' in sys.argv else a.web+'/'
shots=Path(os.environ['TOUR_PROOF']) if 'TOUR_PROOF' in os.environ else None

def capture(page,name):
    if not shots:return
    shots.mkdir(exist_ok=True,parents=True)
    page.mouse.move(0,0)
    page.wait_for_timeout(550)
    page.screenshot(path=shots/(name+'.jpg'),quality=91)

def export(page, target, selector='.pdfAction'):
    with page.expect_download(timeout=40000) as event:
        page.locator(selector).first.click()
    event.value.save_as(target)
    data=target.read_bytes()
    assert data.startswith(b'%PDF-1.7') and data.endswith(b'%%EOF\n')
    assert b'/Subtype /Link' in data
    return data

def tour(browser):
    p=open_page(browser,site,width=1440,height=900)
    p.set_default_timeout(45000)
    p.wait_for_selector('#arrival',state='detached')
    capture(p,'Island')
    for _ in range(3):press(p,'Zoom in')
    expect(p.locator('.labels .localSight.attraction:visible').first).to_be_visible()
    capture(p,'Explore')
    press(p,'Reset view')
    press(p,'Start island tour')
    ok="()=>{const el=document.querySelector('audio');return !el.error&&!el.paused&&el.currentTime>0.09&&el.duration>7}"
    p.wait_for_function(ok)
    press(p,'Pause tour')
    assert p.locator('audio').evaluate('el=>el.paused')
    press(p,'Resume tour')
    p.wait_for_function(ok)
    press(p,'Mute guide')
    p.wait_for_function("()=>document.querySelector('audio').paused")
    press(p,'Replay narration')
    p.wait_for_function(ok)
    for i,title in enumerate(['Colombo','Anuradhapura','Jaffna','Trincomalee','Sigiriya','Kandy','Ella','Yala','Galle']):
        expect(p.locator('#place-title')).to_have_text(title)
        p.wait_for_function(ok)
        if i==4:capture(p,'Tour')
        press(p,'Next destination' if i<8 else 'Finish tour')
    assert p.locator('audio').evaluate('el=>el.paused&&!el.hasAttribute("src")')
    print('Nine narrated stops, pause, mute, replay, exit and zoom passed')
    p.locator('.wide-nav button').nth(1).click()
    p.wait_for_selector('.diorama.done')
    capture(p,'Destinations')
    for _ in range(3):press(p,'Zoom in')
    sel=p.locator('.diorama .localSight.attraction:visible')
    expect(sel.first).to_be_visible()
    sel.first.click()
    expect(p.locator('.placeH')).to_be_visible()
    p.go_back()
    expect(p.locator('.browse4')).to_be_visible()
    p.locator('.pickDistrict select').select_option('Matara')
    expect(p.locator('.browseCount')).to_contain_text('4 results')
    expect(p.locator('.browse4 .rowmain')).to_have_count(4)
    p.locator('.pickDistrict select').select_option('*')
    expect(p.locator('.browseCount')).to_contain_text('100 results')
    press(p,'Clear filters')
    press(p,'Waterfalls')
    expect(p.locator('.browseCount')).to_contain_text('122')
    print('Destinations and district picks passed')
    p.close()

def plan(browser,tmp):
    p=open_page(browser,site+'#plan',width=1440,height=900)
    p.set_default_timeout(45000)
    p.wait_for_selector('.reliefStage.done')
    capture(p,'Planner')
    for title in ['Matara','Jaffna']:
        f=p.get_by_label('From' if title=='Matara' else 'To',exact=True).first
        f.fill(title)
        f.press('Enter')
    route_ready(p)
    p.wait_for_selector('.routeCard')
    p.wait_for_timeout(500)
    for _ in range(4):press(p,'Zoom in')
    p.wait_for_selector('.reliefStage .localSight.attraction:visible')
    c=p.locator('.reliefStage .land')
    # Let the fourth zoom draw before comparing the view after selecting a marker.
    expect(c).to_have_attribute('data-zoom',format(1.27**4,'.3f'))
    z=c.get_attribute('data-zoom')
    item=p.locator('.reliefStage .localSight.attraction:visible').first
    name=item.get_attribute('data-sight')
    capture(p,'Zoom')
    item.click()
    expect(p.locator('.bubble')).to_be_visible()
    assert read(p)['stops']==[] and c.get_attribute('data-zoom')==z
    p.locator('.bubble .gold').click()
    p.wait_for_function("id=>JSON.parse(localStorage.getItem('pc-draft-v2')).stops.some(s=>s.id===id)",arg=name)
    route_ready(p)
    press(p,'Save trip')
    result=export(p,tmp/'route.pdf')
    assert 'Matara'.encode('utf-16-be').hex().encode() in result
    p.locator('.wide-nav button').nth(3).click()
    p.locator('.guideStrip').first.click()
    route_ready(p)
    press(p,'Reset route')
    press(p,'Cancel')
    expect(p.locator('.resetDialog')).to_have_count(0)
    assert read(p)['from']=='matara'
    press(p,'Reset route')
    p.locator('.resetDialog .gold').click()
    expect(p.locator('.points')).to_be_visible()
    p.go_back()
    p.wait_for_selector('.sidebar h2')
    p.go_back()
    p.wait_for_selector('.points')
    assert read(p)['from']=='' and not read(p)['stops']
    p.reload()
    assert read(p)['from']==''
    assert p.evaluate("JSON.parse(localStorage.getItem('pc-trips-v2')).length")==1
    print('Selecting an off-route sight, adding, exporting and reset with Back, reload and saved copy passed')
    p.close()

def sample(browser,tmp):
    """Exercise the same import, download and repeated model drags as a visitor."""
    p=open_page(browser,site+'#trip',width=1530,height=864)
    p.set_default_timeout(45000)
    press(p,'Saved trips 0')
    p.locator('input[type=file]').set_input_files(a.ROOT/'examples'/'Matara-Jaffna.json')
    p.locator('.pcRow .rowmain').filter(has_text='From the southern forts to Jaffna').click()
    route_ready(p)
    summary=p.locator('.routeSummary').first
    for label in ['563.5 km','10 h 8 min','21:01','43 min access']:
        expect(summary).to_contain_text(label)
    assert len(read(p)['stops'])==5
    p.wait_for_selector('.reliefStage.done')
    p.wait_for_selector('.routeCard')
    pdf=export(p,tmp/'sample.pdf')
    assert pdf.count(b'https://www.openstreetmap.org/?mlat='.hex().encode())==7
    pin=p.locator('.raisedPin').filter(has_text='Bentota Beach')
    if pin.count() and pin.is_visible():
        pin.click()
    else:
        p.locator('.railCards [data-id=bentota-beach] button').first.click()
    p.wait_for_selector('.atlasSwitch button[aria-label="Place model"]')
    press(p,'Place model')
    c=p.locator('.diorama.done canvas[aria-label*="entota"]')
    c.wait_for()
    expect(c).to_have_attribute('data-yaw',re.compile(r'^-?[0-9.]+$'))
    box=c.bounding_box()
    x=box['x']+box['width']*.4
    y=box['y']+box['height']*.45
    for button,shift,gesture in [('left',False,'orbit'),('right',False,'pan'),('left',True,'pan'),('left',False,'orbit')]:
        before=c.get_attribute('data-yaw')
        if shift:p.keyboard.down('Shift')
        p.mouse.move(x,y)
        p.mouse.down(button=button)
        p.mouse.move(x+114,y+30,steps=8)
        expect(c).to_have_attribute('data-gesture',gesture)
        p.mouse.up(button=button)
        if shift:p.keyboard.up('Shift')
        if gesture=='orbit':
            expect(c).not_to_have_attribute('data-yaw',before)
        else:
            expect(c).to_have_attribute('data-yaw',before)
        assert not c.get_attribute('data-gesture')
    press(p,'Back to route')
    route_ready(p)
    assert len(read(p)['stops'])==5
    print('Imported Matara to Jaffna, verified totals, seven PDF map links and repeated Bentota model controls')
    p.close()

def privacy(browser,tmp):
    init="""if(!localStorage.getItem('pc-draft-v2')){
      localStorage.setItem('pc-bookmarks-v3','["lion","nine","light"]');
      localStorage.setItem('pc-draft-v2',JSON.stringify({name:'Field notes',date:'2026-12-27',time:'08:00',from:'~8054829,594782:Private Street',to:'',stops:[],note:'SECRET memo මාතර இலங்கை '+ 'Additional notes. '.repeat(120),retainPin:true}))}"""
    p=open_page(browser,site+'#trip',init,width=390,height=844)
    p.set_default_timeout(40000)
    p.wait_for_selector('.pdfAction')
    public=export(p,tmp/'redacted.pdf')
    assert b'SECRET'.hex().encode() not in public
    assert b'Private Street'.hex().encode() not in public
    press(p,'Edit')
    p.locator('input[type="checkbox"]').first.check()
    private=export(p,tmp/'full.pdf')
    assert b'SECRET'.hex().encode() in private and b'Private Street'.hex().encode() in private
    assert 'මාතර'.encode('utf-16-be').hex().encode() in private
    print('Mobile draft, redaction, long notes and Unicode passed')
    p.close()

with sync_playwright() as sp, tempfile.TemporaryDirectory() as t:
    opts=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] if '--gl' in sys.argv else ['--disable-webgl']
    b=sp.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=opts+['--disable-dev-shm-usage'])
    try:
        if '--private-only' not in sys.argv:
            sample(b,Path(t))
            if '--sample-only' not in sys.argv:
                tour(b)
                plan(b,Path(t))
        if '--sample-only' not in sys.argv:
            privacy(b,Path(t))
    finally:
        b.close()
    assert not a.errors and not a.external,(a.errors,a.external)
    print('No external requests or uncaught errors')
