<script setup lang="ts">
import { useSound } from '../composables/useSound'

const { muted, toggleMuted } = useSound()
</script>

<template>
  <button
    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-base shadow-sm ring-1 ring-black/5 transition active:scale-95"
    :aria-label="muted ? '开启声音与震动' : '关闭声音与震动'"
    :title="muted ? '开启声音与震动' : '关闭声音与震动'"
    :aria-pressed="!muted"
    @click="toggleMuted"
  >
    <span aria-hidden="true">{{ muted ? '🔇' : '🔊' }}</span>
  </button>
</template>
