/**
 * ============================================================================
 *  COMBAT RESOLVER  (част 2 от алгоритъма "ход -> удар")
 * ============================================================================
 * Взима анализа на хода (analyze.js) + текущото състояние на бойците и решава:
 *
 *   • КАКВО прави атакуващият боец (action)  – според "характера" на хода
 *   • КАК реагира защитникът (reaction)      – удар / блок / избягване / нокдаун / K.O.
 *   • КОЛКО щета (damage)                    – материал + промяна в шанса за победа + качество
 *   • Супер-метър, серии (streak), гард, "отворена гарда" след гаф
 *
 *  Логика на избора на действие (по приоритет):
 *    1. Мат                  -> FINISHER (K.O.)
 *    2. Гаф (blunder)        -> STUMBLE (боецът се препъва, противникът получава крит. шанс)
 *    3. Промоция             -> POWER UP + ENERGY BLAST (хадукен)
 *    4. Рокада               -> FORTRESS (салто назад + гарда + възстановяване)
 *    5. Взимане              -> удар според фигурата, която взима (вж. PIECE_STYLE)
 *    6. Шах (без взимане)    -> тежък удар според фигурата
 *    7. Неточност/грешка     -> WHIFF (замах във въздуха, противникът избягва)
 *    8. Тих силен ход        -> FEINT (финт, натиск, малко щета)
 *    9. Тих ход              -> футуърк според фигурата (марш, Г-скок, плъзгане, дяш, аура...)
 *   10. Отстъпление          -> STEP BACK
 *   11. Друго                -> TAUNT / стойка
 *
 *  Щета = взет материал (в пешки) × 1.9          <- "ядрото": HP следи материала
 *        + база на удара × 0.35 × качество × серия  <- "вкусът" на удара
 *        + ръст в шанса за победа × 14 (макс. 6)    <- позиционен натиск
 *        + шах +1.5, вилица +2
 *        ×1.35 при SUPER, ×1.25 при "отворена гарда" (крит), ×0.4 при блок
 *  Под 20 HP щетата намалява плавно, а HP не пада под 1 преди мат –
 *  K.O. идва само с мат (или предаване), точно както в шаха.
 * ============================================================================
 */
import { VALUES } from './evaluate.js'
import { getMode } from './modes.js'

export const QUALITY = {
  brilliant: { label: 'Брилянтен', short: '!!', color: '#3fd8d0', mult: 1.45, meter: 34 },
  great: { label: 'Страхотен', short: '!', color: '#7aa8ff', mult: 1.3, meter: 22 },
  best: { label: 'Най-добър', short: '★', color: '#7ee08a', mult: 1.15, meter: 13 },
  excellent: { label: 'Отличен', short: '✓', color: '#a5e48f', mult: 1.0, meter: 9 },
  good: { label: 'Добър', short: '✓', color: '#b9c9a4', mult: 0.85, meter: 6 },
  forced: { label: 'Единствен', short: '→', color: '#9aa3c7', mult: 0.9, meter: 4 },
  inaccuracy: { label: 'Неточност', short: '?!', color: '#f5c451', mult: 0.6, meter: 2 },
  mistake: { label: 'Грешка', short: '?', color: '#ff9f5a', mult: 0.4, meter: 0 },
  blunder: { label: 'Гаф', short: '??', color: '#ff6b6b', mult: 0.2, meter: 0 },
}

export const ACTIONS = {
  jab: { name: 'Pawn Jab', bg: 'Бърз прав', base: 5, hits: 1, range: 'close' },
  cross: { name: 'Straight Cross', bg: 'Прав удар', base: 8, hits: 1, range: 'close' },
  hook: { name: 'Diagonal Hook', bg: 'Кроше по диагонала', base: 9, hits: 1, range: 'close' },
  uppercut: { name: 'Rising Uppercut', bg: 'Ъперкът', base: 12, hits: 1, range: 'close' },
  knee: { name: 'Knight Leap Knee', bg: 'Коляно в скок', base: 11, hits: 1, range: 'close' },
  flyingKick: { name: 'Flying Knight Kick', bg: 'Летящ ритник', base: 15, hits: 1, range: 'mid' },
  frontKick: { name: 'Rook Rush Kick', bg: 'Прав ритник', base: 12, hits: 1, range: 'mid' },
  roundhouse: { name: 'Royal Roundhouse', bg: 'Ритник с завъртане', base: 14, hits: 1, range: 'mid' },
  combo: { name: "Queen's Fury", bg: 'Комбо на царицата', base: 16, hits: 3, range: 'close' },
  headbutt: { name: 'Crown Headbutt', bg: 'Удар с глава', base: 9, hits: 1, range: 'close' },
  energyBlast: { name: 'Promotion Blast', bg: 'Енергиен заряд', base: 18, hits: 1, range: 'far' },
  finisher: { name: 'CHECKMATE K.O.', bg: 'Финален удар', base: 40, hits: 5, range: 'close' },
  // ---- специални движения (подпис на фигурата)
  pawnStorm: { name: 'Pawn Storm', bg: 'Вихрушка от удари', base: 12, hits: 5, range: 'close' },
  knightLeap: { name: 'L-Leap Flip Kick', bg: 'Салто + летящ ритник', base: 15, hits: 1, range: 'leap' },
  bishopCyclone: { name: 'Diagonal Cyclone', bg: 'Пирует + кроше', base: 13, hits: 2, range: 'close' },
  rookCharge: { name: 'Tower Charge', bg: 'Таран с рамо + ритник', base: 15, hits: 2, range: 'close' },
  queenStorm: { name: 'Royal Storm', bg: '5-ударна буря', base: 18, hits: 5, range: 'close' },
  kingSlam: { name: 'Royal Slam', bg: 'Скок и чук отгоре', base: 13, hits: 2, range: 'close' },
  fortress: { name: 'Fortress Flip', bg: 'Салто назад + гарда', base: 0, hits: 0, range: 'none' },
  march: { name: 'Pawn March', bg: 'Маршова стъпка', base: 0, hits: 0, range: 'none' },
  hop: { name: 'Knight Hop', bg: 'Г-образен скок', base: 0, hits: 0, range: 'none' },
  sidestep: { name: 'Diagonal Slide', bg: 'Страничен плъзгащ', base: 0, hits: 0, range: 'none' },
  dashIn: { name: 'Rook Dash', bg: 'Рязко скъсяване', base: 0, hits: 0, range: 'none' },
  powerStance: { name: 'Queen Aura', bg: 'Аура на царицата', base: 0, hits: 0, range: 'none' },
  kingStep: { name: 'Royal Step', bg: 'Предпазлива стъпка', base: 0, hits: 0, range: 'none' },
  feint: { name: 'Pressure Feint', bg: 'Финт и натиск', base: 2, hits: 1, range: 'mid' },
  advance: { name: 'Step In', bg: 'Стъпка напред', base: 0, hits: 0, range: 'none' },
  stepBack: { name: 'Step Back', bg: 'Отстъпление', base: 0, hits: 0, range: 'none' },
  guard: { name: 'Castle Guard', bg: 'Крепостна гарда', base: 0, hits: 0, range: 'none' },
  stumble: { name: 'Stumble', bg: 'Препъване', base: 0, hits: 0, range: 'none' },
  whiff: { name: 'Whiff', bg: 'Замах във въздуха', base: 0, hits: 0, range: 'mid' },
  taunt: { name: 'Taunt', bg: 'Предизвикателство', base: 0, hits: 0, range: 'none' },
}

/** "Бойният стил" на всяка фигура: [лек удар, тежък удар, удар при шах] */
const PIECE_STYLE = {
  p: ['jab', 'pawnStorm', 'uppercut'],
  n: ['knee', 'knightLeap', 'knightLeap'],
  b: ['hook', 'bishopCyclone', 'bishopCyclone'],
  r: ['cross', 'rookCharge', 'rookCharge'],
  q: ['queenStorm', 'queenStorm', 'queenStorm'],
  k: ['headbutt', 'kingSlam', 'roundhouse'],
}

/** Тихи ходове – "футуърк" в стила на фигурата */
const PIECE_FOOTWORK = { p: 'march', n: 'hop', b: 'sidestep', r: 'dashIn', q: 'powerStance', k: 'kingStep' }

export const PIECE_NAMES = { p: 'Пешка', n: 'Кон', b: 'Офицер', r: 'Топ', q: 'Царица', k: 'Цар' }

export function freshFighterState(modeId = 'classic') {
  const m = getMode(modeId)
  return { hp: m.hp, maxHp: m.hp, meter: 0, streak: 0, guard: m.guard, opening: false }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/**
 * @param {object} a       анализ от analyze.js
 * @param {object} atk     състояние на атакуващия (hp, meter, streak, guard, opening)
 * @param {object} def     състояние на защитника
 * @param {string} modeId  режим на боя (modes.js)
 * @returns {{ plan, atk, def }} plan за анимацията + новите състояния
 */
export function resolveExchange(a, atkIn, defIn, modeId = 'classic') {
  const M = getMode(modeId)
  const atk = { ...atkIn }
  const def = { ...defIn }
  const maxA = atk.maxHp || 100
  const maxD = def.maxHp || 100
  const q = QUALITY[a.quality] || QUALITY.good
  const tags = []
  const goodMove = ['brilliant', 'great', 'best', 'excellent', 'good', 'forced'].includes(a.quality)
  const capturedPawns = a.captured ? VALUES[a.captured] / 100 : 0
  const swing = Math.max(0, a.wpAfter - a.wpBefore) // доколко ходът подобри шанса
  const style = PIECE_STYLE[a.piece] || PIECE_STYLE.p

  // ---------- серия от силни ходове (най-добър/страхотен/брилянтен); неточност я прекъсва
  const strong = ['brilliant', 'great', 'best'].includes(a.quality)
  atk.streak = strong ? atk.streak + 1 : goodMove ? atk.streak : 0
  if (strong && atk.streak >= 3) tags.push(`streak:${atk.streak}`)

  // ---------- избор на действие
  let action
  let attack = true
  if (a.isMate) action = 'finisher'
  else if (a.quality === 'blunder' && !a.isCapture) {
    action = 'stumble'
    attack = false
  } else if (a.isPromotion) action = 'energyBlast'
  else if (a.isCastle) {
    action = 'fortress'
    attack = false
  } else if (a.isCapture) {
    const heavy = capturedPawns >= 3 || a.isCheck || ['brilliant', 'great'].includes(a.quality)
    action = heavy ? style[1] : style[0]
    if (a.isCheck) action = style[2]
  } else if (a.isCheck) action = style[2]
  else if (['inaccuracy', 'mistake'].includes(a.quality)) action = 'whiff'
  else if (goodMove && (swing > 0.02 || a.threat || a.isFork || a.quality === 'brilliant')) action = 'feint'
  else if (a.advance < 0 && !a.isDevelopment && a.piece !== 'q') {
    action = a.piece === 'n' ? 'hop' : 'stepBack'
    attack = false
  } else {
    action = PIECE_FOOTWORK[a.piece] || 'advance'
    attack = false
  }
  if (action === 'whiff') attack = false
  if (action === 'feint') attack = true

  // ---------- супер-метър
  let isSuper = false
  const bigAttack = attack && action !== 'feint'
  if (bigAttack && atk.meter >= 100) {
    isSuper = true
    atk.meter = 0
    tags.push('super')
  } else {
    atk.meter = clamp(atk.meter + (q.meter + (a.isCheck ? 6 : 0)) * M.meter, 0, 100)
  }

  // ---------- щета
  const A = ACTIONS[action]
  let damage = 0
  let reaction = 'none'
  let crit = false
  let blocked = false

  if (attack) {
    let dmg = capturedPawns * 1.9
    dmg += A.base * 0.35 * q.mult * (1 + Math.min(atk.streak, 5) * 0.06)
    dmg += Math.min(6, swing * 14)
    if (a.isCheck) dmg += 1.5
    if (a.isFork) {
      dmg += 2
      tags.push('fork')
    }
    if (a.quality === 'brilliant') tags.push('sacrifice')
    if (isSuper) dmg *= M.superMult
    if (atk.opening) {
      dmg *= 1.25
      crit = true
      tags.push('crit')
    }
    if (a.quality === 'blunder') {
      // рискован удар – попада, но оставя гардата отворена
      dmg *= 0.6
      tags.push('risky')
    }
    if (action === 'feint') dmg = Math.min(3, 1 + swing * 20 + (a.isFork ? 1 : 0))

    if (def.guard > 0 && !a.isMate && action !== 'feint') {
      blocked = true
      def.guard -= 1
      dmg *= 0.4
    }
    if (action !== 'feint') dmg *= M.dmg
    if (!a.isMate) dmg = Math.min(dmg, 24 * M.dmg) // един удар не може да отнесе повече от ~24 HP
    // мек "под": под 20% HP всеки удар отнема по-малко – битката не замръзва на 1 HP
    // (само в режимите, където K.O. идва единствено с мат)
    const low = maxD * 0.2
    if (!M.koByHp && def.hp - dmg < low) dmg = Math.max(1, dmg * Math.max(0.35, (def.hp - 1) / (low * 1.25)))
    damage = Math.max(1, Math.round(dmg))
  }
  atk.opening = false

  // ---------- последици за атакуващия
  let selfDamage = 0
  let heal = 0
  if (action === 'stumble') {
    selfDamage = 3
    def.opening = true // противникът ще удари критично
    tags.push('open')
  }
  if (a.quality === 'blunder' && a.isCapture) def.opening = true
  if (action === 'guard' || action === 'fortress') {
    atk.guard = Math.min(3, atk.guard + 2)
    heal = 4
    tags.push('guard')
  }
  if (M.regen && !attack && action !== 'stumble' && atk.hp < maxA) {
    heal += M.regen
    if (!tags.includes('guard')) tags.push('regen')
  }
  if (a.isPromotion) tags.push('promo')

  // ---------- реакция на защитника и HP
  if (a.isMate) {
    reaction = 'ko'
    damage = Math.max(damage, def.hp)
    def.hp = 0
    tags.push('ko')
  } else if (attack && M.koByHp && def.hp - damage <= 0) {
    // K.O. по точки – режими "Улични правила", "Внезапна смърт", "Желязна воля"
    reaction = 'ko'
    damage = def.hp
    def.hp = 0
    tags.push('ko', 'hpko')
  } else if (attack) {
    if (blocked) reaction = 'block'
    else if (damage >= 17 || (isSuper && damage >= 10)) reaction = 'knockdown'
    else if (damage >= 8) reaction = 'hitHeavy'
    else reaction = 'hitLight'
    def.hp = clamp(def.hp - damage, 1, maxD)
    def.meter = clamp(def.meter + Math.round(damage * 0.5), 0, 100) // поемането на удари пълни метъра
  } else if (action === 'whiff') {
    reaction = 'dodge'
  }
  if (a.isCheck && !a.isMate) tags.unshift('check')

  atk.hp = clamp(atk.hp - selfDamage + heal, 1, maxA)

  const plan = {
    action,
    actionName: (isSuper ? 'SUPER ' : '') + A.name,
    actionBg: A.bg,
    hits: A.hits,
    range: A.range,
    reaction,
    damage,
    selfDamage,
    heal,
    blocked,
    crit,
    isSuper,
    quality: a.quality,
    qualityLabel: q.label,
    qualityShort: q.short,
    qualityColor: q.color,
    tags,
    piece: a.piece,
  }
  return { plan, atk, def }
}

/** Текст на таг (за надписите над бойците) */
export function tagKey(tag) {
  if (tag.startsWith('streak:')) return ['tags.streak', { n: tag.split(':')[1] }]
  return ['tags.' + tag]
}
