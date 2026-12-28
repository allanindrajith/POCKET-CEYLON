"""Exercise the local npm commands on a clean extraction. Uses unused loopback ports."""
from playwright.sync_api import sync_playwright, expect
import os,shutil,time,subprocess,urllib.request,socket,signal
def run(b,script):
    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        port=s.getsockname()[1]
    url='http://127.0.0.1:'+str(port)+'/'
    proc=subprocess.Popen([shutil.which('npm'),'run',script,'--','--host','127.0.0.1','--port',str(port),'--strictPort'],start_new_session=True,stdout=subprocess.DEVNULL)
    try:
        for _ in range(80):
            try:
                with urllib.request.urlopen(url,timeout=1) as res:
                    if res.status==200:break
            except OSError:time.sleep(.25)
        errors=[]
        p=b.new_page(viewport={'width':1366,'height':768},reduced_motion='reduce')
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        expect(p.locator('main.ready')).to_be_visible(timeout=45000)
        p.get_by_role('button',name='Destinations',exact=True).click()
        expect(p.locator('[data-featured=lion]')).to_be_visible(timeout=45000)
        p.get_by_role('button',name='New guides',exact=True).click()
        expect(p.locator('.browseCount')).to_contain_text('105')
        print(script,p.title(),'105 guides','page errors',errors)
        assert not errors
        p.close()
    finally:
        if os.name=='nt':subprocess.run(['taskkill','/F','/T','/PID',str(proc.pid)],check=False)
        else:os.killpg(proc.pid,signal.SIGTERM)
        proc.wait(timeout=12)
with sync_playwright()as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
    run(b,'dev')
    run(b,'preview')
    b.close()

