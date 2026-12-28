"""District-based endpoints, reverse stop discovery, removal and undo."""
import browser as a
from browser import web,read,expect,press,os,sync_playwright
a.errors=[];a.external=[]
expect.set_options(timeout=45000)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
 p=a.open_page(b,web+'/#plan')
 p.set_default_timeout(45000)
 def verify(ids):
  expect(p.locator('.routeSummary')).to_be_visible()
  expect(p.locator('.waitmap')).to_have_count(0)
  p.wait_for_function("ids=>JSON.stringify(JSON.parse(localStorage.getItem('pc-draft-v2')).stops.map(x=>x.id))===JSON.stringify(ids)",arg=ids)
  r=read(p)
  assert r['to']=='colombo' and r['from']=='matara'
  print('Route',ids,'ETA',p.locator('.routeSummary').inner_text().replace('\n',' '),flush=True)
 for role,where in [('From','Matara'),('To','Colombo')]:
  press(p,'Browse '+role)
  d=p.locator('dialog.directory')
  d.locator('.dirFilters select').first.select_option(where)
  d.locator('.dirFilters select').last.select_option('Areas')
  expect(d.locator('.dirRow').first).to_contain_text(where)
  d.locator('.dirRow').first.click()
  d.locator('.dirActs .dirPrimary').click()
 verify([])
 expect(p.locator('.railCards')).to_be_visible()
 press(p,'15 min')
 p.wait_for_function("JSON.parse(localStorage.getItem('pc-draft-v2')).budget===15")
 expect(p.locator('.eyetime').last).to_contain_text('15 min')
 press(p,'Any time')
 for id,order in [('w195275709',['w195275709']),('light',['light','w195275709'])]:
  p.locator('.railCards [data-id="'+id+'"] button').first.click()
  expect(p.locator('.visitedTime b')).to_be_visible()
  press(p,'Add stop')
  verify(order)
 eta=p.locator('.routeSummary').inner_text()
 press(p,'My route (2)')
 p.locator('button[title="Lock stop"]').first.click()
 expect(p.locator('[title="Remove stop"]').first).to_be_disabled()
 p.locator('[title="Remove stop"]').last.click()
 verify(['light'])
 press(p,'Undo')
 verify(['light','w195275709'])
 expect(p.locator('.routeSummary')).to_have_text(eta,use_inner_text=True)
 assert read(p)['stops'][0]['locked']
 p.set_viewport_size(dict(width=683,height=384))
 expect(p.locator('.routeSummary')).to_be_visible()
 press(p,'Preview journey')
 press(p,'Skip to arrival')
 expect(p.locator('.previewCard')).to_contain_text('Colombo')
 print('Reduced viewport, arrival, errors, outside requests',a.errors,a.external,flush=True)
 assert not a.errors and not a.external
 p.close();b.close();a.server.shutdown()
