<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { games } from '../data/games'
import SoundToggle from '../components/SoundToggle.vue'
import { playSound } from '../composables/useSound'

const tagColor: Record<string, string> = {
  聚会: 'bg-[#FFE3C2] text-[#B3540F]',
  反应: 'bg-[#D8F4E0] text-[#2C7A45]',
  益智: 'bg-[#DDEEFB] text-[#1F6391]',
  休闲: 'bg-[#D9F3EF] text-[#0F7A6B]'
}
</script>

<template>
  <div class="mx-auto w-full max-w-5xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
    <!-- 顶部欢迎区 -->
    <header class="relative mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
      <div class="pr-14 sm:pr-0">
        <span class="chip mb-3">👨‍👩‍👧‍👦 全家一起玩</span>
        <h1 class="text-3xl font-black tracking-tight sm:text-4xl">
          家庭<span class="text-brand-600">游戏屋</span>
        </h1>
        <p class="mt-2 text-sm text-ink/60 sm:text-base">
          不用下载、不用注册，打开就能玩。一台设备，全家开局。
        </p>
      </div>
      <div class="absolute right-0 top-0 flex items-center gap-2 sm:static">
        <div class="hidden items-center gap-2 rounded-2xl bg-white/70 px-4 py-3 text-xs text-ink/60 shadow-soft ring-1 ring-black/5 sm:flex">
          <span class="text-lg">🎲</span>
          <span>共 {{ games.length }} 款小游戏</span>
        </div>
        <SoundToggle class="!h-10 !w-10 !rounded-2xl" />
      </div>
    </header>

    <!-- 游戏网格 -->
    <section class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      <RouterLink
        v-for="(game, i) in games"
        :key="game.path"
        :to="game.path"
        class="group relative flex flex-col overflow-hidden rounded-3xl bg-white/85 p-3.5 shadow-soft ring-1 ring-black/5
          transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:translate-y-0 sm:p-4"
        :style="{ animationDelay: i * 40 + 'ms' }"
        @click="playSound('tap')"
      >
        <div
          class="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br opacity-20 blur-xl transition-opacity group-hover:opacity-35"
          :class="game.theme"
        />

        <div class="relative flex items-start justify-between gap-2">
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl shadow-sm sm:h-12 sm:w-12"
            :class="game.theme"
          >
            {{ game.icon }}
          </div>
          <span
            class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold sm:text-[11px]"
            :class="tagColor[game.tag]"
          >
            {{ game.tag }}
          </span>
        </div>

        <h2 class="relative mt-3 truncate text-[15px] font-black sm:text-base">{{ game.name }}</h2>
        <p class="relative mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink/55 sm:text-xs">
          {{ game.desc }}
        </p>

        <div class="relative mt-auto flex items-center justify-between gap-1 border-t border-black/5 pt-2.5">
          <span class="truncate text-[10px] font-semibold text-ink/40 sm:text-[11px]">
            {{ game.players }}
          </span>
          <span class="shrink-0 text-[10px] font-bold text-brand-600 sm:text-[11px]">开始 →</span>
        </div>
      </RouterLink>
    </section>

    <footer class="mt-10 text-center text-xs leading-relaxed text-ink/40">
      建议横屏或竖屏都可以玩 · 数据只保存在本机浏览器中
    </footer>
  </div>
</template>
