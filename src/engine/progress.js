/**
 * Прогрес на играча: звезди за всеки противник, отключване на външен вид и постижения.
 *
 * Звезди (до 3 на противник, пазят се най-добрите):
 *   ★ победа   ★ победа без груба грешка   ★ победа с нокаут (мат или K.O. по точки)
 */
export const STAR_KINDS = ['win', 'clean', 'ko']

/** Колко звезди общо трябват, за да се отключи елемент от външния вид */
export const STAR_UNLOCKS = {
  hair: { mohawk: 2, afro: 4, ponytail: 6, braids: 9, long: 12, bun: 15 },
  beard: { goatee: 3, beard: 7 },
  height: { tall: 5 },
  build: { bulky: 8 },
  // победна поза и аура (финалът на битката, ROUND 1)
  pose: { winBow: 3, winTaunt: 6, winKick: 10, winFlex: 14 },
  aura: { mint: 4, violet: 8, fire: 12, ice: 16, rainbow: 20 },
}
export const starsNeeded = (kind, value) => STAR_UNLOCKS[kind]?.[value] || 0
export const POSES = ['victory', 'winBow', 'winTaunt', 'winKick', 'winFlex']
export const AURAS = { gold: '#ffe066', mint: '#4fe3c1', violet: '#b98cff', fire: '#ff7a59', ice: '#7fe7ff', rainbow: 'rainbow' }

/** Постижения (иконите са Material icons) */
export const ACHIEVEMENTS = [
  { id: 'firstWin', icon: 'emoji_events', color: '#ffd36e' },
  { id: 'firstKo', icon: 'sports_mma', color: '#ff6b81' },
  { id: 'brilliant', icon: 'auto_awesome', color: '#4fe3c1' },
  { id: 'flawless', icon: 'verified', color: '#7fe7ff' },
  { id: 'quick', icon: 'bolt', color: '#ffb04a' },
  { id: 'comeback', icon: 'favorite', color: '#ff8a9b' },
  { id: 'streak5', icon: 'local_fire_department', color: '#ff7a3a' },
  { id: 'sudden', icon: 'heart_broken', color: '#ff6b81' },
  { id: 'charged', icon: 'flash_on', color: '#ffe066' },
  { id: 'stars10', icon: 'star', color: '#ffd36e' },
  { id: 'allClubs', icon: 'castle', color: '#d01f3c' },
  { id: 'boss', icon: 'workspace_premium', color: '#b98cff' },
  { id: 'phantom', icon: 'help', color: '#7d5cff' },
  { id: 'daily', icon: 'today', color: '#4f8bff' },
  { id: 'combo', icon: 'school', color: '#4fe3c1' },
  { id: 'comboHit', icon: 'whatshot', color: '#ff8a5b' },
  { id: 'sensei', icon: 'military_tech', color: '#ffd36e' },
  { id: 'streak7', icon: 'local_fire_department', color: '#ffb84d' },
  { id: 'rush10', icon: 'bolt', color: '#ff6b81' },
]

/** Кои постижения изпълнява дадена игра (без вече взетите) */
export function checkAchievements(g, have = {}) {
  const out = []
  const add = (id, ok) => ok && !have[id] && out.push(id)
  const win = g.result === 'win'
  add('firstWin', win)
  add('firstKo', win && ['checkmate', 'ko'].includes(g.reason))
  add('brilliant', (g.brilliants || 0) > 0)
  add('flawless', win && (g.blunders || 0) === 0 && (g.mistakes || 0) === 0)
  add('quick', win && g.moves <= 20)
  add('comeback', win && g.hpPct != null && g.hpPct <= 15)
  add('streak5', (g.winStreak || 0) >= 5)
  add('sudden', win && g.mode === 'sudden')
  add('charged', !!g.chargedHit)
  add('stars10', (g.totalStars || 0) >= 10)
  add('allClubs', win && g.botId === 'blackninja')
  add('boss', win && g.botId === 'grandmaster')
  add('phantom', win && g.botId === 'phantom')
  return out
}
