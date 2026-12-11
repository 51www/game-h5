<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

type Phase = 'idle' | 'playing' | 'paused' | 'over'
interface Cell {
  x: number
  y: number
}

const GRID = 20
const SIZE = 400
const CELL = SIZE / GRID
const BEST_KEY = 'family-game-hub:snake-best'

const canvasEl = ref<HTMLCanvasElement | null>(null)
const phase = ref<Phase>('idle')
const snake = ref<Cell[]>([])
const food = ref<Cell>({ x: 15, y: 10 })
const score = ref(0)
const best = ref(Number(localStorage.getItem(BEST_KEY) ?? 0))
const countdown = ref<number | null>(null)

let ctx: CanvasRenderingContext2D | null = null
let dir: Cell = { x: 1, y: 0 }
let queuedDir: Cell = { x: 1, y: 0 }
let rafId = 0
let lastTs = 0
let acc = 0
let countdownTimer: ReturnType<typeof setInterval> | null = null

const scoreText = computed(() => `${score.value}`)

function resetGame() {
  snake.value = [
    { x: 8, y: 10 },
    { x: 7, y: 10 },
    { x: 6, y: 10 }
  ]
  dir = { x: 1, y: 0 }
  queuedDir = { x: 1, y: 0 }
  score.value = 0
  placeFood()
  acc = 0
  lastTs = 0
  draw()
}

function placeFood() {
  const occupied = new Set(snake.value.map((s) => `${s.x},${s.y}`))
  let cell: Cell
  do {
    cell = {
      x: Math.floor(Math.random() * GRID),
      y: Math.floor(Math.random() * GRID)
    }
  } while (occupied.has(`${cell.x},${cell.y}`))
  food.value = cell
}

function startGame() {
  resetGame()
  phase.value = 'playing'
  lastTs = 0
  acc = 0
  startCountdown()
  playSound('tap')
}

function startCountdown() {
  stopCountdown()
  countdown.value = 3
  playSound('tick')
  countdownTimer = setInterval(() => {
    if (countdown.value === null) return
    countdown.value--
    if (countdown.value > 0) playSound('tick')
    if (countdown.value <= 0) {
      countdown.value = null
      stopCountdown()
      lastTs = 0
      acc = 0
      playSound('score')
    }
  }, 700)
}

function stopCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
}

function togglePause() {
  if (phase.value === 'playing') phase.value = 'paused'
  else if (phase.value === 'paused') phase.value = 'playing'
}

function step() {
  // 方向不允许 180 度掉头
  if (queuedDir.x !== -dir.x || queuedDir.y !== -dir.y) {
    dir = queuedDir
  }

  const head = snake.value[0]
  const next: Cell = { x: head.x + dir.x, y: head.y + dir.y }

  // 撞墙
  if (next.x < 0 || next.x >= GRID || next.y < 0 || next.y >= GRID) {
    gameOver()
    return
  }
  // 撞自己（尾巴即将移开的格子除外）
  const body = snake.value.slice(0, -1)
  if (body.some((s) => s.x === next.x && s.y === next.y)) {
    gameOver()
    return
  }

  snake.value.unshift(next)

  if (next.x === food.value.x && next.y === food.value.y) {
    score.value++
    placeFood()
    playSound('score')
    vibrate(10)
  } else {
    snake.value.pop()
  }
}

function gameOver() {
  phase.value = 'over'
  if (score.value > best.value) {
    best.value = score.value
    localStorage.setItem(BEST_KEY, String(best.value))
  }
  playSound('boom')
  vibrate([30, 40, 60])
}

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  if (!ctx) return
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

function draw() {
  if (!ctx) return

  ctx.fillStyle = '#F4FBF5'
  ctx.fillRect(0, 0, SIZE, SIZE)

  // 网格
  ctx.strokeStyle = 'rgba(21, 148, 131, 0.07)'
  ctx.lineWidth = 1
  for (let i = 1; i < GRID; i++) {
    ctx.beginPath()
    ctx.moveTo(i * CELL, 0)
    ctx.lineTo(i * CELL, SIZE)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i * CELL)
    ctx.lineTo(SIZE, i * CELL)
    ctx.stroke()
  }

  // 食物
  ctx.font = `${CELL - 4}px serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('🍎', food.value.x * CELL + CELL / 2, food.value.y * CELL + CELL / 2 + 1)

  // 蛇身
  snake.value.forEach((seg, i) => {
    ctx!.fillStyle = i === 0 ? '#0F7A6B' : '#22B39F'
    roundRect(seg.x * CELL + 1.5, seg.y * CELL + 1.5, CELL - 3, CELL - 3, i === 0 ? 8 : 6)
    if (i === 0) {
      ctx!.fillStyle = 'rgba(255,255,255,0.85)'
      ctx!.beginPath()
      ctx!.arc(seg.x * CELL + CELL * 0.35, seg.y * CELL + CELL * 0.38, 2.2, 0, Math.PI * 2)
      ctx!.arc(seg.x * CELL + CELL * 0.65, seg.y * CELL + CELL * 0.38, 2.2, 0, Math.PI * 2)
      ctx!.fill()
    }
  })
}

function frame(ts: number) {
  rafId = requestAnimationFrame(frame)
  if (phase.value === 'playing' && countdown.value === null) {
    if (!lastTs) lastTs = ts
    acc += ts - lastTs
    lastTs = ts
    const interval = Math.max(85, 190 - score.value * 3)
    if (acc >= interval) {
      acc = 0
      step()
    }
  } else {
    lastTs = ts
  }
  draw()
}

function setDir(x: number, y: number) {
  if (phase.value !== 'playing') return
  // 不能直接反向
  if (x === -dir.x && y === -dir.y) return
  queuedDir = { x, y }
}

function onKey(e: KeyboardEvent) {
  const keys: Record<string, [number, number]> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0],
    W: [0, -1],
    S: [0, 1],
    A: [-1, 0],
    D: [1, 0]
  }
  const next = keys[e.key]
  if (!next) return
  e.preventDefault()
  if (phase.value === 'idle' || phase.value === 'over') startGame()
  setDir(next[0], next[1])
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
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return
  if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0)
  else setDir(0, dy > 0 ? 1 : -1)
  touchStart = null
}

onMounted(() => {
  if (canvasEl.value) {
    ctx = canvasEl.value.getContext('2d')
  }
  resetGame()
  rafId = requestAnimationFrame(frame)
  window.addEventListener('keydown', onKey)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  stopCountdown()
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div>
    <BackBar title="贪吃蛇" icon="🐍">
      <template #right>
        <span class="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink/60 ring-1 ring-black/5">
          最高 {{ best }}
        </span>
      </template>
    </BackBar>

    <div class="mx-auto w-full max-w-md px-4 py-5 sm:px-6">
      <div class="mb-4 flex gap-3">
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">长度</div>
          <div class="text-2xl font-black tabular-nums text-teal-600">{{ snake.length }}</div>
        </div>
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">吃到</div>
          <div class="text-2xl font-black tabular-nums">{{ scoreText }}</div>
        </div>
        <button
          class="panel !p-3 text-sm font-bold text-ink/60"
          :disabled="phase === 'idle' || phase === 'over'"
          @click="togglePause"
        >
          {{ phase === 'paused' ? '继续' : '暂停' }}
        </button>
      </div>

      <div
        class="relative overflow-hidden rounded-[24px] shadow-soft ring-4 ring-[#159483]/15"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
      >
        <canvas ref="canvasEl" :width="SIZE" :height="SIZE" class="block w-full" />

        <div
          v-if="countdown !== null"
          class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 bg-white/35"
        >
          <span :key="countdown" class="animate-pop text-7xl font-black text-teal-600">
            {{ countdown }}
          </span>
          <span class="text-sm font-bold text-ink/50">准备出发</span>
        </div>

        <div
          v-if="phase !== 'playing'"
          class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/85 backdrop-blur-sm"
        >
          <template v-if="phase === 'idle'">
            <div class="text-5xl">🐍</div>
            <p class="px-6 text-center text-sm font-semibold text-ink/60">
              方向键 / WASD / 滑动屏幕控制方向<br />吃到苹果就会变长
            </p>
            <button class="btn-teal px-8 py-3" @click="startGame">开始游戏</button>
          </template>
          <template v-else-if="phase === 'paused'">
            <div class="text-4xl">⏸️</div>
            <p class="text-lg font-black">已暂停</p>
            <button class="btn-teal px-8 py-3" @click="togglePause">继续游戏</button>
          </template>
          <template v-else>
            <div class="text-5xl">💥</div>
            <p class="text-lg font-black">游戏结束</p>
            <p class="text-sm text-ink/55">长度 {{ snake.length }} · 最高 {{ best }}</p>
            <button class="btn-teal px-8 py-3" @click="startGame">再来一局</button>
          </template>
        </div>
      </div>

      <!-- 方向按键 -->
      <div class="mx-auto mt-5 grid w-44 grid-cols-3 grid-rows-3 gap-2 select-none">
        <span />
        <button class="dpad" @click="setDir(0, -1)">↑</button>
        <span />
        <button class="dpad" @click="setDir(-1, 0)">←</button>
        <span />
        <button class="dpad" @click="setDir(1, 0)">→</button>
        <span />
        <button class="dpad" @click="setDir(0, 1)">↓</button>
        <span />
      </div>
    </div>
  </div>
</template>

<style scoped>
.dpad {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 3rem;
  border-radius: 0.9rem;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.06);
  font-weight: 900;
  font-size: 1.1rem;
  color: #159483;
  transition: transform 0.1s ease;
}
.dpad:active {
  transform: scale(0.94);
}
</style>
