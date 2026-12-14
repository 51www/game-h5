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
      path: '/draw-guess',
      name: 'draw-guess',
      component: () => import('./games/DrawGuess.vue')
    },
    {
      path: '/tictactoe',
      name: 'tictactoe',
      component: () => import('./games/TicTacToe.vue')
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
    {
      path: '/match3',
      name: 'match3',
      component: () => import('./games/Match3.vue')
    },
    {
      path: '/tetris',
      name: 'tetris',
      component: () => import('./games/Tetris.vue')
    },
    {
      path: '/gomoku',
      name: 'gomoku',
      component: () => import('./games/Gomoku.vue')
    },
    {
      path: '/idiom-chain',
      name: 'idiom-chain',
      component: () => import('./games/IdiomChain.vue')
    },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ],
  scrollBehavior() {
    return { top: 0 }
  }
})

export default router
