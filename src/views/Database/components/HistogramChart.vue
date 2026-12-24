<script setup lang="ts">
import { defineProps, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import * as echarts from 'echarts'
import { useThemeStore } from '@/stores'

const props = defineProps<{
  lengthDistribution: { length: number, count: number }[]
}>()

const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

function processData(data: { length: number, count: number }[]) {
  if (!Array.isArray(data)) {
    throw new TypeError('Input must be an array')
  }

  const maxLength = Math.max(...data.map(item => item.length))

  const result = []

  for (let i = 0; i <= maxLength; i++) {
    const foundItem = data.find(item => item.length === i)

    result.push({
      length: i,
      count: foundItem ? foundItem.count : 0,
    })
  }

  return result
}

function renderChart(data: { length: number, count: number }[]) {
  if (!chartRef.value)
    return

  if (!chartInstance)
    chartInstance = echarts.init(chartRef.value)

  const dark = isDark.value
  const tooltipBg = dark ? '#091836' : '#FFFFFF'
  const tooltipBorder = dark ? 'rgba(165, 220, 255, 0.2)' : '#E2E8F0'
  const primaryText = dark ? '#F0F6FF' : '#0F172A'
  const axisNameColor = dark ? '#CBD5E1' : '#475569'
  const axisLabelColor = dark ? 'rgba(214, 230, 252, 0.72)' : '#64748B'
  const axisLineColor = dark ? 'rgba(165, 220, 255, 0.22)' : '#CBD5E1'
  const splitLineColor = dark ? 'rgba(165, 220, 255, 0.1)' : '#EDF2F7'

  const option = {
    tooltip: {
      trigger: 'item',
      backgroundColor: tooltipBg,
      borderColor: tooltipBorder,
      textStyle: {
        color: primaryText,
      },
    },
    dataZoom: [
      {
        type: 'inside',
        xAxisIndex: [0],
      },
      {
        type: 'slider',
        xAxisIndex: [0],
        top: '88%',
        height: 20,
        left: '10%',
        right: '10%',
        backgroundColor: dark ? 'rgba(11, 28, 61, 0.6)' : '#F8FAFC',
        borderColor: dark ? 'rgba(165, 220, 255, 0.18)' : '#E2E8F0',
        fillerColor: dark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(74, 120, 194, 0.15)',
        handleStyle: {
          color: dark ? '#5EEAD4' : '#4A78C2',
          borderColor: dark ? '#06122A' : '#FFFFFF',
        },
        moveHandleStyle: {
          color: dark ? 'rgba(94, 234, 212, 0.5)' : 'rgba(74, 120, 194, 0.45)',
        },
        dataBackground: {
          lineStyle: { color: dark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(74, 120, 194, 0.32)' },
          areaStyle: { color: dark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(74, 120, 194, 0.08)' },
        },
        selectedDataBackground: {
          lineStyle: { color: dark ? '#5EEAD4' : '#4A78C2' },
          areaStyle: { color: dark ? 'rgba(94, 234, 212, 0.2)' : 'rgba(74, 120, 194, 0.16)' },
        },
        textStyle: {
          color: axisLabelColor,
        },
      },
    ],
    grid: {
      top: '10%',
      left: '10%',
      right: '10%',
      bottom: '20%',
    },
    xAxis: {
      type: 'category',
      name: 'Copy number',
      nameLocation: 'end',
      nameTextStyle: {
        fontSize: 14,
        fontWeight: 500,
        fontFamily: 'Arial',
        color: axisNameColor,
      },
      nameGap: 10,
      data: data.map(item => item.length.toString()),
      boundaryGap: true,
      axisLine: {
        lineStyle: {
          color: axisLineColor,
        },
      },
      axisTick: {
        lineStyle: {
          color: axisLineColor,
        },
      },
      axisLabel: {
        interval: data.length < 20 ? 3 : (data.length > 40 ? 10 : 5),
        color: axisLabelColor,
      },
    },
    yAxis: {
      type: 'value',
      name: 'Allele count',
      nameLocation: 'center',
      nameGap: 50,
      nameRotate: 90,
      nameTextStyle: {
        fontSize: 14,
        fontWeight: 500,
        fontFamily: 'Arial',
        color: axisNameColor,
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: axisLineColor,
        },
      },
      axisTick: {
        lineStyle: {
          color: axisLineColor,
        },
      },
      axisLabel: {
        color: axisLabelColor,
      },
      splitLine: {
        lineStyle: {
          color: splitLineColor,
        },
      },
    },
    series: [
      {
        name: 'Copy number',
        type: 'bar',
        data: data.map(item => item.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(
            0,
            0,
            0,
            1,
            dark
              ? [
                  { offset: 0, color: '#5EEAD4' },
                  { offset: 1, color: '#0EA5E9' },
                ]
              : [
                  { offset: 0, color: '#4A78C2' },
                  { offset: 1, color: '#7EA4E0' },
                ],
          ),
          borderRadius: [4, 4, 0, 0],
        },
        emphasis: {
          itemStyle: {
            color: new echarts.graphic.LinearGradient(
              0,
              0,
              0,
              1,
              dark
                ? [
                    { offset: 0, color: '#99F6E4' },
                    { offset: 1, color: '#38BDF8' },
                  ]
                : [
                    { offset: 0, color: '#3B63B0' },
                    { offset: 1, color: '#628ED4' },
                  ],
            ),
          },
        },
        barWidth: '50%',
        barMaxWidth: 64,
      },
    ],
  }

  chartInstance.setOption(option)
}

function handleResize() {
  chartInstance?.resize()
}

watch([() => props.lengthDistribution, isDark], ([newData]) => {
  const data = processData(newData)
  renderChart(data)
})

onMounted(() => {
  const data = processData(props.lengthDistribution)
  renderChart(data)
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<template>
  <div class="chart-container">
    <div ref="chartRef" class="histogram-chart" style="height: 100%; width: 100%;" />
  </div>
</template>

<style scoped>
.chart-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

.histogram-chart {
  display: flex;
  justify-content: center;
}
</style>
