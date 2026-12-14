<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { drawWords } from '../data/drawWords'
import { playSound, vibrate } from '../composables/useSound'

type Phase = 'setup' | 'peek' | 'draw' | 'roundResult' | 'gameOver'

interface Player {
  id: number
  name: string
  emoji: string
  score: number
}

interface Stroke {
  color: string
  size: number
  points: { x: number; y: number }[]
}

const AVATARS = ['🐻', '🐼', '🦊', '🐯', '🐸', '🐵', '🐧', '🦁']
const COLORS = ['#2B2B2B', '#FF8A3D', '#E14B4B', '#22B39F', '#2E86C1', '#8B6B4A']
const SIZES = [
  { label: '细', value: 5 },
  { label: '中', value: 10 },
  { label: '粗', value: 18 }
]
const ROUND_SECONDS = 60
const SIZE = 720

const phase = ref<Phase>('setup')
const playerCount = ref(3)
const players = ref<Player[]>([])
const roundIndex = ref(0)
const word = ref('')
const revealed = ref(false)
const seconds = ref(ROUND_SECONDS)
const lastGuessed = ref(false)
const pool = ref<string[]>([])

const canvasEl = ref<HTMLCanvasElement | null>(null)
const strokes = ref<Stroke[]>([])
const brushColor = ref(COLORS[0])
const brushSize = ref(SIZES[1].value)

let ctx: CanvasRenderingContext2D | null = null
let active: Stroke | null = null
let timerId: ReturnType<typeof setInterval> | null = null

const drawer = computed(() => players.value[roundIndex.value] ?? null)
const isLastRound = computed(() => roundIndex.value >= players.value.length - 1)
const timePercent = computed(() => (seconds.value / ROUND_SECONDS) * 100)
const ranking = computed(() => [...players.value].sort((a, b) => b.score - a.score))

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function startGame() {
  players.value = Array.from({ length: playerCount.value }, (_, i) => ({
    id: i,
    name: `玩家 ${i + 1}`,
    emoji: AVATARS[i % AVATARS.length],
    score: 0
  }))
  pool.value = shuffle([...drawWords])
  roundIndex.value = 0
  lastGuessed.value = false
  beginRound()
}

function beginRound() {
  stopTimer()
  word.value = pool.value.pop() ?? '太阳'
  revealed.value = false
  seconds.value = ROUND_SECONDS
  strokes.value = []
  active = null
  phase.value = 'peek'
  playSound('tap')
}

function revealWord() {
  if (revealed.value) return
  revealed.value = true
  playSound('tap')
}

function startDrawing() {
  phase.value = 'draw'
  nextTick(() => {
    ctx = canvasEl.value?.getContext('2d') ?? null
    resetCanvas()
  })
  startTimer()
  playSound('tap')
  vibrate(10)
}

function startTimer() {
  stopTimer()
  timerId = setInterval(() => {
    seconds.value--
    if (seconds.value <= 5 && seconds.value > 0) playSound('tick')
    if (seconds.value <= 0) endRound(false, true)
  }, 1000)
}

function stopTimer() {
  if (timerId) clearInterval(timerId)
  timerId = null
}

function endRound(guessed: boolean, timeout = false) {
  if (phase.value !== 'draw') return
  stopTimer()
  lastGuessed.value = guessed
  if (guessed && drawer.value) {
    drawer.value.score++
    playSound('win')
    vibrate([18, 50, 18, 50, 40])
  } else {
    playSound(timeout ? 'lose' : 'wrong')
    vibrate(20)
  }
  phase.value = 'roundResult'
}

function nextRound() {
  if (isLastRound.value) {
    phase.value = 'gameOver'
    playSound('win')
    vibrate([18, 50, 18, 50, 40])
    return
  }
  roundIndex.value++
  beginRound()
}

function backToSetup() {
  stopTimer()
  phase.value = 'setup'
  players.value = []
  strokes.value = []
  playSound('tap')
}

// ---------- 画板 ----------
function resetCanvas() {
  if (!ctx || !canvasEl.value) return
  ctx.clearRect(0, 0, SIZE, SIZE)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
}

function toLocal(e: PointerEvent) {
  const el = canvasEl.value
  if (!el) return { x: 0, y: 0 }
  const rect = el.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.left) / rect.width) * SIZE,
    y: ((e.clientY - rect.top) / rect.height) * SIZE
  }
}

function drawDot(stroke: Stroke) {
  if (!ctx) return
  const p = stroke.points[0]
  ctx.beginPath()
  ctx.arc(p.x, p.y, stroke.size / 2, 0, Math.PI * 2)
  ctx.fillStyle = stroke.color
  ctx.fill()
}

function drawSegment(stroke: Stroke) {
  if (!ctx) return
  const pts = stroke.points
  const n = pts.length
  if (n < 2) {
    drawDot(stroke)
    return
  }
  ctx.beginPath()
  ctx.moveTo(pts[n - 2].x, pts[n - 2].y)
  ctx.lineTo(pts[n - 1].x, pts[n - 1].y)
  ctx.strokeStyle = stroke.color
  ctx.lineWidth = stroke.size
  ctx.stroke()
}

function redrawAll() {
  resetCanvas()
  for (const stroke of strokes.value) {
    if (stroke.points.length < 2) {
      drawDot(stroke)
      continue
    }
    ctx!.beginPath()
    ctx!.moveTo(stroke.points[0].x, stroke.points[0].y)
    for (let i = 1; i < stroke.points.length; i++) {
      ctx!.lineTo(stroke.points[i].x, stroke.points[i].y)
    }
    ctx!.strokeStyle = stroke.color
    ctx!.lineWidth = stroke.size
    ctx!.stroke()
  }
}

function onPointerDown(e: PointerEvent) {
  if (phase.value !== 'draw' || !ctx) return
  e.preventDefault()
  canvasEl.value?.setPointerCapture(e.pointerId)
  const stroke: Stroke = { color: brushColor.value, size: brushSize.value, points: [toLocal(e)] }
  strokes.value.push(stroke)
  active = stroke
  drawDot(stroke)
}

function onPointerMove(e: PointerEvent) {
  if (!active) return
  e.preventDefault()
  const p = toLocal(e)
  const last = active.points[active.points.length - 1]
  if (Math.hypot(p.x - last.x, p.y - last.y) < 1.5) return
  active.points.push(p)
  drawSegment(active)
}

function onPointerUp() {
  active = null
}

function undo() {
  if (!strokes.value.length) return
  strokes.value.pop()
  redrawAll()
  playSound('tap')
}

function clearCanvas() {
  strokes.value = []
  active = null
  resetCanvas()
  playSound('tap')
}

onUnmounted(stopTimer)
</script>

<template>
  <div>
    <BackBar title="你画我猜" icon="🎨" />

    <div class="mx-auto w-full max-w-xl px-4 py-6 sm:px-6">
      <!-- ========== 设置 ========== -->
      <section v-if="phase === 'setup'" class="animate-pop space-y-4">
        <div class="panel space-y-6">
          <div>
            <h2 class="text-xl font-black">开局设置</h2>
            <p class="mt-1 text-sm text-ink/55">
              每人轮流当一次画手，把题目画出来，看谁猜得最快。一台手机传着玩。
            </p>
          </div>

          <div class="flex items-center justify-between gap-4">
            <div>
              <div class="text-sm font-bold">玩家人数</div>
              <div class="text-xs text-ink/45">2 - 8 人</div>
            </div>
            <div class="flex items-center gap-3">
              <button
                class="h-10 w-10 rounded-xl bg-brand-50 text-xl font-black text-brand-700 disabled:opacity-30"
                :disabled="playerCount <= 2"
                @click="playerCount--"
              >
                −
              </button>
              <span class="w-8 text-center text-2xl font-black tabular-nums">{{ playerCount }}</span>
              <button
                class="h-10 w-10 rounded-xl bg-brand-50 text-xl font-black text-brand-700 disabled:opacity-30"
                :disabled="playerCount >= 8"
                @click="playerCount++"
              >
                +
              </button>
            </div>
          </div>

          <div class="rounded-2xl bg-brand-50/70 px-4 py-3 text-xs leading-relaxed text-ink/60">
            共 {{ drawWords.length }} 个题目，厨房、动物、交通工具都有。每轮 {{ ROUND_SECONDS }} 秒。
          </div>
        </div>

        <button class="btn-primary w-full py-4 text-lg" @click="startGame">开始第一轮</button>

        <div class="panel bg-white/60 text-sm leading-relaxed text-ink/60">
          <p class="mb-2 font-bold text-ink">玩法流程</p>
          <ol class="list-decimal space-y-1 pl-5">
            <li>手机交给画手，画手点开自己的题目</li>
            <li>在画板上把词画出来，不能写字、不能说话</li>
            <li>其他家人一起猜，猜对了点“猜对了”</li>
            <li>每人都画过一次后，猜对次数最多的赢</li>
          </ol>
        </div>
      </section>

      <!-- ========== 看题 ========== -->
      <section v-else-if="phase === 'peek' && drawer" class="animate-pop space-y-4">
        <div class="text-center">
          <p class="text-sm font-semibold text-ink/50">请把手机交给</p>
          <p class="mt-1 text-2xl font-black">{{ drawer.emoji }} {{ drawer.name }}</p>
          <p class="mt-1 text-xs text-ink/40">第 {{ roundIndex + 1 }} / {{ players.length }} 轮</p>
        </div>

        <div
          class="relative mx-auto flex h-56 w-full max-w-sm cursor-pointer select-none items-center justify-center rounded-[28px] shadow-soft transition-transform active:scale-[0.99]"
          :class="revealed ? 'bg-white ring-1 ring-black/5' : 'bg-gradient-to-br from-teal-400 to-teal-600'"
          @click="revealWord"
        >
          <div v-if="!revealed" class="text-center text-white">
            <div class="mb-3 text-5xl animate-float">🎨</div>
            <p class="text-lg font-black">点击看你的题目</p>
            <p class="mt-1 text-sm text-white/70">别让其他人看到哦</p>
          </div>
          <div v-else class="animate-pop px-6 text-center">
            <p class="text-sm font-semibold text-ink/50">你要画的是</p>
            <p class="my-3 break-all text-4xl font-black tracking-wide text-teal-600">{{ word }}</p>
            <p class="text-xs text-ink/40">看完点下面的按钮开始画</p>
          </div>
        </div>

        <button class="btn-teal w-full py-4 text-lg" :disabled="!revealed" @click="startDrawing">
          我记住了，开始作画
        </button>
      </section>

      <!-- ========== 作画 ========== -->
      <section v-else-if="phase === 'draw' && drawer" class="animate-pop space-y-4">
        <div class="flex items-center gap-3">
          <div class="panel flex-1 !p-3 text-center">
            <div class="text-xs font-semibold text-ink/45">画手</div>
            <div class="text-base font-black">{{ drawer.emoji }} {{ drawer.name }}</div>
          </div>
          <div class="panel flex-1 !p-3 text-center">
            <div class="text-xs font-semibold text-ink/45">剩余</div>
            <div class="text-2xl font-black tabular-nums" :class="seconds <= 10 ? 'text-red-500' : 'text-teal-600'">
              {{ seconds }}s
            </div>
          </div>
        </div>

        <div class="h-2 overflow-hidden rounded-full bg-black/5">
          <div
            class="h-full rounded-full bg-gradient-to-r from-teal-500 to-[#7BD8C9] transition-[width] duration-1000 ease-linear"
            :style="{ width: timePercent + '%' }"
          />
        </div>

        <div class="rounded-[28px] bg-white p-3 shadow-soft ring-1 ring-black/5">
          <canvas
            ref="canvasEl"
            :width="SIZE"
            :height="SIZE"
            class="block aspect-square w-full touch-none rounded-2xl bg-[#FFFDF8] ring-1 ring-black/5"
            @pointerdown="onPointerDown"
            @pointermove="onPointerMove"
            @pointerup="onPointerUp"
            @pointercancel="onPointerUp"
            @pointerleave="onPointerUp"
          />

          <!-- 画笔工具 -->
          <div class="mt-3 flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <button
                v-for="c in COLORS"
                :key="c"
                class="h-8 w-8 rounded-full transition"
                :class="brushColor === c ? 'ring-2 ring-offset-2 ring-ink/30' : 'ring-1 ring-black/10'"
                :style="{ backgroundColor: c }"
                :aria-label="`画笔颜色 ${c}`"
                @click="brushColor = c"
              />
            </div>
            <div class="flex items-center gap-1.5">
              <button
                v-for="s in SIZES"
                :key="s.value"
                class="rounded-lg px-2.5 py-1.5 text-xs font-bold transition"
                :class="brushSize === s.value ? 'bg-ink text-white' : 'bg-black/5 text-ink/60'"
                @click="brushSize = s.value"
              >
                {{ s.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="flex gap-2">
          <button class="btn-ghost px-4 py-3 text-sm" @click="undo">↩ 撤销</button>
          <button class="btn-ghost px-4 py-3 text-sm" @click="clearCanvas">清空</button>
          <button class="btn-teal flex-1 py-3" @click="endRound(true)">猜对了 +1</button>
        </div>
        <button class="btn-ghost w-full py-2.5 text-sm" @click="endRound(false)">猜不出来，跳过</button>
      </section>

      <!-- ========== 本轮结果 ========== -->
      <section v-else-if="phase === 'roundResult' && drawer" class="animate-pop space-y-4">
        <div class="panel text-center">
          <div class="text-5xl">{{ lastGuessed ? '🎉' : '😅' }}</div>
          <h2 class="mt-3 text-2xl font-black">
            {{ lastGuessed ? '被猜出来了！' : '这题没猜出来' }}
          </h2>
          <p class="mt-2 text-sm text-ink/55">
            {{ drawer.emoji }} {{ drawer.name }} 画的题目是
            <span class="rounded-lg bg-[#E6F7F3] px-2 py-0.5 text-base font-black text-[#0F7A6B]">{{ word }}</span>
          </p>
        </div>

        <div class="panel">
          <p class="mb-3 text-sm font-bold">当前得分</p>
          <div class="space-y-2">
            <div
              v-for="p in ranking"
              :key="p.id"
              class="flex items-center gap-3 rounded-2xl bg-white/70 px-3 py-2.5"
            >
              <span class="text-xl">{{ p.emoji }}</span>
              <span class="flex-1 text-sm font-bold">{{ p.name }}</span>
              <span class="text-sm font-black tabular-nums text-teal-600">{{ p.score }} 分</span>
            </div>
          </div>
        </div>

        <button class="btn-primary w-full py-4 text-lg" @click="nextRound">
          {{ isLastRound ? '全部完成，看最终结果' : '下一位画手' }}
        </button>
      </section>

      <!-- ========== 全场结束 ========== -->
      <section v-else class="animate-pop space-y-4">
        <div class="panel text-center">
          <div class="text-6xl animate-float">🏆</div>
          <h2 class="mt-3 text-2xl font-black">
            {{ ranking[0]?.emoji }} {{ ranking[0]?.name }} 最会画
          </h2>
          <p class="mt-1 text-sm text-ink/50">猜对 {{ ranking[0]?.score }} 次</p>
        </div>

        <div class="panel space-y-2">
          <div
            v-for="(p, i) in ranking"
            :key="p.id"
            class="flex items-center gap-3 rounded-2xl px-3 py-3"
            :class="i === 0 ? 'bg-brand-50' : 'bg-white/70'"
          >
            <span class="w-6 text-center text-sm font-black text-ink/40">{{ i + 1 }}</span>
            <span class="text-2xl">{{ p.emoji }}</span>
            <span class="flex-1 text-sm font-black">{{ p.name }}</span>
            <span class="text-sm font-black tabular-nums text-teal-600">{{ p.score }} 分</span>
          </div>
        </div>

        <div class="flex gap-3">
          <button class="btn-ghost flex-1 py-3" @click="backToSetup">修改设置</button>
          <button class="btn-primary flex-1 py-3" @click="startGame">再来一局</button>
        </div>
      </section>
    </div>
  </div>
</template>
