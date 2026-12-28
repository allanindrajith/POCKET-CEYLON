"""Pose audit using real scene objects via the Vite source server. No GPU required."""
from playwright.sync_api import sync_playwright
import os, subprocess, sys, time, urllib.request

port = int(os.getenv('POSE_PORT','5455'))
url = 'http://127.0.0.1:'+str(port)
server = subprocess.Popen(['node','node_modules/vite/bin/vite.js','--host','127.0.0.1','--strictPort','--port',str(port)],stdout=subprocess.DEVNULL)
try:
    for _ in range(100):
        if server.poll() is not None: raise RuntimeError('Vite exited')
        try:
            with urllib.request.urlopen(url,timeout=1) as f:
                if f.status==200: break
        except OSError: time.sleep(.1)
    with sync_playwright() as sp:
        b=sp.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--disable-webgl'])
        p=b.new_page()
        p.goto(url)
        rows=p.evaluate("""async ()=>{
          const {create}=await import('/src/wonders/create.js')
          const {behaviours,optionsFor}=await import('/src/wonders/behaviour.js')
          const rows=[]
          for (const id of Object.keys(behaviours)){
            const s=create(id,true)
            try{
              s.update(0)
              s.scene.updateMatrixWorld(true)
              const feet=[],roots=[],bones=[]
              s.scene.traverse(o=>{
                if(o.name==='paw') feet.push([o,o.matrixWorld.clone()])
                if(o.isBone && o.parent===s.scene)roots.push([o,o.position.clone()])
                if(o.isBone)bones.push([o,o.matrixWorld.clone()])
              })
              if(!roots.length)throw Error(id+' has no anchored root')
              if(id==='elephant'&&feet.length!==8)throw Error('Missing calf or adult contacts')
              let moved=false,t=0,frames=0
              for(const action of optionsFor(id)) {
                for(const dt of [0,.06,.24,.5,.8,.85,1.3,.9,2.1]){
                  s.update(t+=dt,{action})
                  s.scene.updateMatrixWorld(true)
                  s.scene.traverse(o=>{
                    if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(id+' invalid transform')
                  })
                  for(const [o,m] of feet){
                    if(!o.matrixWorld.equals(m)) throw Error(id+' displaced paw on '+action)
                  }
                  for(const [o,v] of roots){
                    if(o.position.x!==v.x||o.position.z!==v.z)throw Error(id+' travelled on '+action)
                  }
                  if(bones.some(([o,m])=>!o.matrixWorld.equals(m))) moved=true
                  frames++
                }
              }
              if(!moved) throw Error(id+' no motion')
              rows.push([id,feet.length,frames])
            }finally{s.free()}
          }
          return rows
        }""")
        assert len(rows)==12
        for row in rows: print(row)
        print('Anchors stayed fixed through',sum(x[2] for x in rows),'poses. All transforms finite.')
        b.close()
finally:
    server.terminate()
    server.wait(timeout=6)
