<script lang="ts" setup>
import { ref, watch } from 'vue'
import { Input } from 'ant-design-vue'

interface Props {
  min?: number
  max?: number
  step?: number
  modelValue?: [number, number]
}

const props = defineProps<Props>()

// 发出更新事件
const emit = defineEmits(['update:modelValue'])
// 默认值设置
const min = props.min ?? 0
const max = props.max ?? 100
const modelValue = props.modelValue ?? [min, max]

const range = ref<[number, number]>([...modelValue])

function onChange() {
  // 确保 range[0] <= range[1]
  if (range.value[0] > range.value[1])
    range.value[1] = range.value[0]

  emit('update:modelValue', range.value)
}

// 监听外部传入的变化
watch(() => props.modelValue, (newValue) => {
  if (newValue)
    range.value = [...newValue]
})
</script>

<template>
  <div class="range-input">
    <Input
      v-model:value="range[0]"
      :min="min"
      :max="max"
      placeholder="Min"
      @change="onChange"
    />
    <span class="separator">~</span>
    <Input
      v-model:value="range[1]"
      :min="min"
      :max="max"
      placeholder="Max"
      @change="onChange"
    />
  </div>
</template>

  <style scoped>
  .range-input {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .separator {
    color: #999;
  }
  </style>
