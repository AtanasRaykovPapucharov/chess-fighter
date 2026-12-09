/**
 * ============================================================================
 *  АНАЛИЗ НА ХОД  (част 1 от алгоритъма "ход -> удар")
 * ============================================================================
 * За всеки изигран ход (на играча и на бота) изчисляваме:
 *
 *  1. Оценка ПРЕДИ хода – търсене от позицията (iterative deepening, ограничено време).
 *     Така получаваме и НАЙ-ДОБРИЯ ход и неговата оценка.
 *  2. Оценка СЛЕД изиграния ход – търсене на същата дълбочина − 1 от позицията след хода.
 *  3. cpLoss = best − played (сентипешки загуба) и wpLoss = загуба в шанс за победа.
 *     От тях класифицираме качеството: brilliant / great / best / excellent / good /
 *     inaccuracy / mistake / blunder / forced.
 *  4. Тактически белези: шах, мат, вилица, висяща фигура, жертва, рокада, промоция,
 *     анпасан, развитие, централизация, напредване/отстъпление, заплаха.
 *
 * Резултатът отива в combat.js, който го превръща в движение на бойците.
 */
import { evaluate, material, winProbability, attacksFrom, VALUES, MATE } from './evaluate.js'
import { iterativeSearch, fixedSearch, settledMaterial } from './search.js'

const BITS = { NORMAL: 1, CAPTURE: 2, BIG_PAWN: 4, EP_CAPTURE: 8, PROMOTION: 16, KSIDE: 32, QSIDE: 64 }

export const QUALITY_ORDER = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'forced',
  'inaccuracy',
  'mistake',
  'blunder',
]

function center(sq) {
  const r = sq >> 4
  const c = sq & 7
  return Math.abs(3.5 - r) + Math.abs(3.5 - c) // 1 = център, 7 = ъгъл
}

export function analyzeMove(Chess, { fen, from, to, promotion, timeMs = 450, maxDepth = 4, sf = null }) {
  const chess = new Chess(fen)
  const mover = chess.turn()
  const them = mover === 'w' ? 'b' : 'w'
  const legal = chess.raw_moves(true)

  const played = legal.find(
    (m) =>
      chess.algebraic(m.from) === from &&
      chess.algebraic(m.to) === to &&
      (!m.promotion || m.promotion === (promotion || 'q')),
  )
  if (!played) throw new Error(`Невалиден ход ${from}-${to}`)

  const playedSan = chess.move_san(played)
  const board = chess.raw_board()
  const materialBefore = (mover === 'w' ? 1 : -1) * material(board)
  const staticBefore = (mover === 'w' ? 1 : -1) * evaluate(board)

  // ---- 1) най-добър ход и оценка преди хода
  const forced = legal.length === 1
  // оценка от Stockfish (ако е подадена) – иначе собственото търсене
  let search = null
  if (sf?.bestUci) {
    const bm = legal.find((m) => chess.algebraic(m.from) + chess.algebraic(m.to) + (m.promotion || '') === sf.bestUci)
    if (bm) search = { move: bm, score: sf.bestScore, depth: sf.depth || 0, nodes: 0, sf: true }
  }
  if (!search) search = iterativeSearch(chess, { maxDepth, timeMs, minDepth: 2 })
  const bestMove = search.move
  const bestSan = bestMove ? chess.move_san(bestMove) : null
  const bestScore = search.score
  const isBest =
    bestMove && bestMove.from === played.from && bestMove.to === played.to && bestMove.promotion === played.promotion

  // ---- 2) оценка на изиграния ход
  chess.make_raw(played)
  let playedScore
  if (isBest) playedScore = bestScore
  else if (search.sf && sf.playedScore != null) playedScore = sf.playedScore
  else playedScore = -fixedSearch(chess, Math.max(0, search.depth - 1))

  // ---- 4) тактически белези (на позицията СЛЕД хода)
  const after = chess.raw_board()
  const replies = chess.raw_moves(true)
  const isCheck = chess.side_in_check(them)
  const isMate = isCheck && replies.length === 0
  const isStalemate = !isCheck && replies.length === 0
  const piece = after[played.to] // след промоция това е новата фигура
  const pieceValue = piece.type === 'k' ? 1000 : VALUES[piece.type]

  // кои вражески фигури атакува фигурата, която току-що се премести
  const attacked = attacksFrom(after, played.to, piece)
    .map((sq) => ({ sq, p: after[sq] }))
    .filter((x) => x.p && x.p.color === them)
  const juicy = attacked.filter(
    (x) => x.p.type === 'k' || VALUES[x.p.type] > pieceValue || !chess.is_attacked(them, x.sq),
  )
  const isFork = juicy.length >= 2
  const threat = juicy.some((x) => x.p.type !== 'k')

  // висяща фигура: атакувана и (незащитена или атакувана от по-евтина фигура)
  const underAttack = chess.is_attacked(them, played.to)
  const defended = chess.is_attacked(mover, played.to)
  let cheaperAttacker = false
  if (underAttack && piece.type !== 'k') {
    for (let i = 0; i < 120; i++) {
      if (i & 0x88) {
        i += 7
        continue
      }
      const p = after[i]
      if (p && p.color === them && VALUES[p.type] < pieceValue && attacksFrom(after, i, p).includes(played.to)) {
        cheaperAttacker = true
        break
      }
    }
  }
  const hanging = piece.type !== 'k' && underAttack && (!defended || cheaperAttacker)

  // жертва: материал след успокояване на размените пада с ≥ 2 пешки
  const settled = -settledMaterial(chess) // POV на хвърлящия хода
  const materialSwing = settled - materialBefore
  const isSacrifice = materialSwing <= -200 && !isMate

  const staticAfter = (mover === 'w' ? 1 : -1) * evaluate(after)
  chess.undo_raw()

  // ---- 3) качество на хода
  const wpBefore = winProbability(bestScore)
  const wpAfter = winProbability(playedScore)
  const cpLoss = Math.max(0, bestScore - playedScore)
  const wpLoss = Math.max(0, wpBefore - wpAfter)

  let quality
  if (forced) quality = 'forced'
  else if (isMate || (isBest && isSacrifice && wpAfter >= 0.45)) quality = isMate ? 'best' : 'brilliant'
  else if (isBest || cpLoss <= 8) {
    // "страхотен" = най-добрият ход и печели осезаемо спрямо статичната оценка (тактика)
    quality = playedScore - staticBefore >= 150 || isFork ? 'great' : 'best'
  } else if (wpLoss < 0.025) quality = 'excellent'
  else if (wpLoss < 0.06) quality = 'good'
  else if (wpLoss < 0.12) quality = 'inaccuracy'
  else if (wpLoss < 0.22) quality = 'mistake'
  else quality = 'blunder'

  // ---- геометрия на хода
  const rowFrom = played.from >> 4
  const rowTo = played.to >> 4
  const advance = mover === 'w' ? rowFrom - rowTo : rowTo - rowFrom
  const backRank = mover === 'w' ? 7 : 0
  const isDevelopment = (played.piece === 'n' || played.piece === 'b') && rowFrom === backRank
  const centralization = center(played.from) - center(played.to)

  return {
    color: mover,
    san: playedSan,
    from,
    to,
    piece: played.piece,
    captured: played.captured || null,
    promotion: played.promotion || null,
    isCapture: !!played.captured,
    isCastle: !!(played.flags & (BITS.KSIDE | BITS.QSIDE)),
    castleSide: played.flags & BITS.KSIDE ? 'king' : played.flags & BITS.QSIDE ? 'queen' : null,
    isEnPassant: !!(played.flags & BITS.EP_CAPTURE),
    isPromotion: !!(played.flags & BITS.PROMOTION),
    isCheck,
    isMate,
    isStalemate,
    isFork,
    threat,
    hanging,
    isSacrifice,
    isDevelopment,
    advance,
    centralization,
    forced,
    bestSan,
    isBest: !!isBest,
    bestScore,
    playedScore,
    cpLoss,
    wpBefore,
    wpAfter,
    wpLoss,
    materialBefore,
    materialSwing,
    staticBefore,
    staticAfter,
    // оценка за "eval bar" – винаги от гледна точка на белите
    evalWhite: mover === 'w' ? playedScore : -playedScore,
    mateIn: Math.abs(playedScore) > MATE - 500 ? Math.sign(playedScore) * Math.ceil((MATE - Math.abs(playedScore)) / 2) : null,
    quality,
    depth: search.depth,
    nodes: search.nodes,
    engine: search.sf ? 'stockfish' : 'builtin',
  }
}
