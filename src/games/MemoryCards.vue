<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

interface Card {
  id: number
  emoji: string
  flipped: boolean
  matched: boolean
}

const EMOJIS = ['🐶', '🐱', '🐭', '🐹', '🦊', '🐼', '🐸', '🐧']
const BEST_KEY = 'family-game-hub:memory-best'

const cards = ref<Card[]>([])
const firstIndex = ref<number | null>(null)
const locked = ref(false)
const moves = ref(0)
const seconds = ref(0)
const started = ref(false)
const won = ref(false)
const best = ref<number>(Number(localStorage.getItem(BEST_KEY) ?? 0))

let timerId: ReturnType<typeof setInterval> | null = null
let flipTimer: ReturnType<typeof setTimeout> | null = null

const matchedCount = computed(() => cards.value.filter((c) => c.matched).length)
const timeText = computed(() => {
  const m = Math.floor(seconds.value / 60)
  const s = seconds.value % 60
  return `${m}:${s.toString().padStart(2, '0')}`
})

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function newGame() {
  resetTimers()
  const deck = shuffle([...EMOJIS, ...EMOJIS]).map((emoji, i) => ({
    id: i,
    emoji,
    flipped: false,
    matched: false
  }))
  cards.value = deck
  firstIndex.value = null
  locked.value = false
  moves.value = 0
  seconds.value = 0
  started.value = false
  won.value = false
}

function resetTimers() {
  if (timerId) clearInterval(timerId)
  if (flipTimer) clearTimeout(flipTimer)
  timerId = null
  flipTimer = null
}

function startClock() {
  if (timerId) return
  started.value = true
  timerId = setInterval(() => {
    seconds.value++
  }, 1000)
}

function flip(index: number) {
  const card = cards.value[index]
  if (!card || card.flipped || card.matched || locked.value) return

  if (!started.value) startClock()
  card.flipped = true
  playSound('tap')
  vibrate(8)

  if (firstIndex.value === null) {
    firstIndex.value = index
    return
  }

  const first = cards.value[firstIndex.value]
  locked.value = true
  moves.value++

  if (first.emoji === card.emoji) {
    flipTimer = setTimeout(() => {
      first.matched = true
      card.matched = true
      firstIndex.value = null
      locked.value = false
      playSound('match')
      vibrate([10, 25, 10])
      checkWin()
    }, 420)
  } else {
    flipTimer = setTimeout(() => {
      first.flipped = false
      card.flipped = false
      firstIndex.value = null
      locked.value = false
      playSound('wrong')
      vibrate(20)
    }, 720)
  }
}

function checkWin() {
  if (cards.value.every((c) => c.matched)) {
    won.value = true
    if (timerId) clearInterval(timerId)
    timerId = null
    if (best.value === 0 || moves.value < best.value) {
      best.value = moves.value
      localStorage.setItem(BEST_KEY, String(best.value))
    }
    playSound('win')
    vibrate([18, 50, 18, 50, 40])
  }
}

newGame()
onUnmounted(resetTimers)
</script>

<template>
  <div>
    <BackBar title="记忆翻牌" icon="🃏">
      <template #right>
        <span class="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink/60 ring-1 ring-black/5">
          最少 {{ best || '—' }} 步
        </span>
      </template>
    </BackBar>

    <div class="mx-auto w-full max-w-md px-4 py-5 sm:px-6">
      <div class="mb-4 grid grid-cols-3 gap-3">
        <div class="panel !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">步数</div>
          <div class="text-2xl font-black tabular-nums text-brand-600">{{ moves }}</div>
        </div>
        <div class="panel !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">配对</div>
          <div class="text-2xl font-black tabular-nums text-teal-600">{{ matchedCount / 2 }}/8</div>
        </div>
        <div class="panel !p-3 text-center">
          <div class="text-xs font-semibold text-ink/45">用时</div>
          <div class="text-2xl font-black tabular-nums">{{ timeText }}</div>
        </div>
      </div>

      <div class="relative rounded-[28px] bg-white/70 p-3 shadow-soft ring-1 ring-black/5">
        <div class="grid grid-cols-4 gap-2.5">
          <button
            v-for="(card, index) in cards"
            :key="card.id"
            class="aspect-square select-none rounded-2xl transition-all duration-200"
            :class="
              card.matched
                ? 'scale-95 bg-[#DFF4E6] ring-2 ring-[#8FD6A8]'
                : card.flipped
                  ? 'bg-white shadow-md ring-2 ring-brand-300'
                  : 'bg-gradient-to-br from-[#6FA8F5] to-[#4A7FE0] shadow-sm active:scale-95'
            "
            @click="flip(index)"
          >
            <span v-if="card.flipped || card.matched" class="text-3xl sm:text-4xl">
              {{ card.emoji }}
            </span>
            <span v-else class="text-2xl text-white/70">?</span>
          </button>
        </div>

        <transition name="fade">
          <div
            v-if="won"
            class="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[28px] bg-white/90 backdrop-blur-sm"
          >
            <div class="text-5xl">🎉</div>
            <p class="text-xl font-black">全部配对完成！</p>
            <p class="text-sm text-ink/55">共 {{ moves }} 步 · 用时 {{ timeText }}</p>
            <button class="btn-primary mt-2 px-6 py-3" @click="newGame">再来一局</button>
          </div>
        </transition>
      </div>

      <button class="btn-ghost mt-4 w-full py-3 text-sm" @click="newGame">重新洗牌</button>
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
