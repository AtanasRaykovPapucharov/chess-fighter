/**
 * Хеширане на парола (SHA-256 + сол). ВНИМАНИЕ: това е само демо –
 * localStorage не е сигурно хранилище. За продукция -> истински бекенд.
 */
export function randomSalt(len = 16) {
  const a = new Uint8Array(len)
  ;(globalThis.crypto || window.crypto).getRandomValues(a)
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}:chess-fighter`)
  const subtle = globalThis.crypto?.subtle
  if (subtle) {
    const buf = await subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  // fallback (напр. при http:// без secure context) – FNV-1a, многократно
  let h = 0x811c9dc5
  for (let r = 0; r < 2000; r++) for (const b of data) h = Math.imul(h ^ b, 0x01000193) >>> 0
  return 'fnv' + h.toString(16)
}
