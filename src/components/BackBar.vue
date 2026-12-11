<script setup lang="ts">
import { useRouter } from 'vue-router'
import SoundToggle from './SoundToggle.vue'

defineProps<{
  title: string
  icon?: string
}>()

const router = useRouter()

function goBack() {
  router.push('/')
}
</script>

<template>
  <div class="sticky top-0 z-20 border-b border-black/5 bg-cream/80 backdrop-blur-md">
    <div class="mx-auto flex w-full max-w-3xl items-center gap-3 px-3 py-3 sm:px-6">
      <button
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-sm ring-1 ring-black/5 transition active:scale-95"
        aria-label="返回游戏大厅"
        @click="goBack"
      >
        ←
      </button>
      <h1 class="flex min-w-0 flex-1 items-center gap-2 truncate text-base font-black sm:text-lg">
        <span v-if="icon" aria-hidden="true">{{ icon }}</span>
        <span class="truncate">{{ title }}</span>
      </h1>
      <slot name="right" />
      <SoundToggle />
    </div>
  </div>
</template>
