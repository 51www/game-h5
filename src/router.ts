import { createRouter, createWebHashHistory } from 'vue-router'
import Lobby from './views/Lobby.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'lobby', component: Lobby },
    {
      path: '/undercover',
      name: 'undercover',
      component: () => import('./games/Undercover.vue')
    },
    {
      path: '/number-bomb',
      name: 'number-bomb',
      component: () => import('./games/NumberBomb.vue')
    },
    {
      path: '/whack-a-mole',
      name: 'whack-a-mole',
      component: () => import('./games/WhackAMole.vue')
    },
    {
      path: '/memory',
      name: 'memory',
      component: () => import('./games/MemoryCards.vue')
    },
    {
      path: '/snake',
      name: 'snake',
      component: () => import('./games/Snake.vue')
    },
    {
      path: '/2048',
      name: 'game-2048',
      component: () => import('./games/Game2048.vue')
    },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ],
  scrollBehavior() {
    return { top: 0 }
  }
})

export default router
