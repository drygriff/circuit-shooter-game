// Optional local recorder. Serves only this game and a write-only run endpoint.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
const directory = path.dirname(fileURLToPath(import.meta.url))
const maxBytes = 2 * 1024 * 1024
export function serve(game, dir = path.join(directory, 'runs'), port = 5173, open = false) {
  const sink = '/runs/' + randomBytes(16).toString('hex')
  const saved = new Map()
  let origin
  const server = http.createServer(async (req, res) => {
    function reply(status, body = '') {
      res.writeHead(status)
      res.end(body)
    }
    try {
      if ('http://' + req.headers.host !== origin) return reply(403)
      if (req.method === 'GET' && req.url === '/') {
        const html = await game()
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('X-Frame-Options', 'DENY')
        return reply(200, html.replace('<head>', '<head><meta name="local-run-sink" content="' + sink + '">'))
      }
      if (req.url === '/favicon.ico') return reply(204)
      if (
        req.method !== 'POST' ||
        req.url !== sink ||
        req.headers.origin !== origin ||
        req.headers['content-type'] !== 'application/json'
      )
        return reply(403)
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > maxBytes) return reply(413)
        chunks.push(chunk)
      }
      const row = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if (
        !row ||
        row.kind !== 'play' ||
        row.schema !== 1 ||
        typeof row.id !== 'string' ||
        !/^[a-f0-9]{32}$/.test(row.id) ||
        !Number.isSafeInteger(row.revision) ||
        row.revision < 1 ||
        !Array.isArray(row.waves) ||
        !Array.isArray(row.builds) ||
        !['death', 'abandoned', 'interrupted'].includes(row.outcome)
      )
        return reply(400)
      const prev = saved.get(row.id)
      if (prev && (prev.revision >= row.revision || prev.final)) return reply(204)
      fs.mkdirSync(dir, { recursive: true })
      const file = path.join(dir, row.id + '.json')
      if (!prev && fs.existsSync(file)) return reply(409)
      const tmp = file + '.tmp'
      fs.writeFileSync(tmp, JSON.stringify(row))
      fs.renameSync(tmp, file)
      saved.set(row.id, { revision: row.revision, final: row.outcome !== 'interrupted' })
      reply(204)
    } catch (error) {
      if (!(error instanceof SyntaxError)) console.error(error.message)
      reply(error instanceof SyntaxError ? 400 : 500)
    }
  })
  function retryBusyPort(error) {
    if (error.code !== 'EADDRINUSE') throw error
    console.log('Port 5173 is busy. Using an available local port instead.')
    server.listen(0, '127.0.0.1')
  }
  if (port === 5173) server.once('error', retryBusyPort)
  server.once('listening', () => {
    server.off('error', retryBusyPort)
    origin = 'http://127.0.0.1:' + server.address().port
    console.log(
      'Dead Circuit ' + origin + '\nLocal run folder: ' + dir + '\nKeep this window open while playing.',
    )
    if (open && process.platform === 'win32')
      execFile('explorer.exe', [origin], { windowsHide: true }, () => {})
  })
  server.listen(port, '127.0.0.1')
  return server
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = path.join(directory, 'Dead Circuit.html')
  serve(
    () =>
      fs.readFileSync(fs.existsSync(html) ? html : path.join(directory, 'dist', 'Dead Circuit.html'), 'utf8'),
    undefined,
    5173,
    process.argv.includes('--open'),
  )
}
