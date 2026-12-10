/**
 * Пози и анимационни клипове на бойците.
 *
 * Скелетът гледа към +Z (локално). Канали (радиани / метри):
 *  hry        – завъртане на таза (стойка)
 *  sx sy sz   – гръбнак (наклон напред / завъртане / страничен наклон)
 *  nx ny      – глава
 *  lsx lsy lsz, lex – ляво рамо (флексия X, усукване Y, отвеждане Z), ляв лакът
 *  rsx rsy rsz, rex – дясно рамо, десен лакът
 *  lhx lhz lkx lfx  – ляв крак (тазобедрена флексия, отвеждане, коляно, ходило)
 *  rhx rhz rkx rfx  – десен крак
 *  by bz bx   – отместване на тялото (височина, напред, встрани)
 *  brx bry    – завъртане на цялото тяло (падане назад / обръщане)
 *  fx fy      – салто / пирует около таза (TAU = пълно завъртане)
 */
export const TAU = Math.PI * 2
export const CHANNELS = [
  'hry', 'sx', 'sy', 'sz', 'nx', 'ny',
  'lsx', 'lsy', 'lsz', 'lex', 'rsx', 'rsy', 'rsz', 'rex',
  'lhx', 'lhz', 'lkx', 'lfx', 'rhx', 'rhz', 'rkx', 'rfx',
  'by', 'bz', 'bx', 'brx', 'bry',
  'fx', 'fy',
]

const ZERO = Object.fromEntries(CHANNELS.map((c) => [c, 0]))

/** Бойна стойка (лява ръка/крак напред) */
export const GUARD = {
  ...ZERO,
  hry: -0.45,
  sy: 0.1,
  sx: 0.08,
  nx: 0.12,
  ny: 0.3,
  lsx: -1.2,
  lsz: 0.25,
  lex: -1.75,
  rsx: -0.75,
  rsz: -0.3,
  rex: -2.15,
  lhx: -0.42,
  lhz: 0.05,
  lkx: 0.55,
  lfx: -0.12,
  rhx: 0.18,
  rhz: -0.08,
  rkx: 0.5,
  rfx: -0.4,
  by: -0.085,
}

const g = (o) => ({ ...GUARD, ...o })

// -------------------- общи пози --------------------
const P = {
  guard: GUARD,
  guardHigh: g({ lsx: -1.55, lsz: -0.35, lex: -2.1, rsx: -1.45, rsz: 0.35, rex: -2.1, sx: 0.25, nx: 0.35, by: -0.14 }),
  // удари с ръце
  jabWind: g({ lsx: -1.0, lex: -2.0, sy: 0.2 }),
  jab: g({ lsx: -1.62, lsz: 0.0, lex: -0.08, sy: -0.25, hry: -0.65, bz: 0.14, nx: 0.15 }),
  crossWind: g({ rsx: -0.6, rex: -2.3, sy: -0.25, hry: -0.6 }),
  cross: g({ rsx: -1.62, rsz: 0.12, rex: -0.06, sy: 0.55, hry: 0.15, bz: 0.22, rhx: 0.35, rkx: 0.2, rfx: 0.3, lsx: -1.4, lex: -2.1 }),
  hookWind: g({ lsx: -1.2, lsz: 1.1, lsy: -1.4, lex: -1.5, sy: 0.35 }),
  hook: g({ lsx: -1.3, lsz: 0.8, lsy: -1.45, lex: -1.65, sy: -0.75, hry: -0.85, bz: 0.12, nx: 0.2 }),
  upperCrouch: g({ by: -0.22, sx: 0.4, rsx: -0.35, rex: -1.4, lkx: 1.0, rkx: 1.0, lhx: -0.75, rhx: -0.1 }),
  uppercut: g({ by: 0.06, sx: -0.2, sy: 0.5, rsx: -2.85, rsz: 0.1, rex: -1.1, bz: 0.18, nx: -0.15, lkx: 0.2, rkx: 0.25, rhx: 0.25 }),
  // удари с крака
  kneeChamber: g({ rhx: -1.0, rkx: 1.8, sx: 0.2, lsx: -1.65, rsx: -1.65, lsz: -0.3, rsz: 0.3, lex: -0.9, rex: -0.9, bz: 0.15 }),
  knee: g({ rhx: -2.0, rkx: 2.5, rfx: 0.4, by: 0.06, sx: -0.1, lsx: -1.4, rsx: -1.4, lsz: -0.3, rsz: 0.3, lex: -1.1, rex: -1.1, bz: 0.32, lkx: 0.1, lhx: 0.1 }),
  frontChamber: g({ rhx: -1.7, rkx: 2.0, sx: -0.15, by: 0.0, lkx: 0.25, lhx: -0.1 }),
  frontKick: g({ rhx: -1.6, rkx: 0.05, rfx: -0.6, sx: -0.4, bz: 0.15, lkx: 0.2, lhx: 0.05, lsx: -1.0, lsz: 0.6, rsx: -0.6, rsz: -0.7 }),
  roundChamber: g({ bry: 0.5, hry: 0.2, rhx: -1.2, rhz: -0.6, rkx: 2.0, sz: 0.25, lkx: 0.2, lhx: 0 }),
  roundhouse: g({ bry: 1.25, hry: 0.3, sz: 0.55, sx: -0.1, rhx: -0.35, rhz: -1.5, rkx: 0.08, rfx: -0.5, lkx: 0.15, lhx: 0.0, lhz: 0.15, bz: 0.15, lsx: -0.6, lsz: 0.9, rsx: -0.3, rsz: -1.0 }),
  // летящ ритник
  flyCrouch: g({ by: -0.25, lkx: 1.2, rkx: 1.2, lhx: -0.9, rhx: -0.4, sx: 0.35, lsx: 0.3, rsx: 0.3, lex: -0.5, rex: -0.5 }),
  flyUp: g({ by: 0.55, bz: 0.45, lhx: -1.2, lkx: 1.6, rhx: -0.5, rkx: 2.0, sx: 0.1, lsx: -2.5, rsx: -2.5, lex: -0.4, rex: -0.4 }),
  flyKick: g({ by: 0.45, bz: 0.95, sx: -0.45, lhx: -1.55, lkx: 0.02, lfx: -0.4, rhx: 0.2, rkx: 2.0, lsx: -0.2, lsz: 1.2, rsx: 0.4, rsz: -1.1, rex: -0.4 }),
  // глава
  headWind: g({ sx: -0.35, nx: -0.4, bz: -0.05 }),
  headbutt: g({ sx: 0.65, nx: 0.55, bz: 0.32, lsx: -0.8, rsx: -0.8, lsz: 0.6, rsz: -0.6, lex: -0.5, rex: -0.5 }),
  // енергия
  chargeBlast: g({ sy: 1.0, hry: 0.3, lsx: 0.5, rsx: 0.5, lsz: -0.1, rsz: 0.1, lex: -1.7, rex: -1.7, by: -0.16, lkx: 0.9, rkx: 0.9 }),
  blast: g({ sy: -0.2, hry: -0.1, lsx: -1.55, rsx: -1.55, lsz: -0.18, rsz: 0.18, lex: -0.05, rex: -0.05, bz: 0.18, by: -0.12, rhx: 0.45, rkx: 0.3 }),
  powerFlex: g({ lsy: 1.57, lsz: 1.35, lsx: 0, lex: -1.9, rsy: -1.57, rsz: -1.35, rsx: 0, rex: -1.9, by: -0.18, lkx: 0.9, rkx: 0.9, lhx: -0.5, rhx: -0.5, lhz: 0.3, rhz: -0.3, sx: -0.1, nx: -0.25, hry: 0 }),
  // реакции
  hitLight: g({ sx: -0.3, nx: -0.45, ny: 0.1, bz: -0.12, lsx: -0.9, rsx: -0.6 }),
  hitHeavy: g({ sx: -0.55, sz: 0.2, nx: -0.6, ny: 0.35, bz: -0.4, by: -0.05, lsx: -0.2, lsz: 1.0, rsx: -0.4, rsz: -1.0, lex: -0.6, rex: -0.6, lhx: -0.7, lkx: 0.6 }),
  blockHit: g({ lsx: -1.6, lsz: -0.4, lex: -2.15, rsx: -1.5, rsz: 0.4, rex: -2.15, sx: 0.3, nx: 0.45, by: -0.15, bz: -0.12 }),
  dodge: g({ sx: -0.5, sz: -0.35, by: -0.12, bz: -0.25, bx: 0.15, nx: -0.2 }),
  fallBack: g({ brx: -0.6, by: 0.0, bz: -0.25, sx: -0.4, nx: -0.6, lsz: 1.3, rsz: -1.3, lsx: -0.4, rsx: -0.4, lex: -0.4, rex: -0.4, lhx: -0.9, lkx: 0.8 }),
  down: {
    ...ZERO,
    brx: -1.5,
    by: 0.14,
    bz: -0.25,
    nx: -0.2,
    ny: 0.4,
    lsx: -0.3,
    lsz: 1.4,
    rsx: -0.6,
    rsz: -1.1,
    lex: -0.5,
    rex: -0.8,
    lhx: -0.4,
    lkx: 0.9,
    rhx: -0.15,
    rkx: 0.3,
    lhz: 0.15,
    rhz: -0.12,
  },
  kneelUp: g({ by: -0.45, lhx: -1.5, lkx: 1.6, rhx: 0.6, rkx: 2.1, sx: 0.45, nx: 0.3, lsx: -0.5, rsx: -0.2, lex: -0.4, rex: -0.4, bz: -0.4 }),
  kneel: g({ by: -0.42, lhx: -1.4, lkx: 1.6, rhx: 0.5, rkx: 2.0, sx: 0.55, nx: 0.6, lsx: 0.1, rsx: 0.1, lsz: 0.15, rsz: -0.15, lex: -0.2, rex: -0.2 }),
  // движение
  stepA: g({ by: -0.03, bz: 0.0, lhx: -0.6, lkx: 0.6, rhx: 0.35, rkx: 0.8 }),
  stepB: g({ by: -0.1, lhx: -0.3, lkx: 0.7, rhx: 0.0, rkx: 0.5 }),
  dash: g({ sx: 0.35, by: -0.06, nx: 0.25 }),
  // емоции
  taunt1: g({ lsx: -1.4, lsy: 1.2, lex: -1.0, hry: -0.2, sy: -0.1, nx: -0.15, ny: 0.0, sx: -0.1 }),
  taunt2: g({ lsx: -1.4, lsy: 1.2, lex: -2.0, hry: -0.2, sy: -0.1, nx: -0.2, ny: 0.15, sx: -0.12 }),
  stumble1: g({ sx: 0.75, nx: 0.4, bz: 0.25, by: -0.15, lsx: -0.3, lsz: 1.4, rsx: -2.2, rsz: -1.0, lex: -0.3, rex: -0.4, lhx: -1.0, lkx: 1.0, rhx: 0.5, rkx: 0.2 }),
  stumble2: g({ sx: 0.4, nx: 0.0, ny: -0.4, bz: 0.15, by: -0.2, lsz: 0.9, rsz: -0.9, lsx: -0.6, rsx: -0.6, lhx: -0.8, lkx: 1.2 }),
  whiff: g({ rsx: -1.65, rsz: 0.3, rex: -0.05, sy: 1.0, sx: 0.35, hry: 0.3, bz: 0.4, nx: 0.3, rhx: 0.6, rkx: 0.1 }),
  victory1: g({ rsx: -3.05, rsz: 0.15, rex: -0.2, lsx: -0.3, lsz: 0.4, lex: -1.4, sx: -0.15, nx: -0.35, hry: 0, sy: 0, by: 0.0, lkx: 0.15, rkx: 0.15, lhx: -0.1, rhx: 0.05 }),
  victory2: g({ rsx: -3.1, rsz: 0.3, rex: -0.05, lsx: -3.1, lsz: -0.3, lex: -0.05, sx: -0.2, nx: -0.4, hry: 0, sy: 0, by: 0.1, lkx: 0.05, rkx: 0.05, lhx: 0, rhx: 0 }),
  bow: g({ sx: 0.7, nx: 0.3, lsx: 0, rsx: 0, lsz: 0.1, rsz: -0.1, lex: -0.1, rex: -0.1, hry: 0, sy: 0, ny: 0, by: 0, lkx: 0.1, rkx: 0.1, lhx: -0.1, rhx: 0.1, lfx: 0, rfx: 0 }),
}

/**
 * Клип: масив от ключове {p: поза, t: секунди, e: easing, ev: събитие в края на ключа}
 * hold: последната поза се задържа (за K.O. / победа)
 */
export const CLIPS = {
  idle: { keys: [{ p: P.guard, t: 0.25 }] },
  jab: { keys: [{ p: P.jabWind, t: 0.08 }, { p: P.jab, t: 0.09, e: 'out', ev: 'impact' }, { p: P.guard, t: 0.22 }] },
  cross: { keys: [{ p: P.crossWind, t: 0.12 }, { p: P.cross, t: 0.1, e: 'out', ev: 'impact' }, { p: P.cross, t: 0.08 }, { p: P.guard, t: 0.28 }] },
  hook: { keys: [{ p: P.hookWind, t: 0.14 }, { p: P.hook, t: 0.11, e: 'out', ev: 'impact' }, { p: P.hook, t: 0.08 }, { p: P.guard, t: 0.3 }] },
  uppercut: { keys: [{ p: P.upperCrouch, t: 0.18 }, { p: P.uppercut, t: 0.12, e: 'out', ev: 'impact' }, { p: P.uppercut, t: 0.12 }, { p: P.guard, t: 0.32 }] },
  knee: { keys: [{ p: P.kneeChamber, t: 0.14 }, { p: P.knee, t: 0.1, e: 'out', ev: 'impact' }, { p: P.knee, t: 0.08 }, { p: P.guard, t: 0.3 }] },
  frontKick: { keys: [{ p: P.frontChamber, t: 0.16 }, { p: P.frontKick, t: 0.1, e: 'out', ev: 'impact' }, { p: P.frontKick, t: 0.1 }, { p: P.frontChamber, t: 0.12 }, { p: P.guard, t: 0.25 }] },
  roundhouse: { keys: [{ p: P.roundChamber, t: 0.16 }, { p: P.roundhouse, t: 0.13, e: 'out', ev: 'impact' }, { p: P.roundhouse, t: 0.1 }, { p: P.roundChamber, t: 0.16 }, { p: P.guard, t: 0.28 }] },
  flyingKick: { keys: [{ p: P.flyCrouch, t: 0.18 }, { p: P.flyUp, t: 0.16, e: 'out' }, { p: P.flyKick, t: 0.12, e: 'out', ev: 'impact' }, { p: P.flyKick, t: 0.1 }, { p: P.stepB, t: 0.22, e: 'in' }, { p: P.guard, t: 0.25 }] },
  headbutt: { keys: [{ p: P.headWind, t: 0.18 }, { p: P.headbutt, t: 0.1, e: 'out', ev: 'impact' }, { p: P.headbutt, t: 0.1 }, { p: P.guard, t: 0.3 }] },
  combo: {
    keys: [
      { p: P.jabWind, t: 0.07 },
      { p: P.jab, t: 0.08, e: 'out', ev: 'impact' },
      { p: P.crossWind, t: 0.08 },
      { p: P.cross, t: 0.09, e: 'out', ev: 'impact' },
      { p: P.roundChamber, t: 0.14 },
      { p: P.roundhouse, t: 0.12, e: 'out', ev: 'impact' },
      { p: P.roundhouse, t: 0.08 },
      { p: P.guard, t: 0.3 },
    ],
  },
  finisher: {
    keys: [
      { p: P.jab, t: 0.08, e: 'out', ev: 'impact' },
      { p: P.cross, t: 0.09, e: 'out', ev: 'impact' },
      { p: P.upperCrouch, t: 0.14 },
      { p: P.uppercut, t: 0.11, e: 'out', ev: 'impact' },
      { p: P.roundChamber, t: 0.18 },
      { p: P.roundhouse, t: 0.13, e: 'out', ev: 'impact' },
      { p: P.roundhouse, t: 0.35 },
      { p: P.guard, t: 0.3 },
    ],
  },
  powerUp: { keys: [{ p: P.powerFlex, t: 0.25, e: 'out', ev: 'aura' }, { p: P.powerFlex, t: 0.45 }, { p: P.guard, t: 0.2 }] },
  blast: { keys: [{ p: P.chargeBlast, t: 0.35, ev: 'charge' }, { p: P.chargeBlast, t: 0.15 }, { p: P.blast, t: 0.1, e: 'out', ev: 'release' }, { p: P.blast, t: 0.4 }, { p: P.guard, t: 0.3 }] },
  feint: { keys: [{ p: P.dash, t: 0.1 }, { p: g({ lsx: -1.45, lex: -0.7, bz: 0.1, sy: -0.15 }), t: 0.08, e: 'out', ev: 'impact' }, { p: P.guard, t: 0.12 }, { p: g({ by: -0.12, sx: 0.2 }), t: 0.1 }, { p: P.guard, t: 0.15 }] },
  whiff: { keys: [{ p: P.crossWind, t: 0.14 }, { p: P.whiff, t: 0.14, e: 'out', ev: 'impact' }, { p: P.whiff, t: 0.18 }, { p: P.stumble2, t: 0.2 }, { p: P.guard, t: 0.3 }] },
  guardUp: { keys: [{ p: P.guardHigh, t: 0.18, e: 'out', ev: 'shield' }, { p: P.guardHigh, t: 0.6 }, { p: P.guard, t: 0.3 }] },
  stumble: { keys: [{ p: P.stumble1, t: 0.2, e: 'out', ev: 'stumble' }, { p: P.stumble2, t: 0.25 }, { p: P.stumble1, t: 0.2 }, { p: P.guard, t: 0.4 }] },
  taunt: { keys: [{ p: P.taunt1, t: 0.2 }, { p: P.taunt2, t: 0.16 }, { p: P.taunt1, t: 0.16 }, { p: P.taunt2, t: 0.16 }, { p: P.guard, t: 0.25 }] },
  advance: { keys: [{ p: P.stepA, t: 0.14 }, { p: P.stepB, t: 0.14 }, { p: P.stepA, t: 0.12 }, { p: P.guard, t: 0.15 }] },
  stepBack: { keys: [{ p: P.stepB, t: 0.14 }, { p: P.stepA, t: 0.14 }, { p: P.guard, t: 0.15 }] },
  dash: { keys: [{ p: P.dash, t: 0.12 }, { p: P.guard, t: 0.12 }] },
  // реакции
  hitLight: { keys: [{ p: P.hitLight, t: 0.06, e: 'out' }, { p: P.hitLight, t: 0.08 }, { p: P.guard, t: 0.28 }] },
  hitHeavy: { keys: [{ p: P.hitHeavy, t: 0.08, e: 'out' }, { p: P.hitHeavy, t: 0.18 }, { p: P.guard, t: 0.4 }] },
  block: { keys: [{ p: P.blockHit, t: 0.06, e: 'out' }, { p: P.blockHit, t: 0.16 }, { p: P.guard, t: 0.3 }] },
  dodge: { keys: [{ p: P.dodge, t: 0.12, e: 'out' }, { p: P.dodge, t: 0.16 }, { p: P.guard, t: 0.28 }] },
  knockdown: {
    keys: [
      { p: P.hitHeavy, t: 0.08, e: 'out' },
      { p: P.fallBack, t: 0.2 },
      { p: P.down, t: 0.22, e: 'in', ev: 'land' },
      { p: P.down, t: 0.55 },
      { p: P.kneelUp, t: 0.35 },
      { p: P.guard, t: 0.35 },
    ],
  },
  ko: {
    hold: true,
    keys: [
      { p: P.hitHeavy, t: 0.08, e: 'out' },
      { p: g({ by: 0.75, bz: -0.35, brx: -0.9, sx: -0.5, nx: -0.6, lsz: 1.4, rsz: -1.4, lsx: -0.5, rsx: -0.5, lex: -0.3, rex: -0.3, lhx: -0.8, lkx: 0.6, rhx: -0.3, rkx: 0.9 }), t: 0.32, e: 'out' },
      { p: P.down, t: 0.3, e: 'in', ev: 'land' },
      { p: g({ ...P.down, by: 0.22 }), t: 0.12, e: 'out' },
      { p: P.down, t: 0.14, e: 'in' },
      { p: P.down, t: 0.2 },
    ],
  },
  resign: { hold: true, keys: [{ p: P.stumble2, t: 0.3 }, { p: P.kneel, t: 0.5, e: 'inout', ev: 'land' }, { p: P.kneel, t: 0.2 }] },
  victory: { hold: true, keys: [{ p: P.victory1, t: 0.3, e: 'out' }, { p: P.victory2, t: 0.25 }, { p: P.victory1, t: 0.25 }, { p: P.victory2, t: 0.3 }] },
  // победни пози (отключват се със звезди – Профил → Победа)
  winBow: { hold: true, keys: [{ p: P.guard, t: 0.2 }, { p: P.bow, t: 0.5, e: 'inout' }, { p: P.bow, t: 0.35 }, { p: P.victory1, t: 0.35, e: 'out' }] },
  winTaunt: { hold: true, keys: [{ p: P.taunt1, t: 0.2 }, { p: P.taunt2, t: 0.16 }, { p: P.taunt1, t: 0.16 }, { p: P.taunt2, t: 0.16 }, { p: P.victory2, t: 0.35, e: 'out' }] },
  winKick: { hold: true, keys: [{ p: P.roundChamber, t: 0.18 }, { p: P.roundhouse, t: 0.18, e: 'out' }, { p: P.roundhouse, t: 0.25 }, { p: P.guard, t: 0.2 }, { p: P.victory1, t: 0.3, e: 'out' }, { p: P.victory2, t: 0.3 }] },
  winFlex: { hold: true, keys: [{ p: P.powerFlex, t: 0.35, e: 'out' }, { p: P.powerFlex, t: 0.55 }, { p: P.victory2, t: 0.3, e: 'out' }] },
  bow: { hold: true, keys: [{ p: P.guard, t: 0.2 }, { p: P.bow, t: 0.5, e: 'inout' }, { p: P.bow, t: 0.4 }] },
  getUp: { keys: [{ p: P.kneelUp, t: 0.4 }, { p: P.guard, t: 0.4 }] },
}


// ============================================================================
//  СПЕЦИАЛНИ ДВИЖЕНИЯ (подпис на всяка фигура) + "жив" бой между ходовете
// ============================================================================
Object.assign(P, {
  // салта / скокове
  leapCrouch: g({ by: -0.28, sx: 0.45, lkx: 1.3, rkx: 1.3, lhx: -1.0, rhx: -0.5, lsx: 0.5, rsx: 0.5, lex: -0.4, rex: -0.4, nx: 0.3 }),
  leapTuck: g({ by: 0.85, bz: 0.45, fx: Math.PI, lhx: -2.0, lkx: 2.3, rhx: -2.0, rkx: 2.3, lsx: -1.6, rsx: -1.6, lex: -1.6, rex: -1.6, sx: 0.5, nx: 0.5 }),
  leapTuck2: g({ by: 0.95, bz: 0.75, fx: TAU, lhx: -2.0, lkx: 2.3, rhx: -2.0, rkx: 2.3, lsx: -1.6, rsx: -1.6, lex: -1.6, rex: -1.6, sx: 0.5, nx: 0.5 }),
  leapKick: g({ by: 0.42, bz: 1.0, sx: -0.5, lhx: -1.6, lkx: 0.02, lfx: -0.5, rhx: 0.3, rkx: 2.1, lsx: 0.2, lsz: 1.3, rsx: 0.5, rsz: -1.2, lex: -0.3, rex: -0.3, nx: 0.1 }),
  land: g({ by: -0.22, sx: 0.35, lkx: 1.1, rkx: 1.0, lhx: -0.9, rhx: -0.2, lsz: 0.6, rsz: -0.6, lsx: -0.6, rsx: -0.6 }),
  backflipUp: g({ by: 0.75, bz: -0.2, fx: -Math.PI, lhx: -1.8, lkx: 2.2, rhx: -1.8, rkx: 2.2, lsx: -2.8, rsx: -2.8, lex: -0.3, rex: -0.3 }),
  backflipEnd: g({ by: 0.35, bz: -0.3, fx: -TAU, lhx: -0.6, lkx: 0.8, rhx: -0.3, rkx: 0.8, lsx: -2.2, rsx: -2.2, lsz: 0.7, rsz: -0.7 }),
  // пирует с обратен юмрук
  spinWind: g({ fy: -0.6, sy: -0.4, lsx: -1.0, lex: -1.9, by: -0.12 }),
  spinFist: g({ fy: TAU, lsx: -1.45, lsz: 1.1, lsy: 0, lex: -0.1, sy: 0.2, bz: 0.25, nx: 0.0, by: -0.04 }),
  spinKick: g({ fy: TAU, bry: 0, hry: 0.3, sz: 0.55, rhx: -0.35, rhz: -1.55, rkx: 0.05, rfx: -0.5, lkx: 0.15, lhz: 0.15, bz: 0.25, by: 0.1, lsx: -0.6, lsz: 0.9, rsx: -0.3, rsz: -1.0 }),
  // таран (топ)
  chargeLow: g({ sx: 0.75, nx: 0.55, by: -0.18, bz: 0.15, lsx: -1.9, lsz: -0.5, lex: -2.0, rsx: -1.4, rsz: 0.4, rex: -2.1, lhx: -1.1, lkx: 1.2, rhx: 0.6, rkx: 0.4, hry: -0.9 }),
  shoulder: g({ sx: 0.5, nx: 0.4, by: -0.1, bz: 0.4, sy: -0.6, hry: -1.0, lsx: -0.4, lsz: 0.2, lex: -1.5, rsx: -1.4, rex: -2.0, lhx: -0.8, lkx: 0.6, rhx: 0.7, rkx: 0.2 }),
  // цар – чук отгоре
  hammerUp: g({ by: 0.45, bz: 0.25, lsx: -3.0, rsx: -3.0, lsz: -0.3, rsz: 0.3, lex: -0.9, rex: -0.9, sx: -0.35, nx: -0.3, lhx: -1.0, lkx: 1.4, rhx: -0.4, rkx: 1.6 }),
  hammerDown: g({ by: -0.25, bz: 0.35, lsx: -1.2, rsx: -1.2, lsz: -0.2, rsz: 0.2, lex: -0.2, rex: -0.2, sx: 0.85, nx: 0.6, lhx: -1.0, lkx: 1.3, rhx: 0.2, rkx: 1.1 }),
  // фитнес на място
  weaveL: g({ by: -0.2, sx: 0.35, sz: 0.32, bx: 0.08, nx: 0.3 }),
  weaveR: g({ by: -0.2, sx: 0.35, sz: -0.32, bx: -0.08, nx: 0.3 }),
  shuffleA: g({ by: -0.05, lhx: -0.55, lkx: 0.45, rhx: 0.3, rkx: 0.7, bz: 0.04 }),
  shuffleB: g({ by: -0.11, lhx: -0.3, lkx: 0.75, rhx: 0.05, rkx: 0.45, bz: -0.02 }),
  parry: g({ lsx: -1.5, lsz: -0.6, lex: -1.9, sy: -0.3, bz: -0.06, nx: 0.25 }),
  sideL: g({ bx: 0.45, by: -0.1, sz: 0.25, lhz: 0.4, rhz: 0.1, lkx: 0.7, rkx: 0.7 }),
  sideR: g({ bx: -0.45, by: -0.1, sz: -0.25, lhz: -0.1, rhz: -0.4, lkx: 0.7, rkx: 0.7 }),
  hopUp: g({ by: 0.35, bx: 0.25, lhx: -1.0, lkx: 1.5, rhx: -0.5, rkx: 1.7, lsx: -1.6, rsx: -1.3 }),
  march: g({ by: -0.02, lhx: -0.9, lkx: 1.1, rhx: 0.2, rkx: 0.3, sx: -0.05 }),
})

const key = (p, t, e, ev) => ({ p, t, e, ev })
const I = 'impact'

Object.assign(CLIPS, {
  // ----- Пешка: "Pawn Storm" – вихрушка от удари
  pawnStorm: {
    keys: [
      key(P.jabWind, 0.06),
      key(P.jab, 0.06, 'out', I),
      key(P.crossWind, 0.05),
      key(P.cross, 0.06, 'out', I),
      key(P.jabWind, 0.05),
      key(P.jab, 0.06, 'out', I),
      key(P.crossWind, 0.05),
      key(P.cross, 0.06, 'out', I),
      key(P.upperCrouch, 0.1),
      key(P.uppercut, 0.1, 'out', I),
      key(P.uppercut, 0.12),
      key(P.guard, 0.25),
    ],
  },
  // ----- Кон: "L-Leap" – салто напред + летящ ритник
  knightLeap: {
    keys: [
      key(P.leapCrouch, 0.16, 'out', 'jump'),
      key(P.leapTuck, 0.17),
      key(P.leapTuck2, 0.15),
      key(P.leapKick, 0.1, 'out', I),
      key(P.leapKick, 0.1),
      key(P.land, 0.16, 'in', 'land'),
      key(P.guard, 0.25),
    ],
  },
  // ----- Офицер: "Diagonal Cyclone" – пирует с обратен юмрук + кроше
  bishopCyclone: {
    keys: [
      key(P.spinWind, 0.12),
      key(P.spinFist, 0.24, 'inout', I),
      key(P.hookWind, 0.08),
      key(P.hook, 0.09, 'out', I),
      key(P.hook, 0.1),
      key(P.guard, 0.28),
    ],
  },
  // ----- Топ: "Tower Charge" – таран с рамо + отблъскващ ритник
  rookCharge: {
    keys: [
      key(P.chargeLow, 0.16, 'out', 'charge'),
      key(P.shoulder, 0.1, 'out', I),
      key(P.frontChamber, 0.12),
      key(P.frontKick, 0.09, 'out', I),
      key(P.frontKick, 0.12),
      key(P.guard, 0.3),
    ],
  },
  // ----- Царица: "Royal Storm" – 5 удара + пирует ритник
  queenStorm: {
    keys: [
      key(P.jab, 0.07, 'out', I),
      key(P.crossWind, 0.05),
      key(P.cross, 0.07, 'out', I),
      key(P.hookWind, 0.06),
      key(P.hook, 0.07, 'out', I),
      key(P.upperCrouch, 0.09),
      key(P.uppercut, 0.09, 'out', I),
      key(P.roundChamber, 0.1),
      key(P.spinKick, 0.22, 'inout', I),
      key(P.roundhouse, 0.12),
      key(P.guard, 0.3),
    ],
  },
  // ----- Цар: "Royal Slam" – скок и чук отгоре + удар с глава
  kingSlam: {
    keys: [
      key(P.leapCrouch, 0.14, 'out', 'jump'),
      key(P.hammerUp, 0.18, 'out'),
      key(P.hammerDown, 0.1, 'in', I),
      key(P.hammerDown, 0.12, 'linear', 'quake'),
      key(P.headWind, 0.12),
      key(P.headbutt, 0.08, 'out', I),
      key(P.headbutt, 0.1),
      key(P.guard, 0.3),
    ],
  },
  // ----- Мат: най-дългото комбо
  finisher: {
    keys: [
      key(P.jab, 0.07, 'out', I),
      key(P.cross, 0.08, 'out', I),
      key(P.spinWind, 0.08),
      key(P.spinFist, 0.2, 'inout', I),
      key(P.upperCrouch, 0.12),
      key(P.uppercut, 0.1, 'out', I),
      key(P.leapCrouch, 0.12),
      key(P.leapTuck, 0.14),
      key(P.leapTuck2, 0.13),
      key(P.leapKick, 0.1, 'out', I),
      key(P.leapKick, 0.25),
      key(P.land, 0.16, 'in', 'land'),
      key(P.guard, 0.3),
    ],
  },
  // ----- Рокада: "Fortress" – назад салто + гарда
  fortress: {
    keys: [
      key(P.leapCrouch, 0.12),
      key(P.backflipUp, 0.2),
      key(P.backflipEnd, 0.18),
      key(P.land, 0.14, 'in', 'land'),
      key(P.guardHigh, 0.14, 'out', 'shield'),
      key(P.guardHigh, 0.45),
      key(P.guard, 0.25),
    ],
  },
  backflip: { keys: [key(P.leapCrouch, 0.1), key(P.backflipUp, 0.18), key(P.backflipEnd, 0.16), key(P.land, 0.12, 'in', 'land'), key(P.guard, 0.2)] },
  // ----- тихи ходове
  hop: { keys: [key(P.leapCrouch, 0.1), key(P.hopUp, 0.16, 'out'), key(P.sideL, 0.14, 'in', 'land'), key(P.hopUp, 0.14, 'out'), key(P.guard, 0.16, 'in', 'land')] },
  sidestep: { keys: [key(P.sideL, 0.16, 'out'), key(P.sideL, 0.12), key(P.dash, 0.12), key(P.sideR, 0.16), key(P.guard, 0.18)] },
  dashIn: { keys: [key(P.dash, 0.08), key(P.chargeLow, 0.14, 'out'), key(P.dash, 0.12), key(P.guard, 0.2)] },
  march: { keys: [key(P.march, 0.13), key(P.stepB, 0.11), key(P.march, 0.13), key(P.guard, 0.15)] },
  kingStep: { keys: [key(P.stepA, 0.16), key(P.guardHigh, 0.14), key(P.stepB, 0.14), key(P.guard, 0.18)] },
  powerStance: { keys: [key(P.powerFlex, 0.22, 'out', 'aura'), key(P.powerFlex, 0.35), key(P.guard, 0.22)] },
  // ----- "жив" бой между ходовете
  shuffle: { keys: [key(P.shuffleA, 0.1), key(P.shuffleB, 0.1), key(P.shuffleA, 0.1), key(P.guard, 0.1)] },
  weave: { keys: [key(P.weaveL, 0.16, 'out'), key(P.weaveR, 0.2), key(P.weaveL, 0.18), key(P.guard, 0.18)] },
  shadowJab: { keys: [key(P.jab, 0.07, 'out', 'air'), key(P.jabWind, 0.07), key(P.jab, 0.07, 'out', 'air'), key(P.guard, 0.15)] },
  sparJab: { keys: [key(P.jabWind, 0.06), key(P.jab, 0.07, 'out', 'spar'), key(P.guard, 0.18)] },
  sparCross: { keys: [key(P.crossWind, 0.08), key(P.cross, 0.08, 'out', 'spar'), key(P.guard, 0.22)] },
  sparKick: { keys: [key(P.frontChamber, 0.12), key(P.frontKick, 0.08, 'out', 'spar'), key(P.frontChamber, 0.1), key(P.guard, 0.2)] },
  parry: { keys: [key(P.parry, 0.05, 'out'), key(P.parry, 0.1), key(P.guard, 0.16)] },
  duck: { keys: [key(P.weaveR, 0.07, 'out'), key(P.weaveR, 0.12), key(P.guard, 0.16)] },
})

export const POSES = P

// ============================================================================
//  БОЙНИ СТИЛОВЕ: бокс, муай тай, карате, таекуондо, кунг-фу, нинджа
// ============================================================================
Object.assign(P, {
  // лакти и клинч (муай тай)
  elbowWind: g({ lsx: -1.2, lsz: 1.0, lsy: -1.2, lex: -2.4, sy: 0.4 }),
  elbow: g({ lsx: -1.55, lsz: 0.9, lsy: -1.5, lex: -2.5, sy: -0.8, hry: -0.9, bz: 0.24, nx: 0.2 }),
  elbowR: g({ rsx: -1.55, rsz: -0.9, rsy: 1.5, rex: -2.5, sy: 0.8, hry: 0.2, bz: 0.26, nx: 0.2 }),
  clinch: g({ lsx: -2.0, lsz: -0.3, lex: -1.2, rsx: -2.0, rsz: 0.3, rex: -1.2, bz: 0.35, sx: 0.2, nx: 0.2 }),
  clinchKnee: g({ lsx: -2.0, lsz: -0.3, lex: -1.2, rsx: -2.0, rsz: 0.3, rex: -1.2, bz: 0.38, sx: -0.05, nx: 0.2, rhx: -1.9, rkx: 2.4, rfx: 0.4, by: 0.05 }),
  muayKick: g({ bry: 1.3, hry: 0.3, sz: 0.6, sx: -0.2, rhx: -0.35, rhz: -1.5, rkx: 0.06, rfx: -0.4, lkx: 0.15, lhz: 0.15, bz: 0.15, lsx: -1.4, lsz: 0.4, lex: -1.9, rsx: 0.5, rsz: -0.4, rex: -0.2 }),
  flyKnee: g({ by: 0.6, bz: 0.75, rhx: -2.1, rkx: 2.5, lhx: 0.4, lkx: 1.2, lsx: -2.0, rsx: -2.0, lsz: -0.3, rsz: 0.3, lex: -1.0, rex: -1.0, sx: 0.1 }),
  // странични и брадвени ритници (таекуондо)
  sideChamber: g({ bry: 1.3, hry: 0.2, rhx: -1.2, rhz: -0.4, rkx: 2.3, sz: 0.3, lkx: 0.25 }),
  sideKick: g({ bry: 1.45, hry: 0.2, rhx: -0.2, rhz: -1.5, rkx: 0.02, rfx: 0.3, sz: 0.75, bz: 0.22, lkx: 0.15, lsx: -0.6, lsz: 0.8, rsx: -0.2, rsz: -0.4 }),
  axeUp: g({ rhx: -2.7, rkx: 0.05, sx: -0.35, by: 0.05, lkx: 0.2, lsx: -0.8, rsx: -0.6 }),
  axeDown: g({ rhx: -1.1, rkx: 0.05, sx: 0.25, bz: 0.28, by: -0.05, lkx: 0.5 }),
  tornadoUp: g({ by: 0.7, bz: 0.4, fy: Math.PI, lhx: -1.6, lkx: 2.0, rhx: -0.6, rkx: 1.5, lsx: -1.6, rsx: -1.6, lex: -1.5, rex: -1.5 }),
  tornadoKick: g({ by: 0.55, bz: 0.85, fy: TAU, rhx: -0.35, rhz: -1.55, rkx: 0.05, sz: 0.5, lhx: -1.0, lkx: 1.6, lsx: -0.6, lsz: 0.9 }),
  // карате
  chopUp: g({ lsx: -2.9, lsz: 0.5, lex: -1.2, sy: 0.3, hry: -0.2, nx: -0.1 }),
  chop: g({ lsx: -1.2, lsz: -0.2, lex: -0.1, sy: -0.5, hry: -0.7, bz: 0.24, sx: 0.25, nx: 0.2 }),
  hikite: g({ rsx: 0.35, rsz: -0.15, rex: -1.9, lsx: -1.5, lex: -0.2, by: -0.18, hry: -0.6, lhx: -0.85, lkx: 0.95, rhx: 0.55, rkx: 0.15 }),
  karatePunch: g({ rsx: -1.6, rsz: 0.1, rex: -0.04, lsx: 0.35, lsz: 0.15, lex: -1.9, sy: 0.6, hry: 0.1, bz: 0.32, by: -0.2, lhx: -1.0, lkx: 1.05, rhx: 0.6, rkx: 0.1 }),
  // бокс
  overhandUp: g({ rsx: -2.7, rsz: -0.6, rex: -1.2, sy: -0.4, by: 0.02 }),
  overhand: g({ rsx: -1.4, rsz: 0.3, rex: -0.4, sy: 0.9, sx: 0.4, bz: 0.3, by: -0.1, nx: 0.3 }),
  // кунг-фу – верижни удари
  chainA: g({ lsx: -1.55, lex: -0.15, rsx: -1.3, rex: -1.3, sx: 0.15, bz: 0.2, hry: 0 }),
  chainB: g({ rsx: -1.55, rex: -0.15, lsx: -1.3, lex: -1.3, sx: 0.15, bz: 0.2, hry: 0 }),
  // нинджа
  throwWind: g({ rsx: -2.6, rsz: -0.4, rex: -1.6, sy: 0.5, hry: 0.2, nx: 0 }),
  throwRel: g({ rsx: -1.5, rsz: 0.2, rex: -0.1, sy: -0.4, hry: -0.4, bz: 0.15 }),
  crouchLow: g({ by: -0.4, sx: 0.5, lhx: -1.4, lkx: 2.0, rhx: -0.2, rkx: 1.8, lsx: -0.6, rsx: -0.6, nx: 0.3 }),
  spinElbow: g({ fy: TAU, rsx: -1.55, rsz: -0.9, rsy: 1.5, rex: -2.5, bz: 0.28, sy: 0.3 }),
})

// стойки на стиловете
export const STANCES = {
  mixed: GUARD,
  boxing: g({ lsx: -1.05, lsz: 0.2, lex: -2.3, rsx: -0.95, rsz: -0.2, rex: -2.4, sx: 0.18, nx: 0.28, hry: -0.5, lhx: -0.35, lkx: 0.42, rkx: 0.45, rhx: 0.2 }),
  muaythai: g({ sx: -0.05, lsx: -1.35, lsz: 0.15, lex: -1.9, rsx: -1.15, rsz: -0.15, rex: -2.1, lhx: -0.55, lkx: 0.8, lfx: 0.15, rhx: 0.15, rkx: 0.25, by: -0.04, hry: -0.25, nx: 0.05 }),
  karate: g({ hry: -0.6, lsx: -1.25, lsz: 0.1, lex: -0.6, rsx: 0.35, rsz: -0.1, rex: -1.9, lhx: -0.85, lkx: 0.9, rhx: 0.55, rkx: 0.15, by: -0.16, sx: 0, nx: 0.05 }),
  taekwondo: g({ hry: -0.9, sy: -0.2, lsx: -0.8, lex: -1.4, rsx: -0.45, rex: -1.6, lhx: -0.3, lkx: 0.4, rhx: 0.25, rkx: 0.35, by: -0.06 }),
  kungfu: g({ hry: -0.4, by: -0.22, lhx: -0.9, lkx: 1.3, lfx: 0.3, rhx: 0.2, rkx: 1.1, lsx: -1.5, lsz: 0.2, lex: -0.8, rsx: -0.9, rsz: -0.2, rex: -1.7, sx: 0.1 }),
  ninja: g({ by: -0.24, sx: 0.35, nx: 0.15, hry: -0.7, lsx: -1.45, lsz: 0.1, lex: -0.35, rsx: -0.6, rsz: -0.4, rex: -2.0, lhx: -0.95, lkx: 1.25, rhx: 0.4, rkx: 1.0 }),
}

const T = 'throw'
Object.assign(CLIPS, {
  // ---- бокс
  boxFlurry: { range: 'close', keys: [key(P.jabWind, 0.05), key(P.jab, 0.06, 'out', I), key(P.jabWind, 0.05), key(P.jab, 0.06, 'out', I), key(P.crossWind, 0.06), key(P.cross, 0.07, 'out', I), key(P.hookWind, 0.07), key(P.hook, 0.08, 'out', I), key(P.upperCrouch, 0.1), key(P.uppercut, 0.09, 'out', I), key(P.uppercut, 0.1), key(P.guard, 0.25)] },
  boxRush: { range: 'mid', keys: [key(P.dash, 0.1, 'out', 'charge'), key(P.cross, 0.08, 'out', I), key(P.crossWind, 0.07), key(P.cross, 0.08, 'out', I), key(P.cross, 0.1), key(P.guard, 0.25)] },
  boxOverhand: { range: 'close', keys: [key(P.overhandUp, 0.16), key(P.overhand, 0.1, 'out', I), key(P.upperCrouch, 0.12), key(P.uppercut, 0.1, 'out', I), key(P.uppercut, 0.12), key(P.guard, 0.28)] },
  boxWeave: { range: 'close', keys: [key(P.weaveL, 0.12, 'out'), key(P.weaveR, 0.14), key(P.hookWind, 0.07), key(P.hook, 0.08, 'out', I), key(P.upperCrouch, 0.1), key(P.uppercut, 0.09, 'out', I), key(P.uppercut, 0.1), key(P.guard, 0.26)] },
  boxStorm: { range: 'close', keys: [key(P.jab, 0.06, 'out', I), key(P.crossWind, 0.05), key(P.cross, 0.07, 'out', I), key(P.hookWind, 0.06), key(P.hook, 0.07, 'out', I), key(P.overhandUp, 0.1), key(P.overhand, 0.08, 'out', I), key(P.upperCrouch, 0.09), key(P.uppercut, 0.09, 'out', I), key(P.uppercut, 0.12), key(P.guard, 0.28)] },
  boxFinisher: { range: 'close', keys: [key(P.jab, 0.06, 'out', I), key(P.cross, 0.07, 'out', I), key(P.hookWind, 0.06), key(P.hook, 0.07, 'out', I), key(P.weaveR, 0.14), key(P.upperCrouch, 0.18), key(P.uppercut, 0.12, 'out', I), key(P.uppercut, 0.45), key(P.guard, 0.3)] },
  // ---- муай тай
  elbow: { range: 'close', keys: [key(P.elbowWind, 0.09), key(P.elbow, 0.08, 'out', I), key(P.elbow, 0.08), key(P.guard, 0.24)] },
  kneeClinch: { range: 'close', keys: [key(P.clinch, 0.12), key(P.clinchKnee, 0.09, 'out', I), key(P.clinch, 0.1), key(P.clinchKnee, 0.09, 'out', I), key(P.clinch, 0.1), key(P.guard, 0.26)] },
  teep: { range: 'mid', keys: [key(P.frontChamber, 0.12), key(P.frontKick, 0.08, 'out', I), key(P.frontKick, 0.1), key(P.frontChamber, 0.1), key(P.guard, 0.22)] },
  muayKick: { range: 'mid', keys: [key(P.roundChamber, 0.13), key(P.muayKick, 0.11, 'out', I), key(P.muayKick, 0.12), key(P.roundChamber, 0.12), key(P.guard, 0.26)] },
  flyingKnee: { range: 'mid', leap: true, keys: [key(P.leapCrouch, 0.14, 'out', 'jump'), key(P.flyKnee, 0.18, 'out', I), key(P.flyKnee, 0.1), key(P.land, 0.14, 'in', 'land'), key(P.guard, 0.24)] },
  teepCombo: { range: 'mid', keys: [key(P.frontChamber, 0.11), key(P.frontKick, 0.08, 'out', I), key(P.frontChamber, 0.08), key(P.roundChamber, 0.1), key(P.muayKick, 0.1, 'out', I), key(P.muayKick, 0.12), key(P.guard, 0.26)] },
  elbowStorm: { range: 'close', keys: [key(P.elbow, 0.08, 'out', I), key(P.elbowR, 0.08, 'out', I), key(P.clinch, 0.1), key(P.clinchKnee, 0.08, 'out', I), key(P.roundChamber, 0.1), key(P.muayKick, 0.1, 'out', I), key(P.muayKick, 0.12), key(P.guard, 0.26)] },
  spinElbow: { range: 'close', keys: [key(P.spinWind, 0.1), key(P.spinElbow, 0.24, 'inout', I), key(P.elbowR, 0.12), key(P.guard, 0.26)] },
  muayStorm: { range: 'close', keys: [key(P.jab, 0.06, 'out', I), key(P.cross, 0.07, 'out', I), key(P.elbowWind, 0.06), key(P.elbow, 0.07, 'out', I), key(P.clinch, 0.09), key(P.clinchKnee, 0.08, 'out', I), key(P.roundChamber, 0.1), key(P.muayKick, 0.1, 'out', I), key(P.muayKick, 0.12), key(P.guard, 0.26)] },
  // ---- карате
  karatePunch: { range: 'close', keys: [key(P.hikite, 0.1), key(P.karatePunch, 0.07, 'out', I), key(P.karatePunch, 0.14), key(P.guard, 0.26)] },
  chop: { range: 'close', keys: [key(P.chopUp, 0.12), key(P.chop, 0.08, 'out', I), key(P.chop, 0.1), key(P.guard, 0.24)] },
  maeGeri: { range: 'mid', keys: [key(P.frontChamber, 0.1), key(P.frontKick, 0.07, 'out', I), key(P.frontChamber, 0.08), key(P.guard, 0.22)] },
  karateCombo: { range: 'close', keys: [key(P.hikite, 0.08), key(P.karatePunch, 0.07, 'out', I), key(P.chopUp, 0.09), key(P.chop, 0.07, 'out', I), key(P.frontChamber, 0.09), key(P.frontKick, 0.07, 'out', I), key(P.roundChamber, 0.1), key(P.roundhouse, 0.1, 'out', I), key(P.roundhouse, 0.1), key(P.guard, 0.26)] },
  oiZuki: { range: 'mid', keys: [key(P.hikite, 0.1, 'out', 'charge'), key(P.karatePunch, 0.08, 'out', I), key(P.frontChamber, 0.1), key(P.frontKick, 0.08, 'out', I), key(P.frontKick, 0.1), key(P.guard, 0.26)] },
  karateStorm: { range: 'close', keys: [key(P.karatePunch, 0.07, 'out', I), key(P.chopUp, 0.08), key(P.chop, 0.07, 'out', I), key(P.frontChamber, 0.08), key(P.frontKick, 0.07, 'out', I), key(P.roundChamber, 0.09), key(P.roundhouse, 0.09, 'out', I), key(P.spinWind, 0.08), key(P.spinFist, 0.2, 'inout', I), key(P.guard, 0.28)] },
  // ---- таекуондо
  sideKick: { range: 'mid', keys: [key(P.sideChamber, 0.12), key(P.sideKick, 0.09, 'out', I), key(P.sideKick, 0.12), key(P.sideChamber, 0.1), key(P.guard, 0.24)] },
  axeKick: { range: 'mid', keys: [key(P.axeUp, 0.2, 'out'), key(P.axeDown, 0.08, 'in', I), key(P.axeDown, 0.1), key(P.guard, 0.24)] },
  tkdFlurry: { range: 'mid', keys: [key(P.roundChamber, 0.1), key(P.roundhouse, 0.08, 'out', I), key(P.roundChamber, 0.08), key(P.roundhouse, 0.08, 'out', I), key(P.sideChamber, 0.09), key(P.sideKick, 0.08, 'out', I), key(P.sideKick, 0.1), key(P.guard, 0.26)] },
  spinHook: { range: 'mid', keys: [key(P.spinWind, 0.1), key(P.spinKick, 0.24, 'inout', I), key(P.roundhouse, 0.1), key(P.guard, 0.26)] },
  tornadoKick: { range: 'leap', leap: true, keys: [key(P.leapCrouch, 0.14, 'out', 'jump'), key(P.tornadoUp, 0.16), key(P.tornadoKick, 0.14, 'out', I), key(P.tornadoKick, 0.08), key(P.land, 0.14, 'in', 'land'), key(P.guard, 0.24)] },
  sideKickRush: { range: 'far', keys: [key(P.dash, 0.08, 'out', 'charge'), key(P.sideChamber, 0.1), key(P.sideKick, 0.08, 'out', I), key(P.axeUp, 0.16), key(P.axeDown, 0.08, 'in', I), key(P.axeDown, 0.1), key(P.guard, 0.26)] },
  tkdStorm: { range: 'mid', keys: [key(P.roundChamber, 0.09), key(P.roundhouse, 0.08, 'out', I), key(P.sideChamber, 0.08), key(P.sideKick, 0.08, 'out', I), key(P.spinWind, 0.08), key(P.spinKick, 0.2, 'inout', I), key(P.axeUp, 0.14), key(P.axeDown, 0.08, 'in', I), key(P.axeDown, 0.1), key(P.guard, 0.26)] },
  // ---- кунг-фу
  chainPunch: { range: 'close', keys: [key(P.chainA, 0.05, 'out', I), key(P.chainB, 0.05, 'out', I), key(P.chainA, 0.05, 'out', I), key(P.chainB, 0.05, 'out', I), key(P.chainA, 0.05, 'out', I), key(P.chainB, 0.06, 'out', I), key(P.chainB, 0.12), key(P.guard, 0.25)] },
  palmRush: { range: 'far', keys: [key(P.dash, 0.08, 'out', 'charge'), key(P.cross, 0.08, 'out', I), key(P.chopUp, 0.1), key(P.chop, 0.07, 'out', I), key(P.chop, 0.1), key(P.guard, 0.25)] },
  chopSpin: { range: 'close', keys: [key(P.spinWind, 0.1), key(P.spinFist, 0.22, 'inout', I), key(P.chopUp, 0.08), key(P.chop, 0.07, 'out', I), key(P.chop, 0.1), key(P.guard, 0.26)] },
  kungfuStorm: { range: 'close', keys: [key(P.chainA, 0.05, 'out', I), key(P.chainB, 0.05, 'out', I), key(P.chainA, 0.05, 'out', I), key(P.spinWind, 0.08), key(P.spinKick, 0.2, 'inout', I), key(P.chopUp, 0.09), key(P.chop, 0.07, 'out', I), key(P.chop, 0.1), key(P.guard, 0.26)] },
  // ---- нинджа
  shurikenVolley: { range: 'far', keys: [key(P.throwWind, 0.1), key(P.throwRel, 0.07, 'out', T), key(P.throwWind, 0.08), key(P.throwRel, 0.07, 'out', T), key(P.throwWind, 0.08), key(P.throwRel, 0.07, 'out', T), key(P.throwRel, 0.2), key(P.guard, 0.24)] },
  shuriken: { range: 'far', keys: [key(P.throwWind, 0.12), key(P.throwRel, 0.07, 'out', T), key(P.throwRel, 0.2), key(P.guard, 0.24)] },
  vanishStrike: { range: 'none', keys: [key(P.crouchLow, 0.14, 'out', 'vanish'), key(P.chopUp, 0.12), key(P.chop, 0.07, 'out', I), key(P.sideChamber, 0.09), key(P.sideKick, 0.08, 'out', I), key(P.sideKick, 0.12), key(P.guard, 0.26)] },
  ninjaStorm: { range: 'close', keys: [key(P.chopUp, 0.08), key(P.chop, 0.07, 'out', I), key(P.cross, 0.07, 'out', I), key(P.spinWind, 0.07), key(P.spinKick, 0.2, 'inout', I), key(P.crouchLow, 0.1, 'out', 'vanish'), key(P.sideChamber, 0.08), key(P.sideKick, 0.08, 'out', I), key(P.axeUp, 0.13), key(P.axeDown, 0.08, 'in', I), key(P.axeDown, 0.1), key(P.guard, 0.26)] },
  ninjaHop: { keys: [key(P.crouchLow, 0.1, 'out', 'vanish'), key(P.crouchLow, 0.12), key(P.guard, 0.22)] },
})
