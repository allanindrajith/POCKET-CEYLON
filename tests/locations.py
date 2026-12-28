"""Run on the built site and standalone document. The pinned point is a synthetic test fixture."""
from pathlib import Path
from collections import Counter
import browser as harness
from browser import open_page, read, route_ready, web, standalone, expect, press, sync_playwright, os
import json,sys,traceback
harness.errors=[];harness.external=[]
expect.set_options(timeout=45000)
ROOT=Path(__file__).resolve().parents[1]
data=json.loads((ROOT/'src/atlas/data.json').read_text('utf8'))
points=json.loads((ROOT/'src/atlas/towns.json').read_text('utf8'))
dists=Counter(x['d'] for x in data['areas'].values())
sights=Counter(data['areas'][p['area']]['d'] for p in data['places'])
dists.update(sights)
dists.update(p[7] for p in points if not p[8])
def log(*args):print(*args,flush=True)
def open_picker(page,selector='.directoryButton'):
    page.locator(selector).first.click()
    expect(page.locator('.directory')).to_be_visible()
def enter(page,label,text):
    f=page.get_by_label(label,exact=True).first
    f.click();f.fill(text);f.press('Enter')
def screenshot(page,label):
    if not os.environ.get('SCREENS'):return
    path=ROOT/'screenshots'
    path.mkdir(exist_ok=True)
    page.mouse.move(1,1);page.wait_for_timeout(800)
    page.screenshot(path=str(path/(label+'.png')),timeout=65000)
def run(browser,url,mobile=False):
    p=open_page(browser,url+'#plan',width=390 if mobile else 1366,height=844 if mobile else 768)
    p.set_default_timeout(48000)
    prefix='Mobile' if mobile else 'Desktop'
    p.wait_for_selector('.directoryButton')
    expect(p.locator('.waitmap')).to_have_count(0)
    screenshot(p,prefix+'-Planner')
    open_picker(p,'[aria-label="Browse From"]')
    dialog=p.locator('dialog.directory')
    filters=dialog.locator('.dirFilters select')
    assert len(filters.first.locator('option').all_text_contents())==26
    screenshot(p,prefix+'-Districts')
    if not mobile:
        for district,n in sorted(dists.items()):
            filters.first.select_option(district)
            expect(dialog.locator('.dirMeta > span')).to_have_text(f'{n:,} results')
            expect(dialog.locator('.dirRow').first).to_contain_text(district)
        log('All 25 district totals match',sum(dists.values()),'points')
    filters.first.select_option('Matara');filters.last.select_option('Sights')
    expect(dialog.locator('.dirMeta > span')).to_have_text(str(sights['Matara'])+' results')
    screenshot(p,prefix+'-Matara-Map')
    dialog.locator('.dirRow').first.click()
    expect(dialog.locator('.dirChoice')).to_contain_text('Star Fort')
    screenshot(p,prefix+'-Star-Fort')
    dialog.locator('.dirActs .dirPrimary').click()
    expect(p.locator('[aria-label=From]')).to_have_value('Star Fort')
    assert read(p)['from']=='star'
    open_picker(p,'[aria-label="Browse To"]')
    filters.first.select_option('Nuwara Eliya')
    filters.last.select_option('Areas')
    dialog.locator('.dirRow').first.click()
    dialog.locator('.dirActs .dirPrimary').click()
    route_ready(p)
    assert read(p)['to']=='nuwaraeliya'
    press(p,'Edit route')
    open_picker(p,'[aria-label="Browse From"]')
    assert read(p)['from']=='star'
    address=dialog.locator('.dirQuery input')
    address.fill('5.94782, 80.54829')
    address.press('Enter')
    expect(dialog.locator('.matchNote')).to_contain_text('4 m')
    expect(dialog.locator('.pickDetails')).to_contain_text('Map pin')
    assert read(p)['from']=='star'
    expect(dialog.locator('.dirActs .dirPrimary')).to_be_disabled()
    expect(dialog.locator('select.roadChoices option')).to_have_count(3)
    dialog.locator('label.confirmRoad input').check()
    screenshot(p,prefix+'-Location')
    dialog.locator('.dirActs .dirPrimary').click()
    route_ready(p)
    assert not read(p)['from'] and read(p)['to']=='nuwaraeliya'
    p.locator('.body-scroll label.check input').first.check()
    assert read(p)['from']=='@8054829,594782' and '8054829' not in p.url
    screenshot(p,prefix+'-pin-Route')
    log(prefix,'confirmed pin and road offset',p.locator('.routeSummary').first.inner_text().split('\n')[:6])
    open_picker(p)
    expect(dialog.locator('.dirRoles button[aria-pressed=true]')).to_contain_text('Add stop')
    filters.last.select_option('Transport')
    filters.first.select_option('Badulla')
    dialog.locator('.dirMeta button').first.click()
    expect(dialog.locator('.dirRow').first).to_be_visible()
    dialog.locator('.dirRow').first.click()
    dialog.locator('.dirActs .dirPrimary').click()
    route_ready(p)
    p.wait_for_function("JSON.parse(localStorage.getItem('pc-draft-v2')).stops.length===1")
    assert len(read(p)['stops'])==1 and read(p)['stops'][0]['id'].startswith('t')
    log(prefix,'district, area, sight, transport, start, destination and stop all selected')
    if not mobile:
        p.reload()
        route_ready(p)
        assert read(p)['from']=='@8054829,594782'
        press(p,'Edit route')
        open_picker(p)
        expect(dialog.locator('option[value="Along the way"]')).to_be_attached()
        filters.last.select_option('Along the way')
        expect(dialog.locator('.dirSection')).to_contain_text('travel order')
        expect(dialog.locator('.dirRow').first).to_be_visible()
        p.keyboard.press('Escape')
        expect(dialog).to_have_count(0)
        enter(p,'From','6.92710, 79.86120')
        expect(p.locator('[aria-label=From]')).to_have_value('Map pin')
        assert not read(p)['from']
        p.locator('.body-scroll label.check input').first.check()
        assert read(p)['from']=='@7986120,692710'
        open_picker(p,'[aria-label="Browse From"]')
        dialog.locator('input').fill('Ella Railway Station')
        expect(dialog.locator('.dirRow').first).to_contain_text('Ella Railway Station')
        dialog.locator('.dirRow').first.click()
        press(p,'Nearby')
        expect(dialog.get_by_label('Radius',exact=True)).to_be_visible()
        dialog.get_by_label('Radius',exact=True).select_option('3')
        expect(dialog.locator('.dirSection')).to_contain_text('Closest first')
        dialog.locator('.dirTools button').first.click()
        canvas=dialog.locator('canvas').first;box=canvas.bounding_box()
        canvas.click(position={'x':box['width']*.48,'y':box['height']*.53})
        expect(dialog.locator('.pickTitle')).to_contain_text('Map pin')
        p.keyboard.press('Escape')
        assert read(p)['from']=='@7986120,692710'
        log('Route search, pin refresh persistence, place pin, typed coordinates, radius, cancellation and Escape passed')
    p.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
    try:
        if 'web' in sys.argv or len(sys.argv)==1:run(b,web+'/')
        if 'offline' in sys.argv or len(sys.argv)==1:run(b,standalone,True)
    except Exception:
        traceback.print_exc()
        for c in b.contexts:
            for p in c.pages:
                log(p.locator('body').inner_text()[-660:])
                if os.getenv('DIAGNOSTICS'):p.screenshot(path=os.environ.get('DIAGNOSTICS'),timeout=60000)
        raise
    finally:
        log('Browser errors',harness.errors,'external calls',harness.external)
        b.close()
        harness.server.shutdown()
    assert not harness.errors and not harness.external
