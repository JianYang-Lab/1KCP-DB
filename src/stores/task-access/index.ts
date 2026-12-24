import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from '../user'

export const useTaskAccessStore = defineStore('task-access', () => {
  const userStore = useUserStore()
  const maintenance = ref(true)
  const loading = ref(false)
  const error = ref(false)
  const allowed = ref(false)
  let revision = 0

  const canCreateTask = computed(() => !!userStore.token && !!userStore.user?.email
    && !loading.value && !error.value && allowed.value)

  async function refresh() {
    const currentRevision = ++revision
    const email = userStore.user?.email?.trim().toLowerCase()
    allowed.value = false
    loading.value = true
    error.value = false
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}task-access.json`, {
        cache: 'no-store',
        signal: controller.signal,
      })
      if (!response.ok)
        throw new Error('Failed to load task access configuration')

      const config = await response.json()
      if (!config || typeof config.maintenance !== 'boolean'
        || !Array.isArray(config.allowedEmailHashes)
        || !config.allowedEmailHashes.every((hash: unknown) => typeof hash === 'string' && /^[a-f\d]{64}$/i.test(hash))) {
        throw new Error('Invalid task access configuration')
      }

      let permitted = !config.maintenance
      if (config.maintenance && email && userStore.token) {
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email))
        const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
        permitted = config.allowedEmailHashes.some((entry: string) => entry.toLowerCase() === hash)
      }
      if (currentRevision === revision) {
        maintenance.value = config.maintenance
        allowed.value = permitted
      }
    }
    catch {
      if (currentRevision === revision) {
        maintenance.value = true
        error.value = true
      }
    }
    finally {
      clearTimeout(timeout)
      if (currentRevision === revision)
        loading.value = false
    }
    return currentRevision === revision && canCreateTask.value
  }

  watch(() => [userStore.token, userStore.user?.email], () => {
    void refresh()
  }, { flush: 'sync' })

  return { maintenance, loading, error, canCreateTask, refresh }
})
