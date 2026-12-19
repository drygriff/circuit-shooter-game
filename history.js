// Keep one record per run. Checkpoints are replaced by the terminal snapshot.
// Gameplay never awaits a write. No network requests in the standalone build.
import { RunStats } from './telemetry.js'

const version = document.documentElement.dataset.version
const endpoint = document.querySelector('meta[name="local-run-sink"]')?.content
const loopback = location.hostname === '127.0.0.1' && /^\/runs\/[a-f0-9]{32}$/.test(endpoint)
const memory = new Map()
let opening,
  warned = false
function warn(error) {
  if (!warned) console.warn('Run archive could not be saved. Shift+F8 exports available runs.', error)
  warned = true
}
function database() {
  return (opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('dead-circuit-runs', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('runs', { keyPath: 'id' }).createIndex('started', 'started')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('History unavailable'))
  }))
}
async function persist(snapshot) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('runs', 'readwrite')
    const store = tx.objectStore('runs')
    store.put(snapshot)
    const req = store.index('started').getAllKeys()
    req.onsuccess = () => {
      for (const key of req.result.slice(0, -120)) store.delete(key)
    }
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error)
  })
}
export async function exportHistory() {
  const all = new Map()
  try {
    const db = await database()
    const rows = await new Promise((resolve, reject) => {
      const r = db.transaction('runs').objectStore('runs').getAll()
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })
    for (const data of rows) all.set(data.id, data)
  } catch (error) {
    warn(error)
  }
  for (const [id, row] of memory) all.set(id, row)
  const url = URL.createObjectURL(new Blob([JSON.stringify([...all.values()])], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'dead-circuit-runs-' + Date.now() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function tracking() {
  const stats = new RunStats(version, navigator.webdriver ? 'automated' : 'play')
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  const started = Date.now()
  let revision = 0,
    finished = false,
    next = 15
  function save(run, outcome = 'interrupted') {
    if (finished || !run) return
    finished = outcome !== 'interrupted'
    next = run.time + 15
    try {
      const data = { ...stats.snapshot(run, outcome), id, started, revision: ++revision }
      // Freeze the snapshot before yielding back to the simulation.
      const text = JSON.stringify(data, (_, v) =>
        typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10000) / 10000 : v,
      )
      const row = JSON.parse(text)
      memory.set(id, row)
      if (memory.size > 120) memory.delete(memory.keys().next().value)
      persist(row).catch(warn)
      if (loopback && row.kind === 'play') {
        fetch(endpoint, {
          method: 'POST',
          mode: 'same-origin',
          redirect: 'error',
          headers: { 'Content-Type': 'application/json' },
          body: text,
          keepalive: text.length < 55000,
        })
          .then((r) => {
            if (!r.ok) warn(new Error('Local recorder returned ' + r.status))
          })
          .catch(warn)
      }
    } catch (error) {
      warn(error)
    }
  }
  return {
    stats,
    save,
    checkpoint(run) {
      if (run.time >= next) save(run)
    },
  }
}
