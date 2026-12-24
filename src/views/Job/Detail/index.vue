<script setup lang="ts">
import { Button, Drawer, Spin } from 'ant-design-vue'
import { computed, onMounted, provide, ref } from 'vue'
import { useTimeoutPoll } from '@vueuse/core'
import Status from './JobStatus.vue'
import Dag from './Dag.vue'
import parseDag, { layout2 } from './dag'
import Log from './Log.vue'
import { JobAPI } from '@/apis'
import { getTime } from '@/utils/now'
import { ScriptStatus } from '@/types/job.type'
import formatTime from '@/utils/format/time'

const props = defineProps<{
  id: string
}>()

const data = ref<Job>()
const now = ref(Date.now())
const dagData = ref<{ canvas: any, nodes: any[], edges: any[] }>()
const scriptMap = ref<Map<string, ScriptGroup>>()
const showLogId = ref<string>()
const showLogScript = computed(() => showLogId.value ? scriptMap.value?.get(showLogId.value) : undefined)
const showLogDrawer = computed({
  get: () => !!showLogScript.value,
  set: (v) => {
    if (!v)
      showLogId.value = ''
  },
})

function showLog(id: string) {
  showLogId.value = id
}

provide('scriptMap', scriptMap)
provide('showLog', showLog)
provide('now', now)

async function refresh() {
  const [_data, _now] = await Promise.all([JobAPI.get(props.id), getTime()])
  data.value = _data
  now.value = _now
  const { scriptMap: _scriptMap, nodes, edges } = parseDag(data.value)
  scriptMap.value = _scriptMap
  dagData.value = await layout2(nodes, edges)
}

const percentage = computed(() => {
  if (!scriptMap.value)
    return Number.NaN
  const groups = Array.from(scriptMap.value.values())
  const total = groups.length
  const finished = groups.filter((group) => {
    const list = group.list
    return list.every(script => script.status === ScriptStatus.Success || script.status === ScriptStatus.Skipped)
  }).length
  return Math.round((finished / total) * 100)
})

const { resume } = useTimeoutPoll(refresh, 1000 * 5)
onMounted(async () => {
  resume()
})
</script>

<template>
  <div v-if="data" class="max-w-[1280px] mx-auto px-8 py-10">
    <div class="flex justify-between items-end mb-8">
      <div>
        <span class="detail-eyebrow">Task Detail</span>
        <h3 class="font-Poppins font-semibold text-3xl text-[var(--text-heading)] m-0 mt-1">
          {{ data?.name }}
        </h3>
      </div>
      <div>
        <RouterLink to="/task">
          <Button type="primary" class="detail-back-btn">
            Back to list
          </Button>
        </RouterLink>
      </div>
    </div>

    <!-- Borderless architectural metadata strip -->
    <div class="meta-strip">
      <div class="meta-cell">
        <span class="meta-label">Task Type</span>
        <span class="meta-value">{{ data.templateName }}</span>
      </div>
      <div class="meta-cell">
        <span class="meta-label">Creator</span>
        <span class="meta-value">{{ data.userName }}</span>
      </div>
      <div class="meta-cell">
        <span class="meta-label">Submit Date</span>
        <span class="meta-value tabular-nums">{{ formatTime(data.createdAt) }}</span>
      </div>
      <div class="meta-cell">
        <span class="meta-label">Status</span>
        <div class="mt-1">
          <Status :status="data.status" :percentage="percentage" />
        </div>
      </div>
    </div>

    <!-- Floating borderless pipeline DAG -->
    <div
      v-if="dagData && dagData.edges.length && dagData.nodes.length"
      class="dag-stage"
    >
      <div class="dag-label">
        Pipeline Execution
      </div>
      <div class="flex justify-center pt-6 pb-16">
        <Dag :key="id" :data="dagData" />
      </div>
    </div>
  </div>
  <div v-else class="flex justify-center items-center h-[calc(100vh-5rem)]">
    <Spin size="large" />
  </div>
  <Drawer
    v-model:open="showLogDrawer"
    title="Execution Log"
    placement="right"
    size="large"
    destroy-on-close
  >
    <Log v-if="showLogScript" :script-group="showLogScript" :job-id="id" />
  </Drawer>
</template>

<style scoped>
.detail-eyebrow {
  font-family: Poppins, Arial, sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--accent);
}

.meta-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
  padding: 24px 0;
  border-top: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-subtle);
}

.meta-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.meta-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  letter-spacing: 0.04em;
}

.meta-value {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.dag-stage {
  margin-top: 36px;
}

.dag-label {
  font-family: Poppins, Arial, sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--text-muted);
  text-align: center;
}

.detail-back-btn {
  height: 40px;
  padding-inline: 20px;
  border: none !important;
  border-radius: 6px !important;
  font-weight: 600;
  color: #ffffff !important;
  background: var(--btn-primary-bg) !important;
  transition: all 0.25s ease !important;
}

.detail-back-btn:hover:not(:disabled) {
  background: var(--btn-primary-hover-bg) !important;
}

@media (max-width: 900px) {
  .meta-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
