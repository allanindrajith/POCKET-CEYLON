"""Offline and production browser regression tests for the audio guide. Set PC72_SHOTS for captures."""
import os, sys
from pathlib import Path
import browser as a
from browser import expect, press, open_page, sync_playwright
a.errors,a.external=[],[]
a.server.handle_error=lambda *_:None
expect.set_options(timeout=35000)
site=a.standalone if '--offline' in sys.argv else a.web+'/'
watch="""
window.players=[]
window.Audio=class extends window.Audio{constructor(...args){super(...args);players.push(this)}}
Object.defineProperty(window,'speechSynthesis',{value:undefined})
"""
def shot(p,title):
    if os.getenv('PC72_SHOTS'):
        p.mouse.move(0,0)
        p.wait_for_timeout(250)
        p.screenshot(path=Path(os.environ['PC72_SHOTS'])/(title+'.jpg'),quality=91)

def open_guide(p,selector,topic):
    p.locator(selector+' .pc-audio-open').first.click()
    expect(p.locator('aside.pc-listen')).to_have_count(1)
    expect(p.locator('.pc-listen-top strong')).to_contain_text(topic)
    p.wait_for_function("()=>players.length && players.at(-1).currentTime>.07 && !players.at(-1).paused")
    assert p.evaluate("""()=>{const r=document.querySelector('.pc-listen').getBoundingClientRect()
                   return r.x>=0&&r.right<=innerWidth+1&&r.y>=0&&r.bottom<=innerHeight+1}""")

def run(b,w,h):
    p=open_page(b, site+'#browse',watch,w,h)
    p.wait_for_selector('#arrival',state='detached')
    press(p,'Wildlife')
    expect(p.locator('.ns-screen[data-model=elephant]')).to_be_visible()
    open_guide(p,'.ns-head','Minneriya')
    press(p,'Pause guide')
    assert p.evaluate("players.at(-1).paused")
    press(p,'Read along')
    expect(p.locator('aside.pc-listen p')).to_contain_text('reservoir')
    press(p,'Playback speed')
    assert p.evaluate('players.at(-1).playbackRate')==1.25
    shot(p,'audio-'+str(w))
    scrub=p.locator('.pc-listen input[type=range]')
    scrub.press('Home')
    scrub.press('ArrowRight')
    assert abs(float(scrub.input_value())-.05)<.01
    press(p,'Play guide')
    press(p,'Replay guide')
    p.wait_for_function("()=>players.length>=2 && players.at(-1).currentTime>.01")
    assert p.evaluate("players.at(-2).paused")
    press(p,'Waterfalls')
    expect(p.locator('aside.pc-listen')).to_have_count(0)
    assert p.evaluate('players.every(x=>x.paused)')
    open_guide(p,'.ns-head','Dunhinda')
    p.keyboard.press('Escape')
    expect(p.locator('aside.pc-listen')).to_have_count(0)
    expect(p.locator('.ns-head .pc-audio-open')).to_be_focused()
    assert p.evaluate('players.every(x=>x.paused)')
    p.goto(site+'#wonders/sri-pada')
    open_guide(p,'.cw-copy','Sri Pada')
    shot(p,'peak-'+str(w))
    press(p,'Close audio guide')
    p.goto(site+'#wonders/leopard')
    expect(p.locator('.cw-copy .pc-audio-open')).to_have_accessible_name('Guide text')
    p.locator('.cw-copy .pc-audio-open').click()
    expect(p.locator('aside.pc-listen p')).to_be_visible()
    expect(p.locator('.pc-listen-play')).to_have_count(0)
    if w>500:
        keys=sorted('/audio/'+f.name for f in (a.ROOT/'public/audio').glob('*.mp3'))
        assert len(keys)==21
        times=p.evaluate("""async keys=>{
          const result=[]
          for(const key of keys) {
            const a=new Audio(window.CEYLON_ASSETS?.[key]||key)
            await new Promise((ok,no)=>{a.onloadedmetadata=ok;a.onerror=()=>no(new Error(key))})
            result.push(a.duration)
          }
          return result
        }""", keys)
        assert len(times)==21 and min(times)>3
        print('All 21 English MP3s decoded, seconds',round(sum(times),1))
    print('Playback, seeking, captions, switching, speed, Escape, text fallback OK at',w,h)
    p.close()

def extras(b):
    # A browser with an installed voice should select only the on-device English voice.
    synth="""window.spoken=[]
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
    const synth=new EventTarget()
    Object.assign(synth,{
        getVoices:()=>[{lang:'en-US',default:true,localService:false},{lang:'en-GB',localService:true}],
        speak(line){spoken.push([line.text,line.voice.lang,line.voice.localService])},
        pause(){spoken.push('pause')},resume(){spoken.push('resume')},cancel(){spoken.push('cancel')}
    })
    Object.defineProperty(window,'speechSynthesis',{value:synth})
    """
    p=open_page(b,site+'#wonders/leopard',synth)
    p.wait_for_selector('#arrival',state='detached')
    p.locator('.cw-copy .pc-audio-open').click()
    expect(p.locator('.pc-listen-info small')).to_contain_text('Device voice')
    assert p.evaluate("spoken[0][1]==='en-GB'&&spoken[0][2]&&spoken[0][0].includes('leopard')")
    press(p,'Pause guide')
    press(p,'Play guide')
    press(p,'Close audio guide')
    assert p.evaluate("spoken.slice(-3).join(',')")== 'pause,resume,cancel'
    p.close()
    if '--offline' not in sys.argv:
        p=open_page(b,site+'#wonders/dunhinda',watch)
        p.wait_for_selector('#arrival',state='detached')
        p.route('**/audio/dunhinda.mp3',lambda route:route.abort())
        p.locator('.cw-copy .pc-audio-open').click()
        expect(p.locator('.pc-listen [role=status]')).to_contain_text('Audio unavailable')
        expect(p.locator('.pc-listen p')).to_contain_text('white column')
        p.unroute('**/audio/dunhinda.mp3')
        press(p,'Play guide')
        p.wait_for_function("()=>players.at(-1).currentTime>.07")
        p.locator('.cw-toolbar [aria-label=Sound]').click()
        expect(p.locator('.pc-listen')).to_have_count(0)
        assert p.evaluate('players.every(x=>x.paused)')
        open_guide(p,'.cw-copy','Dunhinda')
        expect(p.locator('.cw-toolbar [aria-label=Sound]')).to_have_attribute('aria-pressed','false')
        p.close()
        print('Missing MP3, transcript, retry, ambience and narration handover OK')
    print('Simulated device speech uses local English, pause, resume and cancel OK')


with sync_playwright() as sp:
    b=sp.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl','--disable-dev-shm-usage'])
    try:
        run(b,1500,900)
        run(b,390,844)
        extras(b)
        assert not a.errors and not a.external, (a.errors,a.external)
    finally:
        b.close()
