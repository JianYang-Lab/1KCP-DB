<script setup lang="ts">
import { Button, ConfigProvider, Divider, Input, Modal, Spin, Table, Tooltip, message } from 'ant-design-vue'
import type { ColumnsType, TablePaginationConfig, TableProps } from 'ant-design-vue/es/table'
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink, useRouter } from 'vue-router'
import { DeleteOutlined, DownloadOutlined, FileSearchOutlined, PauseCircleOutlined } from '@ant-design/icons-vue'
import Status from './Detail/JobStatus.vue'
import { useTaskAccessStore } from '@/stores/task-access'
import formatTime from '@/utils/format/time'
import { useUserStore, useViewJobStore } from '@/stores'
import { JobStatus } from '@/types/job.type'
import ImageEmpty from '@/assets/icons/empty.svg'

const taskAccess = useTaskAccessStore()
const router = useRouter()
const { Search } = Input
const viewJobStore = useViewJobStore()
const userStore = useUserStore()
const { data, pagination } = storeToRefs(viewJobStore)
const { user } = userStore
const { refresh, del, abort, download } = viewJobStore
const [modal, contextHolder] = Modal.useModal()

onMounted(refresh)

const columns: ColumnsType<Job> = [
  {
    title: 'Task name',
    dataIndex: 'name',
  },
  {
    title: 'Creator',
    dataIndex: 'userName',
  },
  {
    title: 'Submit date',
    dataIndex: 'createAt',
    width: 200,
  },
  {
    title: 'Status',
    dataIndex: 'status',
    width: 160,
  },
  {
    title: 'Action',
    key: 'action',
    width: 360,
  },
]

function handleDelete(id: string) {
  modal.confirm({
    title: 'Are you sure to DELETE this task?',
    content: 'Are you sure to DELETE this task? This action cannot be undone.',
    okText: 'Delete',
    okType: 'danger',
    cancelText: 'Cancel',
    autoFocusButton: null,
    async onOk() {
      await del(id)
      message.success('Task deleted successfully')
    },
  })
}

function handleAbort(id: string) {
  modal.confirm({
    title: 'Are you sure to ABORT this task?',
    content: 'Are you sure to ABORT this task? The task will not be resumed after aborting.',
    okText: 'Abort',
    okType: 'danger',
    cancelText: 'Cancel',
    autoFocusButton: null,
    async onOk() {
      await abort(id)
      message.success('Task aborted successfully')
    },
  })
}

const handleTableChange: TableProps['onChange'] = (
  pagination: TablePaginationConfig,
) => {
  refresh({
    current: pagination.current,
  })
}

function handleSearch(value: string) {
  if (value) {
    refresh({
      current: 1,
      keywords: value,
    })
  }
  else {
    refresh({
      current: 1,
      keywords: '',
    })
  }
}

function isDownloadDisabled(cleanedAt: number | null) {
  return cleanedAt != null
}

function handleDownload(dest: string, name: string, cleanedAt: number | null) {
  if (isDownloadDisabled(cleanedAt))
    return

  if (dest)
    download(dest, name)
  else
    message.error('Failed to retrieve the file. Please try again later.')
}
</script>

<template>
  <div class="max-w-[1280px] mx-auto px-8 py-10">
    <div class="flex flex-wrap justify-between items-end gap-4 mb-8">
      <div>
        <!-- <span class="job-eyebrow">Imputation Server</span> -->
        <h3 class="font-Poppins font-semibold text-3xl text-[var(--text-heading)] m-0 mt-1">
          Task List
        </h3>
      </div>
      <div class="flex flex-wrap gap-3 items-center">
        <div class="w-[300px]">
          <Search placeholder="Search task name" allow-clear @search="handleSearch" />
        </div>
        <Button
          type="primary"
          class="job-primary-btn"
          :disabled="!taskAccess.canCreateTask"
          @click="router.push('/task/create')"
        >
          Create a new task
        </Button>
      </div>
    </div>

    <div class="job-table-shell">
      <ConfigProvider>
        <template #renderEmpty>
          <div class="flex flex-col gap-6 justify-center py-16">
            <template v-if="!data">
              <div class="flex justify-center items-center">
                <Spin size="large" />
              </div>
            </template>
            <template v-else>
              <div class="flex justify-center items-center opacity-70">
                <img :src="ImageEmpty" alt="empty" class="w-28">
              </div>
              <div>
                <p class="text-center text-[var(--text-muted)]">
                  You currently have no imputation tasks.
                </p>
              </div>
              <div class="flex gap-4 justify-center">
                <Button
                  type="primary"
                  class="job-primary-btn"
                  :disabled="!taskAccess.canCreateTask"
                  @click="router.push('/task/create')"
                >
                  Create a new task
                </Button>
              </div>
            </template>
          </div>
        </template>
        <Table row-key="id" :columns="columns" :data-source="data || []" :pagination="pagination" @change="handleTableChange">
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'createAt'">
              <span class="text-[var(--text-secondary)]">{{ formatTime(record.createdAt) }}</span>
            </template>
            <template v-else-if="column.dataIndex === 'status'">
              <Status :status="record.status" />
            </template>
            <template v-else-if="column.key === 'action'">
              <div class="flex items-center">
                <RouterLink class="action-link" :to="`/task/${record.id}`">
                  <FileSearchOutlined />
                  <span>Log</span>
                </RouterLink>
                <template v-if="[JobStatus.Pending, JobStatus.Running].includes(record.status) && record.userId === user?.id">
                  <Divider type="vertical" class="action-divider" />
                  <a class="action-link action-warn" @click="handleAbort(record.id)">
                    <PauseCircleOutlined />
                    <span>Abort</span>
                  </a>
                </template>
                <template v-if="[JobStatus.Success, JobStatus.Canceled, JobStatus.Pending, JobStatus.Failed].includes(record.status) && record.userId === user?.id">
                  <Divider type="vertical" class="action-divider" />
                  <a class="action-link action-danger" @click="handleDelete(record.id)">
                    <DeleteOutlined />
                    <span>Delete</span>
                  </a>
                </template>
                <template v-if="[JobStatus.Success].includes(record.status) && record.userId === user?.id">
                  <Divider type="vertical" class="action-divider" />
                  <Tooltip :title="isDownloadDisabled(record.cleanedAt) ? 'Downloads expire after two weeks.' : undefined">
                    <span>
                      <a
                        class="action-link"
                        :class="{ 'download-disabled': isDownloadDisabled(record.cleanedAt) }"
                        :aria-disabled="isDownloadDisabled(record.cleanedAt)"
                        @click="handleDownload(record.uploads[0].dest, record.name, record.cleanedAt)"
                      >
                        <DownloadOutlined />
                        <span>Download</span>
                      </a>
                    </span>
                  </Tooltip>
                </template>
              </div>
            </template>
          </template>
        </Table>
      </ConfigProvider>
    </div>
  </div>
  <contextHolder />
</template>

<style scoped>
.job-eyebrow {
  font-family: Poppins, Arial, sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--accent);
}

.job-table-shell {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--border-color);
  box-shadow: var(--panel-shadow);
}

.job-primary-btn {
  height: 40px;
  padding-inline: 20px;
  border: none !important;
  border-radius: 6px !important;
  font-weight: 600;
  color: #ffffff !important;
  background: var(--btn-primary-bg) !important;
  transition: all 0.25s ease !important;
}

.job-primary-btn:hover:not(:disabled) {
  background: var(--btn-primary-hover-bg) !important;
}

:deep(.ant-input-search-button) {
  border-radius: 0 6px 6px 0 !important;
}

.action-divider {
  border-inline-start-color: var(--border-color);
}

.action-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent);
  font-size: 13px;
  transition: color 0.2s ease;
}

.action-link:hover {
  color: var(--accent-hover);
}

.action-warn {
  color: var(--warn-color);
}

.action-warn:hover {
  color: var(--warn-hover-color);
}

.action-danger {
  color: var(--danger-color);
}

.action-danger:hover {
  color: var(--danger-hover-color);
}

.download-disabled,
.download-disabled:hover {
  color: var(--text-faint);
  cursor: not-allowed;
}
</style>
