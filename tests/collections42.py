"""Check the new filters and photo cards at three language settings and six viewports."""
import browser as h
from browser import web, standalone, expect, os, sync_playwright
import sys
h.errors=[];h.external=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
    p=h.open_page(b,(standalone if '--offline' in sys.argv else web+'/')+'#browse')
    expect(p.locator('.browse4')).to_be_visible()
    expect(p.locator('.diorama.done')).to_be_visible()
    errors=[]
    for width,height in [(320,640),(390,844),(784,393),(820,1150),(1366,768),(1920,1080)]:
        p.set_viewport_size(dict(width=width,height=height))
        for lang in ['en','si','ta']:
            p.locator('select.lang').select_option(lang)
            p.wait_for_timeout(360)
            p.evaluate('()=>document.fonts.ready.then(()=>true)')
            problems=p.evaluate("""()=>{
              const nodes=[...document.querySelectorAll('.tile42,.collections42 button,.head42 button,.browse4 .pair button')]
              const overflow=nodes.filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)
              const out=nodes.filter(e=>e.getBoundingClientRect().right>innerWidth||e.getBoundingClientRect().left<0)
              return [...new Set([...overflow,...out])].map(el=>el.textContent+' '+el.clientWidth+'x'+el.clientHeight+' scroll '+el.scrollWidth+'x'+el.scrollHeight)
            }""")
            print(width,height,lang,problems)
            if problems:errors.append((width,height,lang,problems))
    print('Failures',errors,'errors',h.errors,'external',h.external)
    b.close()
    assert not errors and not h.errors and not h.external

