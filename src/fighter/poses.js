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
 */
export const CHANNELS = [
  'hry', 'sx', 'sy', 'sz', 'nx', 'ny',
  'lsx', 'lsy', 'lsz', 'lex', 'rsx', 'rsy', 'rsz', 'rex',
  'lhx', 'lhz', 'lkx', 'lfx', 'rhx', 'rhz', 'rkx', 'rfx',
  'by', 'bz', 'bx', 'brx', 'bry',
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
      { p: P.hitHeavy, t: 0.1, e: 'out' },
      { p: P.fallBack, t: 0.3 },
      { p: P.down, t: 0.3, e: 'in', ev: 'land' },
      { p: P.down, t: 0.2 },
    ],
  },
  resign: { hold: true, keys: [{ p: P.stumble2, t: 0.3 }, { p: P.kneel, t: 0.5, e: 'inout', ev: 'land' }, { p: P.kneel, t: 0.2 }] },
  victory: { hold: true, keys: [{ p: P.victory1, t: 0.3, e: 'out' }, { p: P.victory2, t: 0.25 }, { p: P.victory1, t: 0.25 }, { p: P.victory2, t: 0.3 }] },
  bow: { hold: true, keys: [{ p: P.guard, t: 0.2 }, { p: P.bow, t: 0.5, e: 'inout' }, { p: P.bow, t: 0.4 }] },
  getUp: { keys: [{ p: P.kneelUp, t: 0.4 }, { p: P.guard, t: 0.4 }] },
}

export const POSES = P
