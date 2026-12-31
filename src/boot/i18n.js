import { defineBoot } from '#q-app'
import { Lang } from 'quasar'
import { t, loc, locale, bindQuasar, ensureLocale } from '@/i18n'

export default defineBoot(async ({ app }) => {
  // речникът на избрания език трябва да е зареден преди първото рисуване
  try {
    await ensureLocale(locale.value)
  } catch {
    locale.value = 'bg'
  }
  app.config.globalProperties.$t = t
  app.config.globalProperties.$loc = loc
  bindQuasar(Lang)
  document.documentElement.lang = locale.value
})
