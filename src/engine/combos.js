/**
 * ============================================================================
 *  КОМБИНАЦИИ ("Школа на комбинациите")
 * ============================================================================
 *  Всяка тренировка учи един шахматен мотив (откриване, рокада, вилица, шиш,
 *  открит шах, свързване, проходна пешка) чрез кратка поредица от ходове.
 *  Всеки ход е удар, а цялата поредица отключва КОМБО – верига от удари.
 *
 *  Наученото комбо работи и в истинските битки: когато последните ти ходове
 *  съвпаднат с мотива (pattern), комбото се задейства – допълнителни удари и щета.
 *  Мотивите се разпознават по признаци на хода (moveFeatures), а не по точни
 *  полета, така че работят във всяка позиция и с белите, и с черните.
 *
 *  Позициите и отговорите на противника са проверени със Stockfish 19.
 * ============================================================================
 */
import { Chess } from 'chess.js'

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
const DIRS = {
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
}
DIRS.q = [...DIRS.b, ...DIRS.r]
const sq = (f, r) => 'abcdefgh'[f] + (r + 1)
const coords = (s) => [s.charCodeAt(0) - 97, +s[1] - 1]

/** Позиция на царя */
function kingSquare(chess, color) {
  for (const row of chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === color) return p.square
  return null
}

/** Лъчите на далекобойна фигура: първата и втората фигура по всяка посока */
function rays(chess, from, type) {
  const out = []
  const [f0, r0] = coords(from)
  for (const [df, dr] of DIRS[type] || []) {
    const hit = []
    let f = f0 + df
    let r = r0 + dr
    while (f >= 0 && f < 8 && r >= 0 && r < 8 && hit.length < 2) {
      const p = chess.get(sq(f, r))
      if (p) hit.push(p)
      f += df
      r += dr
    }
    out.push(hit)
  }
  return out
}

/**
 * Признаци на изигран ход.
 * @param {Chess} chess позицията СЛЕД хода
 * @param {object} mv   ходът (verbose, от chess.js)
 */
export function moveFeatures(chess, mv) {
  const me = mv.color
  const opp = me === 'w' ? 'b' : 'w'
  const f = {
    piece: mv.piece,
    from: mv.from,
    to: mv.to,
    capture: !!mv.captured,
    check: chess.inCheck(),
    mate: chess.isCheckmate(),
    castle: /[kq]/.test(mv.flags || ''),
    promo: !!mv.promotion,
    develop: (mv.piece === 'n' || mv.piece === 'b') && mv.from[1] === (me === 'w' ? '1' : '8'),
    center: mv.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(mv.to),
    fork: false,
    pin: false,
    skewer: false,
    discovered: false,
  }
  // вилица: преместената фигура напада поне две ценни фигури (≥ кон или царя)
  let targets = 0
  for (const row of chess.board())
    for (const p of row)
      if (p && p.color === opp && VAL[p.type] >= 3 && chess.attackers(p.square, me).includes(mv.to)) targets++
  f.fork = targets >= 2
  // открит шах: шахът идва от друга фигура, не от преместената
  if (f.check) {
    const k = kingSquare(chess, opp)
    const by = k ? chess.attackers(k, me) : []
    f.discovered = by.length > 0 && by.some((s) => s !== mv.to)
  }
  // свързване и шиш (само за далекобойни фигури)
  const type = mv.promotion || mv.piece
  if (DIRS[type]) {
    for (const [a, b] of rays(chess, mv.to, type)) {
      if (!a || !b || a.color !== opp || b.color !== opp) continue
      // свързване: отпред по-евтина фигура, зад нея – царят или по-ценна фигура
      if (a.type !== 'k' && VAL[a.type] >= 3 && VAL[b.type] > VAL[a.type]) f.pin = true
      // шиш: отпред царят (шах), зад него – ценна фигура
      if (a.type === 'k' && VAL[b.type] >= 3) f.skewer = true
    }
  }
  return f
}

/** Признаците на всички ходове на играча в партия (за разпознаване на комбо) */
export function playerFeatures(sans, playerColor, startFen) {
  const chess = startFen ? new Chess(startFen) : new Chess()
  const out = []
  for (const san of sans) {
    let mv
    try {
      mv = chess.move(san)
    } catch {
      break
    }
    if (mv.color === playerColor) out.push(moveFeatures(chess, mv))
  }
  return out
}

/** Дали един ход отговаря на една стъпка от мотива */
function stepMatches(spec, f, prev) {
  for (const [k, v] of Object.entries(spec)) {
    if (k === 'piece') {
      if (!(Array.isArray(v) ? v : [v]).includes(f.piece)) return false
    } else if (k === 'same') {
      // същата фигура като в предишната стъпка
      if (v && (!prev || prev.to !== f.from)) return false
    } else if (!!f[k] !== v) return false
  }
  return true
}

/** Отговарят ли последните ходове (feats) на мотива на комбото */
export function matchesCombo(combo, feats) {
  const P = combo.pattern
  if (feats.length < P.length) return false
  if (combo.fromStart && feats.length !== P.length) return false
  const tail = feats.slice(-P.length)
  return P.every((spec, i) => stepMatches(spec, tail[i], tail[i - 1]))
}

/**
 * КОМБАТА: мотив (pattern) -> верига от удари (chain) + допълнителна щета (bonus)
 * chain използва действията от combat.js (ACTIONS)
 */
export const COMBOS = [
  {
    id: 'opening',
    name: 'Opening Flurry',
    icon: 'flag',
    color: '#4fe3c1',
    chain: ['jab', 'knee', 'hook'],
    bonus: 5,
    fromStart: true,
    pattern: [{ center: true }, { piece: 'n', develop: true }, { piece: 'b', develop: true }],
  },
  {
    id: 'castle',
    name: 'Castle Counter',
    icon: 'castle',
    color: '#7ab8ff',
    chain: ['hook', 'knee', 'rookCharge'],
    bonus: 6,
    pattern: [{ develop: true }, { develop: true }, { castle: true }],
  },
  {
    id: 'promo',
    name: 'Ascension Blast',
    icon: 'upgrade',
    color: '#ffd36e',
    chain: ['jab', 'uppercut', 'energyBlast'],
    bonus: 8,
    pattern: [{ piece: 'p' }, { piece: 'p', same: true }, { promo: true, same: true }],
  },
  {
    id: 'fork',
    name: 'Fork Kick',
    icon: 'call_split',
    color: '#ff8a7a',
    chain: ['knee', 'flyingKick', 'knightLeap'],
    bonus: 8,
    pattern: [{ piece: 'n', fork: true }, { piece: 'n', capture: true, same: true }],
  },
  {
    id: 'skewer',
    name: 'Skewer Drive',
    icon: 'arrow_right_alt',
    color: '#b98cff',
    chain: ['cross', 'frontKick', 'rookCharge'],
    bonus: 9,
    pattern: [{ skewer: true }, { capture: true, same: true }],
  },
  {
    id: 'discovered',
    name: 'Shadow Strike',
    icon: 'visibility',
    color: '#7fe7ff',
    chain: ['hook', 'bishopCyclone', 'roundhouse'],
    bonus: 10,
    pattern: [{ discovered: true }, { capture: true, same: true }],
  },
  {
    id: 'pin',
    name: 'Pin Lock',
    icon: 'push_pin',
    color: '#ff6b8b',
    chain: ['hook', 'jab', 'pawnStorm'],
    bonus: 10,
    pattern: [{ pin: true }, { piece: 'p' }, { piece: 'p', capture: true, same: true }],
  },
]
export const getCombo = (id) => COMBOS.find((c) => c.id === id)

/**
 * ТРЕНИРОВКИТЕ: една на комбо.
 *   steps[i].ok    – приетите ходове (UCI)
 *   steps[i].also  – добри ходове, които не са целта на урока (обяснение, без наказание)
 *   steps[i].reply – отговорът на противника (низ или { ход: отговор })
 * Текстовете (идея, съвет за всяка стъпка) са в i18n: drill.<id>.*
 */
export const DRILLS = [
  {
    id: 'opening',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    steps: [
      { ok: ['e2e4'], also: ['d2d4'], reply: 'e7e5' },
      { ok: ['g1f3'], also: ['b1c3'], reply: 'b8c6' },
      { ok: ['f1c4'], also: ['f1b5'] },
    ],
  },
  {
    id: 'castle',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    steps: [
      { ok: ['f1c4'], also: ['f1b5'], reply: 'f8c5' },
      { ok: ['b1c3'], also: ['d2d3', 'c2c3'], reply: 'g8f6' },
      { ok: ['e1g1'] },
    ],
  },
  {
    id: 'promo',
    fen: '8/8/8/4P3/8/k7/8/6K1 w - - 0 1',
    steps: [
      { ok: ['e5e6'], reply: 'a3a4' },
      { ok: ['e6e7'], reply: 'a4b4' },
      { ok: ['e7e8q'], also: ['e7e8r'] },
    ],
  },
  {
    id: 'fork',
    fen: 'r3k3/pp3ppp/8/1N6/8/8/PP3PPP/4K3 w - - 0 1',
    steps: [
      { ok: ['b5c7'], reply: 'e8d8' },
      { ok: ['c7a8'] },
    ],
  },
  {
    id: 'skewer',
    fen: '7R/8/8/3k4/8/8/5PPK/3q4 w - - 0 1',
    steps: [
      { ok: ['h8d8'], reply: 'd5e5' },
      { ok: ['d8d1'] },
    ],
  },
  {
    id: 'discovered',
    fen: '2q1k3/8/8/8/4B3/8/5PPP/4R1K1 w - - 0 1',
    steps: [
      { ok: ['e4f5', 'e4b7'], reply: { e4f5: 'e8f7', e4b7: 'e8d7' } },
      { ok: ['f5c8', 'b7c8'] },
    ],
  },
  {
    id: 'pin',
    fen: 'r1bqr1bk/ppppp2p/6p1/4n3/8/1P2P3/P1PP1PPP/RNBQ1RK1 w - - 0 1',
    steps: [
      { ok: ['c1b2'], reply: 'd7d6' },
      { ok: ['f2f4'], also: ['d2d4'], reply: 'g8e6' },
      { ok: ['f4e5'] },
    ],
  },
]
export const getDrill = (id) => DRILLS.find((d) => d.id === id)

/** Награда за първото минаване на тренировка */
export const DRILL_REWARD = { coin: 'USDT', amount: 5 }

/** Звезди за тренировка: 3 без грешки и подсказки, 2 с една, 1 иначе */
export const drillStars = (mistakes, hints) => Math.max(1, 3 - mistakes - hints)
