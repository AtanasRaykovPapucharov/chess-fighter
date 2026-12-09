/**
 * Ежедневни предизвикателства: "мат в N". Проверени със Stockfish 19 (multipv):
 *   first   – всички първи ходове, които водят до мат в N
 *   replies – защитата на противника след всеки приет ход (главният вариант на Stockfish)
 *   second  – приетите втори ходове (за мат в 3)
 */
export const PUZZLES = [
  { id: 'backrank', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', mate: 1, first: ['d1d8'] },
  { id: 'scholar', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 3', mate: 1, first: ['f3f7'] },
  { id: 'smother', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', mate: 1, first: ['g5f7'] },
  { id: 'ladder', fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', mate: 2, first: ['a2a7', 'b1b7'], replies: { a2a7: 'g8f8', b1b7: 'g8h8' } },
  { id: 'queenbox', fen: 'k7/8/2K5/8/8/8/8/1Q6 w - - 0 1', mate: 1, first: ['b1b7'] },
  { id: 'deflect', fen: '6rk/5Qpp/8/8/8/8/5PPP/4R1K1 w - - 0 1', mate: 2, first: ['e1e8'], replies: { e1e8: 'g8e8' } },
  { id: 'bishop', fen: '3r2k1/5ppp/8/8/8/8/1B3PPP/3R2K1 w - - 0 1', mate: 1, first: ['d1d8'] },
  { id: 'pawn', fen: '5k2/5P2/5K2/8/8/8/8/7R w - - 0 1', mate: 1, first: ['h1h8'] },
  { id: 'queensac', fen: 'r1b3kr/ppp1Bp1p/1b6/n2P4/2p3q1/2Q2N2/P4PPP/RN2R1K1 w - - 0 1', mate: 3, first: ['c3h8'], replies: { c3h8: 'g8h8', e7f6: 'h8g8' }, second: ['e7f6'] },
]

export const DAILY_REWARD = { coin: 'USDT', amount: 25 }

/** днешна дата YYYY-MM-DD (местно време) */
export function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
/** предизвикателството за деня (сменя се всеки ден) */
export function dailyPuzzle(d = new Date()) {
  const day = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000)
  return PUZZLES[((day % PUZZLES.length) + PUZZLES.length) % PUZZLES.length]
}
