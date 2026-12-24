<script setup lang="ts">
import { Button, Progress, Tooltip, UploadDragger, message } from 'ant-design-vue'
import { CaretRightOutlined, CloseCircleOutlined, CloseOutlined, CloudUploadOutlined, DeleteOutlined, ExceptionOutlined, FileDoneOutlined, PauseOutlined, UndoOutlined } from '@ant-design/icons-vue'
import type { UploadRequestOption } from 'ant-design-vue/es/vc-upload/interface'
import { v4 as uuidv4 } from 'uuid'
import { computed, onBeforeUnmount, ref } from 'vue'
import { storeToRefs } from 'pinia'
import configs from './config'
import { useUserStore } from '@/stores'
import { FileAPI } from '@/apis'
import type { MultipartUploadProgress } from '@/utils/multipart-upload'
import { abortMultipartUpload, uploadMultipart } from '@/utils/multipart-upload'

const props = defineProps<{
  type: string
}>()

const value = defineModel<string>('value')

enum UploadStatus {
  Uploading = 'uploading',
  Completing = 'completing',
  Paused = 'paused',
  Done = 'done',
  FormatError = 'format_error',
  NetworkError = 'network_error',
  Error = 'error',
  Idle = 'idle',
}

const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const userId = computed(() => user.value?.id)

const percent = ref(0)
const status = ref<UploadStatus>(UploadStatus.Idle)
const fileName = ref<string>()
const uploadProgress = ref<MultipartUploadProgress>()
const fileInputRef = ref<HTMLInputElement>()
const deletingUploadedFile = ref(false)
const config = computed(() => configs[props.type])
let abortController: AbortController | undefined
let activeFile: File | undefined
let uploadCancelled = false
let uploadPaused = false

const uploadStageText = computed(() => {
  if (status.value === UploadStatus.Paused)
    return 'Upload paused'

  switch (uploadProgress.value?.stage) {
    case 'preparing':
      return 'Preparing upload'
    case 'checking':
      return 'Checking previous progress'
    case 'uploading':
      return 'Uploading'
    case 'finalizing':
      return 'Finalizing upload'
    default:
      return status.value === UploadStatus.Completing ? 'Finalizing upload' : 'Uploading'
  }
})

const uploadedText = computed(() => {
  const totalBytes = uploadProgress.value?.totalBytes || activeFile?.size || 0
  const loadedBytes = uploadProgress.value?.loadedBytes || 0
  return `${formatFileSize(loadedBytes)} of ${formatFileSize(totalBytes)}`
})

const speedText = computed(() => {
  const speed = uploadProgress.value?.speedBytesPerSecond || 0
  return speed > 0 ? `${formatFileSize(speed)}/s` : ''
})

// function getExt(fileName: string) {
//   const ext = fileName.split('.').pop()
//   return ext ? `.${ext}` : ''
// }

function isFile(file: File | string | Blob): file is File {
  return file instanceof File
}

function formatFileSize(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  if (bytes <= 0)
    return '0 B'

  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 2)} ${units[index]}`
}

function resetUpload() {
  percent.value = 0
  status.value = UploadStatus.Idle
  fileName.value = undefined
  uploadProgress.value = undefined
}

function openReplaceFilePicker() {
  fileInputRef.value?.click()
}

async function deleteUploadedFile(event: MouseEvent) {
  event.stopPropagation()
  if (!value.value || deletingUploadedFile.value)
    return

  deletingUploadedFile.value = true
  try {
    await FileAPI.del(value.value)
    value.value = undefined
    activeFile = undefined
    resetUpload()
  }
  catch (error) {
    console.error(error)
    message.error('Failed to delete uploaded file')
  }
  finally {
    deletingUploadedFile.value = false
  }
}

async function handleNativeFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''

  if (!file)
    return

  await processSelectedFile(file, true)
}

async function cancelUpload() {
  uploadCancelled = true
  abortController?.abort()
  if (activeFile && userId.value)
    await abortMultipartUpload(activeFile, userId.value).catch(err => console.error(err))
  activeFile = undefined
  resetUpload()
}

function pauseUpload() {
  uploadPaused = true
  abortController?.abort()
  status.value = UploadStatus.Paused
}

function resumeUpload() {
  if (!activeFile)
    return
  void startUpload(activeFile)
}

async function request(options: UploadRequestOption) {
  const { file } = options
  if (userId.value && isFile(file) && status.value !== UploadStatus.Uploading && status.value !== UploadStatus.Completing) {
    await processSelectedFile(file)
  }
}

async function processSelectedFile(file: File, replaceCurrent = false) {
  const { check: formatCheck } = config.value || {}
  // 文件格式校验
  if (formatCheck && (await formatCheck(file)) === false) {
    status.value = UploadStatus.FormatError
    return
  }

  if (replaceCurrent)
    value.value = undefined

  activeFile = file
  await startUpload(file)
}

async function startUpload(file: File) {
  if (!userId.value)
    return

  const pathname = `${userId.value}/${uuidv4()}_${file.name}`
  percent.value = uploadProgress.value?.percent || 0
  status.value = UploadStatus.Uploading
  fileName.value = file.name
  abortController = new AbortController()
  uploadCancelled = false
  uploadPaused = false

  const uploaded = await uploadMultipart(file, {
    path: pathname,
    userId: userId.value,
    signal: abortController.signal,
    onProgress: (progress) => {
      uploadProgress.value = progress
      percent.value = progress.percent
      if (progress.stage === 'finalizing')
        status.value = UploadStatus.Completing
    },
  }).catch((err) => {
    console.error(err)
    return null
  })

  abortController = undefined

  if (!uploaded) {
    if (uploadCancelled || uploadPaused)
      return
    percent.value = 0
    status.value = UploadStatus.NetworkError
    fileName.value = undefined
    return
  }

  activeFile = undefined

  const fileId = await FileAPI.create({
    name: file.name,
    desc: '',
    tags: [],
    type: props.type,
    pathname: uploaded.path,
  }).catch((err) => {
    console.error(err)
    return null
  })
  if (!fileId) {
    percent.value = 0
    status.value = UploadStatus.Error
    fileName.value = undefined
    return
  }
  status.value = UploadStatus.Done
  value.value = fileId
}

onBeforeUnmount(() => {
  abortController?.abort()
})
</script>

<template>
  <input
    ref="fileInputRef"
    class="upload-native-file-input"
    type="file"
    :accept="config.accept"
    @change="handleNativeFileChange"
  >
  <UploadDragger
    v-if="status === UploadStatus.Idle"
    class="custom-upload-dragger"
    :max-count="1"
    :custom-request="request"
    :accept="config.accept"
  >
    <div class="h-[256px] flex flex-col justify-center">
      <p class="ant-upload-drag-icon">
        <CloudUploadOutlined />
      </p>
      <p class="ant-upload-text">
        Click or drag file to this area to upload
      </p>
      <p class="ant-upload-hint">
        {{ config.hint }}
      </p>
    </div>
  </UploadDragger>
  <div v-else-if="status === UploadStatus.Uploading || status === UploadStatus.Completing || status === UploadStatus.Paused" class="upload-state-box min-h-[256px] px-6 py-5 flex flex-col justify-center rounded-[10px] overflow-hidden">
    <div class="mb-4 flex items-start gap-4">
      <div class="shrink-0 pt-1">
        <FileDoneOutlined class="text-[32px] text-[var(--accent)]" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="mb-1 text-sm font-medium break-all leading-5 text-[var(--text-primary)]">
          {{ fileName }}
        </p>
        <p class="text-xs text-[var(--text-muted)]">
          {{ uploadStageText }}
        </p>
        <p class="mt-1 text-xs text-[var(--text-muted)]">
          {{ uploadedText }}
          <span v-if="speedText"> · {{ speedText }}</span>
        </p>
        <p v-if="uploadProgress?.canResume || status === UploadStatus.Paused" class="mt-1 text-xs text-[var(--text-muted)]">
          Progress is saved. You can resume this upload later.
        </p>
      </div>
      <div class="shrink-0 text-right text-lg font-semibold text-[var(--accent)]">
        {{ percent }}%
      </div>
    </div>
    <Progress :percent="percent" :show-info="false" />
    <div class="mt-4 flex justify-end gap-2">
      <Tooltip v-if="status === UploadStatus.Uploading" title="Pause upload">
        <Button class="upload-action-button" aria-label="Pause upload" @click="pauseUpload">
          <PauseOutlined />
        </Button>
      </Tooltip>
      <Tooltip v-if="status === UploadStatus.Paused" title="Resume upload">
        <Button class="upload-action-button upload-action-button-primary" aria-label="Resume upload" @click="resumeUpload">
          <CaretRightOutlined />
        </Button>
      </Tooltip>
      <Tooltip v-if="status !== UploadStatus.Completing" title="Cancel upload">
        <Button class="upload-action-button upload-action-button-danger" aria-label="Cancel upload" @click="cancelUpload">
          <CloseOutlined />
        </Button>
      </Tooltip>
    </div>
  </div>
  <div v-else-if="status === UploadStatus.Done" class="upload-state-box upload-state-done relative min-h-[162px] px-6 py-5 flex items-center rounded-[10px] overflow-hidden cursor-pointer" @click="openReplaceFilePicker">
    <div class="flex w-full items-center gap-4">
      <div class="shrink-0 pt-1">
        <FileDoneOutlined class="text-[32px] text-[var(--accent)]" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="mb-1 max-w-full text-sm font-medium break-all leading-5 text-[var(--text-primary)]">
          {{ fileName }}
        </p>
        <p class="text-xs text-[var(--text-muted)]">
          Uploaded successfully
        </p>
        <p class="mt-1 text-xs text-[var(--text-faint)]">
          Click to upload another file
        </p>
      </div>
      <Tooltip title="Delete uploaded file">
        <Button class="upload-delete-button shrink-0" :loading="deletingUploadedFile" aria-label="Delete uploaded file" @click="deleteUploadedFile">
          <DeleteOutlined v-if="!deletingUploadedFile" />
        </Button>
      </Tooltip>
    </div>
  </div>
  <div v-else-if="status === UploadStatus.NetworkError" class="upload-state-box relative h-[162px] flex flex-col gap-4 justify-center items-center rounded-[10px]">
    <p><CloseCircleOutlined class="text-[36px] text-red-500" /></p>
    <p class="text-red-500">
      Network Error, please try again later
    </p>
    <div class="absolute top-1 right-2">
      <a href="#" @click.prevent="resetUpload"><UndoOutlined class="text-[var(--text-muted)]" /></a>
    </div>
  </div>
  <div v-else-if="status === UploadStatus.FormatError" class="upload-state-box relative h-[162px] flex flex-col gap-4 justify-center items-center rounded-[10px]">
    <p><ExceptionOutlined class="text-[48px] text-red-500" /></p>
    <p class="text-red-500">
      File format is not supported, please read documentation for more information
    </p>
    <div class="absolute top-1 right-2">
      <a href="#" @click.prevent="resetUpload"><UndoOutlined class="text-[var(--text-muted)]" /></a>
    </div>
  </div>
  <div v-else-if="status === UploadStatus.Error" class="upload-state-box h-[162px] flex flex-col gap-4 justify-center items-center rounded-[10px]">
    <p class="text-red-500">
      Error
    </p>
  </div>
</template>

<style>
.ant-upload-drag {
  border: 2px dashed var(--border-strong) !important;
  border-radius: 10px !important;
}

.ant-form-item-has-error .ant-upload-drag {
  border-color: #ff4d4f !important;
}

.upload-state-box {
  border: 1px solid var(--border-color);
  background: var(--bg-surface-soft);
}

.upload-state-done:hover {
  border-color: var(--accent);
}

.upload-native-file-input {
  display: none !important;
}

.upload-action-button {
  width: 32px !important;
  height: 32px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 50% !important;
  line-height: 1 !important;
}

.upload-action-button :deep(.anticon) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.upload-action-button-primary {
  color: #ffffff !important;
  background: var(--btn-primary-bg) !important;
  border-color: transparent !important;
}

.upload-action-button-danger {
  color: #f87171 !important;
  background: transparent !important;
  border-color: #f87171 !important;
}

.upload-delete-button {
  width: 24px !important;
  height: 24px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #ef4444 !important;
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  line-height: 1 !important;
}

.upload-delete-button:hover {
  color: #dc2626 !important;
  background: rgba(239, 68, 68, 0.12) !important;
}

.upload-delete-button :deep(.anticon) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}
</style>
