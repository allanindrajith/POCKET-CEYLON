"""Run after npm run build and npm run offline. No outside requests are needed."""
from pathlib import Path
import os, sys, threading, functools, http.server, re, json, time
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
web=os.environ.get('ATLAS_URL','http://127.0.0.1:'+str(server.server_port))
standalone=(ROOT/'Pocket-Ceylon-7.2.0.html').as_uri()
expect.set_options(timeout=20000)
def press(p,title):
    p.get_by_role('button',name=title,exact=True).filter(visible=True).first.click()
def route_ready(p):
    expect(p.locator('.routeSummary').first).to_be_visible()
    expect(p.locator('.waitmap')).to_have_count(0)
def read(p):
    return p.evaluate("JSON.parse(localStorage.getItem('pc-draft-v2'))")
def check(p,query):
    p.wait_for_function(query,timeout=24000)
def open_page(browser,where,init='',width=1366,height=768):
    page=browser.new_page(viewport={'width':width,'height':height},offline=where.startswith('file:'),reduced_motion='reduce',is_mobile=width<500,has_touch=width<500)
    page.set_default_timeout(19000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:external.append(r.url[:80]) if r.url.startswith('http') and not r.url.startswith(web) else None)
    if init: page.add_init_script(init)
    page.goto(where)
    expect(page.locator('main.ready')).to_be_visible()
    return page
def full(browser,where):
    p=open_page(browser,where,"""if(!localStorage.getItem('pc-bookmarks-v2'))localStorage.setItem('pc-trip','["colombo","ella","colombo"]')
Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(success,error)=>error({code:1})}})""")
    assert p.evaluate("localStorage.getItem('pc-bookmarks-v2')")=='["lotus","nine"]'
    for title in ['Sunset','Night','Day']: press(p,title)
    press(p,'Island controls');press(p,'Close help')
    press(p,'Start island tour');press(p,'Pause tour')
    for i in range(1,10):
        expect(p.locator('.steps')).to_contain_text(str(i)+' / 9')
        press(p,'Finish tour' if i==9 else 'Next destination')
    press(p,'Explore Colombo')
    expect(p.locator('.diorama.done')).to_be_visible()
    expect(p.locator('.shelf button')).to_have_count(5)
    p.locator('.chipbar button').nth(1).click()
    press(p,'Road map')
    expect(p.locator('.waitmap')).to_have_count(0)
    p.locator('[data-item="main"] .rowmain').click()
    expect(p.locator('.placeH')).to_have_text('Main Street')
    press(p,'Bookmark Main Street');p.keyboard.press('Escape')
    expect(p.locator('.desk h2')).to_have_text('Pettah')
    expect(p.locator('.chipbar [aria-pressed=true]')).to_have_text('Pettah')
    press(p,'All');p.locator('.shelf [data-id="green"]').click()
    press(p,'Add stop')
    check(p,"JSON.parse(localStorage.getItem('pc-draft-v2')).stops[0]?.id==='green'")
    p.locator('.wide-nav button').nth(1).click()
    p.locator('.pcField input').fill('Petta street');p.locator('.pcField input').press('Enter')
    expect(p.locator('.desk h2')).to_have_text('Pettah')
    p.locator('.guideStrip').click()
    p.locator('.walkCard').first.click()
    route_ready(p)
    assert 'Walking' in p.locator('.routeSummary').inner_text()
    expect(p.locator('summary').filter(has_text='Shorten this walk')).to_have_count(1)
    p.locator('summary').filter(has_text='Shorten this walk').click()
    press(p,'Find a shorter walk')
    press(p,'Use shorter walk')
    route_ready(p)
    expect(p.locator('.routeSummary')).to_contain_text('08:26')
    print('Classic, search, Back, bookmark, Galle Face, walk and shortening OK',flush=True)
    p.locator('.wide-nav button').nth(3).click();press(p,'New trip')
    expect(p.get_by_text('Use my location',exact=True)).to_have_count(0)
    press(p,'Pin start')
    expect(p.locator('.crosshair')).to_be_visible()
    expect(p.locator('.dirMap canvas')).to_be_visible()
    press(p,'Close location picker')
    for name,query in [('From','Matara'),('To','Nuwara Eliya')]:
        f=p.get_by_label(name,exact=True).first
        f.click();f.fill(query);f.press('Enter')
    route_ready(p)
    assert read(p)['from']=='matara' and read(p)['to']=='nuwaraeliya'
    assert '12:36' in p.locator('.routeSummary').inner_text()
    p.locator('select[aria-label=Interests]').select_option('Nature')
    expect(p.locator('.circleAdd').first).to_be_visible()
    press(p,'Via Ella');press(p,'Use route via Ella')
    route_ready(p)
    assert read(p)['stops'][0]['via']
    press(p,'Remove via Ella');route_ready(p)
    press(p,'Add stop Ravana Falls viewpoint');check(p,"JSON.parse(localStorage.getItem('pc-draft-v2')).stops.some(r=>r.id==='ravana')");route_ready(p)
    assert read(p)['stops'][0]['id']=='ravana'
    press(p,'Save trip');press(p,'Preview journey')
    expect(p.locator('.timeline')).to_be_visible()
    assert p.locator('.timeline').input_value()=='0'
    press(p,'Play');check(p,"Number(document.querySelector('.timeline').value)>20");press(p,'Pause')
    p.locator('.timeline').press('End')
    expect(p.locator('.previewCard')).to_contain_text('Arrival')
    press(p,'Previous');press(p,'Follow me')
    expect(p.locator('.overviewMini')).to_be_visible()
    press(p,'Skip to arrival')
    assert p.locator('.timeline').input_value()=='10000'
    press(p,'Back');route_ready(p)
    press(p,'My route (1)')
    p.locator('.visitStep details summary').click()
    p.locator('.visitStep .plainInput').fill('tea stop')
    press(p,'Lock stop')
    expect(p.locator('[title="Remove stop"]')).to_be_disabled()
    press(p,'Save trip')
    p.locator('.wide-nav button').nth(3).click()
    press(p,'Saved trips 1')
    p.locator('.pcRow .rowmain').first.click()
    route_ready(p)
    s=read(p)['stops'][0]
    assert s['note']=='tea stop' and s['locked']
    p.reload();route_ready(p)
    assert read(p)['stops'][0]['id']=='ravana'
    print('Manual pin cancellation, manual endpoints, via, suggestion, timeline, saved data and reload OK',flush=True)
    p.close()
def offline(browser):
    p=open_page(browser,standalone,width=390,height=844)
    p.locator('.homeActions button').first.click()
    p.locator('.sampleRoute').filter(has_text='Matara → Nuwara Eliya').click()
    route_ready(p)
    press(p,'Add stop Ravana Falls viewpoint');check(p,"JSON.parse(localStorage.getItem('pc-draft-v2')).stops.some(r=>r.id==='ravana')");route_ready(p)
    press(p,'Preview journey');press(p,'Skip to arrival')
    expect(p.locator('.previewCard')).to_contain_text('Arrival')
    press(p,'Change panel size');expect(p.locator('.sheet2')).to_be_visible()
    press(p,'Close panel');press(p,'Explore Colombo')
    p.locator('.guideStrip').click();p.locator('.walkCard').first.click()
    route_ready(p)
    assert 'Walking' in p.locator('.routeSummary').inner_text()
    print('Offline phone, day trip, preview, sheet positions and walk OK',flush=True)
    p.close()
def resilience(browser):
    p=open_page(browser,web+'/#trip',"""Storage.prototype.setItem=function(){throw new Error('No storage')}
    Storage.prototype.getItem=function(){return '{bad JSON'}""")
    expect(p.locator('.body-scroll')).to_contain_text('In memory only')
    p.close()
    p=open_page(browser,web)
    p.route('**/basemap.bin',lambda r:r.abort())
    p.route('**/art/p9368275.webp',lambda r:r.abort())
    p.locator('.wide-nav button').nth(1).click()
    press(p,'Road map')
    expect(p.locator('.waitmap')).to_contain_text('unavailable')
    p.unroute('**/basemap.bin')
    press(p,'Retry')
    expect(p.locator('.waitmap')).to_have_count(0)
    p.locator('.pcField input').fill('Galle Face Green');p.locator('.pcField input').press('Enter')
    expect(p.locator('.heroArt .vignetteCard')).to_be_visible()
    expect(p.locator('.diorama.done')).to_be_visible()
    p.close()
    print('Blocked storage, failed map and failed image OK',flush=True)
if __name__=='__main__':
    external=[]; errors=[]
    with sync_playwright() as pw:
        args=['--disable-webgl'] if not os.environ.get('USE_GL') else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=args)
        print('Browser',b.version,flush=True)
        try:
            if 'full' in sys.argv or len(sys.argv)==1: full(b,web)
            if 'offline' in sys.argv or len(sys.argv)==1: offline(b)
            if 'recovery' in sys.argv or len(sys.argv)==1: resilience(b)
        finally:
            print('External requests',external,'Uncaught errors',errors,flush=True)
            b.close(); server.shutdown()
        assert not external and not errors
