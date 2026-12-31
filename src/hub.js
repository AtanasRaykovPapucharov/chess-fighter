// =====================================================================
// Game Book Hub – прогрес и резултати в профила на читателя (хъб → Профил → Прогрес).
// Слуша хранилищата на книгата и праща към хъба: „докъде си стигнал“ (gbh.status),
// откритите краища (gbh.ending), стигнатите глави и задачите, завършването (gbh.complete).
// Кодът на книгата не зависи от това: без хъба (директно отваряне) нищо не се праща.
// Вика се от src/boot/gbh.js, след като книгата е тръгнала.
// =====================================================================
import { watch } from 'vue'
import { useProfileStore } from './stores/profile'
import { BOTS } from './engine/bots'

// ---- общо за всички книги: безопасно извикване (книгата никога не спира заради хъба) ----
export const safe = (fn) => {
  try {
    const r = fn()
    if (r && typeof r.catch === 'function') r.catch(() => {})
  } catch {
    /* книгата продължава */
  }
}

/** краят се праща към хъба само веднъж (SDK-то помни откритите краища на устройството) */
export const endingOnce = (gbh, id) => {
  if (!id) return
  const seen = gbh.localEndings?.() ?? []
  if (seen.includes(String(id))) return
  safe(() => gbh.ending(String(id)))
}

/** „Докъде си стигнал“ – само ако се е променило (иначе нищо не се праща) */
let lastStatus = ''
export const statusIfChanged = (gbh, s) => {
  const key = JSON.stringify(s)
  if (key === lastStatus) return
  lastStatus = key
  safe(() => gbh.status(s))
}

export function connectHub ({ store, gbh }) {
  const profile = useProfileStore(store)
  const total = BOTS.length

  // ниво, победи и колко от противниците са победени
  const sendStatus = () => {
    const st = profile.state?.stats
    if (!st || !st.games) return
    const beaten = (profile.state.beaten || []).length
    statusIfChanged(gbh, {
      label: `Ниво ${profile.level} · ${st.wins} ${st.wins === 1 ? 'победа' : 'победи'} от ${st.games} ${st.games === 1 ? 'битка' : 'битки'} · ${beaten} от ${total} противника`,
      label_en: `Level ${profile.level} · ${st.wins} ${st.wins === 1 ? 'win' : 'wins'} in ${st.games} ${st.games === 1 ? 'fight' : 'fights'} · ${beaten} of ${total} opponents`,
      percent: Math.round((beaten / total) * 100)
    })
  }
  sendStatus()
  watch(() => [profile.state?.stats?.games, (profile.state?.beaten || []).length], sendStatus)

  // победените противници са „постиженията“ на играта; Императорът на шаха – краят ѝ
  watch(
    () => (profile.state?.beaten || []).join(','),
    () => {
      for (const id of profile.state?.beaten || []) endingOnce(gbh, id)
      if ((profile.state?.beaten || []).includes('grandmaster')) safe(() => gbh.complete(Math.round(((profile.state.beaten || []).length / total) * 100)))
    },
    { immediate: true }
  )
}
