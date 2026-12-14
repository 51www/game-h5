<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'
import { idioms } from '../data/idioms'

const ROUND_MS = 60_000
const BEST_KEY = 'family-game-hub:idiom-chain-best'
const HINT_COST = 5
const RIGHT_MS = 2_000
const WRONG_MS = 3_000

/* ---------- 词库索引 ---------- */
const byFirst = new Map<string, string[]>()
for (const w of idioms) {
  const list = byFirst.get(w[0])
  if (list) list.push(w)
  else byFirst.set(w[0], [w])
}

const followers = (w: string) => (byFirst.get(w[3]) ?? []).filter((x) => x !== w)

/**
 * 每个成语的「还能接几步」深度（最多算 12 步）。
 * 答案要求深度 ≥ 4，保证接完之后这条链还能再走几步，不会两三句就断。
 */
const MIN_ANSWER_DEPTH = 4
const depthCache = new Map<string, number>()
function depthOf(w: string, seen = new Set<string>()): number {
  const cached = depthCache.get(w)
  if (cached !== undefined) return cached
  if (seen.has(w)) return 0
  seen.add(w)
  let best = 0
  for (const x of followers(w)) best = Math.max(best, depthOf(x, seen) + 1)
  seen.delete(w)
  const val = Math.min(best, 12)
  depthCache.set(w, val)
  return val
}

/** 可以作为答案的成语：接完还能继续出题 */
const answersOf = (w: string) => followers(w).filter((x) => depthOf(x) >= MIN_ANSWER_DEPTH)
/** 可以出题的成语 */
const questions = idioms.filter((w) => answersOf(w).length > 0)
/** 有两个以上候选答案的题目，优先使用，避免一眼看出答案 */
const richQuestions = questions.filter((w) => answersOf(w).length >= 2)

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function shuffle<T>(arr: T[]): T[] {
  const out = arr.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/* ---------- 状态 ---------- */
const phase = ref<'ready' | 'playing' | 'over'>('ready')
const score = ref(0)
const best = ref(Number(localStorage.getItem(BEST_KEY) ?? 0))
const streak = ref(0)
const maxStreak = ref(0)
const solved = ref(0)
const timeLeft = ref(ROUND_MS)
const chain = ref<string[]>([])
const current = ref('')
const options = ref<string[]>([])
const answer = ref('')
const hintUsed = ref(false)
const hiddenPick = ref('')
const wrongPick = ref('')
const flashText = ref('')
const flashTone = ref<'up' | 'down'>('up')

let timer: ReturnType<typeof setInterval> | null = null
let flashTimer: ReturnType<typeof setTimeout> | null = null

const seconds = computed(() => Math.max(0, Math.ceil(timeLeft.value / 1000)))
const barPct = computed(() => Math.max(0, Math.min(100, (timeLeft.value / ROUND_MS) * 100)))
const recentChain = computed(() => chain.value.slice().reverse().slice(0, 8))

/* ---------- 出题 ---------- */
function askOptions(base: string): boolean {
  /** 只回避最近 4 句，避免立刻重复，同时不至于把接龙接死 */
  const recent = new Set(chain.value.slice(-4))
  const key = base[3]
  const all = answersOf(base)
  let valid = all.filter((x) => !recent.has(x))
  if (!valid.length) valid = all
  if (!valid.length) return false

  answer.value = pick(valid)

  const decoys: string[] = []
  const bag = idioms.filter((w) => w[0] !== key && w !== answer.value && !recent.has(w))
  const pool = bag.length >= 3 ? bag : idioms.filter((w) => w[0] !== key && w !== answer.value)
  while (decoys.length < 3 && pool.length) {
    decoys.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
  }

  options.value = shuffle([answer.value, ...decoys])
  hintUsed.value = false
  hiddenPick.value = ''
  wrongPick.value = ''
  return true
}

function nextQuestion(prev: string) {
  let base = prev
  if (!answersOf(prev).length) {
    const pool = richQuestions.filter((w) => !chain.value.includes(w))
    base = pick(pool.length ? pool : richQuestions)
    chain.value = [base]
    flash('这条链接完了，换一条', 'down')
  }
  current.value = base
  if (!askOptions(base)) endGame()
}

function flash(text: string, tone: 'up' | 'down') {
  flashText.value = text
  flashTone.value = tone
  if (flashTimer) clearTimeout(flashTimer)
  flashTimer = setTimeout(() => (flashText.value = ''), 700)
}

/* ---------- 计时 ---------- */
function startTimer() {
  stopTimer()
  timer = setInterval(() => {
    if (phase.value !== 'playing') return
    const before = Math.ceil(timeLeft.value / 1000)
    timeLeft.value -= 100
    const after = Math.ceil(timeLeft.value / 1000)
    if (after !== before && after > 0 && after <= 5) playSound('tick')
    if (timeLeft.value <= 0) {
      timeLeft.value = 0
      endGame()
    }
  }, 100)
}

function stopTimer() {
  if (timer) clearInterval(timer)
  timer = null
}

/* ---------- 开局 / 结束 ---------- */
function startGame() {
  score.value = 0
  streak.value = 0
  maxStreak.value = 0
  solved.value = 0
  timeLeft.value = ROUND_MS
  flashText.value = ''
  hintUsed.value = false
  hiddenPick.value = ''
  wrongPick.value = ''

  const first = pick(richQuestions.length ? richQuestions : questions)
  chain.value = [first]
  current.value = first
  phase.value = 'playing'
  if (!askOptions(first)) {
    endGame()
    return
  }
  startTimer()
  playSound('tap')
}

function endGame() {
  stopTimer()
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

/* ---------- 交互 ---------- */
function choose(word: string) {
  if (phase.value !== 'playing') return
  if (word === hiddenPick.value) return

  if (word === answer.value) {
    const gain = 10 + Math.min(streak.value, 10) * 2
    score.value += gain
    streak.value++
    maxStreak.value = Math.max(maxStreak.value, streak.value)
    solved.value++
    timeLeft.value = Math.min(ROUND_MS, timeLeft.value + RIGHT_MS)
    chain.value = [...chain.value, word]
    playSound(streak.value >= 3 ? 'match' : 'score')
    vibrate(streak.value >= 3 ? [8, 16, 8] : 10)
    flash('+' + gain + ' · +2s', 'up')
    nextQuestion(word)
    return
  }

  streak.value = 0
  wrongPick.value = word
  timeLeft.value = Math.max(0, timeLeft.value - WRONG_MS)
  playSound('wrong')
  vibrate(25)
  flash('-3s', 'down')
  setTimeout(() => {
    if (wrongPick.value === word) wrongPick.value = ''
  }, 420)
  if (timeLeft.value <= 0) endGame()
}

function useHint() {
  if (phase.value !== 'playing' || hintUsed.value) return
  const wrongs = options.value.filter((o) => o !== answer.value)
  if (!wrongs.length) return
  hiddenPick.value = pick(wrongs)
  hintUsed.value = true
  score.value = Math.max(0, score.value - HINT_COST)
  playSound('tick')
  vibrate(8)
  flash('提示 -5 分', 'down')
}

onUnmounted(() => {
  stopTimer()
  if (flashTimer) clearTimeout(flashTimer)
})
</script>

<template>
  <div>
    <BackBar title="成语接龙" icon="📜">
      <template #right>
        <span class="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink/60 ring-1 ring-black/5">
          最高 {{ best }}
        </span>
      </template>
    </BackBar>

    <div class="mx-auto w-full max-w-md px-4 py-5 sm:px-6">
      <!-- 分数 / 连击 / 时间 -->
      <div class="mb-3 grid grid-cols-3 gap-2">
        <div class="panel !p-2.5 text-center">
          <div class="text-[11px] font-semibold text-ink/45">分数</div>
          <div class="text-xl font-black tabular-nums text-brand-600">{{ score }}</div>
        </div>
        <div class="panel !p-2.5 text-center">
          <div class="text-[11px] font-semibold text-ink/45">连击</div>
          <div class="text-xl font-black tabular-nums text-teal-600">{{ streak }}</div>
        </div>
        <div class="panel !p-2.5 text-center">
          <div class="text-[11px] font-semibold text-ink/45">剩余时间</div>
          <div
            class="text-xl font-black tabular-nums"
            :class="seconds <= 10 ? 'text-red-500' : 'text-ink'"
          >
            {{ seconds }}s
          </div>
        </div>
      </div>

      <!-- 进度条 -->
      <div class="mb-4 h-2 overflow-hidden rounded-full bg-white/70 ring-1 ring-black/5">
        <div
          class="h-full rounded-full transition-[width] duration-100 ease-linear"
          :class="seconds <= 10 ? 'bg-red-400' : 'bg-teal-500'"
          :style="{ width: barPct + '%' }"
        />
      </div>

      <!-- 当前成语 -->
      <div class="panel relative overflow-hidden text-center">
        <div class="text-[11px] font-semibold text-ink/40">用尾字接一个成语</div>
        <div class="mt-2 flex items-center justify-center text-[34px] font-black leading-none tracking-[0.08em]">
          <span>{{ current.slice(0, 3) }}</span>
          <span class="text-brand-600">{{ current.slice(3) }}</span>
        </div>

        <transition name="fade">
          <div
            v-if="flashText"
            class="pointer-events-none absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-black"
            :class="flashTone === 'up' ? 'bg-[#E4F7F3] text-teal-600' : 'bg-[#FDE8E8] text-red-500'"
          >
            {{ flashText }}
          </div>
        </transition>
      </div>

      <!-- 选项 -->
      <div class="mt-4 grid grid-cols-2 gap-2.5">
        <button
          v-for="(word, i) in options"
          :key="word + i"
          class="relative flex items-center justify-center rounded-2xl bg-white/85 px-2 py-3.5 text-base font-bold shadow-soft ring-1 ring-black/5
            transition-all duration-150 active:scale-[0.97]"
          :class="[
            word === hiddenPick ? 'pointer-events-none opacity-30 line-through' : '',
            word === wrongPick ? 'bg-red-50 text-red-500 ring-red-300' : 'text-ink'
          ]"
          :disabled="phase !== 'playing'"
          @click="choose(word)"
        >
          {{ word }}
        </button>
      </div>

      <div class="mt-3 flex items-center gap-2">
        <button
          class="btn-ghost flex-1 !py-2.5 text-xs"
          :disabled="phase !== 'playing' || hintUsed"
          @click="useHint"
        >
          💡 提示（-{{ HINT_COST }} 分）
        </button>
        <button class="btn-ghost !px-4 !py-2.5 text-xs" :disabled="phase !== 'playing'" @click="endGame">
          结束
        </button>
      </div>

      <!-- 接龙记录 -->
      <div class="mt-4">
        <div class="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-ink/40">
          <span>本轮接龙 {{ solved }} 句 · 最长连击 {{ maxStreak }}</span>
          <span v-if="chain.length">共 {{ chain.length }} 句</span>
        </div>
        <div class="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <span
            v-for="(word, i) in recentChain"
            :key="word + i"
            class="shrink-0 rounded-full bg-white/80 px-2.5 py-1 text-xs font-bold text-ink/70 ring-1 ring-black/5"
            :class="i === 0 ? '!bg-brand-50 !text-brand-700' : ''"
          >
            {{ word }}
          </span>
        </div>
      </div>

      <!-- 开始 / 结束遮罩 -->
      <div
        v-if="phase !== 'playing'"
        class="fixed inset-0 z-10 flex items-center justify-center bg-ink/30 px-6 backdrop-blur-sm"
      >
        <div class="panel w-full max-w-sm animate-pop text-center">
          <template v-if="phase === 'ready'">
            <div class="text-5xl">📜</div>
            <h2 class="mt-3 text-xl font-black">成语接龙</h2>
            <p class="mt-2 text-sm leading-relaxed text-ink/60">
              60 秒内尽可能多地接成语<br />
              选出以<b>高亮尾字</b>开头的那个成语<br />
              接对 +2 秒，接错 -3 秒
            </p>
            <button class="btn-primary mt-5 w-full" @click="startGame">开始挑战</button>
          </template>
          <template v-else>
            <div class="text-5xl">{{ score > 0 && score >= best ? '🏆' : '⏰' }}</div>
            <p class="mt-3 text-2xl font-black">{{ score }} 分</p>
            <p class="mt-1 text-sm text-ink/55">
              接对 {{ solved }} 句 · 最长连击 {{ maxStreak }} · 最高 {{ best }}
            </p>
            <button class="btn-primary mt-5 w-full" @click="startGame">再来一局</button>
            <button class="btn-ghost mt-2 w-full" @click="phase = 'ready'">看看规则</button>
          </template>
        </div>
      </div>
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
