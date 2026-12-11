<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

type Phase = 'idle' | 'playing' | 'over'

const GAME_SECONDS = 30
const BEST_KEY = 'family-game-hub:whack-a-mole-best'

const phase = ref<Phase>('idle')
const score = ref(0)
const hits = ref(0)
const timeLeft = ref(GAME_SECONDS)
const moleIndex = ref<number | null>(null)
const isGold = ref(false)
const popup = ref<{ index: number; text: string } | null>(null)
const best = ref<number>(Number(localStorage.getItem(BEST_KEY) ?? 0))
const isNewBest = ref(false)

let spawnTimer: ReturnType<typeof setTimeout> | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null
let popupTimer: ReturnType<typeof setTimeout> | null = null
let countdownTimer: ReturnType<typeof setInterval> | null = null

const holes = Array.from({ length: 9 }, (_, i) => i)
const timePercent = computed(() => (timeLeft.value / GAME_SECONDS) * 100)

function clearTimers() {
  if (spawnTimer) clearTimeout(spawnTimer)
  if (hideTimer) clearTimeout(hideTimer)
  if (popupTimer) clearTimeout(popupTimer)
  if (countdownTimer) clearInterval(countdownTimer)
  spawnTimer = null
  hideTimer = null
  popupTimer = null
  countdownTimer = null
}

function startGame() {
  clearTimers()
  phase.value = 'playing'
  score.value = 0
  hits.value = 0
  timeLeft.value = GAME_SECONDS
  moleIndex.value = null
  popup.value = null
  isNewBest.value = false

  playSound('tap')
  countdownTimer = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 0) endGame()
  }, 1000)

  scheduleNext(300)
}

function scheduleNext(delay?: number) {
  if (phase.value !== 'playing') return
  const wait = delay ?? 380 + Math.random() * 480
  spawnTimer = setTimeout(showMole, wait)
}

function showMole() {
  if (phase.value !== 'playing') return
  moleIndex.value = Math.floor(Math.random() * 9)
  isGold.value = Math.random() < 0.15
  const stay = isGold.value ? 650 : 700 + Math.random() * 400
  hideTimer = setTimeout(() => {
    moleIndex.value = null
    scheduleNext()
  }, stay)
}

function whack(index: number) {
  if (phase.value !== 'playing' || moleIndex.value !== index) return

  if (hideTimer) clearTimeout(hideTimer)
  const gain = isGold.value ? 3 : 1
  score.value += gain
  hits.value++

  popup.value = { index, text: `+${gain}` }
  playSound(isGold.value ? 'match' : 'score')
  vibrate(isGold.value ? [12, 24, 12] : 12)
  if (popupTimer) clearTimeout(popupTimer)
  popupTimer = setTimeout(() => (popup.value = null), 420)

  moleIndex.value = null
  scheduleNext(180)
}

function endGame() {
  clearTimers()
  phase.value = 'over'
  moleIndex.value = null
  popup.value = null
  const beatBest = score.value > best.value && score.value > 0
  if (beatBest) {
    best.value = score.value
    localStorage.setItem(BEST_KEY, String(best.value))
  }
  isNewBest.value = beatBest
  playSound(beatBest ? 'win' : 'lose')
  vibrate(beatBest ? [18, 50, 18, 50, 40] : 30)
}

onUnmounted(clearTimers)
</script>

<template>
  <div>
    <BackBar title="打地鼠" icon="🔨">
      <template #right>
        <span class="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink/60 ring-1 ring-black/5">
          最高 {{ best }}
        </span>
      </template>
    </BackBar>

    <div class="mx-auto w-full max-w-md px-4 py-5 sm:px-6">
      <!-- 计分板 -->
      <div class="mb-4 flex items-center gap-3">
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">得分</div>
          <div class="text-2xl font-black tabular-nums text-brand-600">{{ score }}</div>
        </div>
        <div class="panel flex-1 !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">时间</div>
          <div
            class="text-2xl font-black tabular-nums"
            :class="timeLeft <= 10 && phase === 'playing' ? 'text-red-500' : 'text-ink'"
          >
            {{ timeLeft }}s
          </div>
        </div>
      </div>

      <!-- 时间条 -->
      <div class="mb-4 h-2 overflow-hidden rounded-full bg-black/5">
        <div
          class="h-full rounded-full bg-gradient-to-r from-brand-500 to-[#FFC564] transition-[width] duration-1000 ease-linear"
          :style="{ width: timePercent + '%' }"
        />
      </div>

      <!-- 地洞 -->
      <div class="relative rounded-[28px] bg-gradient-to-b from-[#C9EBC8] to-[#A8DDA6] p-3 shadow-soft">
        <div class="grid grid-cols-3 gap-3">
          <button
            v-for="i in holes"
            :key="i"
            class="relative aspect-square select-none overflow-hidden rounded-2xl bg-[#8B6B4A]/85 shadow-inner transition active:scale-95"
            :aria-label="`第 ${i + 1} 个地洞`"
            @click="whack(i)"
          >
            <div
              class="absolute inset-x-3 bottom-2 h-3 rounded-full bg-black/25 blur-[2px]"
              aria-hidden="true"
            />
            <transition name="mole">
              <div
                v-if="moleIndex === i"
                class="absolute inset-0 flex items-center justify-center text-5xl"
              >
                {{ isGold ? '🌟' : '🐹' }}
              </div>
            </transition>
            <span
              v-if="popup && popup.index === i"
              class="pointer-events-none absolute inset-0 flex items-center justify-center text-xl font-black text-white drop-shadow"
            >
              {{ popup.text }}
            </span>
          </button>
        </div>

        <!-- 开始 / 结束遮罩 -->
        <div
          v-if="phase !== 'playing'"
          class="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[28px] bg-white/85 backdrop-blur-sm"
        >
          <template v-if="phase === 'idle'">
            <div class="text-5xl">🐹</div>
            <p class="text-center text-sm font-semibold text-ink/60">
              30 秒内敲到更多地鼠<br />金色地鼠一颗顶 3 个
            </p>
            <button class="btn-primary px-8 py-3" @click="startGame">开始游戏</button>
          </template>
          <template v-else>
            <div class="text-5xl">{{ isNewBest ? '🏆' : '⏱️' }}</div>
            <p class="text-lg font-black">本局得分 {{ score }}</p>
            <p class="text-sm text-ink/55">
              <span v-if="isNewBest" class="font-bold text-brand-600">新纪录！</span>
              <span v-else>敲中 {{ hits }} 只</span> · 最高分 {{ best }}
            </p>
            <div class="flex gap-2">
              <button class="btn-primary px-6 py-3" @click="startGame">再来一局</button>
            </div>
          </template>
        </div>
      </div>

      <p class="mt-4 text-center text-xs text-ink/40">
        点击冒头的地鼠即可得分
      </p>
    </div>
  </div>
</template>

<style scoped>
.mole-enter-active {
  transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.mole-leave-active {
  transition: transform 0.15s ease-in;
}
.mole-enter-from,
.mole-leave-to {
  transform: translateY(100%);
}
</style>
