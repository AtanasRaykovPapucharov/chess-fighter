/**
 * Варианти на шаха:
 *  - standard: обикновена начална позиция
 *  - 960: Chess960 (Фишер) – случайна подредба на фигурите на първия ред.
 *         Рокадата е изключена (chess.js не поддържа рокадите на 960) – всичко останало е по правилата.
 *  - koth: "Цар на хълма" – печели и този, чийто цар стъпи на d4, e4, d5 или e5.
 *  - placement: "Свободна подредба" – играчите се редуват и сами подреждат фигурите от първия ред (виж placement.js).
 */
export const VARIANTS = {
  standard: { icon: 'grid_on', color: '#8b7cff' },
  960: { icon: 'shuffle', color: '#4fe3c1' },
  koth: { icon: 'landscape', color: '#ffd36e' },
  placement: { icon: 'back_hand', color: '#ff8fb1' },
}
export const VARIANT_KEYS = Object.keys(VARIANTS)
export const HILL = ['d4', 'e4', 'd5', 'e5']

/** Случайна начална позиция Chess960 (без рокада) */
export function random960(rnd = Math.random) {
  const row = Array(8).fill(null)
  const free = () => row.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0)
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
  // офицерите на различни по цвят полета
  row[pick([0, 2, 4, 6])] = 'b'
  row[pick([1, 3, 5, 7])] = 'b'
  row[pick(free())] = 'q'
  row[pick(free())] = 'n'
  row[pick(free())] = 'n'
  // останалите 3 полета: топ – цар – топ (царят между топовете)
  const [a, b, c] = free()
  row[a] = 'r'
  row[b] = 'k'
  row[c] = 'r'
  const back = row.join('')
  return `${back}/pppppppp/8/8/8/8/PPPPPPPP/${back.toUpperCase()} w - - 0 1`
}

/** Царят на кой цвят е на хълма (или null) */
export function kingOnHill(chess) {
  for (const c of ['w', 'b']) {
    const sq = chess.findPiece({ type: 'k', color: c })?.[0]
    if (HILL.includes(sq)) return c
  }
  return null
}
