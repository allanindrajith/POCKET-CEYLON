"""Additional interaction checks for the local production build."""
import browser as bench
from browser import sync_playwright, os, web, expect
import json
from pathlib import Path
bench.errors=[]
bench.external=[]
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl'])
p=bench.open_page(b,web)
p.set_default_timeout(40000)
p.locator('.wide-nav button').nth(1).click()
p.wait_for_selector('.pcField')
expect(p.locator('.waitmap')).to_have_count(0)
bench.press(p,'Filters')
districts=p.locator('select[aria-label=District] option').all_text_contents()[1:]
assert len(districts)==25
for d in districts:
 p.locator('select[aria-label=District]').select_option(d)
 assert p.locator('.pcRow').count()>=2,d
 p.locator('.pcRow .rowmain').first.click()
 p.wait_for_selector('.shelf')
 assert p.locator('.pcRow').count()>=5,d
 p.keyboard.press('Escape')
 p.wait_for_selector('.pcField')
 assert p.locator('select[aria-label=District]').input_value()==d
print('districts',len(districts),'and restored filters',flush=True)
def click(p,name):p.get_by_role("button",name=name,exact=True).filter(visible=True).first.click(timeout=40000)
p.locator('.wide-nav button').nth(2).click()
p.locator('.sampleRoute').filter(has_text='Matara → Nuwara Eliya').click()
p.wait_for_selector('.routeSummary')
if not p.get_by_role('button',name='Reverse journey').count():click(p,'Edit route')
p.get_by_role('button',name='Reverse journey').click()
if not p.get_by_role('button',name='Reverse journey').count():click(p,'Edit route')
p.get_by_role('button',name='Reverse journey').click()
p.wait_for_selector('.routeSummary')
print('reversal',p.locator('.routeSummary').inner_text(),flush=True)
p.locator('summary').filter(has_text='After arrival').click()
p.locator('[data-item="lake"] .rowmain').click()
p.locator('summary').filter(has_text='Explore after arrival').click()
click(p,'Next morning')
p.wait_for_selector('.routeSummary')
print('morning',p.locator('.routeSummary').inner_text(),flush=True)
assert '+1d' in p.locator('.routeSummary').inner_text()
click(p,'My route (2)')
assert 'Day 2' in p.locator('.visitStep').first.inner_text()
p.locator('.wide-nav button').nth(1).click()
p.locator('.pcField input').fill('Petta street');p.locator('.pcField input').press('Enter')
p.locator('.guideStrip').click();p.locator('.walkCard').first.click()
p.wait_for_selector('.routeSummary')
p.locator('summary').filter(has_text='Shorten this walk').click()
click(p,'Find a shorter walk');click(p,'Use shorter walk')
p.wait_for_selector('.routeSummary')
print('shorter',p.locator('.routeSummary').inner_text(),flush=True)
for _ in range(4):
 p.keyboard.press('Escape');p.wait_for_timeout(390)
p.wait_for_selector('.routeSummary')
assert '+1d' in p.locator('.routeSummary').inner_text()
print('Restored earlier drive after taking a city walk',flush=True)
p.locator('.wide-nav button').nth(3).click()
click(p,'Edit')
with p.expect_download() as d: click(p,'JSON')
path=d.value.path()
assert json.load(open(path))['trip']['stops'][-1]['id']=='lake'
click(p,'Saved trips 0')
p.locator('input[type=file]').set_input_files({'name':'test.json','mimeType':'application/json','buffer':Path(path).read_bytes()})
p.wait_for_timeout(250)
assert p.locator('button').filter(has_text='Saved trips 1').count()
print('JSON export import OK',flush=True)
assert not bench.errors and not bench.external
b.close()
pw.stop()
bench.server.shutdown()
