<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

type Cell = 'X' | 'O' | null
type Mode = 'pvp' | 'pve'

const SCORE_KEY = 'family-game-hub:tictactoe-score'

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
]

const mode = ref<Mode>('pvp')
const board = ref<Cell[]>(Array(9).fill(null))
const turn = ref<'X' | 'O'>('X')
const winLine = ref<number[]>([])
const result = ref<'X' | 'O' | 'draw' | null>(null)
const aiThinking = ref(false)

const saved = JSON.parse(localStorage.getItem(SCORE_KEY) ?? '{}') as {
  x?: number
  o?: number
  draw?: number
}
const score = ref({ x: saved.x ?? 0, o: saved.o ?? 0, draw: saved.draw ?? 0 })

let aiTimer: ReturnType<typeof setTimeout> | null = null

const marks = computed(() => ({ X: '❌', O: '⭕' }))
const sideName = computed(() => (mode.value === 'pve' ? { X: '你', O: '电脑' } : { X: '玩家一', O: '玩家二' }))
const statusText = computed(() => {
  if (result.value === 'draw') return '平局，谁也没连成线'
  if (result.value) return `${sideName.value[result.value]} 赢下这一局`
  if (aiThinking.value) return '电脑正在思考…'
  return `轮到 ${sideName.value[turn.value]} 落子`
})

function persist() {
  localStorage.setItem(SCORE_KEY, JSON.stringify(score.value))
}

function checkWin(cells: Cell[]): { winner: 'X' | 'O'; line: number[] } | null {
  for (const line of LINES) {
    const [a, b, c] = line
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      return { winner: cells[a] as 'X' | 'O', line }
    }
  }
  return null
}

function place(index: number) {
  if (result.value || board.value[index] || aiThinking.value) return
  if (mode.value === 'pve' && turn.value === 'O') return

  board.value[index] = turn.value
  playSound('tap')
  vibrate(8)
  settle()
}

function settle() {
  const win = checkWin(board.value)
  if (win) {
    winLine.value = win.line
    result.value = win.winner
    if (win.winner === 'X') score.value.x++
    else score.value.o++
    persist()
    playSound('win')
    vibrate([18, 50, 18, 50, 40])
    return
  }
  if (board.value.every((c) => c)) {
    result.value = 'draw'
    score.value.draw++
    persist()
    playSound('tick')
    vibrate(20)
    return
  }

  turn.value = turn.value === 'X' ? 'O' : 'X'
  if (mode.value === 'pve' && turn.value === 'O') scheduleAi()
}

function winnerAfter(index: number, who: 'X' | 'O') {
  const copy = [...board.value]
  copy[index] = who
  return !!checkWin(copy)
}

function aiPick(): number {
  const empty = board.value.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)
  if (!empty.length) return -1

  // 能赢就赢
  for (const i of empty) if (winnerAfter(i, 'O')) return i
  // 挡住对手
  for (const i of empty) if (winnerAfter(i, 'X')) return i
  // 占中间
  if (board.value[4] === null) return 4
  // 再考虑四角
  const corners = [0, 2, 6, 8].filter((i) => board.value[i] === null)
  if (corners.length) return corners[Math.floor(Math.random() * corners.length)]

  return empty[Math.floor(Math.random() * empty.length)]
}

function scheduleAi() {
  aiThinking.value = true
  aiTimer = setTimeout(() => {
    const index = aiPick()
    aiThinking.value = false
    if (index < 0) return
    board.value[index] = 'O'
    playSound('tap')
    settle()
  }, 420)
}

function reset(clearScore = false) {
  if (aiTimer) clearTimeout(aiTimer)
  aiTimer = null
  board.value = Array(9).fill(null)
  turn.value = 'X'
  winLine.value = []
  result.value = null
  aiThinking.value = false
  if (clearScore) {
    score.value = { x: 0, o: 0, draw: 0 }
    persist()
  }
}

function changeMode(next: Mode) {
  if (mode.value === next) return
  mode.value = next
  reset()
  playSound('tap')
}

onUnmounted(() => {
  if (aiTimer) clearTimeout(aiTimer)
})
</script>

<template>
  <div>
    <BackBar title="井字棋" icon="⭕" />

    <div class="mx-auto w-full max-w-md px-4 py-5 sm:px-6">
      <!-- 模式 -->
      <div class="mb-4 flex gap-2">
        <button
          class="flex-1 rounded-xl py-2.5 text-sm font-bold transition"
          :class="mode === 'pvp' ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-ink/60 ring-1 ring-black/5'"
          @click="changeMode('pvp')"
        >
          双人对战
        </button>
        <button
          class="flex-1 rounded-xl py-2.5 text-sm font-bold transition"
          :class="mode === 'pve' ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-ink/60 ring-1 ring-black/5'"
          @click="changeMode('pve')"
        >
          挑战电脑
        </button>
      </div>

      <!-- 比分 -->
      <div class="mb-4 flex items-center gap-3">
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">{{ sideName.X }}</div>
          <div class="text-2xl font-black tabular-nums text-brand-600">{{ score.x }}</div>
        </div>
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">平局</div>
          <div class="text-2xl font-black tabular-nums text-ink/55">{{ score.draw }}</div>
        </div>
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">{{ sideName.O }}</div>
          <div class="text-2xl font-black tabular-nums text-teal-600">{{ score.o }}</div>
        </div>
      </div>

      <!-- 棋盘 -->
      <div class="relative rounded-[28px] bg-white/70 p-3 shadow-soft ring-1 ring-black/5">
        <div class="grid grid-cols-3 gap-2.5">
          <button
            v-for="(cell, i) in board"
            :key="i"
            class="flex aspect-square select-none items-center justify-center rounded-2xl text-5xl transition-all duration-150 active:scale-95"
            :class="
              winLine.includes(i)
                ? 'bg-[#DFF4E6] ring-2 ring-[#8FD6A8]'
                : cell
                  ? 'bg-white shadow-sm ring-1 ring-black/5'
                  : 'bg-[#FFF3E4] hover:bg-[#FFEBD3]'
            "
            :aria-label="`第 ${i + 1} 格`"
            @click="place(i)"
          >
            <span :class="cell === 'X' ? 'text-brand-500' : 'text-teal-600'">{{ cell ? marks[cell] : '' }}</span>
          </button>
        </div>

        <transition name="fade">
          <div
            v-if="result"
            class="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[28px] bg-white/90 backdrop-blur-sm"
          >
            <div class="text-5xl">{{ result === 'draw' ? '🤝' : '🏆' }}</div>
            <p class="text-lg font-black">
              {{ result === 'draw' ? '平局！' : `${sideName[result]} 获胜！` }}
            </p>
            <div class="flex gap-2">
              <button class="btn-primary px-6 py-3" @click="reset()">再来一局</button>
              <button class="btn-ghost px-4 py-3 text-sm" @click="reset(true)">清零比分</button>
            </div>
          </div>
        </transition>
      </div>

      <p class="mt-4 text-center text-sm font-bold" :class="result ? 'text-ink/45' : 'text-ink/70'">
        {{ statusText }}
      </p>
      <p class="mt-1 text-center text-xs text-ink/40">
        三子连成一条线就赢，横竖斜都算
      </p>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
