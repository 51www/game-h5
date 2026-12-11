<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import BackBar from '../components/BackBar.vue'
import { playSound, vibrate } from '../composables/useSound'

type Phase = 'setup' | 'play' | 'boom'

const AVATARS = ['🐻', '🐼', '🦊', '🐯', '🐸', '🐵', '🐧', '🐨', '🦁', '🐷']

const phase = ref<Phase>('setup')
const playerCount = ref(4)
const maxRange = ref(100)
const low = ref(1)
const high = ref(100)
const secret = ref(0)
const turn = ref(0)
const inputValue = ref('')
const history = ref<{ name: string; value: number }[]>([])
const error = ref('')
const inputEl = ref<HTMLInputElement | null>(null)

const players = computed(() =>
  Array.from({ length: playerCount.value }, (_, i) => ({
    id: i,
    name: `玩家 ${i + 1}`,
    emoji: AVATARS[i % AVATARS.length]
  }))
)

const currentPlayer = computed(() => players.value[turn.value] ?? players.value[0])

function startGame() {
  low.value = 1
  high.value = maxRange.value
  secret.value = Math.ceil(Math.random() * maxRange.value)
  turn.value = 0
  inputValue.value = ''
  history.value = []
  error.value = ''
  phase.value = 'play'
  nextTick(() => inputEl.value?.focus())
  playSound('tap')
}

async function submitGuess() {
  const value = Number(inputValue.value)
  if (!Number.isInteger(value)) {
    error.value = '请输入一个整数'
    return
  }
  if (value < low.value || value > high.value) {
    error.value = `请输入 ${low.value} - ${high.value} 之间的数字`
    return
  }

  error.value = ''
  history.value.unshift({ name: currentPlayer.value.name, value })

  if (value === secret.value) {
    phase.value = 'boom'
    playSound('boom')
    vibrate([60, 50, 120])
    return
  }

  playSound('tick')
  vibrate(8)

  if (value < secret.value) {
    low.value = value + 1
  } else {
    high.value = value - 1
  }

  turn.value = (turn.value + 1) % playerCount.value
  inputValue.value = ''
  await nextTick()
  inputEl.value?.focus()
}
</script>

<template>
  <div>
    <BackBar title="数字炸弹" icon="💣" />

    <div class="mx-auto w-full max-w-xl px-4 py-6 sm:px-6">
      <!-- 设置 -->
      <section v-if="phase === 'setup'" class="animate-pop space-y-4">
        <div class="panel space-y-6">
          <div>
            <h2 class="text-xl font-black">开局设置</h2>
            <p class="mt-1 text-sm text-ink/55">
              系统随机埋一个炸弹数字，大家轮流猜。谁正好猜中，谁就输啦。
            </p>
          </div>

          <div class="flex items-center justify-between gap-4">
            <div>
              <div class="text-sm font-bold">玩家人数</div>
              <div class="text-xs text-ink/45">2 - 10 人</div>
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
                :disabled="playerCount >= 10"
                @click="playerCount++"
              >
                +
              </button>
            </div>
          </div>

          <div class="border-t border-black/5 pt-5">
            <div class="mb-3 text-sm font-bold">数字范围</div>
            <div class="flex gap-2">
              <button
                v-for="r in [50, 100, 200]"
                :key="r"
                class="flex-1 rounded-xl py-3 text-sm font-bold transition"
                :class="
                  maxRange === r ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-ink/60 ring-1 ring-black/5'
                "
                @click="maxRange = r"
              >
                1 - {{ r }}
              </button>
            </div>
          </div>
        </div>

        <button class="btn-primary w-full py-4 text-lg" @click="startGame">埋下炸弹</button>
      </section>

      <!-- 游戏 -->
      <section v-else-if="phase === 'play'" class="animate-pop space-y-4">
        <div class="panel text-center">
          <p class="text-sm font-semibold text-ink/50">炸弹范围</p>
          <p class="mt-2 text-4xl font-black tabular-nums text-brand-600">
            {{ low }} <span class="text-ink/25">~</span> {{ high }}
          </p>
          <p class="mt-2 text-xs text-ink/45">
            已排除 {{ history.length }} 个安全数字
          </p>
        </div>

        <div class="panel">
          <div class="mb-4 flex items-center justify-center gap-2 rounded-2xl bg-brand-50 px-4 py-3">
            <span class="text-2xl">{{ currentPlayer.emoji }}</span>
            <span class="text-lg font-black text-brand-700">轮到 {{ currentPlayer.name }}</span>
          </div>

          <form class="flex gap-2" @submit.prevent="submitGuess">
            <input
              ref="inputEl"
              v-model="inputValue"
              type="number"
              inputmode="numeric"
              :min="low"
              :max="high"
              placeholder="猜一个数字"
              class="min-w-0 flex-1 rounded-2xl border-2 border-black/10 bg-white px-4 py-3 text-lg font-bold outline-none transition focus:border-brand-500"
            />
            <button type="submit" class="btn-primary px-6">猜</button>
          </form>

          <p v-if="error" class="mt-2 text-sm font-semibold text-red-500">{{ error }}</p>
        </div>

        <div v-if="history.length" class="panel">
          <p class="mb-3 text-sm font-bold">猜过的数字</p>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="(h, i) in history"
              :key="i"
              class="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink/60 ring-1 ring-black/5"
            >
              {{ h.name }} · {{ h.value }}
            </span>
          </div>
        </div>
      </section>

      <!-- 爆炸 -->
      <section v-else class="animate-pop space-y-4">
        <div class="panel text-center">
          <div class="text-6xl animate-float">💥</div>
          <h2 class="mt-3 text-3xl font-black text-[#C23B3B]">BOOM！</h2>
          <p class="mt-2 text-lg font-black">
            {{ currentPlayer.emoji }} {{ currentPlayer.name }} 踩到炸弹了
          </p>
          <p class="mt-3 text-sm text-ink/55">
            炸弹数字是 <span class="rounded-lg bg-brand-50 px-2 py-0.5 text-base font-black text-brand-700">{{ secret }}</span>
          </p>
        </div>

        <div class="flex gap-3">
          <button class="btn-ghost flex-1 py-3" @click="phase = 'setup'">修改设置</button>
          <button class="btn-primary flex-1 py-3" @click="startGame">再来一局</button>
        </div>
      </section>
    </div>
  </div>
</template>
