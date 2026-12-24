<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Button,
  Col,
  Form,
  FormItem,
  InputSearch,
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
  typeColors,
  typeOptions,
  chrOptions,
  eqtlColumns as columns,
} from './const/index'
import { usePramsEqtlStore, useViewEqtlStore } from '@/stores'

interface FormState {
  q: string | undefined
  type: string | undefined
  chr: string | undefined
  pos: number | undefined
  end: number | undefined
  cons: string | undefined
}

const route = useRoute()
const labelCol = { span: 6 }
const wrapperCol = { span: 18 }
const formState: UnwrapRef<FormState> = reactive({
  q: undefined,
  type: undefined,
  chr: undefined,
})

const viewEqtlStore = useViewEqtlStore()
const { data, pagination } = storeToRefs(viewEqtlStore)
const { refresh } = viewEqtlStore
const dateEqtlStore = usePramsEqtlStore()
const query = ref()

function storeGeneInfo(record: any) {
  dateEqtlStore.setGeneInfo({
    gene_id: record.gene_id,
    chr: record.chr,
    pos: record.pos,
    gene: record.gene,
    variant_id: record.variant_id,
    variant_type: record.variant_type,
    pvalue: record.pvalue,
    pvalue_thresh: record.pvalue_thresh,
    beta: record.beta,
    se: record.se,
  })
}


async function handleSearch() {
  const searchParams = {
    current: pagination?.current || 1,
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
    Object.assign(formState, newQuery)
    await handleSearch()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  window.removeEventListener('keyup', handleSearch)
})

const formatPvalue = (pvalue) => {
  if (pvalue === 'NA' || pvalue === 'N') return '-';
  return Number(pvalue).toExponential(3);
};

const formatNumber = (value) => {
  if (value === 'NA' || value === 'N') return '-';
  return Number(value).toFixed(4);
};

</script>

<template>
  <div class="db-page px-8 py-8">
    <div class="db-panel p-6 mb-6 text-right">
      <Form :model="formState" :label-col="labelCol" :wrapper-col="wrapperCol" @submit.prevent="handleSearch">
        <Row>
          <Col :span="8">
            <FormItem label="ID">
              <InputSearch
                v-model:value="formState.q"
                allow-clear
                placeholder="Search geneID/gene/VariantID"
              />
            </FormItem>
          </Col>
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
            <FormItem label="Type">
              <Select
                v-model:value="formState.type"
                :options="typeOptions"
                allow-clear
                @change="handleSelectChange"
              />
            </FormItem>
          </Col>
        </Row>
      </Form>
      <Button type="primary" @click="handleSearch">
        Search
      </Button>
    </div>

    <div class="db-panel p-6">
      <Table
        :columns="columns"
        :data-source="data"
        :scroll="{ x: 1160 }"
        :pagination="{
          ...pagination,
          showTotal: (total) => `Total ${total} items`,
        }"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'gene_id'">
            <RouterLink
              :to="{
                path: `/EqtlPlot/${record.gene_id}`,
                query: {
                  ...formState,
                },
              }"
              class="!underline"
              @click="storeGeneInfo(record)"
            >
              <PopoverContent :title="column.title" :content="record[column.key]" :max-str-length="24" />
            </RouterLink>
          </template>
          <template v-else-if="column.key === 'variant_id'">
            <PopoverContent :title="column.title" :content="record[column.key]" :max-str-length="30" />
          </template>
          <template v-else-if="column.key === 'variant_type'">
            <Tag :color="typeColors[record[column.key]]" :bordered="false">
              {{ record[column.key] }}
            </Tag>
          </template>
          <span v-else class="cell-nowrap">
            {{
              column.key === 'pvalue' || column.key === 'pvalue_thresh'
                ? formatPvalue(record[column.key])
                : column.key === 'beta' || column.key === 'se'
                  ? formatNumber(record[column.key])
                  : record[column.key]
            }}
          </span>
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

.cell-nowrap {
  white-space: nowrap;
}

.ant-btn.ant-btn-primary {
  font-weight: 600;
  border: none !important;
  border-radius: 6px !important;
  padding-inline: 22px;
  color: #ffffff !important;
  background: var(--btn-primary-bg) !important;
}

.ant-btn.ant-btn-primary:hover {
  background: var(--btn-primary-hover-bg) !important;
}

:deep(.ant-input-search-button) {
  border-radius: 0 6px 6px 0 !important;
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
</style>
