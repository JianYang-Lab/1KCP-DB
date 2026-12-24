<script setup lang="ts">
import { ref } from 'vue'
import { Popover } from 'ant-design-vue'
import { CheckOutlined, CopyOutlined } from '@ant-design/icons-vue'
import { copyToClipboard } from '@/utils/copy'

const props = defineProps({
  title: {
    type: String,
  },
  content: {
    type: [String, Number],
  },
  maxStrLength: {
    type: Number,
  },
})

const MAX_STRING_LENGTH = props.maxStrLength || 10
const isCopy = ref<boolean>(true)

function handleCopy() {
  copyToClipboard(props.content as string, isCopy)
}
</script>

<template>
  <Popover
    v-if="props.content && props.content?.length >= MAX_STRING_LENGTH"
    :overlay-style="{ maxWidth: '300px', wordWrap: 'break-word' }"
  >
    <template #title>
      <div class="flex justify-between">
        <div>{{ props.title }}</div>
        <CopyOutlined v-if="isCopy" class="mr-4" @click="handleCopy" />
        <CheckOutlined v-else class="mr-4" />
      </div>
    </template>
    <template #content>
      <div class="p-2 text-[var(--text-primary)]">
        {{ props.content }}
      </div>
    </template>
    <div>{{ props.content?.substring(0, MAX_STRING_LENGTH) }}...</div>
  </Popover>
  <span v-else>{{ (!props.content || props.content === 'NA' || props.content === 'N') ? '-' : props.content }}</span>
</template>
