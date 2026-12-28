// A fixed loopback origin keeps the same browser draft between sessions.
// Only the packed document and an empty favicon response are served.
import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { spawn } from 'node:child_process'
const file = new URL('../Pocket-Ceylon-7.2.0.html', import.meta.url)
let length
try {
  length = statSync(file).size
} catch {
  console.error('The standalone HTML is missing. Run npm ci and npm run offline first.')
  process.exit(1)
}
const port = Number(process.env.POCKET_CEYLON_PORT || 4178)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Choose an unprivileged port.')
const host = '127.0.0.1:' + port
const url = 'http://' + host + '/'
const server = createServer((req, res) => {
  if (
    req.headers.host !== host ||
    !['GET', 'HEAD'].includes(req.method) ||
    !['/', '/index.html', '/favicon.ico'].includes(req.url)
  ) {
    res.writeHead(404)
    res.end()
    return
  }
  if (req.url === '/favicon.ico') {
    res.writeHead(204)
    res.end()
    return
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': length,
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'geolocation=()',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  })
  if (req.method === 'HEAD') return res.end()
  const stream = createReadStream(file)
  stream.on('error', () => res.destroy())
  res.on('close', () => stream.destroy())
  stream.pipe(res)
})
server.on('error', (err) => {
  console.error(
    err.code === 'EADDRINUSE'
      ? 'Port in use. Close your other Pocket Ceylon launcher or change POCKET_CEYLON_PORT.'
      : err.message,
  )
  process.exitCode = 1
})
server.listen(port, '127.0.0.1', () => {
  console.log('Open ' + url + ' in your browser. Keep this window open. Press Ctrl+C to stop.')
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    const child = spawn('explorer.exe', [url], { stdio: 'ignore', detached: true })
    child.on('error', () => console.log('Open the local address above manually.'))
    child.unref()
  }
})
