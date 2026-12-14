<script setup lang="ts">
import { computed, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

const SIZE = 8
const KIND = 6
const TYPES = ['🍎', '🍇', '🍊', '🍋', '🥝', '🍬']
const MOVES = 30
const BEST_KEY = 'family-game-hub:match3-best'

type Cell = number | null

const board = ref<Cell[]>(Array(SIZE * SIZE).fill(0))
const selected = ref<number | null>(null)
const score = ref(0)
const moves = ref(MOVES)
const best = ref(Number(localStorage.getItem(BEST_KEY) ?? 0))
const busy = ref(false)
const phase = ref<'ready' | 'playing' | 'over'>('ready')
const comboText = ref('')

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

const grid = computed(() => board.value.map((v, i) => ({ v, i })))

function rnd() {
  return Math.floor(Math.random() * KIND)
}

function findMatches(cells: Cell[]): Set<number> {
  const hit = new Set<number>()
  // 横向
  for (let r = 0; r < SIZE; r++) {
    let c = 0
    while (c < SIZE) {
      const v = cells[r * SIZE + c]
      if (v === null) {
        c++
        continue
      }
      let len = 1
      while (c + len < SIZE && cells[r * SIZE + c + len] === v) len++
      if (len >= 3) for (let k = 0; k < len; k++) hit.add(r * SIZE + c + k)
      c += len
    }
  }
  // 纵向
  for (let c = 0; c < SIZE; c++) {
    let r = 0
    while (r < SIZE) {
      const v = cells[r * SIZE + c]
      if (v === null) {
        r++
        continue
      }
      let len = 1
      while (r + len < SIZE && cells[(r + len) * SIZE + c] === v) len++
      if (len >= 3) for (let k = 0; k < len; k++) hit.add((r + k) * SIZE + c)
      r += len
    }
  }
  return hit
}

function newBoard() {
  const cells: Cell[] = Array.from({ length: SIZE * SIZE }, rnd)
  // 开局消除已有三连
  for (let guard = 0; guard < 60; guard++) {
    const m = findMatches(cells)
    if (!m.size) break
    m.forEach((i) => (cells[i] = rnd()))
  }
  return cells
}

function dropAndFill() {
  for (let c = 0; c < SIZE; c++) {
    const stack: number[] = []
    for (let r = SIZE - 1; r >= 0; r--) {
      const v = board.value[r * SIZE + c]
      if (v !== null) stack.push(v)
    }
    for (let r = SIZE - 1; r >= 0; r--) {
      const idx = r * SIZE + c
      const fromBottom = SIZE - 1 - r
      board.value[idx] = fromBottom < stack.length ? stack[fromBottom] : rnd()
    }
  }
}

function hasMove(cells: Cell[]): boolean {
  const tryPair = (a: number, b: number) => {
    const copy = [...cells]
    ;[copy[a], copy[b]] = [copy[b], copy[a]]
    return findMatches(copy).size > 0
  }
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const i = r * SIZE + c
      if (c + 1 < SIZE && tryPair(i, i + 1)) return true
      if (r + 1 < SIZE && tryPair(i, i + SIZE)) return true
    }
  }
  return false
}

async function resolveBoard() {
  let combo = 0
  while (true) {
    const m = findMatches(board.value)
    if (!m.size) break
    combo++
    const gain = m.size * 5 * combo
    score.value += gain
    comboText.value = combo > 1 ? `连锁 x${combo}  +${gain}` : `+${gain}`
    playSound(combo > 1 ? 'match' : 'score')
    vibrate(combo > 1 ? [8, 16, 8] : 8)
    m.forEach((i) => (board.value[i] = null))
    await delay(170)
    dropAndFill()
    await delay(190)
  }
  comboText.value = ''
  // 没有可行步时洗牌
  if (!hasMove(board.value)) {
    board.value = newBoard()
    playSound('wrong')
  }
}

function isAdjacent(a: number, b: number) {
  const [ra, ca] = [Math.floor(a / SIZE), a % SIZE]
  const [rb, cb] = [Math.floor(b / SIZE), b % SIZE]
  return Math.abs(ra - rb) + Math.abs(ca - cb) === 1
}

async function tap(index: number) {
  if (busy.value || phase.value !== 'playing') return

  if (selected.value === null) {
    selected.value = index
    playSound('tap')
    return
  }
  if (selected.value === index) {
    selected.value = null
    return
  }
  if (!isAdjacent(selected.value, index)) {
    selected.value = index
    playSound('tap')
    return
  }

  const a = selected.value
  const b = index
  selected.value = null
  busy.value = true
  playSound('tap')

  const v = board.value
  ;[v[a], v[b]] = [v[b], v[a]]
  await delay(150)

  if (findMatches(board.value).size === 0) {
    ;[v[a], v[b]] = [v[b], v[a]]
    playSound('wrong')
    vibrate(15)
    busy.value = false
    return
  }

  moves.value--
  await resolveBoard()
  busy.value = false

  if (moves.value <= 0) endGame()
}

function startGame() {
  board.value = newBoard()
  score.value = 0
  moves.value = MOVES
  selected.value = null
  busy.value = false
  comboText.value = ''
  phase.value = 'playing'
  playSound('tap')
}

function endGame() {
  phase.value = 'over'
  if (score.value > best.value) {
    best.value = score.value
    localStorage.setItem(BEST_KEY, String(best.value))
    playSound('win')
    vibrate([18, 50, 18, 50, 40])
  } else {
    playSound('lose')
    vibrate(30)
  }
}
</script>

<template>
  <div>
    <BackBar title="消消乐" icon="🍬">
      <template #right>
        <span class="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink/60 ring-1 ring-black/5">
          最高 {{ best }}
        </span>
      </template>
    </BackBar>

    <div class="mx-auto w-full max-w-md px-4 py-5 sm:px-6">
      <div class="mb-4 flex items-center gap-3">
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">分数</div>
          <div class="text-2xl font-black tabular-nums text-brand-600">{{ score }}</div>
        </div>
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">剩余步数</div>
          <div class="text-2xl font-black tabular-nums" :class="moves <= 5 ? 'text-red-500' : 'text-teal-600'">
            {{ moves }}
          </div>
        </div>
      </div>

      <div class="relative rounded-[28px] bg-white/70 p-2.5 shadow-soft ring-1 ring-black/5">
        <div class="grid grid-cols-8 gap-1">
          <button
            v-for="cell in grid"
            :key="cell.i"
            class="flex aspect-square select-none items-center justify-center rounded-xl text-xl transition-all duration-150 active:scale-90 sm:text-2xl"
            :class="
              selected === cell.i
                ? 'scale-105 bg-brand-100 ring-2 ring-brand-500'
                : cell.v === null
                  ? 'bg-black/[0.03]'
                  : 'bg-[#FFF3E4]'
            "
            :aria-label="`第 ${cell.i + 1} 格`"
            @click="tap(cell.i)"
          >
            <span v-if="cell.v !== null" class="transition-transform duration-150">{{ TYPES[cell.v] }}</span>
          </button>
        </div>

        <transition name="fade">
          <div
            v-if="comboText"
            class="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-2xl font-black text-brand-600 drop-shadow"
          >
            {{ comboText }}
          </div>
        </transition>

        <div
          v-if="phase !== 'playing'"
          class="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[28px] bg-white/88 backdrop-blur-sm"
        >
          <template v-if="phase === 'ready'">
            <div class="text-5xl">🍬</div>
            <p class="px-6 text-center text-sm font-semibold leading-relaxed text-ink/60">
              点一个水果，再点相邻的交换<br />三个以上连成线就会消掉
            </p>
            <button class="btn-primary px-8 py-3" @click="startGame">开始游戏</button>
          </template>
          <template v-else>
            <div class="text-5xl">{{ score >= best && score > 0 ? '🏆' : '⏰' }}</div>
            <p class="text-lg font-black">本局得分 {{ score }}</p>
            <p class="text-sm text-ink/55">最高分 {{ best }} · {{ MOVES }} 步用完</p>
            <button class="btn-primary px-8 py-3" @click="startGame">再来一局</button>
          </template>
        </div>
      </div>

      <p class="mt-4 text-center text-xs text-ink/40">
        一次消得越多、连锁越长，分数越高
      </p>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
