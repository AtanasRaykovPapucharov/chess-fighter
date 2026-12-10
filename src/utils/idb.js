/**
 * Минимална обвивка над IndexedDB (ключ -> стойност).
 * Повторенията са големи (всички ходове и удари), затова не са в localStorage.
 * Ако IndexedDB липсва (стар браузър, частен режим), всичко връща null/false.
 */
const DB = 'chess-fighter'
const STORE = 'kv'
let dbp = null

function open() {
  if (dbp) return dbp
  dbp = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null)
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbp
}

function run(mode, fn) {
  return open().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve(null)
        try {
          const tx = db.transaction(STORE, mode)
          const req = fn(tx.objectStore(STORE))
          tx.oncomplete = () => resolve(req ? req.result : true)
          tx.onerror = tx.onabort = () => resolve(null)
        } catch {
          resolve(null)
        }
      }),
  )
}

export const idb = {
  get: (key) => run('readonly', (s) => s.get(key)).then((v) => v ?? null),
  set: (key, val) => run('readwrite', (s) => s.put(val, key)).then((ok) => !!ok),
  del: (key) => run('readwrite', (s) => s.delete(key)).then((ok) => !!ok),
  available: () => open().then((db) => !!db),
}
