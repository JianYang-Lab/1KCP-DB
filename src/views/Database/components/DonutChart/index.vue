<script>
import { defineComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import * as echarts from 'echarts'
import { useThemeStore } from '@/stores'

export default defineComponent({
  name: 'DonutChart',
  props: {
    data: {
      type: Array,
      required: true,
      default: () => [],
    },
    title: {
      type: String,
      default: '',
    },
    subTitle: {
      type: String,
      default: '',
    },
    centerText: {
      type: String,
      default: '',
    },
    centerSubtext: {
      type: String,
      default: '',
    },
    colors: {
      type: Array,
      default: () => ['#5470C6', '#91CC75', '#FAC858', '#EE6666', '#73C0DE'],
    },
    config: {
      type: Object,
      default: () => ({ width: '500px', height: '300px' }),
    },
    legend: {
      type: Object,
      default: () => ({
        orient: 'horizontal',
        bottom: '0%',
      }),
    },
  },
  setup(props) {
    const chartRef = ref(null)
    let chartInstance = null
    const themeStore = useThemeStore()
    const { isDark } = storeToRefs(themeStore)

    // 更新图表
    const updateChart = () => {
      const dark = isDark.value
      const primaryText = dark ? '#F0F6FF' : '#0F172A'
      const legendText = dark ? 'rgba(226, 238, 255, 0.85)' : '#475569'
      const secondaryText = dark ? 'rgba(214, 230, 252, 0.72)' : '#64748B'
      const inactiveColor = dark ? 'rgba(214, 230, 252, 0.35)' : '#CBD5E1'
      const tooltipBg = dark ? '#091836' : '#FFFFFF'
      const tooltipBorder = dark ? 'rgba(165, 220, 255, 0.2)' : '#E2E8F0'

      const option = {
        title: {
          text: props.centerText,
          subtext: props.centerSubtext,
          left: 'center',
          top: props.centerSubtext ? '31%' : '36%',
          itemGap: 4,
          textStyle: {
            fontSize: 18,
            fontWeight: 600,
            fontFamily: 'Poppins, Inter, sans-serif',
            color: primaryText,
          },
          subtextStyle: {
            fontSize: 11,
            color: secondaryText,
          },
        },
        tooltip: {
          trigger: 'item',
          backgroundColor: tooltipBg,
          borderColor: tooltipBorder,
          textStyle: {
            color: primaryText,
          },
          formatter(params) {
            return `${params.name}: ${params.value.toPrecision(4)}`
          },
        },
        legend: {
          icon: 'roundRect',
          itemWidth: 12,
          itemHeight: 8,
          itemGap: 18,
          inactiveColor,
          ...props.legend,
          textStyle: {
            color: legendText,
            fontSize: 12,
            ...props.legend?.textStyle,
          },
        },
        series: [
          {
            name: 'Data',
            type: 'pie',
            radius: ['50%', '68%'],
            center: ['50%', '42%'],
            avoidLabelOverlap: false,
            label: {
              show: false,
              position: 'center',
            },
            emphasis: {
              scale: true,
              scaleSize: 4,
              label: {
                show: !props.centerText,
                fontSize: '16',
                fontWeight: '600',
                color: primaryText,
              },
            },
            labelLine: {
              show: false,
            },
            data: props.data,
            color: props.colors,
          },
        ],
      }

      if (chartInstance)
        chartInstance.setOption(option)
    }

    // 初始化图表
    const initChart = () => {
      if (chartRef.value) {
        chartInstance = echarts.init(chartRef.value)
        updateChart()
      }
    }

    // 销毁图表实例
    const destroyChart = () => {
      if (chartInstance) {
        chartInstance.dispose()
        chartInstance = null
      }
    }

    watch(
      [() => props.data, () => props.colors, () => props.centerText, () => props.centerSubtext, isDark],
      () => {
        updateChart()
      },
      { deep: true },
    )

    onMounted(() => {
      initChart()
    })

    onBeforeUnmount(() => {
      destroyChart()
    })

    return {
      chartRef,
      config: props.config,
    }
  },
})
</script>

<template>
  <div ref="chartRef" :style="{ width: config.width, height: config.height }" />
</template>
