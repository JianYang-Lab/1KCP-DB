<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Button, Card, Descriptions, DescriptionsItem, Popover, Slider, Tag } from 'ant-design-vue'
import { useRoute, useRouter } from 'vue-router'
import { CheckOutlined, CopyOutlined, QuestionCircleFilled, RollbackOutlined } from '@ant-design/icons-vue'
import Graph from './components/Graph.vue'
import DonutChart from './components/DonutChart/index.vue'
import PopoverContent from './components/PopoverContent.vue'
import HistogramChart from './components/HistogramChart.vue'
import { consColors, typeColors } from './const/index'
import { VariantsAPI } from '@/apis'
import { useThemeStore } from '@/stores'
import { copyToClipboard } from '@/utils/copy'

const route = useRoute()
const router = useRouter()
const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)
const variant_id = route.params.variant_id as string
const info = ref<VariantsAPI.ElementResult>()
const isCopy = ref<boolean>(true)
const nodeRadius = ref<number>(2)

const genoRateColors = computed(() => (isDark.value ? ['#5EEAD4', '#24344D'] : ['#2A9D8F', '#E8EEF5']))
const alleleFreqColors = computed(() => (isDark.value ? ['#FB7185', '#38BDF8'] : ['#E06C75', '#4A78C2']))

const hasRightPanel = computed(() => {
  const hasGraph = Boolean(info.value?.graph && info.value?.graph !== 'NA')
  const hasHist = Boolean(info.value?.length_distribution && info.value?.length_distribution !== 'NA')
  return hasGraph || hasHist
})

const direction = computed(() => (hasRightPanel.value ? 'column' : 'row'))

const nodeCount = computed(() => info.value?.graph?.nodes?.length ?? 0)
const edgeCount = computed(() => info.value?.graph?.links?.length ?? 0)

function formatPercent(value?: number) {
  if (value === undefined || value === null || Number.isNaN(Number(value)))
    return ''
  const pct = Number(value) * 100
  if (pct === 0)
    return '0%'
  if (pct >= 99.95)
    return `${pct.toFixed(1)}%`
  if (pct < 0.1)
    return `${pct.toPrecision(2)}%`
  return `${pct.toFixed(1)}%`
}

const genoRateText = computed(() => formatPercent(info.value?.geno_rate))
const alleleFreqText = computed(() => formatPercent(info.value?.allele_freq))

const genoRateChartData = computed(() => [
  {
    value: info.value?.geno_rate,
    name: 'Genotyping',
  },
  {
    value: 1 - (info.value?.geno_rate ?? 0),
    name: 'Missing',
  },
])

const alleleFreqChartData = computed(() => [
  {
    value: info.value?.allele_freq,
    name: 'ALT',
  },
  {
    value: 1 - (info.value?.allele_freq ?? 0),
    name: 'REF',
  },
])

const summaryInfoList = [
  { key: 'rs_id', label: 'rsID' },
  { key: 'variant_type', label: 'Type' },
  { key: 'chr', label: 'Chr' },
  { key: 'pos', label: 'Pos' },
  { key: 'end', label: 'End' },
  { key: 'variant_size', label: 'Size' },
]

const annotationInfoList = [
  { key: 'gene', label: 'Gene' },
  { key: 'consequence', label: 'Consequence' },
  { key: 'ref_sequence', label: 'Ref Sequence' },
  { key: 'alt_sequence', label: 'Alt Sequence' },
  { key: 'ref_path', label: 'Ref Path' },
  { key: 'alt_path', label: 'Alt Path' },
]

const variantInfoCards = [
  { title: 'Summary', data: summaryInfoList },
  { title: 'Annotation', data: annotationInfoList },
]

function parseLengthDistribution(data: string) {
  try {
    const parsedData = JSON.parse(data)
    return Object.entries(parsedData).map(([length, count]) => ({
      length: Number(length),
      count: Number(count),
    }))
  }
  catch (error) {
    console.error('Invalid data format:', error)
    return []
  }
}

function handleCopy() {
  copyToClipboard(info.value?.variant_id, isCopy)
}

function handleBack(event: PopStateEvent) {
  if (event.state) {
    const urlParams = new URLSearchParams(event.state.forward.split('?')[1])
    const queryObject: Record<string, string> = {}
    urlParams.forEach((value, key) => {
      queryObject[key] = value
    })
    router.replace({
      path: '/variants',
      query: {
        ...queryObject,
      },
    })
  }
}

onMounted(() => {
  window.addEventListener('popstate', handleBack)
})

onMounted(async () => {
  const data = await VariantsAPI.getVariantInfo({ variant_id })
  info.value = data
  nodeRadius.value = data?.graph?.nodes?.length > 1000 ? 2 : (data?.graph?.nodes?.length < 20 ? 15 : 4)
})
</script>

<template>
  <div class="dataview-page w-full min-h-[calc(100vh-80px)] pt-6 pb-12">
    <div class="max-w-[1440px] mx-auto px-9">
      <!-- Page header -->
      <div class="flex justify-between items-center mb-5">
        <div class="flex items-center gap-2.5 font-Poppins font-semibold text-[20px] text-[var(--text-heading)]">
          <Popover v-if="info?.variant_id?.length > 60">
            <template #content>
              <div class="max-w-[420px] break-all">
                {{ info?.variant_id }}
              </div>
            </template>
            <span class="cursor-default">{{ info?.variant_id?.substring(0, 48) }}...</span>
          </Popover>
          <span v-else>{{ info?.variant_id || variant_id }}</span>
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
            path: `/variants`,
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

      <!-- Top metadata row -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card
          v-for="(curCard, index) in variantInfoCards"
          :key="index"
          :title="curCard.title"
          class="card-rounded"
        >
          <Descriptions
            :column="2"
            :colon="false"
            size="small"
            :label-style="{ color: 'var(--text-muted)', minWidth: '94px' }"
            :content-style="{ color: 'var(--text-primary)', fontWeight: 500 }"
          >
            <DescriptionsItem v-for="item in curCard.data" :key="item.key" :label="item.label">
              <Tag
                v-if="item.key === 'variant_type' && info?.[item.key] && info?.[item.key] !== 'NA'"
                :color="typeColors[info[item.key]]"
                :bordered="false"
                class="!rounded"
              >
                {{ info[item.key] }}
              </Tag>
              <Tag
                v-else-if="item.key === 'consequence' && info?.[item.key] && info?.[item.key] !== 'NA'"
                :color="consColors[info[item.key]]"
                :bordered="false"
                class="!rounded"
              >
                {{ info[item.key] }}
              </Tag>
              <span v-else-if="['pos', 'end', 'variant_size'].includes(item.key)" class="tabular-nums">
                {{ info?.[item.key] ?? '-' }}
              </span>
              <PopoverContent v-else :title="item.label" :content="info?.[item.key]" :max-str-length="18" />
            </DescriptionsItem>
          </Descriptions>
        </Card>
      </div>

      <!-- Bottom visualization row -->
      <div class="viz-row flex gap-4 mt-4">
        <!-- Left column: Donut metrics -->
        <div
          v-if="info?.geno_rate !== undefined || info?.allele_freq !== undefined"
          class="flex gap-4"
          :class="direction === 'column' ? 'w-[320px] shrink-0 flex-col' : 'flex-1 flex-row'"
        >
          <Card
            v-if="info?.geno_rate !== undefined"
            title="Genotyping Rate"
            class="card-rounded flex-1 flex flex-col"
            :body-style="{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 16px' }"
          >
            <DonutChart
              :data="genoRateChartData"
              title="Genotyping Rate"
              :center-text="genoRateText"
              center-subtext="Genotyped"
              :colors="genoRateColors"
              :config="{ width: '100%', height: '210px' }"
            />
          </Card>
          <Card
            v-if="info?.allele_freq !== undefined"
            title="Allele Frequency"
            class="card-rounded flex-1 flex flex-col"
            :body-style="{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 16px' }"
          >
            <DonutChart
              :data="alleleFreqChartData"
              title="Allele Frequency"
              :center-text="alleleFreqText"
              center-subtext="ALT Freq"
              :colors="alleleFreqColors"
              :config="{ width: '100%', height: '210px' }"
            />
          </Card>
        </div>

        <!-- Right column: Pangenome Graph & Histogram -->
        <div v-if="hasRightPanel" class="flex-1 min-w-0 flex flex-col gap-4">
          <Card
            v-if="info?.graph && info?.graph !== 'NA'"
            class="card-rounded flex-1 flex flex-col"
            :body-style="{ flex: 1, width: '100%', minHeight: '440px', padding: '16px 20px' }"
          >
            <template #title>
              <div class="inline-flex items-center gap-2">
                <span>Pangenome Visualization</span>
                <Popover
                  :overlay-style="{ width: '460px' }"
                  :overlay-inner-style="{ padding: '16px 20px' }"
                >
                  <template #title>
                    <div class="leading-6 font-normal text-sm">
                      <div>The pangenome subgraph surrounding this variant is visualized using the fast multipole multilevel graph layout algorithm. Nodes fall into three categories:</div>
                      <div class="mt-1">• REF: nodes traversed by the reference allele.</div>
                      <div>• ALT: nodes traversed by the alternative allele.</div>
                      <div>• Others: nodes not traversed by either allele.</div>
                    </div>
                  </template>
                  <QuestionCircleFilled class="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors text-[14px] cursor-pointer" />
                </Popover>
              </div>
            </template>

            <template #extra>
              <div class="graph-toolbar">
                <div class="graph-stat">
                  <span class="graph-stat-label">Nodes</span>
                  <span class="graph-stat-value">{{ nodeCount }}</span>
                </div>
                <span class="graph-toolbar-sep" aria-hidden="true" />
                <div class="graph-stat">
                  <span class="graph-stat-label">Edges</span>
                  <span class="graph-stat-value">{{ edgeCount }}</span>
                </div>
                <span class="graph-toolbar-sep" aria-hidden="true" />
                <div class="graph-size-control">
                  <span class="graph-stat-label">Node size</span>
                  <div class="w-[104px]">
                    <Slider v-model:value="nodeRadius" class="node-size-slider !my-0" />
                  </div>
                  <span class="graph-stat-value w-[22px] text-right">{{ nodeRadius }}</span>
                </div>
              </div>
            </template>

            <div class="w-full h-full min-h-[420px]">
              <Graph :graph-data="info?.graph" :node-radiu="nodeRadius" />
            </div>
          </Card>

          <Card
            v-if="info?.length_distribution && info?.length_distribution !== 'NA'"
            title="Size Distribution"
            class="card-rounded flex-1 flex flex-col"
            :body-style="{ flex: 1, minHeight: '340px', display: 'flex', justifyItems: 'center' }"
          >
            <HistogramChart :length-distribution="parseLengthDistribution(info?.length_distribution)" />
          </Card>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dataview-page {
  background: var(--bg-page);
  color: var(--text-primary);
}

.card-rounded {
  border-radius: 12px;
  border-color: var(--border-color);
  box-shadow: var(--panel-shadow);
}

.viz-row {
  min-height: 520px;
}

.graph-toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 13px;
}

.graph-stat {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
}

.graph-stat-label {
  color: var(--text-muted);
  font-weight: 400;
}

.graph-stat-value {
  color: var(--text-heading);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.graph-toolbar-sep {
  width: 1px;
  height: 14px;
  background-color: var(--border-color);
}

.graph-size-control {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

:deep(.node-size-slider .ant-slider-rail) {
  background-color: var(--slider-rail) !important;
}

:deep(.node-size-slider:hover .ant-slider-rail) {
  background-color: var(--slider-rail-hover) !important;
}

:deep(.node-size-slider .ant-slider-track) {
  background: var(--slider-track) !important;
}

:deep(.node-size-slider:hover .ant-slider-track) {
  background: var(--slider-track-hover) !important;
}

:deep(.node-size-slider .ant-slider-handle::after) {
  background-color: var(--slider-handle-bg) !important;
  box-shadow: 0 0 0 2px var(--slider-handle-ring) !important;
}

:deep(.node-size-slider:hover .ant-slider-handle::after),
:deep(.node-size-slider .ant-slider-handle:hover::after),
:deep(.node-size-slider .ant-slider-handle:focus::after) {
  box-shadow: 0 0 0 3px var(--slider-handle-ring-hover) !important;
}
</style>
