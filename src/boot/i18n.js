import { defineBoot } from '#q-app'
import { Lang } from 'quasar'
import { t, loc, locale, bindQuasar } from '@/i18n'

export default defineBoot(({ app }) => {
  app.config.globalProperties.$t = t
  app.config.globalProperties.$loc = loc
  bindQuasar(Lang)
  document.documentElement.lang = locale.value
})
