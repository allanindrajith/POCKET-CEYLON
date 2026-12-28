"""Requires npm ci, Node and Python Playwright with Chromium. Run from the project root."""
import argparse, os, subprocess, time, base64, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

args = argparse.ArgumentParser()
args.add_argument("ids", nargs="*")
args.add_argument("--output",type=Path,default=Path('reports/render'))
args.add_argument("--width",type=int,default=720)
args.add_argument("--audit",action="store_true",help="Render a small frame in each detail tier and check every preset and path.")
args.add_argument("--port",type=int,default=5239)
args.add_argument('--cascades',action='store_true',help='Render illustrations for additional falls in Destinations, one preset per site.')
options=args.parse_args()
host='http://127.0.0.1:'+str(options.port)
server=subprocess.Popen(['node','node_modules/vite/bin/vite.js','--host','127.0.0.1','--strictPort','--port',str(options.port)],stdout=subprocess.DEVNULL)
errors=[]
try:
    for _ in range(100):
        if server.poll() is not None: raise RuntimeError('Dev server exited')
        try:
            with urllib.request.urlopen(host, timeout=1) as f:
                if f.status==200: break
        except OSError: time.sleep(.1)
    with sync_playwright() as sp:
        browser=sp.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
        page=browser.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text[:400]) if m.type=='error' else None)
        page.goto(host+'/tests/wonders-studio.html')
        page.wait_for_function('()=>Boolean(window.paint)')
        known=page.evaluate('window.cascades' if options.cascades else 'window.slugs')
        ids=options.ids or known
        if not options.audit:options.output.mkdir(exist_ok=True,parents=True)
        for item in ids:
            if item not in known: raise ValueError(item)
            stamp={'spotted-deer':4.25,'sambar':4.35,'sloth-bear':4.6,'elephant':2.1,'blue-whale':.5,'dolphin':.45}.get(item,1.36)
            width=272 if options.audit else options.width
            special = item in ['elephant','leopard','sloth-bear','macaque','spotted-deer','sambar','peafowl','junglefowl','crocodile','dolphin','blue-whale','turtle','ravana','aberdeen','st-clairs','bopath','dunhinda','diyaluma','bambarakanda','devon']
            for j,angle in enumerate([0,.83] if options.audit else [0] if options.cascades else [0,0,0] if special else [0,1.48,3.14]):
                frame=page.evaluate('a=>window.paint(...a)',[item,width,round(width*.608),angle,stamp,j if special and not options.audit else 0,bool(options.cascades or j and options.audit)])
                img=base64.b64decode(frame.pop('pixels'))
                assert len(img)>350 and img[8:12]==b'WEBP'
                if not options.audit:
                    (options.output/(item+('' if j==0 else '-v'+str(j))+'.webp')).write_bytes(img)
                print(item,j,frame,flush=True)
        browser.close()
    assert not errors,errors
    print(len(ids),'models, all camera definitions, animation transforms and paths checked.')
finally:
    server.terminate()
    server.wait()
