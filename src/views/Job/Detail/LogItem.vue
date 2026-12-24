<script setup lang="ts">
import { storeToRefs } from 'pinia'
import formatTime from '@/utils/format/time'
import { useThemeStore } from '@/stores'

defineProps<{
  source: {
    id: symbol
    text: string
    time?: string
    script?: string
    status?: string
  }
}>()

const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

function getColor(status: string) {
  switch (status) {
    case 'ERROR':
      return isDark.value ? '#f87171' : '#dc2626'
    case 'WARN':
      return isDark.value ? '#fbbf24' : '#d97706'
    case 'INFO':
      return isDark.value ? '#38bdf8' : '#2563eb'
    default:
      return 'var(--text-primary)'
  }
}
</script>

<template>
  <div :key="source.id" class="break-all space-x-2 py-1">
    <span v-if="source.time" :style="{ color: isDark ? '#34d399' : '#15803d' }">[{{ formatTime(source.time, true) }}]</span>
    <span v-if="source.script" :style="{ color: 'var(--text-muted)' }">{{ `\{${source.script}\}` }}</span>
    <span v-if="source.status" :style="{ color: getColor(source.status) }">{{ source.status }}</span>
    <span :style="{ color: 'var(--text-primary)' }">{{ source.text }}</span>
  </div>
</template>
