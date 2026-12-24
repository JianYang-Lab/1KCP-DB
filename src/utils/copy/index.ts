import type { Ref } from 'vue'
import { message } from 'ant-design-vue'

export function copyToClipboard(text: string, isCopy: Ref<boolean>) {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      message.success('Copied to clipboard!')
      isCopy.value = false
      setTimeout(() => {
        isCopy.value = true
      }, 4000)
    })
    .catch((err) => {
      console.error('Failed to copy: ', err)
      message.error('Failed to copy!')
    })
}
