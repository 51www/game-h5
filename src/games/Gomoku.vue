<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

const N = 15
const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1]
]
const SCORE_KEY = 'family-game-hub:gomoku-score'

type Mode = 'pvp' | 'pve'

const mode = ref<Mode>('pve')
const cells = ref<number[]>(Array(N * N).fill(0))
const history = ref<number[]>([])
const turn = ref<1 | 2>(1)
const winner = ref<0 | 1 | 2>(0)
const winCells = ref<number[]>([])
const thinking = ref(false)

const saved = JSON.parse(localStorage.getItem(SCORE_KEY) ?? '{}') as { black?: number; white?: number }
const tally = ref({ black: saved.black ?? 0, white: saved.white ?? 0 })

let aiTimer: ReturnType<typeof setTimeout> | null = null

const sideName = computed<Record<0 | 1 | 2, string>>(() =>
  mode.value === 'pve'
    ? { 0: '', 1: '你（黑）', 2: '电脑（白）' }
    : { 0: '', 1: '黑棋', 2: '白棋' }
)
const statusText = computed(() => {
  if (winner.value) return `${sideName.value[winner.value]} 连成五子，获胜！`
  if (thinking.value) return '电脑正在想…'
  return `轮到 ${sideName.value[turn.value]} 落子`
})

function persist() {
  localStorage.setItem(SCORE_KEY, JSON.stringify(tally.value))
}

function inb(r: number, c: number) {
  return r >= 0 && r < N && c >= 0 && c < N
}

function lineFrom(index: number, dr: number, dc: number) {
  const r0 = Math.floor(index / N)
  const c0 = index % N
  const out: number[] = []
  for (let k = -4; k <= 4; k++) {
    const r = r0 + dr * k
    const c = c0 + dc * k
    if (inb(r, c)) out.push(r * N + c)
  }
  return out
}

function checkWin(index: number, who: number) {
  for (const [dr, dc] of DIRS) {
    const line = lineFrom(index, dr, dc)
    let run = 0
    const hit: number[] = []
    for (const i of line) {
      if (cells.value[i] === who) {
        run++
        hit.push(i)
      } else {
        run = 0
        hit.length = 0
      }
      if (run >= 5) return hit.slice(-5)
    }
  }
  return null
}

function place(index: number, who: 1 | 2) {
  cells.value[index] = who
  history.value.push(index)
}

function finish(winnerSide: 1 | 2) {
  winner.value = winnerSide
  if (winnerSide === 1) tally.value.black++
  else tally.value.white++
  persist()
  playSound('win')
  vibrate([18, 50, 18, 50, 40])
}

function onTap(index: number) {
  if (winner.value || thinking.value) return
  if (cells.value[index]) return
  if (mode.value === 'pve' && turn.value === 2) return

  place(index, turn.value)
  playSound('tap')
  vibrate(8)

  const win = checkWin(index, turn.value)
  if (win) {
    winCells.value = win
    finish(turn.value)
    return
  }
  if (history.value.length === N * N) {
    winner.value = 0
    playSound('tick')
    return
  }

  turn.value = turn.value === 1 ? 2 : 1
  if (mode.value === 'pve' && turn.value === 2) scheduleAi()
}

// ---------- AI ----------
function neighborExists(index: number, radius = 2) {
  const r0 = Math.floor(index / N)
  const c0 = index % N
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      const r = r0 + dr
      const c = c0 + dc
      if (!inb(r, c)) continue
      if (cells.value[r * N + c]) return true
    }
  }
  return false
}

function scoreFor(index: number, who: 1 | 2) {
  const r0 = Math.floor(index / N)
  const c0 = index % N
  let score = 0
  for (const [dr, dc] of DIRS) {
    let count = 1
    let open = 0

    let r = r0 + dr
    let c = c0 + dc
    while (inb(r, c) && cells.value[r * N + c] === who) {
      count++
      r += dr
      c += dc
    }
    if (inb(r, c) && cells.value[r * N + c] === 0) open++

    r = r0 - dr
    c = c0 - dc
    while (inb(r, c) && cells.value[r * N + c] === who) {
      count++
      r -= dr
      c -= dc
    }
    if (inb(r, c) && cells.value[r * N + c] === 0) open++

    if (count >= 5) score += 100000
    else if (count === 4) score += open === 2 ? 12000 : open === 1 ? 1500 : 0
    else if (count === 3) score += open === 2 ? 1600 : open === 1 ? 180 : 0
    else if (count === 2) score += open === 2 ? 120 : open === 1 ? 15 : 0
    else score += open === 2 ? 8 : 1
  }
  return score
}

function aiPick(): number {
  const empty: number[] = []
  cells.value.forEach((v, i) => {
    if (!v && neighborExists(i)) empty.push(i)
  })
  if (!empty.length) {
    const fallback = cells.value.findIndex((v) => !v)
    return fallback
  }

  let bestScore = -1
  let best: number[] = []
  for (const i of empty) {
    const attack = scoreFor(i, 2)
    const defend = scoreFor(i, 1)
    const center = 14 - Math.hypot(Math.floor(i / N) - 7, (i % N) - 7)
    const s = attack * 1.1 + defend + center * 2
    if (s > bestScore + 0.001) {
      bestScore = s
      best = [i]
    } else if (Math.abs(s - bestScore) < 0.001) {
      best.push(i)
    }
  }
  return best[Math.floor(Math.random() * best.length)]
}

function scheduleAi() {
  thinking.value = true
  aiTimer = setTimeout(() => {
    const index = aiPick()
    thinking.value = false
    if (index < 0 || winner.value) return
    place(index, 2)
    playSound('tap')
    const win = checkWin(index, 2)
    if (win) {
      winCells.value = win
      finish(2)
      return
    }
    turn.value = 1
  }, 420)
}

// ---------- 操作 ----------
function restart(clearScore = false) {
  if (aiTimer) clearTimeout(aiTimer)
  aiTimer = null
  cells.value = Array(N * N).fill(0)
  history.value = []
  turn.value = 1
  winner.value = 0
  winCells.value = []
  thinking.value = false
  if (clearScore) {
    tally.value = { black: 0, white: 0 }
    persist()
  }
  playSound('tap')
}

function undo() {
  if (thinking.value || !history.value.length) return
  const steps = mode.value === 'pve' && history.value.length >= 2 ? 2 : 1
  for (let i = 0; i < steps; i++) {
    const last = history.value.pop()
    if (last === undefined) break
    cells.value[last] = 0
  }
  winner.value = 0
  winCells.value = []
  turn.value = 1
  playSound('tap')
}

function changeMode(next: Mode) {
  if (mode.value === next) return
  mode.value = next
  restart()
}

onUnmounted(() => {
  if (aiTimer) clearTimeout(aiTimer)
})
</script>

<template>
  <div>
    <BackBar title="五子棋" icon="⚫" />

    <div class="mx-auto w-full max-w-lg px-4 py-5 sm:px-6">
      <div class="mb-3 flex gap-2">
        <button
          class="flex-1 rounded-xl py-2.5 text-sm font-bold transition"
          :class="mode === 'pve' ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-ink/60 ring-1 ring-black/5'"
          @click="changeMode('pve')"
        >
          挑战电脑
        </button>
        <button
          class="flex-1 rounded-xl py-2.5 text-sm font-bold transition"
          :class="mode === 'pvp' ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-ink/60 ring-1 ring-black/5'"
          @click="changeMode('pvp')"
        >
          双人对战
        </button>
      </div>

      <div class="mb-3 flex items-center gap-2">
        <div class="panel flex-1 !p-2.5 text-center">
          <div class="text-[11px] font-semibold text-ink/45">{{ mode === 'pve' ? '你' : '黑棋' }}</div>
          <div class="text-xl font-black tabular-nums">{{ tally.black }}</div>
        </div>
        <div class="panel flex-1 !p-2.5 text-center">
          <div class="text-[11px] font-semibold text-ink/45">{{ mode === 'pve' ? '电脑' : '白棋' }}</div>
          <div class="text-xl font-black tabular-nums">{{ tally.white }}</div>
        </div>
        <button class="btn-ghost px-3 py-2 text-xs" @click="undo">悔棋</button>
        <button class="btn-ghost px-3 py-2 text-xs" @click="restart(false)">重开</button>
      </div>

      <div class="relative overflow-hidden rounded-2xl bg-[#F1DFC0] p-1.5 shadow-soft ring-1 ring-black/5">
        <div
          class="board relative grid aspect-square w-full"
          :style="{ gridTemplateColumns: `repeat(${N}, 1fr)` }"
        >
          <button
            v-for="(v, i) in cells"
            :key="i"
            class="relative flex aspect-square items-center justify-center"
            :aria-label="`第 ${Math.floor(i / N) + 1} 行第 ${(i % N) + 1} 列`"
            @click="onTap(i)"
          >
            <span
              v-if="v"
              class="block h-[78%] w-[78%] rounded-full shadow-sm transition-transform duration-150"
              :class="[
                v === 1
                  ? 'bg-gradient-to-br from-[#5A5248] to-[#211D19]'
                  : 'bg-gradient-to-br from-white to-[#E7E0D5] ring-1 ring-black/10',
                winCells.includes(i) ? 'animate-pop ring-2 ring-brand-500' : ''
              ]"
            />
          </button>
        </div>

        <transition name="fade">
          <div
            v-if="winner"
            class="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-white/85 backdrop-blur-sm"
          >
            <div class="text-5xl">🏆</div>
            <p class="text-lg font-black">{{ sideName[winner] }} 获胜！</p>
            <div class="flex gap-2">
              <button class="btn-primary px-6 py-2.5 text-sm" @click="restart(false)">再来一局</button>
              <button class="btn-ghost px-4 py-2.5 text-xs" @click="restart(true)">清零战绩</button>
            </div>
          </div>
        </transition>
      </div>

      <p class="mt-3 text-center text-sm font-bold" :class="winner ? 'text-ink/45' : 'text-ink/70'">
        {{ statusText }}
      </p>
      <p class="mt-1 text-center text-xs text-ink/40">横、竖、斜任意方向连成 5 子即获胜</p>
    </div>
  </div>
</template>

<style scoped>
.board {
  background-image:
    linear-gradient(to right, rgba(120, 90, 55, 0.28) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(120, 90, 55, 0.28) 1px, transparent 1px);
  background-size: calc(100% / 15) calc(100% / 15);
  background-position: calc(100% / 30) calc(100% / 30);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
