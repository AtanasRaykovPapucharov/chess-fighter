/**
 * Анимация на КОМБО: веригата от удари (combo.chain) една след друга.
 * total – общата щета, разпределена по ударите; onHit(dmg) се вика при всеки удар.
 */
import { ACTIONS } from '@/engine/combat'
import { sfx } from '@/fighter/sfx'

export async function playComboChain(A, AR, combo, side, total, { onHit, isAlive = () => true, shout = 'COMBO!' } = {}) {
  const other = side === 'player' ? 'bot' : 'player'
  AR?.shout(shout, { color: combo.color, sub: combo.name, duration: 1500 })
  sfx.announce?.('Combo!')
  if (!A) {
    onHit?.(total)
    return
  }
  const n = combo.chain.length
  const per = Math.floor(total / n)
  for (let i = 0; i < n && isAlive(); i++) {
    const act = combo.chain[i]
    const last = i === n - 1
    const dmg = last ? total - per * (n - 1) : per
    const plan = {
      action: act,
      hits: ACTIONS[act]?.hits || 1,
      range: ACTIONS[act]?.range || 'close',
      reaction: last ? 'knockdown' : 'hitHeavy',
      damage: dmg,
      isSuper: last,
      crit: false,
      quality: 'brilliant',
      tags: [],
    }
    await A.exchange(plan, side, {
      onImpact: ({ last: l }) => {
        if (!l || !isAlive()) return
        onHit?.(dmg)
        if (dmg > 0) AR?.float(other, `−${dmg}`, { color: combo.color, size: last ? 1.5 : 1.1, part: 'head' })
      },
    })
  }
}
