"""Use Python Playwright after npm run build or npm run offline."""
from pathlib import Path
import os, sys, json, tempfile, traceback
import browser as a
from browser import press, expect, open_page, read, route_ready, sync_playwright

a.errors,a.external=[],[]
a.server.handle_error=lambda *_:None
expect.set_options(timeout=50000)
where=a.standalone if '--offline' in sys.argv else a.web+'/'
gl='--gl' in sys.argv
proof=os.getenv('PC71_SHOTS')
saved=json.loads((a.ROOT/'examples/Matara-Jaffna.json').read_text())['trip']
coast=json.loads((a.ROOT/'examples/Matara-Colombo.json').read_text())['trip']
def boot(b,fragment,draft=None,w=1500,h=900):
    js="if(!localStorage.getItem('pc-draft-v2'))localStorage.setItem('pc-draft-v2',JSON.stringify("+json.dumps(draft)+"));" if draft else ''
    p=open_page(b,where+fragment,js,w,h)
    p.set_default_timeout(48000)
    p.on('console',lambda m:a.errors.append(m.text[:300]) if 'shader error' in m.text.lower() else None)
    p.wait_for_selector('#arrival',state='detached')
    return p
def shot(p,name):
    if proof:
        p.mouse.move(0,0)
        p.wait_for_timeout(600)
        p.screenshot(path=Path(proof)/(name+'.jpg'),quality=90)
def render(p,model):
    stage=p.locator('.ns-screen[data-model="'+model+'"]')
    expect(stage).to_have_attribute('data-status','ready' if gl else 'error')
    expect(p.locator('.ns-screen')).to_have_count(1)
    expect(p.locator('.worldpane .geo,.worldpane .diorama,.worldpane .localSight')).to_have_count(0)
    expect(p.locator('.ns-render canvas')).to_have_count(int(gl))
    return p.locator('.ns-render canvas') if gl else p.locator('.ns-zoomphoto img')
def revised(b,folder):
    p=boot(b,'#plan',saved)
    route_ready(p)
    expect(p.locator('.routeSummary').first).to_contain_text('563.5 km')
    press(p,'Edit route')
    f=p.get_by_label('To',exact=True).first
    f.fill('Colombo')
    f.press('Enter')
    if p.get_by_role('button',name='Done',exact=True).count():press(p,'Done')
    route_ready(p)
    expect(p.locator('.routeSummary').first).to_contain_text('166.1 km')
    assert read(p)['to']=='colombo' and not read(p)['stops']
    expect(p.locator('.detour71')).to_contain_text('Galewela Fair')
    expect(p.locator('.raisedPin[data-spot=matara]')).to_be_visible()
    expect(p.locator('.raisedPin[data-spot=colombo]')).to_be_visible()
    expect(p.locator('.raisedPin[data-spot=w503005407]')).to_have_count(0)
    shot(p,'direct')
    press(p,'Restore all 5')
    route_ready(p)
    expect(p.locator('.routeSummary').first).to_contain_text('431.2 km')
    expect(p.locator('.detour71')).to_contain_text('Galewela Fair')
    press(p,'Keep 4 on the way')
    route_ready(p)
    expect(p.locator('.routeSummary').first).to_contain_text('171.2 km')
    assert [s['id'] for s in read(p)['stops']]==[s['id'] for s in coast['stops']]
    expect(p.locator('.raisedPin[data-spot=matara]')).to_be_visible()
    expect(p.locator('.raisedPin[data-spot=colombo]')).to_be_visible()
    shot(p,'coastal')
    press(p,'Road map')
    p.wait_for_selector('.waitmap',state='detached')
    expect(p.locator('.worldpane .geo').first).to_be_visible()
    count=int(p.locator('.worldpane .geo canvas').first.get_attribute('data-pin-count'))
    assert 6<=count<=23,count
    shot(p,'roads')
    press(p,'Undo')
    route_ready(p)
    assert len(read(p)['stops'])==5
    p.locator('.detour71 button').filter(has_text='Direct route').click()
    route_ready(p)
    expect(p.locator('.routeSummary').first).to_contain_text('166.1 km')
    assert not read(p)['stops']
    press(p,'3D route')
    expect(p.locator('.raisedPin[data-spot=colombo]')).to_be_visible()
    p.close()
    print('Endpoint edit, stale stops, road and 3D route, restore, keep four, Undo and direct passed.',flush=True)
    p=boot(b,'#plan',coast)
    route_ready(p)
    card=p.locator('.guide-photos').first
    expect(card.locator('summary')).to_contain_text('6 / 6')
    def pdf(name):
        with p.expect_download(timeout=85000) as event:
            p.locator('.pdfAction').first.click()
        target=folder/(name+'.pdf')
        event.value.save_as(target)
        raw=target.read_bytes()
        assert raw.startswith(b'%PDF-1.7')
        assert raw.count(b'https://www.openstreetmap.org/?mlat='.hex().encode())==6
        assert raw.count(b'https://commons.wikimedia.org/wiki/File:'.hex().encode())>=5
        return raw
    raw=pdf('Matara-Colombo')
    assert b'Galle_Fort_Light_House.jpg'.hex().encode() in raw
    assert 'Pocket Ceylon illustration'.encode('utf-16-be').hex().encode() not in raw
    if os.getenv('PC71_PDF'):
        Path(os.getenv('PC71_PDF')).write_bytes(raw)
    card.locator('summary').click()
    with p.expect_file_chooser() as upload:
        card.locator('.guide-photo-row button').first.click()
    upload.value.set_files(a.ROOT/'public/art/pc71-7.webp')
    expect(card).to_contain_text('Your photo')
    shot(p,'photo-picker')
    raw=pdf('User-photo')
    assert 'Personal photograph'.encode('utf-16-be').hex().encode() in raw
    assert 'data:image' not in p.evaluate('JSON.stringify(localStorage)')
    card.locator('button[aria-label^="Remove photo"]').click()
    expect(card).not_to_contain_text('Your photo')
    p.close()
    print('Six photo guide, six map links, personal photo replacement, removal and local-only memory passed.',flush=True)
def explore(b,w=1500,h=900):
    p=boot(b,'#browse',coast,w,h)
    draft=read(p)
    phone=w<500
    if not phone:
        p.wait_for_selector('.diorama.done')
        for _ in range(3):press(p,'Zoom in')
        expect(p.locator('.natureBadge:visible').first).to_be_visible()
        shot(p,'island')
    press(p,'Wildlife')
    canvas=render(p,'elephant')
    shot(p,'wildlife'+('-phone' if phone else ''))
    attribute='data-orbit' if gl else 'style'
    before=canvas.get_attribute(attribute)
    press(p,'Zoom in')
    expect(canvas).not_to_have_attribute(attribute,before)
    if gl:
        press(p,'Reset view')
        p.wait_for_timeout(500)
        before=canvas.get_attribute(attribute)
        box=canvas.bounding_box()
        x=box['x']+box['width']*.44
        y=box['y']+box['height']*.48
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+87,y+17,steps=4);p.mouse.up()
        expect(canvas).not_to_have_attribute(attribute,before)
        press(p,'Calf')
        p.locator('.ns-angles select').select_option('Drink')
        press(p,'Pause animation')
    if phone:
        press(p,'Expand view');shot(p,'full-view')
        press(p,'Exit full view')
    press(p,'Photo')
    expect(p.locator('.ns-zoomphoto img')).to_be_visible()
    p.wait_for_function("document.querySelector('.ns-zoomphoto img')?.naturalWidth>300")
    shot(p,'photo'+('-phone' if phone else ''))
    press(p,'3D view')
    p.locator('[data-study=leopard]').click()
    render(p,'leopard')
    press(p,'Waterfalls')
    render(p,'dunhinda')
    shot(p,'waterfalls'+('-phone' if phone else ''))
    if gl:
        press(p,'Pool view')
        p.locator('.ns-angles select').select_option('1.45')
    p.locator('[data-study=ravana]').click()
    render(p,'ravana')
    assert read(p)==draft
    p.locator('[data-item=n2141657994] .rowmain').first.click()
    render(p,'cascade-n2141657994')
    expect(p.locator('.placeH')).to_be_visible()
    p.go_back()
    render(p,'ravana')
    assert read(p)==draft and not p.evaluate('Object.keys(localStorage).some(k=>k.includes("wonders"))')
    p.close()
    print('Nature filters, elephant, water, zoom, photo, details, Back, unchanged trip and Wonders at',w,h,flush=True)
with sync_playwright() as sp,tempfile.TemporaryDirectory() as tmp:
    flags=['--disable-webgl'] if not gl else ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
    b=sp.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=flags+['--disable-dev-shm-usage'])
    try:
        if '--nature-only' not in sys.argv:revised(b,Path(tmp))
        if '--route-only' not in sys.argv:
            explore(b);explore(b,390,844)
        assert not a.errors and not a.external,(a.errors,a.external)
        print('No uncaught errors or external requests.')
    except:
        print(a.errors,a.external,flush=True)
        if b.contexts:shot(b.contexts[-1].pages[-1],'failure')
        raise
    finally:b.close()
