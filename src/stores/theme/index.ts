import { defineStore } from 'pinia'
import { computed, watch } from 'vue'
import { useStorage } from '@vueuse/core'

export type ThemeMode = 'light' | 'dark'

const THEME_STORAGE_KEY = '1kcp_theme'

function applyThemeAttribute(mode: ThemeMode) {
  if (typeof document === 'undefined')
    return
  document.documentElement.setAttribute('data-theme', mode)
  document.documentElement.style.colorScheme = mode
}

export const useThemeStore = defineStore('theme', () => {
  const mode = useStorage<ThemeMode>(THEME_STORAGE_KEY, 'dark')

  if (mode.value !== 'light' && mode.value !== 'dark')
    mode.value = 'dark'

  const isDark = computed(() => mode.value === 'dark')
  const isLight = computed(() => mode.value === 'light')

  function setTheme(next: ThemeMode) {
    mode.value = next
  }

  function toggleTheme() {
    mode.value = mode.value === 'dark' ? 'light' : 'dark'
  }

  watch(
    mode,
    (next) => {
      applyThemeAttribute(next === 'light' ? 'light' : 'dark')
    },
    { immediate: true },
  )

  return {
    mode,
    isDark,
    isLight,
    setTheme,
    toggleTheme,
  }
})
