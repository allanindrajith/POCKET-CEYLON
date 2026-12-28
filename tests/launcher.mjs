import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const port = 14178
const url = 'http://127.0.0.1:' + port + '/'
const app = spawn(process.execPath,['scripts/local.mjs'],{
 env:{...process.env, POCKET_CEYLON_PORT:String(port)},
 stdio:['ignore','pipe','inherit']
})
try{
 const [message]=await Promise.race([once(app.stdout,'data'),once(app,'exit').then(()=>{throw Error('Launcher failed')})])
 assert.ok(message.toString().includes(url))
 const page = await fetch(url)
 assert.equal(page.status,200)
 assert.equal(page.headers.get('permissions-policy'),'geolocation=()')
 assert.deepEqual(Buffer.from(await page.arrayBuffer()),readFileSync('Pocket-Ceylon-7.2.0.html'))
 assert.equal((await fetch(url+'index.html',{method:'HEAD'})).status,200)
 assert.equal((await fetch(url+'package.json')).status,404)
 assert.equal((await fetch(url+'src/main.jsx')).status,404)
 console.log('Loopback launcher passed. Served the packed HTML byte-for-byte. Source paths excluded.')
}finally{
 app.kill()
}
