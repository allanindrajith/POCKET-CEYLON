"""Plan from a manual point. No output contains a traveller's real location."""
from browser import expect, read, press, web, standalone, sync_playwright, os, ROOT
import browser as a
import sys

a.errors=[];a.external=[]
expect.set_options(timeout=39000)
def capture(p,prefix,s):
    if '--shots' in sys.argv:
        p.mouse.move(1,1)
        p.wait_for_timeout(500)
        p.screenshot(path=str(ROOT/'screenshots'/(prefix+'-'+s+'.jpg')),quality=92)
def test(browser,small):
    w,h=(390,844) if small else (1366,768)
    prefix='Phone' if small else 'Desktop'
    url=standalone if small else web+'/'
    p=a.open_page(browser,url+'#plan',"""window.gpsReads=0;Object.defineProperty(navigator,'geolocation',{get(){window.gpsReads++;throw Error('Unexpected device access')}})""",w,h)
    p.set_default_timeout(39000)
    try:
        p.wait_for_selector('.reliefStage.done')
        start=p.get_by_label('From',exact=True).first
        start.fill("Matara")
        start.press("Enter")
        p.wait_for_function("JSON.parse(localStorage.getItem('pc-draft-v2')).from==='matara'")
        press(p,'Pin start')
        expect(p.locator('.crosshair')).to_be_visible()
        expect(p.locator('.waitmap')).to_have_count(0)
        capture(p,prefix,'07-Manual-pin')
        press(p,'Use map centre')
        expect(p.locator('.matchNote')).to_contain_text('Road match')
        assert read(p)['from']=='matara'
        press(p,'Move pin')
        canvas=p.locator('dialog canvas').first
        canvas.press('ArrowLeft')
        canvas.press('Enter')
        expect(p.locator('.matchNote')).to_contain_text('Road match')
        capture(p,prefix,'08-Road-connection')
        if p.locator('label.confirmRoad input').count():
            expect(p.locator('.dirActs .dirPrimary')).to_be_disabled()
            p.locator('label.confirmRoad input').check()
        press(p,'Use this point')
        expect(start).to_have_value('Map pin')
        assert not read(p)['from'] and '@' not in p.url
        press(p,'Pin destination')
        expect(p.locator('.crosshair')).to_be_visible()
        press(p,'Close location picker')
        expect(start).to_have_value('Map pin')
        p.locator('[aria-label="Browse To"]').first.click()
        search=p.locator('.dirQuery input')
        search.fill('Colombo')
        expect(p.locator('.dirRow').first).to_contain_text('Colombo')
        p.locator('.dirRow').first.click()
        press(p,'Pin nearby')
        expect(p.locator('.crosshair')).to_be_visible()
        press(p,'Close location picker')
        dest=p.get_by_label('To',exact=True).first
        dest.fill('Colombo')
        dest.press('Enter')
        expect(p.locator('.routeSummary')).to_be_visible()
        assert read(p)['to']=='colombo' and not read(p)['from']
        assert p.evaluate('window.gpsReads')==0
        print(prefix,'PASS. Pin start, road check, correction, cancellation, Pin nearby, routing and redaction. No automatic reading.')
    except Exception:
        p.screenshot(path=str(ROOT/'screenshots'/(prefix+'-Pin-Failure.jpg')),quality=84)
        raise
    finally:
        p.close()
with sync_playwright() as pl:
    b=pl.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
    try:
        if '--phone' not in sys.argv:test(b,False)
        if '--desktop' not in sys.argv:test(b,True)
    finally:
        b.close()
        a.server.shutdown()
        print('Errors',a.errors,'outside requests',a.external)
    assert not a.errors and not a.external
