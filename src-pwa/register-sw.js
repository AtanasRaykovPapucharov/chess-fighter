/**
 * Service worker: играта работи и офлайн, може да се инсталира като приложение.
 * При нова версия – известие с бутон "Презареди" (битката се пази и продължава след презареждане).
 */
import { register } from 'register-service-worker'
import { Notify } from 'quasar'

const bg = () => (localStorage.getItem('cf_lang') || 'bg') !== 'en'

register(import.meta.env.QUASAR_SERVICE_WORKER_FILE, {
  updated() {
    Notify.create({
      icon: 'system_update',
      color: 'deep-purple-9',
      timeout: 0,
      message: bg() ? 'Има нова версия на играта.' : 'A new version of the game is available.',
      actions: [{ label: bg() ? 'Презареди' : 'Reload', color: 'white', handler: () => location.reload() }],
    })
  },
  offline() {
    Notify.create({ icon: 'cloud_off', color: 'grey-9', message: bg() ? 'Няма интернет – играеш офлайн.' : 'No internet – playing offline.' })
  },
  error(err) {
    console.warn('[sw]', err?.message || err)
  },
})
