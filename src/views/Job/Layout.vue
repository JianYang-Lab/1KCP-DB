<script setup lang="ts">
import { Alert, Button } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { useTaskAccessStore } from '@/stores/task-access'

const taskAccess = useTaskAccessStore()
const router = useRouter()

const sider = false
</script>

<template>
  <aside v-if="sider" class="fixed h-full w-[240px] border-r border-black/[0.08] px-6">
    <div class="border-b border-black/[0.08] py-6">
      <h2 class="font-lexend font-bold h-6 text-xl/6 text-1kcp-secondary">
        My Tasks
      </h2>
      <div class="mt-6">
        <Button type="primary" class="w-full" :disabled="!taskAccess.canCreateTask" @click="router.push('/task/create')">
          Create Task
        </Button>
      </div>
    </div>
    <div class="py-4">
      <RouterView v-slot="{ Component }" name="side">
        <KeepAlive>
          <component :is="Component" />
        </KeepAlive>
      </RouterView>
    </div>
  </aside>
  <main class="job-stage" :class="sider ? 'ml-[240px]' : ''">
    <div v-if="!taskAccess.loading && (taskAccess.error || taskAccess.maintenance)" class="max-w-[1280px] mx-auto px-8 pt-6">
      <Alert
        type="warning"
        show-icon
        :message="taskAccess.error ? 'Service availability unknown' : 'System maintenance'"
        :description="taskAccess.error ? 'Unable to load service configuration. New task submissions are temporarily disabled. Please refresh to try again.' : taskAccess.canCreateTask ? 'The system is undergoing maintenance. Your account has access to create tasks for internal testing.' : 'The imputation server is currently undergoing maintenance. Online computation and new task submissions are temporarily unavailable. Please check back later. Thank you for your patience.'"
      />
    </div>
    <RouterView v-slot="{ Component }">
      <KeepAlive include="List">
        <component :is="Component" />
      </KeepAlive>
    </RouterView>
  </main>
</template>

<style scoped>
.job-stage {
  min-height: calc(100vh - 80px);
  background: var(--bg-page-job);
}
</style>
