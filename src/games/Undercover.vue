<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'
import { categories, pickWordPair, totalWordPairs } from '../data/words'

interface Player {
  id: number
  name: string
  emoji: string
  word: string
  isUndercover: boolean
  alive: boolean
}

type Phase = 'setup' | 'reveal' | 'discuss' | 'vote' | 'roundResult' | 'gameOver'

const AVATARS = ['🐻', '🐼', '🦊', '🐯', '🐸', '🐵', '🐧', '🐨', '🦁', '🐷', '🐮', '🐔']

const phase = ref<Phase>('setup')
const playerCount = ref(6)
const undercoverCount = ref(1)
const category = ref('全部')
const players = ref<Player[]>([])
const revealIndex = ref(0)
const isFlipped = ref(false)
const eliminated = ref<Player | null>(null)
const winner = ref<'civilian' | 'undercover' | null>(null)
const round = ref(1)
const timerLeft = ref(90)
const timerRunning = ref(false)
let timerId: ReturnType<typeof setInterval> | null = null

const maxUndercover = computed(() => Math.max(1, Math.floor((playerCount.value - 1) / 2)))
const currentPlayer = computed<Player | null>(() => players.value[revealIndex.value] ?? null)
const alivePlayers = computed(() => players.value.filter((p) => p.alive))
const timeText = computed(() => {
  const m = Math.floor(timerLeft.value / 60)
  const s = timerLeft.value % 60
  return `${m}:${s.toString().padStart(2, '0')}`
})

watch(playerCount, (n) => {
  if (undercoverCount.value > maxUndercover.value) undercoverCount.value = maxUndercover.value
  if (n < 3) playerCount.value = 3
})

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId)
    timerId = null
  }
  timerRunning.value = false
}

function startTimer() {
  if (timerId || timerLeft.value === 0) return
  timerRunning.value = true
  timerId = setInterval(() => {
    if (timerLeft.value > 0) {
      timerLeft.value--
    }
    if (timerLeft.value === 0) {
      stopTimer()
      playSound('wrong')
      vibrate(20)
    }
  }, 1000)
}

function startGame() {
  stopTimer()
  const n = playerCount.value
  const u = Math.min(undercoverCount.value, maxUndercover.value)
  const pair = pickWordPair(category.value)

  const roles = shuffle(Array.from({ length: n }, (_, i) => i < u))

  players.value = roles.map((isUndercover, i) => ({
    id: i,
    name: `玩家 ${i + 1}`,
    emoji: AVATARS[i % AVATARS.length],
    word: isUndercover ? pair.b : pair.a,
    isUndercover,
    alive: true
  }))

  revealIndex.value = 0
  isFlipped.value = false
  eliminated.value = null
  winner.value = null
  round.value = 1
  timerLeft.value = 90
  phase.value = 'reveal'
  playSound('tap')
}

function revealCard() {
  if (isFlipped.value) return
  isFlipped.value = true
  playSound('tap')
  vibrate(8)
}

function nextPlayer() {
  if (revealIndex.value < players.value.length - 1) {
    revealIndex.value++
    isFlipped.value = false
    playSound('tap')
  } else {
    phase.value = 'discuss'
    playSound('tap')
  }
}

function goVote() {
  stopTimer()
  phase.value = 'vote'
  playSound('tap')
}

function eliminate(id: number) {
  const p = players.value.find((item) => item.id === id)
  if (!p || !p.alive) return

  p.alive = false
  eliminated.value = p

  const alive = players.value.filter((item) => item.alive)
  const undercoverAlive = alive.filter((item) => item.isUndercover).length
  const civilianAlive = alive.length - undercoverAlive

  if (undercoverAlive === 0) {
    winner.value = 'civilian'
  } else if (undercoverAlive >= civilianAlive) {
    winner.value = 'undercover'
  } else {
    winner.value = null
  }

  if (winner.value) {
    playSound('win')
    vibrate([18, 50, 18, 50, 40])
  } else {
    playSound(p.isUndercover ? 'match' : 'wrong')
    vibrate(20)
  }

  phase.value = 'roundResult'
}

function nextRound() {
  round.value++
  eliminated.value = null
  timerLeft.value = 90
  stopTimer()
  phase.value = 'vote'
  playSound('tap')
}

function backToSetup() {
  stopTimer()
  phase.value = 'setup'
  winner.value = null
  eliminated.value = null
  players.value = []
}

onUnmounted(stopTimer)
</script>

<template>
  <div>
    <BackBar title="谁是卧底" icon="🕵️" />

    <div class="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <!-- ========== 设置 ========== -->
      <section v-if="phase === 'setup'" class="animate-pop space-y-4">
        <div class="panel space-y-6">
          <div>
            <h2 class="text-xl font-black">开局设置</h2>
            <p class="mt-1 text-sm text-ink/55">
              全员拿到同一个词，只有卧底拿到相近的另一个词。轮流描述，把卧底票出去。
            </p>
          </div>

          <!-- 人数 -->
          <div class="flex items-center justify-between gap-4">
            <div>
              <div class="text-sm font-bold">玩家人数</div>
              <div class="text-xs text-ink/45">3 - 12 人</div>
            </div>
            <div class="flex items-center gap-3">
              <button
                class="h-10 w-10 rounded-xl bg-brand-50 text-xl font-black text-brand-700 disabled:opacity-30"
                :disabled="playerCount <= 3"
                @click="playerCount--"
              >
                −
              </button>
              <span class="w-8 text-center text-2xl font-black tabular-nums">{{ playerCount }}</span>
              <button
                class="h-10 w-10 rounded-xl bg-brand-50 text-xl font-black text-brand-700 disabled:opacity-30"
                :disabled="playerCount >= 12"
                @click="playerCount++"
              >
                +
              </button>
            </div>
          </div>

          <!-- 卧底数 -->
          <div class="flex items-center justify-between gap-4 border-t border-black/5 pt-5">
            <div>
              <div class="text-sm font-bold">卧底人数</div>
              <div class="text-xs text-ink/45">平民 {{ playerCount - undercoverCount }} 人</div>
            </div>
            <div class="flex items-center gap-3">
              <button
                class="h-10 w-10 rounded-xl bg-brand-50 text-xl font-black text-brand-700 disabled:opacity-30"
                :disabled="undercoverCount <= 1"
                @click="undercoverCount--"
              >
                −
              </button>
              <span class="w-8 text-center text-2xl font-black tabular-nums">{{ undercoverCount }}</span>
              <button
                class="h-10 w-10 rounded-xl bg-brand-50 text-xl font-black text-brand-700 disabled:opacity-30"
                :disabled="undercoverCount >= maxUndercover"
                @click="undercoverCount++"
              >
                +
              </button>
            </div>
          </div>

          <!-- 词库 -->
          <div class="border-t border-black/5 pt-5">
            <div class="mb-3 text-sm font-bold">词库主题</div>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="c in categories"
                :key="c"
                class="rounded-full px-4 py-2 text-sm font-bold transition"
                :class="
                  category === c
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-white text-ink/60 ring-1 ring-black/5'
                "
                @click="category = c"
              >
                {{ c }}
              </button>
            </div>
            <p class="mt-3 text-xs text-ink/40">共 {{ totalWordPairs }} 组词语，每局随机抽取</p>
          </div>
        </div>

        <button class="btn-primary w-full py-4 text-lg" @click="startGame">开始发词</button>

        <div class="panel bg-white/60 text-sm leading-relaxed text-ink/60">
          <p class="mb-2 font-bold text-ink">玩法流程</p>
          <ol class="list-decimal space-y-1 pl-5">
            <li>手机依次传给每位玩家，各自查看自己的词</li>
            <li>每人用一句话描述自己的词，不能直接说出来</li>
            <li>讨论后投票淘汰最可疑的人</li>
            <li>卧底全部出局 → 平民赢；卧底存活到最后 → 卧底赢</li>
          </ol>
        </div>
      </section>

      <!-- ========== 传阅看词 ========== -->
      <section v-else-if="phase === 'reveal' && currentPlayer" class="animate-pop">
        <div class="mb-4 text-center">
          <p class="text-sm font-semibold text-ink/50">请把手机交给</p>
          <p class="mt-1 text-2xl font-black">
            {{ currentPlayer.emoji }} {{ currentPlayer.name }}
          </p>
          <p class="mt-1 text-xs text-ink/40">
            ({{ revealIndex + 1 }} / {{ players.length }})
          </p>
        </div>

        <div
          class="relative mx-auto flex h-64 w-full max-w-sm cursor-pointer select-none items-center justify-center rounded-[28px] shadow-soft transition-transform active:scale-[0.99]"
          :class="isFlipped ? 'bg-white ring-1 ring-black/5' : 'bg-gradient-to-br from-brand-500 to-brand-700'"
          @click="revealCard"
        >
          <div v-if="!isFlipped" class="text-center text-white">
            <div class="mb-3 text-5xl animate-float">🎴</div>
            <p class="text-lg font-black">点击查看我的词</p>
            <p class="mt-1 text-sm text-white/70">看完记得保密哦</p>
          </div>
          <div v-else class="animate-pop px-6 text-center">
            <p class="text-sm font-semibold text-ink/50">你的词是</p>
            <p class="my-3 break-all text-4xl font-black tracking-wide text-brand-600">
              {{ currentPlayer.word }}
            </p>
            <p class="text-xs text-ink/40">记住它，然后点下面按钮</p>
          </div>
        </div>

        <div class="mt-6 flex gap-3">
          <button class="btn-ghost flex-1" @click="revealCard">再看一眼</button>
          <button class="btn-primary flex-[2]" :disabled="!isFlipped" @click="nextPlayer">
            {{ revealIndex === players.length - 1 ? '全员看完，开始描述' : '我记住了，下一位' }}
          </button>
        </div>
      </section>

      <!-- ========== 描述讨论 ========== -->
      <section v-else-if="phase === 'discuss'" class="animate-pop space-y-4">
        <div class="panel text-center">
          <p class="text-sm font-semibold text-ink/50">第 {{ round }} 轮 · 描述阶段</p>
          <p class="mt-3 text-5xl font-black tabular-nums text-brand-600">{{ timeText }}</p>
          <p class="mt-2 text-xs text-ink/45">每人用一句话描述，不能直接说出词语</p>
          <div class="mt-4 flex justify-center gap-2">
            <button v-if="!timerRunning" class="btn-ghost px-4 py-2 text-sm" @click="startTimer">
              ▶ 开始计时
            </button>
            <button v-else class="btn-ghost px-4 py-2 text-sm" @click="stopTimer">⏸ 暂停</button>
            <button class="btn-ghost px-4 py-2 text-sm" @click="timerLeft = 90">重置</button>
          </div>
        </div>

        <div class="panel">
          <p class="mb-3 text-sm font-bold">在场玩家</p>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="p in alivePlayers"
              :key="p.id"
              class="flex items-center gap-1 rounded-full bg-white px-3 py-2 text-sm font-bold ring-1 ring-black/5"
            >
              <span>{{ p.emoji }}</span>{{ p.name }}
            </span>
          </div>
        </div>

        <button class="btn-primary w-full py-4 text-lg" @click="goVote">开始投票</button>
      </section>

      <!-- ========== 投票 ========== -->
      <section v-else-if="phase === 'vote'" class="animate-pop space-y-4">
        <div class="text-center">
          <p class="text-sm font-semibold text-ink/50">第 {{ round }} 轮 · 投票</p>
          <h2 class="mt-1 text-2xl font-black">投出最可疑的人</h2>
          <p class="mt-1 text-xs text-ink/45">全家讨论后，点击票数最多的玩家</p>
        </div>

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <button
            v-for="p in alivePlayers"
            :key="p.id"
            class="panel flex flex-col items-center gap-2 py-5 transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0"
            @click="eliminate(p.id)"
          >
            <span class="text-4xl">{{ p.emoji }}</span>
            <span class="text-sm font-black">{{ p.name }}</span>
          </button>
        </div>

        <button class="btn-ghost w-full py-3 text-sm" @click="phase = 'discuss'">← 返回继续讨论</button>
      </section>

      <!-- ========== 单轮结果 ========== -->
      <section v-else-if="phase === 'roundResult' && eliminated" class="animate-pop space-y-4">
        <div class="panel text-center">
          <p class="text-sm font-semibold text-ink/50">投票结果</p>
          <div class="my-3 text-5xl">{{ eliminated.emoji }}</div>
          <h2 class="text-2xl font-black">{{ eliminated.name }} 被淘汰</h2>

          <div
            class="mt-4 rounded-2xl px-4 py-4 text-left"
            :class="eliminated.isUndercover ? 'bg-[#FFE6E6]' : 'bg-[#E6F6EC]'"
          >
            <p class="text-sm font-bold" :class="eliminated.isUndercover ? 'text-[#C23B3B]' : 'text-[#2C7A45]'">
              {{ eliminated.isUndercover ? '🕵️ 他是卧底！' : '🙋 他是平民' }}
            </p>
            <p class="mt-2 text-sm text-ink/70">
              他的词是：<span class="font-black text-ink">{{ eliminated.word }}</span>
            </p>
          </div>

          <div v-if="winner" class="mt-4 rounded-2xl bg-brand-50 px-4 py-4">
            <p class="text-lg font-black text-brand-700">
              {{ winner === 'civilian' ? '🎉 平民阵营胜利！' : '🎉 卧底胜利！' }}
            </p>
          </div>
        </div>

        <button v-if="winner" class="btn-primary w-full py-4 text-lg" @click="phase = 'gameOver'">
          揭晓全场身份
        </button>
        <button v-else class="btn-primary w-full py-4 text-lg" @click="nextRound">
          继续第 {{ round + 1 }} 轮
        </button>
      </section>

      <!-- ========== 全场揭晓 ========== -->
      <section v-else-if="phase === 'gameOver'" class="animate-pop space-y-4">
        <div class="panel text-center">
          <div class="text-5xl">{{ winner === 'civilian' ? '🎉' : '🕵️' }}</div>
          <h2 class="mt-3 text-2xl font-black">
            {{ winner === 'civilian' ? '平民阵营胜利！' : '卧底胜利！' }}
          </h2>
          <p class="mt-1 text-sm text-ink/50">本局共进行 {{ round }} 轮投票</p>
        </div>

        <div class="panel space-y-2">
          <div
            v-for="p in players"
            :key="p.id"
            class="flex items-center gap-3 rounded-2xl px-3 py-3"
            :class="p.isUndercover ? 'bg-[#FFE6E6]/70' : 'bg-white/70'"
          >
            <span class="text-2xl">{{ p.emoji }}</span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-black">
                {{ p.name }}
                <span
                  class="ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                  :class="p.isUndercover ? 'bg-[#F5C2C2] text-[#B23838]' : 'bg-[#CDEBD8] text-[#2C7A45]'"
                >
                  {{ p.isUndercover ? '卧底' : '平民' }}
                </span>
              </p>
              <p class="text-xs text-ink/45">词：{{ p.word }}</p>
            </div>
            <span v-if="!p.alive" class="text-xs font-bold text-ink/35">已淘汰</span>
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
