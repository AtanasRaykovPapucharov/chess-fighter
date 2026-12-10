/**
 * Архив на прогреса (заместител на облачна синхронизация без сървър):
 * всичко на потребителя – профил, портфейл, Школа, история, настройки и повторенията –
 * в един JSON файл. Файлът се зарежда на друго устройство (или браузър) от Настройки.
 */
import { idb } from './idb'

const VERSION = 1

/** ключовете в localStorage, които са на потребителя: cf:<раздел>:<потребител> */
function userKeys(user) {
  const suffix = ':' + user.toLowerCase()
  const out = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && k.startsWith('cf:') && k.endsWith(suffix)) out.push(k)
  }
  return out
}

export async function exportBackup(user, hero) {
  const u = user.toLowerCase()
  const data = {}
  for (const k of userKeys(u)) data[k.slice(3, -(u.length + 1))] = JSON.parse(localStorage.getItem(k))
  const replays = {}
  for (const id of data.replays?.ids || []) {
    const r = await idb.get(`replay:${u}:${id}`)
    if (r) replays[id] = r
  }
  return { app: 'chess-fighter', version: VERSION, at: Date.now(), hero: hero || null, data, replays }
}

export function validBackup(b) {
  return !!b && b.app === 'chess-fighter' && typeof b.data === 'object' && !!b.data.profile
}

/** записва архива върху текущия потребител (замества данните му) */
export async function importBackup(user, b) {
  if (!validBackup(b)) throw new Error('invalid')
  const u = user.toLowerCase()
  for (const k of userKeys(u)) localStorage.removeItem(k)
  for (const [section, value] of Object.entries(b.data)) localStorage.setItem(`cf:${section}:${u}`, JSON.stringify(value))
  for (const [id, r] of Object.entries(b.replays || {})) await idb.set(`replay:${u}:${id}`, r)
}
