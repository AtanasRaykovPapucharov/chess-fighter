/**
 * Режими на боя. Всеки режим променя правилата на combat.js:
 *   hp        – начално (и максимално) HP на бойците
 *   dmg       – множител на щетата
 *   meter     – колко бързо се пълни супер-метърът
 *   superMult – сила на SUPER удара
 *   koByHp    – true: K.O. и при 0 HP (без мат); false: HP не пада под 1 преди мат
 *   regen     – HP, които боецът възстановява при тих (неатакуващ) ход
 *   guard     – начална гарда (брой блокирани удари)
 */
export const MODES = {
  classic: { icon: 'sports_kabaddi', color: '#8b7cff', hp: 100, dmg: 1, meter: 1, superMult: 1.35, koByHp: false, regen: 0, guard: 0 },
  street: { icon: 'local_fire_department', color: '#ff8a5b', hp: 100, dmg: 1.25, meter: 1, superMult: 1.35, koByHp: true, regen: 0, guard: 0 },
  rage: { icon: 'bolt', color: '#ffd36e', hp: 100, dmg: 1.1, meter: 2.2, superMult: 1.7, koByHp: false, regen: 0, guard: 0 },
  sudden: { icon: 'heart_broken', color: '#ff6b81', hp: 40, dmg: 1.15, meter: 1.5, superMult: 1.35, koByHp: true, regen: 0, guard: 0 },
  iron: { icon: 'shield', color: '#7fe7ff', hp: 150, dmg: 0.9, meter: 1, superMult: 1.35, koByHp: true, regen: 2, guard: 1 },
}
export const MODE_KEYS = Object.keys(MODES)
export const getMode = (id) => MODES[id] || MODES.classic
