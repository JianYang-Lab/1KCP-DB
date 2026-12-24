<script setup lang="ts">
import { computed, inject } from 'vue'
import type { Ref } from 'vue'
import type { Node } from '@antv/x6'
import Status from './ScriptStatus.vue'
import { calc, hasLog } from './util'
import formatDuration from '@/utils/format/duration'

const getNode = inject('getNode') as () => Node
const showLog = inject('showLog') as (id: string) => void
const now = inject('now') as Ref<number>
const scriptMap = inject('scriptMap') as Ref<Map<string, ScriptGroup> | undefined>
const node = computed(() => getNode())
const size = computed(() => node.value.getSize())
const name = computed(() => node.value.getData().name as string | undefined)
const scriptGroup = computed(() => name.value ? scriptMap.value?.get(name.value) : undefined)

const detail = computed(() => calc(scriptGroup.value?.list, now.value))
</script>

<template>
  <div
    v-if="name && scriptGroup"
    class="dag-node"
    :style="{ width: `${size.width}px`, height: `${size.height}px` }"
  >
    <div class="dag-node-title">
      {{ name }}
    </div>
    <div class="dag-node-row">
      <Status :status="detail.status" />
      <span class="dag-node-count">
        <template v-if="hasLog(detail.status)">
          {{ detail.process }}/{{ detail.total }}
        </template>
        <template v-else>
          —
        </template>
      </span>
    </div>
    <div class="dag-node-footer">
      <span v-if="detail.duration !== undefined && !Number.isNaN(detail.duration)">
        {{ formatDuration(detail.duration) }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.dag-node {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--dag-node-bg);
  border: 1px solid var(--dag-node-border);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: var(--dag-node-shadow);
  transition: background 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.dag-node:hover {
  background: var(--dag-node-hover-bg);
  border-color: var(--dag-node-hover-border);
  box-shadow: var(--dag-node-hover-shadow);
}

.dag-node-title {
  font-family: Poppins, Inter, sans-serif;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dag-node-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dag-node-count {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
}

.dag-node-footer {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
}
</style>
