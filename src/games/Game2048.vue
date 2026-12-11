<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

type Dir = 'left' | 'right' | 'up' | 'down'

const BEST_KEY = 'family-game-hub:2048-best'

const LINES: Record<Dir, number[][]> = {
  left: [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [8, 9, 10, 11],
    [12, 13, 14, 15]
  ],
  right: [
    [3, 2, 1, 0],
    [7, 6, 5, 4],
    [11, 10, 9, 8],
    [15, 14, 13, 12]
  ],
  up: [
    [0, 4, 8, 12],
    [1, 5, 9, 13],
    [2, 6, 10, 14],
    [3, 7, 11, 15]
  ],
  down: [
    [12, 8, 4, 0],
    [13, 9, 5, 1],
    [14, 10, 6, 2],
    [15, 11, 7, 3]
  ]
}

const TILE_STYLE: Record<number, { bg: string; color: string; size: string }> = {
  2: { bg: '#EEE4DA', color: '#776E65', size: 'text-3xl' },
  4: { bg: '#EDE0C8', color: '#776E65', size: 'text-3xl' },
  8: { bg: '#F2B179', color: '#FFFFFF', size: 'text-3xl' },
  16: { bg: '#F59563', color: '#FFFFFF', size: 'text-2xl' },
  32: { bg: '#F67C5F', color: '#FFFFFF', size: 'text-2xl' },
  64: { bg: '#F65E3B', color: '#FFFFFF', size: 'text-2xl' },
  128: { bg: '#EDCF72', color: '#FFFFFF', size: 'text-xl' },
  256: { bg: '#EDCC61', color: '#FFFFFF', size: 'text-xl' },
  512: { bg: '#EDC850', color: '#FFFFFF', size: 'text-xl' },
  1024: { bg: '#EDC53F', color: '#FFFFFF', size: 'text-lg' },
  2048: { bg: '#EDC22E', color: '#FFFFFF', size: 'text-lg' }
}

const board = ref<number[]>([])
const score = ref(0)
const best = ref(Number(localStorage.getItem(BEST_KEY) ?? 0))
const won = ref(false)
const gameOver = ref(false)
const keepPlaying = ref(false)

const tiles = computed(() => board.value.map((value, index) => ({ value, index })))

function emptyBoard() {
  return Array(16).fill(0) as number[]
}

function addRandomTile() {
  const empty = board.value.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0)
  if (!empty.length) return
  const index = empty[Math.floor(Math.random() * empty.length)]
  board.value[index] = Math.random() < 0.9 ? 2 : 4
}

function newGame() {
  board.value = emptyBoard()
  score.value = 0
  won.value = false
  gameOver.value = false
  keepPlaying.value = false
  addRandomTile()
  addRandomTile()
}

function restart() {
  playSound('tap')
  newGame()
}

function slide(values: number[]): { line: number[]; gained: number } {
  const nums = values.filter((v) => v !== 0)
  const merged: number[] = []
  let gained = 0

  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === nums[i + 1]) {
      const v = nums[i] * 2
      merged.push(v)
      gained += v
      i++
    } else {
      merged.push(nums[i])
    }
  }
  while (merged.length < 4) merged.push(0)
  return { line: merged, gained }
}

function canMove(): boolean {
  if (board.value.includes(0)) return true
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = board.value[r * 4 + c]
      if (c < 3 && v === board.value[r * 4 + c + 1]) return true
      if (r < 3 && v === board.value[(r + 1) * 4 + c]) return true
    }
  }
  return false
}

function move(dir: Dir) {
  if (gameOver.value) return
  if (won.value && !keepPlaying.value) return

  let moved = false
  let gainedTotal = 0

  for (const indices of LINES[dir]) {
    const values = indices.map((i) => board.value[i])
    const { line, gained } = slide(values)
    gainedTotal += gained
    indices.forEach((idx, k) => {
      if (board.value[idx] !== line[k]) moved = true
      board.value[idx] = line[k]
    })
  }

  if (!moved) return

  score.value += gainedTotal
  addRandomTile()

  if (gainedTotal > 0) {
    playSound('score')
    vibrate(8)
  } else {
    playSound('tap')
  }

  if (!won.value && board.value.includes(2048)) {
    won.value = true
    playSound('win')
    vibrate([18, 50, 18, 50, 40])
  }
  if (!canMove()) {
    gameOver.value = true
    playSound('lose')
    vibrate(30)
  }
  if (score.value > best.value) {
    best.value = score.value
    localStorage.setItem(BEST_KEY, String(best.value))
  }
}

function onKey(e: KeyboardEvent) {
  const map: Record<string, Dir> = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
    a: 'left',
    d: 'right',
    w: 'up',
    s: 'down',
    A: 'left',
    D: 'right',
    W: 'up',
    S: 'down'
  }
  const dir = map[e.key]
  if (!dir) return
  e.preventDefault()
  move(dir)
}

let touchStart: { x: number; y: number } | null = null

function onTouchStart(e: TouchEvent) {
  const t = e.touches[0]
  touchStart = { x: t.clientX, y: t.clientY }
}

function onTouchEnd(e: TouchEvent) {
  if (!touchStart) return
  const t = e.changedTouches[0]
  const dx = t.clientX - touchStart.x
  const dy = t.clientY - touchStart.y
  touchStart = null
  if (Math.abs(dx) < 26 && Math.abs(dy) < 26) return
  if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left')
  else move(dy > 0 ? 'down' : 'up')
}

onMounted(() => {
  newGame()
  window.addEventListener('keydown', onKey)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div>
    <BackBar title="2048" icon="🔢" />

    <div class="mx-auto w-full max-w-md px-4 py-5 sm:px-6">
      <div class="mb-4 flex items-center gap-3">
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">得分</div>
          <div class="text-2xl font-black tabular-nums text-brand-600">{{ score }}</div>
        </div>
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">最高</div>
          <div class="text-2xl font-black tabular-nums">{{ best }}</div>
        </div>
        <button class="btn-ghost px-4 py-3 text-sm" @click="restart">重开</button>
      </div>

      <div
        class="relative rounded-[24px] bg-[#BBADA0] p-3 shadow-soft"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
      >
        <div class="grid grid-cols-4 gap-2.5">
          <div
            v-for="tile in tiles"
            :key="tile.index"
            class="flex aspect-square items-center justify-center rounded-xl font-black transition-all duration-100"
            :class="TILE_STYLE[tile.value]?.size ?? 'text-3xl'"
            :style="{
              backgroundColor: tile.value ? TILE_STYLE[tile.value]?.bg ?? '#3C3A32' : 'rgba(238,228,218,0.35)',
              color: tile.value ? TILE_STYLE[tile.value]?.color ?? '#FFFFFF' : 'transparent'
            }"
          >
            {{ tile.value || '' }}
          </div>
        </div>

        <transition name="fade">
          <div
            v-if="won && !keepPlaying"
            class="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[24px] bg-[#EDC22E]/90 backdrop-blur-sm"
          >
            <div class="text-5xl">🏆</div>
            <p class="text-2xl font-black text-white">达成 2048！</p>
            <div class="flex gap-2">
              <button class="btn-ghost px-5 py-2 text-sm" @click="keepPlaying = true">继续挑战</button>
              <button class="btn-primary px-5 py-2 text-sm" @click="restart">再来一局</button>
            </div>
          </div>
        </transition>

        <transition name="fade">
          <div
            v-if="gameOver"
            class="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[24px] bg-white/90 backdrop-blur-sm"
          >
            <div class="text-5xl">😵</div>
            <p class="text-xl font-black">没有可以移动的方块了</p>
            <p class="text-sm text-ink/55">本局得分 {{ score }}</p>
            <button class="btn-primary px-6 py-3" @click="restart">再来一局</button>
          </div>
        </transition>
      </div>

      <p class="mt-4 text-center text-xs leading-relaxed text-ink/40">
        方向键 / WASD 或在棋盘上滑动<br />相同数字相撞会合成更大的数字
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
