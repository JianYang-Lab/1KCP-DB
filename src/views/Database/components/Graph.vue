<script setup lang="ts">
import * as echarts from 'echarts'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useThemeStore } from '@/stores'

interface NodeValue {
  'Allele frequency': number
  'Annotation': string[]
  'Length': number
  'Sequence': string
  'Status': string
}

interface GraphNode {
  category: string
  id: string | number
  name: string
  value: NodeValue
  x: number
  y: number
}

interface GraphData {
  nodes: GraphNode[]
  links: { source: string | number, target: string | number }[]
}

const props = defineProps<{
  graphData: GraphData
  nodeRadiu: number
}>()

const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

const chart = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

const darkStatusColors: Record<string, string> = {
  REF: '#38BDF8',
  ALT: '#FB7185',
  NA: '#475569',
  Others: '#64748B',
}

const lightStatusColors: Record<string, string> = {
  REF: '#3B6BC4',
  ALT: '#D95B66',
  NA: '#94A3B8',
  Others: '#8C9BB0',
}

function getNodeColor(status: string, dark: boolean): string {
  const palette = dark ? darkStatusColors : lightStatusColors
  return palette[status] || '#64748B'
}

function updateChart(graphData: GraphData, nodeRadiu: number) {
  if (!chartInstance || !chart.value || !graphData)
    return

  const dark = isDark.value
  const palette = dark ? darkStatusColors : lightStatusColors
  const primaryText = dark ? '#F0F6FF' : '#0F172A'
  const legendText = dark ? 'rgba(226, 238, 255, 0.85)' : '#475569'
  const inactiveColor = dark ? 'rgba(214, 230, 252, 0.35)' : '#CBD5E1'
  const tooltipBg = dark ? '#091836' : '#FFFFFF'
  const tooltipBorder = dark ? 'rgba(165, 220, 255, 0.2)' : '#E2E8F0'
  const edgeColor = dark ? 'rgba(148, 197, 255, 0.42)' : 'rgba(74, 100, 140, 0.58)'
  const edgeHighlightColor = dark ? 'rgba(94, 234, 212, 0.9)' : 'rgba(59, 107, 196, 0.92)'
  const nodeBorderColor = dark ? 'rgba(6, 18, 42, 0.7)' : '#FFFFFF'
  const nodeBorderWidth = nodeRadiu >= 8 ? 1.5 : 0

  const statuses = [...new Set(graphData.nodes.map(node => node.value.Status))]

  const categories = statuses.map(status => ({
    name: status,
    itemStyle: {
      color: palette[status] || '#64748B',
    },
  }))

  const option = {
    tooltip: {
      backgroundColor: tooltipBg,
      borderColor: tooltipBorder,
      textStyle: {
        color: primaryText,
      },
      formatter(params: any) {
        if (params.dataType === 'node') {
          const data = params.data
          const annotations = data.value.Annotation || []
          return `ID: ${data.id}<br/>
            Sequence: ${data.value.Sequence}<br/>
            Length: ${data.value.Length}<br/>
            Allele frequency: ${data.value['Allele frequency']}<br/>
            Status: ${data.value.Status}<br/>
            Annotation: ${annotations.length ? annotations.join(', ') : 'NA'}<br/>
          `
        }
        return ''
      },
    },
    legend: {
      data: statuses,
      top: '0%',
      right: '0%',
      icon: 'circle',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 16,
      inactiveColor,
      textStyle: {
        color: legendText,
        fontSize: 12,
      },
    },
    animationDurationUpdate: 200,
    animationEasingUpdate: 'quinticInOut',
    series: [
      {
        type: 'graph',
        data: graphData.nodes.map(node => ({
          ...node,
          x: node.x || 0,
          y: node.y || 0,
          itemStyle: {
            color: getNodeColor(node.value.Status, dark),
            borderColor: nodeBorderColor,
            borderWidth: nodeBorderWidth,
          },
        })),
        links: graphData.links.map(link => ({
          source: link.source.toString(),
          target: link.target.toString(),
          lineStyle: {
            color: edgeColor,
            width: 1,
            curveness: 0,
          },
        })),
        categories,
        roam: true,
        nodeScaleRatio: 0,
        draggable: true,
        label: { show: false },
        symbolSize: [nodeRadiu, nodeRadiu],
        lineStyle: {
          color: edgeColor,
          width: 1,
          curveness: 0.1,
        },
        emphasis: {
          focus: 'adjacency',
          lineStyle: {
            color: edgeHighlightColor,
            width: 2.5,
          },
          label: { show: false },
        },
        scaleLimit: { min: 0.1, max: 100 },
      },
    ],
  }

  chartInstance.setOption(option)
}

function initChart() {
  if (!chart.value)
    return
  chartInstance = echarts.init(chart.value)
  updateChart(props.graphData, props.nodeRadiu)
}

function destroyChart() {
  if (chartInstance) {
    chartInstance.dispose()
    chartInstance = null
  }
}

watch(
  [() => props.graphData, isDark],
  ([newGraphData]) => {
    updateChart(newGraphData, props.nodeRadiu)
  },
  { deep: true },
)

watch(
  () => props.nodeRadiu,
  (newNodeRadius, oldNodeRadius) => {
    const crossedThreshold = (newNodeRadius >= 8) !== ((oldNodeRadius ?? 0) >= 8)
    if (crossedThreshold) {
      updateChart(props.graphData, newNodeRadius)
      return
    }
    chartInstance?.setOption({
      series: [
        {
          symbolSize: [newNodeRadius, newNodeRadius],
        },
      ],
    })
  },
)

function resizeChart() {
  if (chartInstance && chart.value) {
    const width = chart.value.clientWidth
    const height = chart.value.clientHeight
    if (width > 0 && height > 0)
      chartInstance.resize({ width, height })
  }
}

onMounted(() => {
  initChart()
  window.addEventListener('resize', resizeChart)
  if (chart.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      resizeChart()
    })
    resizeObserver.observe(chart.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart)
  resizeObserver?.disconnect()
  resizeObserver = null
  destroyChart()
})
</script>

<template>
  <div ref="chart" class="graph-chart w-full h-full" />
</template>
