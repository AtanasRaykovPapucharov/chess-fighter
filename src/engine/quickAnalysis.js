/** Минимален "анализ" на ход без двигател (резервен вариант и ежедневните задачи) */
export function quickAnalysis(mv, quality = 'good', extra = {}) {
  return {
    quality,
    piece: mv.piece,
    captured: mv.captured || null,
    isCapture: !!mv.captured,
    isCheck: /\+|#/.test(mv.san || ''),
    isMate: /#/.test(mv.san || ''),
    isPromotion: !!mv.promotion,
    isCastle: /[kq]/.test(mv.flags || ''),
    wpBefore: 0.5,
    wpAfter: quality === 'blunder' ? 0.15 : quality === 'mistake' ? 0.3 : 0.6,
    advance: 1,
    centralization: 0,
    evalWhite: null,
    mateIn: null,
    bestSan: null,
    cpLoss: quality === 'blunder' ? 400 : 0,
    ...extra,
  }
}
