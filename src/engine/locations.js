/**
 * Картата "Пътят на бойеца": всяка сграда е клуб на един или повече противници.
 * x, y – позиция на сградата върху картата (viewBox 1200 × 600)
 * arena – 3D арената, в която се бие клубът (src/fighter/environments.js)
 * Имената и описанията са в i18n: places.<id>
 */
import { BOTS } from './bots.js'

export const LOCATIONS = [
  { id: 'street', arena: 'neon', bots: ['pawnee', 'hoops'], x: 110, y: 470, color: '#ff9a5b' },
  { id: 'boxing', arena: 'gym', bots: ['bishop'], x: 285, y: 330, color: '#4f8bff' },
  { id: 'muaythai', arena: 'jungle', bots: ['siamtiger'], x: 455, y: 475, color: '#ffc845' },
  { id: 'dojang', arena: 'temple', bots: ['knightmare'], x: 625, y: 315, color: '#9b7bff' },
  { id: 'dojo', arena: 'dojo', bots: ['akemi', 'sensei'], x: 795, y: 470, color: '#ff5d73' },
  { id: 'shaolin', arena: 'ice', bots: ['ironqueen'], x: 950, y: 300, color: '#ffcf4a' },
  { id: 'fortress', arena: 'volcano', bots: ['whiteninja', 'blackninja'], x: 1105, y: 165, color: '#d01f3c' },
  // таен клуб – показва се като "???", докато не победиш Черната нинджа
  { id: 'summit', arena: 'temple', bots: ['grandmaster'], x: 800, y: 150, color: '#b98cff', secret: true },
  // втори таен клуб – "???", докато не научиш 10 комбота в Школата
  { id: 'shadow', arena: 'neon', bots: ['phantom'], x: 470, y: 150, color: '#7d5cff', secret: true, hint: 'secret2' },
]

export const locationOf = (botId) => LOCATIONS.find((l) => l.bots.includes(botId)) || LOCATIONS[0]
/** Таен клуб, който още е скрит (показва се като "???") */
export const isHiddenLoc = (loc, isUnlocked) => !!loc.secret && !loc.bots.some((id) => isUnlocked(id))
/** ключ за името/рисунката: 'secret' за скрит клуб */
export const locKey = (loc, isUnlocked) => (isHiddenLoc(loc, isUnlocked) ? loc.hint || 'secret' : loc.id)

export const locationBots = (loc) => loc.bots.map((id) => BOTS.find((b) => b.id === id))

/** Арената на противника = арената на неговия клуб */
export const arenaOf = (botId) => locationOf(botId).arena
