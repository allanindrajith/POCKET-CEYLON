"""Capture the full Colombo and Pettah discovery flow without using the network for the file build."""
import browser as a
from browser import sync_playwright, ROOT, open_page, web, standalone, os, expect, press
a.errors=[];a.external=[]
expect.set_options(timeout=55000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
    try:
        for name,w,h,url in [('Desktop',1366,768,web+'/'),('Phone',390,844,standalone)]:
            p=open_page(b,url+'#area/colombo',width=w,height=h)
            p.set_default_timeout(55000)
            def scene(i):
                p.mouse.move(1,1)
                p.wait_for_function("Number(document.querySelector('.diorama.done canvas')?.dataset.frames)>0")
                expect(p.locator('.waitmap')).to_have_count(0)
                p.wait_for_timeout(520)
                p.screenshot(path=str(ROOT/'screenshots'/(name+'-'+i+'.jpg')),quality=92)
                print(name,i,flush=True)
            expect(p.locator('.shelf button')).to_have_count(5)
            scene('20-Colombo')
            p.locator('.chipbar button').nth(1).click()
            expect(p.locator('.desk h2')).to_have_text('Pettah')
            scene('21-Pettah')
            press(p,'Road map')
            expect(p.locator('.waitmap')).to_have_count(0)
            p.locator('[data-item="main"] .rowmain').click()
            expect(p.locator('.placeH')).to_have_text('Main Street')
            press(p,'Bookmark Main Street')
            p.keyboard.press('Escape')
            expect(p.locator('.desk h2')).to_have_text('Pettah')
            print(name,'Main Street, bookmark and Back OK')
            p.close()
    finally:
        b.close()
        a.server.shutdown()
        print('Errors',a.errors,'outside requests',a.external)
    assert not a.errors and not a.external
