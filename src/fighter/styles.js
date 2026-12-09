/**
 * Бойни стилове: облекло, стойка, коронни движения и "фитнес" между ходовете.
 * icon = име на Material икона (емоджитата не се показват на всички системи).
 * map: общо действие от combat.js -> [клип в стила, име на удара]
 */
import { CLIPS } from './poses.js'

CLIPS.knightLeap.leap = true

export const STYLES = {
  mixed: {
    icon: 'front_hand',
    outfit: 'mixed',
    map: {},
    ambient: ['shuffle', 'weave', 'shadowJab', 'shuffle'],
  },
  boxing: {
    icon: 'sports_mma',
    outfit: 'boxing',
    map: {
      knee: ['uppercut', 'Body Uppercut'],
      flyingKick: ['boxOverhand', 'Overhand Bomb'],
      frontKick: ['boxRush', 'Straight Rush'],
      roundhouse: ['boxOverhand', 'Overhand Bomb'],
      headbutt: ['hook', 'Short Hook'],
      pawnStorm: ['boxFlurry', 'Five-Punch Flurry'],
      knightLeap: ['boxWeave', 'Bob & Weave Counter'],
      bishopCyclone: ['boxWeave', 'Bob & Weave Counter'],
      rookCharge: ['boxRush', 'Straight Rush'],
      queenStorm: ['boxStorm', 'Heavyweight Storm'],
      kingSlam: ['boxOverhand', 'Overhand Bomb'],
      finisher: ['boxFinisher', 'KNOCKOUT UPPERCUT'],
      sparKick: ['sparCross', null],
    },
    ambient: ['weave', 'shadowJab', 'shuffle', 'weave', 'shadowJab'],
  },
  muaythai: {
    icon: 'sports_kabaddi',
    outfit: 'muaythai',
    map: {
      jab: ['elbow', 'Sok Elbow'],
      cross: ['elbow', 'Sok Elbow'],
      hook: ['spinElbow', 'Spinning Elbow'],
      uppercut: ['kneeClinch', 'Clinch Knees'],
      knee: ['kneeClinch', 'Clinch Knees'],
      frontKick: ['teep', 'Teep'],
      roundhouse: ['muayKick', 'Shin Roundhouse'],
      flyingKick: ['flyingKnee', 'Flying Knee'],
      pawnStorm: ['elbowStorm', 'Elbow & Knee Storm'],
      knightLeap: ['flyingKnee', 'Flying Knee'],
      bishopCyclone: ['spinElbow', 'Spinning Elbow'],
      rookCharge: ['teepCombo', 'Teep & Shin Kick'],
      queenStorm: ['muayStorm', 'Eight Limbs Storm'],
      kingSlam: ['kneeClinch', 'Clinch Knees'],
      sparJab: ['sparKick', null],
    },
    ambient: ['shuffle', 'sparKick', 'shuffle', 'weave'],
  },
  karate: {
    icon: 'sports_martial_arts',
    outfit: 'karate',
    map: {
      jab: ['karatePunch', 'Gyaku-zuki'],
      cross: ['karatePunch', 'Gyaku-zuki'],
      hook: ['chop', 'Shuto Chop'],
      uppercut: ['karatePunch', 'Gyaku-zuki'],
      knee: ['maeGeri', 'Mae-geri'],
      frontKick: ['maeGeri', 'Mae-geri'],
      roundhouse: ['muayKick', 'Mawashi-geri'],
      headbutt: ['chop', 'Shuto Chop'],
      pawnStorm: ['karateCombo', 'Kihon Combo'],
      bishopCyclone: ['chopSpin', 'Spinning Shuto'],
      rookCharge: ['oiZuki', 'Oi-zuki Lunge'],
      queenStorm: ['karateStorm', 'Kata Storm'],
      sparJab: ['karatePunch', null],
      shadowJab: ['karatePunch', null],
    },
    ambient: ['shuffle', 'shadowJab', 'shuffle'],
  },
  taekwondo: {
    icon: 'sports_gymnastics',
    outfit: 'taekwondo',
    map: {
      cross: ['sideKick', 'Yop Chagi'],
      hook: ['muayKick', 'Dollyo Chagi'],
      uppercut: ['axeKick', 'Axe Kick'],
      knee: ['muayKick', 'Dollyo Chagi'],
      frontKick: ['sideKick', 'Yop Chagi'],
      roundhouse: ['spinHook', 'Spinning Hook Kick'],
      pawnStorm: ['tkdFlurry', 'Triple Kick'],
      knightLeap: ['tornadoKick', 'Tornado Kick'],
      bishopCyclone: ['spinHook', 'Spinning Hook Kick'],
      rookCharge: ['sideKickRush', 'Side Kick Rush'],
      queenStorm: ['tkdStorm', 'Kick Storm'],
      kingSlam: ['axeKick', 'Axe Kick'],
      sparJab: ['sparKick', null],
      sparCross: ['sparKick', null],
    },
    ambient: ['shuffle', 'shuffle', 'sparKick', 'hop'],
  },
  kungfu: {
    icon: 'self_improvement',
    outfit: 'kungfu',
    map: {
      jab: ['chainPunch', 'Chain Punch'],
      hook: ['chop', 'Tiger Palm'],
      pawnStorm: ['chainPunch', 'Chain Punch'],
      bishopCyclone: ['chopSpin', 'Crane Spin'],
      rookCharge: ['palmRush', 'Dragon Palm Rush'],
      queenStorm: ['kungfuStorm', 'Five Animals'],
      frontKick: ['sideKick', 'Side Kick'],
    },
    ambient: ['shuffle', 'shadowJab', 'weave'],
  },
  ninja: {
    icon: 'nights_stay',
    outfit: 'ninja',
    map: {
      jab: ['chop', 'Shadow Chop'],
      cross: ['chop', 'Shadow Chop'],
      hook: ['chopSpin', 'Whirlwind Blade'],
      uppercut: ['shuriken', 'Shuriken'],
      frontKick: ['sideKick', 'Shadow Kick'],
      roundhouse: ['spinHook', 'Crescent Kick'],
      headbutt: ['chop', 'Shadow Chop'],
      knee: ['flyingKnee', 'Shadow Knee'],
      pawnStorm: ['shurikenVolley', 'Shuriken Volley'],
      bishopCyclone: ['chopSpin', 'Whirlwind Blade'],
      rookCharge: ['vanishStrike', 'Vanishing Strike'],
      queenStorm: ['ninjaStorm', 'Thousand Shadows'],
      kingSlam: ['vanishStrike', 'Vanishing Strike'],
      march: ['ninjaHop', null],
      sidestep: ['ninjaHop', null],
      dashIn: ['ninjaHop', null],
    },
    ambient: ['shuffle', 'backflip', 'weave', 'ninjaHop'],
  },
}

// "Неизвестен стил": облеклото е с качулка, а всеки удар е от различна школа
STYLES.mystery = {
  icon: 'help_outline',
  outfit: 'ninja',
  mystery: true,
  map: {},
  ambient: [...new Set(Object.values(STYLES).flatMap((st) => st.ambient))],
}

/** Стиловете, които играчът може да избере (без тайните) */
export const STYLE_IDS = Object.keys(STYLES).filter((id) => !STYLES[id].mystery)
/** Реален стил за един удар: при "неизвестен стил" – случаен от всички школи */
export function pickStyle(style) {
  if (!STYLES[style]?.mystery) return style
  return STYLE_IDS[Math.floor(Math.random() * STYLE_IDS.length)]
}

/** Клип за дадено действие в стила */
export function styleClip(style, action) {
  return STYLES[style]?.map[action]?.[0] || action
}

/** Име на удара в стила (или null -> оригиналното) */
export function styleMoveName(style, action) {
  return STYLES[style]?.map[action]?.[1] || null
}

/** Брой попадения (impact + throw) в клипа */
export function clipHits(name) {
  const c = CLIPS[name]
  if (!c) return 1
  return Math.max(1, c.keys.filter((k) => k.ev === 'impact' || k.ev === 'throw').length)
}

// разстояние, до което "засилването" (charge) докарва атакуващия
CLIPS.boxRush.chargeGap = 1.05
CLIPS.oiZuki.chargeGap = 1.15
CLIPS.palmRush.chargeGap = 1.1
CLIPS.sideKickRush.chargeGap = 1.6
