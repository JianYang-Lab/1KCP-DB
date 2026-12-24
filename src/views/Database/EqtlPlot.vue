<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CheckOutlined, CopyOutlined, RollbackOutlined } from '@ant-design/icons-vue'
import { Button, Card, Descriptions, DescriptionsItem, Tag } from 'ant-design-vue'
import LocusZoomPlot from './components/LocusZoom.vue'
import PopoverContent from './components/PopoverContent.vue'
import { typeColors } from './const/index'
import { usePramsEqtlStore } from '@/stores'
import { copyToClipboard } from '@/utils/copy'

const dataEqtlStore = usePramsEqtlStore()
const info = computed(() => dataEqtlStore.geneInfo)
const route = useRoute()
const router = useRouter()

const isCopy = ref(true)
const gene_id = route.params.gene_id
const chr = info.value.chr || null
const pos = info.value.pos ? Number(info.value.pos) : null

function handleCopy() {
  if (info.value) {
    copyToClipboard(info.value.gene_id, isCopy)
  }
}

const formattedPvalue = computed(() => {
  return info.value.pvalue ? Number.parseFloat(info.value.pvalue).toExponential(3) : info.value.pvalue
})

function handleBack(event) {
  if (event.state) {
    const urlParams = new URLSearchParams(event.state.forward.split('?')[1])
    const queryObject = {}
    urlParams.forEach((value, key) => {
      queryObject[key] = value
    })
    router.replace({
      path: '/eqtls',
      query: {
        ...queryObject,
      },
    })
  }
}

onMounted(() => {
  window.addEventListener('popstate', handleBack)
})

const summaryInfoList = [
  { key: 'gene', label: 'Gene' },
  { key: 'variant_id', label: 'Variant ID' },
  { key: 'variant_type', label: 'Type' },
  { key: 'chr', label: 'Chr' },
  { key: 'pos', label: 'Pos' },
  { key: 'pvalue', label: 'P-value' },
]

const variantInfoCards = [
  {
    title: 'Summary',
    data: summaryInfoList,
  },
]
</script>

<template>
  <div class="eqtl-plot-page w-full min-h-[calc(100vh-80px)] pt-6 pb-12">
    <div class="eqtl-container max-w-[1440px] mx-auto px-9">
      <div class="flex justify-between items-center mb-4">
        <div class="flex items-center gap-2.5 font-Poppins font-semibold text-[20px] text-[var(--text-heading)]">
          <span>{{ info?.gene_id || gene_id }}</span>
          <CopyOutlined
            v-if="isCopy"
            class="cursor-pointer text-[16px] opacity-80 hover:opacity-100 transition-opacity"
            :style="{ color: 'var(--accent)' }"
            @click="handleCopy"
          />
          <CheckOutlined v-else class="text-[16px]" :style="{ color: 'var(--accent)' }" />
        </div>
        <RouterLink
          :to="{
            path: `/eqtls`,
            query: {
              ...route.query,
            },
          }"
        >
          <Button type="link" class="!underline !px-1">
            <div class="flex gap-1.5 items-center">
              <RollbackOutlined />
              <span>Back to list</span>
            </div>
          </Button>
        </RouterLink>
      </div>

      <Card v-for="(curCard, index) in variantInfoCards" :key="index" class="eqtl-card">
        <Descriptions
          :column="3"
          :colon="false"
          size="small"
          :label-style="{ color: 'var(--text-muted)', minWidth: '82px' }"
          :content-style="{ color: 'var(--text-primary)', fontWeight: 500 }"
          :title="curCard.title"
        >
          <DescriptionsItem v-for="item in curCard.data" :key="item.key" :label="item.label">
            <Tag
              v-if="item.key === 'variant_type' && info?.[item.key]"
              :color="typeColors[info[item.key]]"
              :bordered="false"
              class="!rounded"
            >
              {{ info[item.key] }}
            </Tag>
            <span v-else-if="item.key === 'pos' || item.key === 'pvalue'" class="tabular-nums">
              {{ item.key === 'pvalue' ? (formattedPvalue || '-') : (info?.[item.key] ?? '-') }}
            </span>
            <PopoverContent
              v-else
              :title="item.label"
              :content="info?.[item.key]"
              :max-str-length="30"
            />
          </DescriptionsItem>
        </Descriptions>
      </Card>

      <div class="mt-5">
        <Card title="LocusZoom Plot" class="eqtl-card">
          <LocusZoomPlot :gene_id="gene_id" :chr="chr" :pos="pos" :gene-info="info" />
        </Card>
      </div>
    </div>
  </div>
</template>

<style scoped>
.eqtl-plot-page {
  background: var(--bg-page);
  color: var(--text-primary);
}

.eqtl-card {
  border-radius: 12px;
  border-color: var(--border-color);
  box-shadow: var(--panel-shadow);
}
</style>
