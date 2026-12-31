const routes = [
  {
    path: '/auth',
    component: () => import('@/layouts/AuthLayout.vue'),
    meta: { guest: true },
    children: [{ path: '', name: 'auth', component: () => import('@/pages/AuthPage.vue') }],
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { auth: true },
    children: [
      { path: '', name: 'lobby', component: () => import('@/pages/LobbyPage.vue') },
      { path: 'daily', name: 'daily', component: () => import('@/pages/DailyPage.vue') },
      { path: 'rush', name: 'rush', component: () => import('@/pages/RushPage.vue') },
      { path: 'map', name: 'map', component: () => import('@/pages/MapPage.vue') },
      { path: 'school', name: 'school', component: () => import('@/pages/SchoolPage.vue') },
      { path: 'school/mistakes', name: 'mistakes', component: () => import('@/pages/MistakesPage.vue') },
      { path: 'school/:id', name: 'drill', component: () => import('@/pages/DrillPage.vue') },
      { path: 'battle', name: 'battle', component: () => import('@/pages/BattlePage.vue') },
      {
        path: 'wallet',
        name: 'wallet',
        component: () => import('@/pages/WalletPage.vue'),
        // портфейлът е изключен от настройките -> към Арената
        beforeEnter: async () => {
          const { useProfileStore } = await import('@/stores/profile')
          if (useProfileStore().state.prefs?.money === 'off') return '/'
        },
      },
      { path: 'profile', name: 'profile', component: () => import('@/pages/ProfilePage.vue') },
      { path: 'settings', name: 'settings', component: () => import('@/pages/SettingsPage.vue') },
      {
        path: 'replay/:id',
        name: 'replay',
        component: () => import('@/pages/ReplayPage.vue'),
        // записът е в IndexedDB – зареждаме го преди страницата да се покаже
        beforeEnter: async (to) => {
          const { useReplaysStore } = await import('@/stores/replays')
          await useReplaysStore().load(to.params.id)
        },
      },
      { path: 'gauntlet', name: 'gauntlet', component: () => import('@/pages/GauntletPage.vue') },
      { path: 'local', name: 'local', component: () => import('@/pages/LocalPage.vue') },
      { path: 'forge', name: 'forge', component: () => import('@/pages/ForgePage.vue') },
      { path: 'history', name: 'history', component: () => import('@/pages/HistoryPage.vue') },
    ],
  },
  {
    // лицензите са достъпни и без вход
    path: '/licenses',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [{ path: '', name: 'licenses', component: () => import('@/pages/LicensesPage.vue') }],
  },
  { path: '/:catchAll(.*)*', component: () => import('@/pages/ErrorNotFound.vue') },
]

export default routes
