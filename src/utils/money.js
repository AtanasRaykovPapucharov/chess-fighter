/**
 * Пари в играта (виж utils/moneyMode.js за трите режима).
 */
import { moneyMode, isCrypto } from './moneyMode'

export const COIN_SYMBOL = '◈'
export const COIN_KEY = 'FC'
/** валутата на битките без залог / наградите в текущия режим */
export const mainCoin = () => (isCrypto() ? 'USDT' : COIN_KEY)
/** как се изписва монета: в режим "монети" всичко е ◈ */
export const coinSym = (c) => (!isCrypto() || c === COIN_KEY ? COIN_SYMBOL : c)
export { moneyMode }
