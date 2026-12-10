/** PGN от запис на битка (за изтегляне и анализ в други шахматни програми) */
import { Chess } from 'chess.js'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const d2 = (n) => String(n).padStart(2, '0')

export function buildPgn(rep, { playerName = 'Player', botName = 'Bot' } = {}) {
  const g = new Chess(rep.startFen || START)
  for (const san of rep.sans || []) {
    try {
      g.move(san)
    } catch {
      break
    }
  }
  const d = new Date(rep.date || Date.now())
  const white = rep.playerColor === 'w' ? playerName : botName
  const black = rep.playerColor === 'w' ? botName : playerName
  const w = rep.result?.winner
  const res = w === 'draw' ? '1/2-1/2' : !w ? '*' : (w === 'player') === (rep.playerColor === 'w') ? '1-0' : '0-1'
  g.setHeader('Event', 'CHESS FIGHTER')
  g.setHeader('Site', 'chess-fighter')
  g.setHeader('Date', `${d.getFullYear()}.${d2(d.getMonth() + 1)}.${d2(d.getDate())}`)
  g.setHeader('White', white)
  g.setHeader('Black', black)
  g.setHeader('Result', res)
  if (rep.result?.reason) g.setHeader('Termination', rep.result.reason)
  if (rep.minutes) g.setHeader('TimeControl', String(rep.minutes * 60))
  if (rep.startFen && rep.startFen !== START) {
    g.setHeader('SetUp', '1')
    g.setHeader('FEN', rep.startFen)
  }
  // chess.js не добавя резултата след ходовете, ако партията не е завършила по шахматните правила
  let pgn = g.pgn()
  if (!/(1-0|0-1|1\/2-1\/2|\*)\s*$/.test(pgn)) pgn += ' ' + res
  return pgn + '\n'
}

export function downloadText(name, text, type = 'application/x-chess-pgn') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
