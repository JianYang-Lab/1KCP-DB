<script setup lang="ts">
import { Button, Form, FormItem, Input, Modal, Select, message } from 'ant-design-vue'
import { DownloadOutlined } from '@ant-design/icons-vue'
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import PangenomeField from '../../Home/PangenomeField.vue'
import Upload from '@/components/Upload/Upload.vue'
import { JobAPI } from '@/apis'
import { useViewJobStore } from '@/stores'
import { useTaskAccessStore } from '@/stores/task-access'

const taskAccess = useTaskAccessStore()

interface FormState {
  'name': string
  'file_id': string
  'Reference genome': string
  'Panel': 'v1' | 'v2'
}

const formState = reactive<FormState>({
  'name': '',
  'file_id': '',
  'Reference genome': 'GRCh38',
  'Panel': 'v1',
})

const rules = computed(() => ({
  'name': [{ required: true, message: 'Please input task name' }],
  'file_id': [{ required: true, message: 'Please upload file' }],
  'Reference genome': [{ required: true }],
  'Panel': [{ required: true }],
}))

const viewJobStore = useViewJobStore()
const { refresh } = viewJobStore
const router = useRouter()
const [modal, contextHolder] = Modal.useModal()

const confirm = function () {
  return new Promise((resolve) => {
    modal.success({
      title: 'Submit successfully',
      content: 'The task will take about 2 hours to complete, please wait patiently. An email will be sent to you after the task is completed.',
      afterClose: () => {
        resolve(true)
      },
    })
  })
}

async function onFinish() {
  if (!await taskAccess.refresh()) {
    message.warning('New task submissions are currently unavailable.')
    return
  }

  const data: CreateJob = {
    name: formState.name,
    template_id: '2',
    params: {
      'pipeline.panel': formState.Panel,
    },
    data_sources: [{
      key: '1kcp_data',
      file_id: formState.file_id,
    }],
    notify: true,
  }
  await JobAPI.create([data])
  await refresh()
  await confirm()
  router.push('/task')
}

function handleDownload() {
  const downloadUrl = 'https://yanglab.westlake.edu.cn/resources/1kcp/test.vcf.gz'
  const a = document.createElement('a')
  a.href = downloadUrl
  a.download = 'exampleFile.vcf.gz'
  a.click()
  URL.revokeObjectURL(downloadUrl)
}
</script>

<template>
  <div class="create-page">
    <PangenomeField :progress="0.55" />
    <div class="create-vignette" aria-hidden="true" />
    <div class="create-card">
      <div class="create-header">
        <!-- <span class="create-eyebrow">Imputation Pipeline</span> -->
        <h2 class="create-title">
          Create Imputation Task
        </h2>
        <!-- <p class="create-subtitle">
          Configure your reference panel and upload a phased or unphased VCF file (.vcf.gz).
        </p> -->
      </div>

      <Form
        :model="formState"
        autocomplete="off"
        layout="vertical"
        :rules="rules"
        class="create-body"
        @finish="onFinish"
      >
        <FormItem name="name" label="Task Name">
          <Input
            v-model:value="formState.name"
            placeholder="e.g., Cohort_Chr22_Imputation"
          />
        </FormItem>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-5">
          <FormItem name="Reference genome" label="Reference Genome">
            <Select
              v-model:value="formState['Reference genome']"
              :options="[{
                label: 'GRCh38',
                value: 'GRCh38',
              }]"
            />
          </FormItem>

          <FormItem name="Panel" label="Reference Panel">
            <Select
              v-model:value="formState.Panel"
              :options="[{
                label: '1KCP version 1 (n=1,116)',
                value: 'v1',
              }, {
                label: '1KCP version 2 (n=1,116)',
                value: 'v2',
              }]"
            />
          </FormItem>
        </div>

        <FormItem
          name="file_id"
          label="Upload VCF File"
          validate-trigger="submit"
        >
          <Upload
            v-model:value="formState.file_id"
            type="GZIP"
          />
          <Button type="link" class="!px-0 mt-1" @click="handleDownload">
            <span class="create-example-link inline-flex items-center gap-1.5 text-sm">
              <DownloadOutlined />
              <span>Download example file (.vcf.gz)</span>
            </span>
          </Button>
        </FormItem>

        <div class="create-actions flex justify-end gap-3 pt-4 mt-2">
          <Button class="create-cancel-btn" @click="router.push('/task')">
            Cancel
          </Button>
          <Button
            type="primary"
            class="create-submit-btn"
            html-type="submit"
            :disabled="!taskAccess.canCreateTask"
          >
            Submit Task
          </Button>
        </div>
      </Form>
    </div>
  </div>
  <contextHolder />
</template>

<style scoped>
.create-page {
  position: relative;
  min-height: calc(100vh - 80px);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 48px 20px 80px;
  overflow: hidden;
}

.create-vignette {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: var(--auth-vignette);
}

.create-card {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 780px;
  border-radius: 20px;
  background: var(--create-card-bg);
  border: 1px solid var(--create-card-border);
  backdrop-filter: blur(18px) saturate(125%);
  -webkit-backdrop-filter: blur(18px) saturate(125%);
  box-shadow: var(--create-card-shadow);
  overflow: hidden;
}

:deep(.ant-upload-drag) {
  background: var(--upload-drag-bg) !important;
  border: 1px dashed var(--upload-drag-border) !important;
  border-radius: 12px !important;
  transition: border-color 0.25s ease, background 0.25s ease !important;
}

:deep(.ant-upload-drag:hover) {
  border-color: var(--upload-drag-hover-border) !important;
  background: var(--upload-drag-hover-bg) !important;
}

:deep(.ant-upload-drag-icon .anticon),
:deep(.ant-upload-drag-icon svg) {
  color: var(--accent) !important;
  fill: var(--accent) !important;
}

.create-header {
  padding: 20px clamp(24px, 4vw, 36px);
  border-bottom: 1px solid var(--border-color);
}

.create-title {
  font-family: Poppins, Arial, sans-serif;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-heading);
  margin: 0;
}

.create-body {
  padding: 24px clamp(24px, 4vw, 36px) 32px;
}

.create-example-link {
  color: var(--accent);
}

.create-example-link:hover {
  color: var(--accent-hover);
}

.create-actions {
  border-top: 1px solid var(--border-subtle);
}

.create-cancel-btn {
  height: 42px;
  padding-inline: 22px;
  border-radius: 999px !important;
  color: var(--btn-default-text) !important;
  background: var(--btn-default-bg) !important;
  border: 1px solid var(--btn-default-border) !important;
}

.create-cancel-btn:hover {
  background: var(--btn-default-hover-bg) !important;
  border-color: var(--btn-default-hover-border) !important;
  color: var(--btn-default-hover-text) !important;
}

.create-submit-btn {
  height: 42px;
  padding-inline: 26px;
  border: none !important;
  border-radius: 999px !important;
  font-weight: 600;
  color: #ffffff !important;
  background: var(--btn-primary-bg) !important;
}

.create-submit-btn:hover:not(:disabled) {
  background: var(--btn-primary-hover-bg) !important;
}
</style>
