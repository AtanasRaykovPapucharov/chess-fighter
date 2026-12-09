import { defineRouter } from '#q-app'
import { createMemoryHistory, createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import routes from './routes.js'
import { useAuthStore } from '@/stores/auth'
import { installChunkReload } from '@/utils/chunkReload'

export default defineRouter(({ store }) => {
  const createHistory = import.meta.env.QUASAR_SERVER
    ? createMemoryHistory
    : import.meta.env.QUASAR_VUE_ROUTER_MODE === 'history'
      ? createWebHistory
      : createWebHashHistory

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createHistory(import.meta.env.QUASAR_VUE_ROUTER_BASE),
  })

  // защита на маршрутите
  Router.beforeEach((to) => {
    const auth = useAuthStore(store)
    if (to.matched.some((r) => r.meta.auth) && !auth.isLoggedIn) return { name: 'auth', query: { next: to.fullPath } }
    if (to.matched.some((r) => r.meta.guest) && auth.isLoggedIn) return { name: 'lobby' }
  })

  // след нов deploy: липсващ модул -> презареждане (вместо празен екран)
  if (!import.meta.env.QUASAR_SERVER) installChunkReload(Router)

  return Router
})
