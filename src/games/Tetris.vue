<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

const COLS = 10
const ROWS = 20
const CELL = 26
const BEST_KEY = 'family-game-hub:tetris-best'

type Shape = number[][]

const BASE: Record<string, { m: Shape; color: string }> = {
  I: { m: [[1, 1, 1, 1]], color: '#22B39F' },
  O: { m: [[1, 1], [1, 1]], color: '#F2C230' },
  T: { m: [[0, 1, 0], [1, 1, 1]], color: '#FF8A3D' },
  S: { m: [[0, 1, 1], [1, 1, 0]], color: '#7BD88F' },
  Z: { m: [[1, 1, 0], [0, 1, 1]], color: '#E14B4B' },
  J: { m: [[1, 0, 0], [1, 1, 1]], color: '#2E86C1' },
  L: { m: [[0, 0, 1], [1, 1, 1]], color: '#C85A12' }
}
const KEYS = Object.keys(BASE)

const canvasEl = ref<HTMLCanvasElement | null>(null)
const nextEl = ref<HTMLCanvasElement | null>(null)
const phase = ref<'ready' | 'playing' | 'paused' | 'over'>('ready')
const score = ref(0)
const lines = ref(0)
const level = ref(1)
const best = ref(Number(localStorage.getItem(BEST_KEY) ?? 0))
const nextType = ref('T')

let ctx: CanvasRenderingContext2D | null = null
let nextCtx: CanvasRenderingContext2D | null = null
let grid: (string | null)[][] = []
let piece: { type: string; matrix: Shape; x: number; y: number } | null = null
let rafId = 0
let lastTs = 0
let acc = 0
let dropInterval = 720

function rotate(m: Shape): Shape {
  return m[0].map((_, i) => m.map((row) => row[i]).reverse())
}

function emptyGrid() {
  return Array.from({ length: ROWS }, () => Array<string | null>(COLS).fill(null))
}

function collide(matrix: Shape, x: number, y: number, board = grid) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue
      const nr = y + r
      const nc = x + c
      if (nc < 0 || nc >= COLS || nr >= ROWS) return true
      if (nr >= 0 && board[nr][nc]) return true
    }
  }
  return false
}

function spawn() {
  const type = nextType.value
  nextType.value = KEYS[Math.floor(Math.random() * KEYS.length)]
  const matrix = BASE[type].m.map((row) => [...row])
  const x = Math.floor((COLS - matrix[0].length) / 2)
  piece = { type, matrix, x, y: 0 }
  drawNext()
  if (collide(matrix, x, 0)) {
    gameOver()
    return
  }
  draw()
}

function merge() {
  if (!piece) return
  const color = BASE[piece.type].color
  piece.matrix.forEach((row, r) =>
    row.forEach((v, c) => {
      if (!v) return
      const nr = piece!.y + r
      if (nr >= 0) grid[nr][piece!.x + c] = color
    })
  )
}

function clearLines() {
  let cleared = 0
  for (let r = ROWS - 1; r >= 0; r--) {
    if (grid[r].every((v) => v)) {
      grid.splice(r, 1)
      grid.unshift(Array<string | null>(COLS).fill(null))
      cleared++
      r++
    }
  }
  if (!cleared) return
  lines.value += cleared
  const base = [0, 100, 300, 500, 800][cleared] ?? 800
  score.value += base * level.value
  level.value = 1 + Math.floor(lines.value / 10)
  dropInterval = Math.max(120, 720 - (level.value - 1) * 65)
  playSound(cleared >= 3 ? 'match' : 'score')
  vibrate(cleared >= 3 ? [10, 25, 10] : 10)
}

function lockPiece() {
  merge()
  clearLines()
  spawn()
}

function softDrop() {
  if (!piece) return
  if (!collide(piece.matrix, piece.x, piece.y + 1)) {
    piece.y++
    draw()
  } else {
    lockPiece()
  }
}

function hardDrop() {
  if (!piece || phase.value !== 'playing') return
  while (!collide(piece.matrix, piece.x, piece.y + 1)) piece.y++
  playSound('tap')
  vibrate(15)
  lockPiece()
}

function move(dx: number) {
  if (!piece || phase.value !== 'playing') return
  if (!collide(piece.matrix, piece.x + dx, piece.y)) {
    piece.x += dx
    playSound('tick')
    draw()
  }
}

function rotatePiece() {
  if (!piece || phase.value !== 'playing') return
  const rotated = rotate(piece.matrix)
  for (const dx of [0, -1, 1, -2, 2]) {
    if (!collide(rotated, piece.x + dx, piece.y)) {
      piece.matrix = rotated
      piece.x += dx
      playSound('tap')
      draw()
      return
    }
  }
  playSound('wrong')
}

function startGame() {
  grid = emptyGrid()
  score.value = 0
  lines.value = 0
  level.value = 1
  dropInterval = 720
  acc = 0
  lastTs = 0
  piece = null
  nextType.value = KEYS[Math.floor(Math.random() * KEYS.length)]
  phase.value = 'playing'
  playSound('tap')
  spawn()
}

function togglePause() {
  if (phase.value === 'playing') {
    phase.value = 'paused'
    playSound('tap')
  } else if (phase.value === 'paused') {
    phase.value = 'playing'
    lastTs = 0
    playSound('tap')
  }
}

function gameOver() {
  phase.value = 'over'
  piece = null
  if (score.value > best.value) {
    best.value = score.value
    localStorage.setItem(BEST_KEY, String(best.value))
    playSound('win')
  } else {
    playSound('boom')
  }
  vibrate([40, 60, 80])
  draw()
}

function block(x: number, y: number, color: string, size = CELL, c: CanvasRenderingContext2D | null = ctx) {
  if (!c) return
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x + 1, y + 1, size - 2, size - 2, 6)
  c.fill()
  c.fillStyle = 'rgba(255,255,255,0.35)'
  c.beginPath()
  c.roundRect(x + 4, y + 4, size - 8, (size - 8) * 0.35, 4)
  c.fill()
}

function draw() {
  if (!ctx) return
  ctx.fillStyle = '#FFFDF8'
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL)

  ctx.strokeStyle = 'rgba(47,42,36,0.05)'
  ctx.lineWidth = 1
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath()
    ctx.moveTo(c * CELL, 0)
    ctx.lineTo(c * CELL, ROWS * CELL)
    ctx.stroke()
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath()
    ctx.moveTo(0, r * CELL)
    ctx.lineTo(COLS * CELL, r * CELL)
    ctx.stroke()
  }

  grid.forEach((row, r) => row.forEach((v, c) => v && block(c * CELL, r * CELL, v)))

  if (piece) {
    const color = BASE[piece.type].color
    piece.matrix.forEach((row, r) =>
      row.forEach((v, c) => v && block((piece!.x + c) * CELL, (piece!.y + r) * CELL, color))
    )
  }
}

function drawNext() {
  if (!nextCtx || !nextEl.value) return
  const w = nextEl.value.width
  const h = nextEl.value.height
  nextCtx.clearRect(0, 0, w, h)
  const matrix = BASE[nextType.value].m
  const size = 22
  const ox = (w - matrix[0].length * size) / 2
  const oy = (h - matrix.length * size) / 2
  matrix.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v) block(ox + c * size, oy + r * size, BASE[nextType.value].color, size, nextCtx)
    })
  )
}

function frame(ts: number) {
  rafId = requestAnimationFrame(frame)
  if (phase.value !== 'playing') {
    lastTs = ts
    return
  }
  if (!lastTs) lastTs = ts
  const dt = ts - lastTs
  lastTs = ts
  acc += dt
  if (acc >= dropInterval) {
    acc = 0
    softDrop()
  }
}

function onKey(e: KeyboardEvent) {
  const handled = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' ']
  if (!handled.includes(e.key)) return
  e.preventDefault()
  if (phase.value === 'ready' || phase.value === 'over') {
    startGame()
    return
  }
  if (e.key === 'ArrowLeft') move(-1)
  else if (e.key === 'ArrowRight') move(1)
  else if (e.key === 'ArrowDown') softDrop()
  else if (e.key === 'ArrowUp') rotatePiece()
  else hardDrop()
}

let touchStart: { x: number; y: number; t: number } | null = null

function onTouchStart(e: TouchEvent) {
  const t = e.touches[0]
  touchStart = { x: t.clientX, y: t.clientY, t: Date.now() }
}

function onTouchEnd(e: TouchEvent) {
  if (!touchStart) return
  const t = e.changedTouches[0]
  const dx = t.clientX - touchStart.x
  const dy = t.clientY - touchStart.y
  const quick = Date.now() - touchStart.t < 260
  touchStart = null

  if (Math.abs(dx) < 22 && Math.abs(dy) < 22) {
    if (quick) rotatePiece()
    return
  }
  if (Math.abs(dx) > Math.abs(dy)) {
    move(dx > 0 ? 1 : -1)
    if (Math.abs(dx) > 90) move(dx > 0 ? 1 : -1)
  } else if (dy > 0) {
    if (dy > 110) hardDrop()
    else softDrop()
  }
}

onMounted(() => {
  if (canvasEl.value) ctx = canvasEl.value.getContext('2d')
  if (nextEl.value) nextCtx = nextEl.value.getContext('2d')
  grid = emptyGrid()
  draw()
  drawNext()
  rafId = requestAnimationFrame(frame)
  window.addEventListener('keydown', onKey)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div>
    <BackBar title="俄罗斯方块" icon="🧱">
      <template #right>
        <span class="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink/60 ring-1 ring-black/5">
          最高 {{ best }}
        </span>
      </template>
    </BackBar>

    <div class="mx-auto w-full max-w-md px-4 py-5 sm:px-6">
      <div class="mb-3 flex items-center gap-2">
        <div class="panel flex-1 !p-2.5 text-center">
          <div class="text-[11px] font-semibold text-ink/45">分数</div>
          <div class="text-xl font-black tabular-nums text-brand-600">{{ score }}</div>
        </div>
        <div class="panel flex-1 !p-2.5 text-center">
          <div class="text-[11px] font-semibold text-ink/45">消行</div>
          <div class="text-xl font-black tabular-nums">{{ lines }}</div>
        </div>
        <div class="panel flex-1 !p-2.5 text-center">
          <div class="text-[11px] font-semibold text-ink/45">等级</div>
          <div class="text-xl font-black tabular-nums text-teal-600">{{ level }}</div>
        </div>
        <div class="panel !p-2">
          <canvas ref="nextEl" width="72" height="56" class="block" />
        </div>
      </div>

      <div class="relative mx-auto max-w-[280px] overflow-hidden rounded-2xl shadow-soft ring-4 ring-[#159483]/12">
        <canvas
          ref="canvasEl"
          :width="COLS * CELL"
          :height="ROWS * CELL"
          class="block w-full touch-none"
          @touchstart.passive="onTouchStart"
          @touchend.passive="onTouchEnd"
        />

        <div
          v-if="phase !== 'playing'"
          class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/88 px-3 backdrop-blur-sm"
        >
          <template v-if="phase === 'ready'">
            <div class="text-4xl">🧱</div>
            <p class="text-center text-xs font-semibold leading-relaxed text-ink/60">
              方向键移动，↑ 旋转，空格落底<br />手机可滑动操作
            </p>
            <button class="btn-primary px-6 py-2.5 text-sm" @click="startGame">开始游戏</button>
          </template>
          <template v-else-if="phase === 'paused'">
            <div class="text-4xl">⏸️</div>
            <p class="font-black">已暂停</p>
            <button class="btn-teal px-6 py-2.5 text-sm" @click="togglePause">继续</button>
          </template>
          <template v-else>
            <div class="text-4xl">🧱</div>
            <p class="font-black">堆到顶了</p>
            <p class="text-xs text-ink/55">得分 {{ score }} · 消除 {{ lines }} 行</p>
            <button class="btn-primary px-6 py-2.5 text-sm" @click="startGame">再来一局</button>
          </template>
        </div>
      </div>

      <div class="mt-4 flex items-center justify-center gap-2">
        <button class="dpad" aria-label="左移" @click="move(-1)">←</button>
        <button class="dpad" aria-label="旋转" @click="rotatePiece">⟳</button>
        <button class="dpad" aria-label="右移" @click="move(1)">→</button>
        <button class="dpad" aria-label="下落" @click="softDrop">↓</button>
        <button class="dpad" aria-label="落底" @click="hardDrop">⤓</button>
        <button class="dpad" aria-label="暂停" @click="togglePause">⏸</button>
      </div>

      <p class="mt-3 text-center text-xs text-ink/40">每消 10 行升一级，下落速度会变快</p>
    </div>
  </div>
</template>

<style scoped>
.dpad {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.9rem;
  height: 2.9rem;
  border-radius: 0.9rem;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.06);
  font-weight: 900;
  font-size: 1.05rem;
  color: #159483;
  transition: transform 0.1s ease;
}
.dpad:active {
  transform: scale(0.94);
}
</style>
