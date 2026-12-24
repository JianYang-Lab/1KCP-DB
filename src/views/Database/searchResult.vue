<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Button,
  Col,
  Form,
  FormItem,
  Input,
  Row,
  Select,
  Table,
  Tag,
} from 'ant-design-vue'
import type { TablePaginationConfig, TableProps } from 'ant-design-vue/es/table'
import type { UnwrapRef } from 'vue'
import { useRoute } from 'vue-router'
import PopoverContent from './components/PopoverContent.vue'
import {
  annotationOptions,
  chrOptions,
  variantsColumns as columns,
  consColors,
  typeColors,
  typeOptions,
} from './const/index'
import { useViewVariantsListStore } from '@/stores'

interface FormState {
  q: string | undefined
  type: string | undefined
  chr: string | undefined
  pos: number | undefined
  end: number | undefined
  cons: string | undefined
}

const searchExample = 'chr1-431678-Multiallelic-SV->1251654>47926-2046-SV'
const route = useRoute()
const labelCol = { span: 6 }
const wrapperCol = { span: 18 }
const formState: UnwrapRef<FormState> = reactive({
  q: undefined,
  type: undefined,
  chr: undefined,
  pos: undefined,
  end: undefined,
  cons: undefined,
})

const viewVariantsListStore = useViewVariantsListStore()
const { data, pagination, loading } = storeToRefs(viewVariantsListStore)
const { refresh } = viewVariantsListStore
const query = ref()

async function handleSearch(current?: number | null) {
  const currentParam = typeof current === 'object' && current !== null ? null : current
  const searchParams = {
    current: currentParam || pagination?.current || 1,
    limit: pagination?.pageSize || 10,
    ...formState,
  }
  await refresh(searchParams)
}

const handleTableChange: TableProps['onChange'] = (
  pagination: TablePaginationConfig,
) => {
  const searchParams = {
    current: pagination.current || 1,
    limit: pagination.pageSize || 10,
    ...formState,
  }
  refresh(searchParams)
}

function handleSelectChange() {
  handleSearch()
}

async function handleSampleClick() {
  Object.assign(formState, { q: searchExample })
  await handleSearch()
}

onMounted(() => {
  window.addEventListener('keyup', (event) => {
    if (event.key === 'Enter') {
      handleSearch()
    }
  })
})

watch(
  () => route.query,
  async (newQuery) => {
    query.value = newQuery
    const currentValue = newQuery?.current
    const current = currentValue ? Number(currentValue) : currentValue
    delete newQuery.current
    Object.assign(formState, newQuery)
    await handleSearch(current)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  window.removeEventListener('keyup', handleSearch)
})
</script>

<template>
  <div class="db-page px-8 py-8">
    <div class="db-panel p-6 mb-6 text-right">
      <Form :model="formState" :label-col="labelCol" :wrapper-col="wrapperCol" @submit.prevent="handleSearch">
        <Row>
          <Col :span="8">
            <FormItem label="ID">
              <Input
                v-model:value="formState.q"
                allow-clear
                placeholder="Search VariantID/Gene"
              />
            </FormItem>
          </Col>
          <Col :span="8">
            <FormItem label="Type">
              <Select
                v-model:value="formState.type"
                :options="typeOptions"
                allow-clear
                @change="handleSelectChange"
              />
            </FormItem>
          </Col>
          <Col :span="8">
            <FormItem label="Consequence">
              <Select
                v-model:value="formState.cons"
                :options="annotationOptions"
                allow-clear
                @change="handleSelectChange"
              />
            </FormItem>
          </Col>
        </Row>

        <Row>
          <Col :span="8">
            <FormItem label="Chr">
              <Select
                v-model:value="formState.chr"
                :options="chrOptions"
                allow-clear
              />
            </FormItem>
          </Col>
          <Col :span="8">
            <FormItem label="Start" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
              <Input
                v-model:value="formState.pos"
                placeholder="Start"
                allow-clear
              />
            </FormItem>
          </Col>
          <Col :span="8">
            <FormItem label="End" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
              <Input
                v-model:value="formState.end"
                placeholder="End"
                allow-clear
              />
            </FormItem>
          </Col>
        </Row>
      </Form>
      <Button type="link" @click="handleSampleClick">
        <span class="!underline">Example</span>
      </Button>
      <Button type="primary" @click="handleSearch">
        Search
      </Button>
    </div>

    <div class="db-panel p-6">
      <Table
        :columns="columns"
        :data-source="data || []"
        :loading="loading"
        :scroll="{ x: 1040 }"
        :pagination="{
          ...pagination,
          showTotal: (total) => `Total ${total} items`,
        }"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'variant_id'">
            <RouterLink
              :to="{
                path: `/dataview/${encodeURIComponent(record.variant_id)}`,
                query: {
                  ...formState,
                  current: pagination?.current,
                },
              }"
              class="!underline"
            >
              <PopoverContent :title="column.title" :content="record.variant_id" :max-str-length="50" />
            </RouterLink>
          </template>
          <template v-else-if="column.key === 'variant_type'">
            <Tag :color="typeColors[record[column.key]]" :bordered="false">
              {{ record[column.key] }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'allele_freq'">
            {{ Number(record[column.key]).toPrecision(4) }}
          </template>
          <template v-else-if="column.key === 'consequence'">
            <Tag v-if="record[column.key] !== 'NA'" :color="consColors[record[column.key]]" :bordered="false">
              {{ record[column.key] }}
            </Tag>
            <div v-else>
              -
            </div>
          </template>
          <div v-else>
            {{ (!record[column.dataIndex] || record[column.dataIndex] === 'NA' || record[column.dataIndex] === 'N') ? '-' : record[column.dataIndex] }}
          </div>
        </template>
      </Table>
    </div>
  </div>
</template>

<style lang="css" scoped>
.db-page {
  min-height: calc(100vh - 80px);
  background: var(--bg-page);
}

.db-panel {
  border-radius: 16px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  box-shadow: var(--panel-shadow);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  overflow: hidden;
}

.ant-btn.ant-btn-primary {
  font-weight: 600;
  border: none !important;
  border-radius: 999px !important;
  padding-inline: 22px;
  color: #ffffff !important;
  background: var(--btn-primary-bg) !important;
}

.ant-btn.ant-btn-primary:hover {
  background: var(--btn-primary-hover-bg) !important;
}

.ant-tag {
  border-radius: 4px;
}

a,
a:visited {
  color: var(--accent);
}

a:hover {
  color: var(--accent-hover);
}

.ant-select .ant-select-selection-item {
  flex: none;
}
</style>
