<script setup lang="ts">
import { Graph } from '@antv/x6'
import { getTeleport, register } from '@antv/x6-vue-shape'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import Node from './Node.vue'
import { useThemeStore } from '@/stores'

const props = defineProps<{
  data: {
    canvas: {
      width: number
      height: number
    }
    nodes: {
      name: string
      x: number
      y: number
      width: number
      height: number
    }[]
    edges: [string, string][]
  }
}>()

const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

const dagContainer = ref<HTMLDivElement | null>(null)
let graphInstance: Graph | null = null

register({
  shape: 'vueNode',
  component: Node,
})

const TeleportContainer = getTeleport()

function getEdgeColors(dark: boolean) {
  return dark
    ? {
        stroke: 'rgba(94, 234, 212, 0.45)',
        marker: 'rgba(94, 234, 212, 0.75)',
      }
    : {
        stroke: 'rgba(15, 118, 110, 0.42)',
        marker: 'rgba(15, 118, 110, 0.72)',
      }
}

function updateEdgeTheme(dark: boolean) {
  if (!graphInstance)
    return
  const colors = getEdgeColors(dark)
  for (const edge of graphInstance.getEdges()) {
    edge.attr('line/stroke', colors.stroke)
    edge.attr('line/targetMarker/fill', colors.marker)
    edge.attr('line/targetMarker/stroke', colors.marker)
  }
}

watch(isDark, (dark) => {
  updateEdgeTheme(dark)
})

onMounted(() => {
  const { canvas, nodes, edges } = props.data
  if (nodes.length === 0 || edges.length === 0 || !dagContainer.value)
    return

  const graph = new Graph({
    container: dagContainer.value,
    width: canvas.width + 1,
    height: canvas.height + 1,
    interacting: false,
  })
  graphInstance = graph

  for (const node of nodes) {
    graph.addNode({
      id: node.name,
      x: node.x,
      y: node.y,
      width: node.width,
      height: node.height,
      label: node.name,
      shape: 'vueNode',
      data: {
        name: node.name,
      },
    })
  }

  const colors = getEdgeColors(isDark.value)
  for (const edge of edges) {
    graph.addEdge({
      source: edge[0],
      target: edge[1],
      shape: 'edge',
      attrs: {
        line: {
          stroke: colors.stroke,
          strokeWidth: 1.5,
          targetMarker: {
            name: 'classic',
            size: 7,
            fill: colors.marker,
            stroke: colors.marker,
          },
        },
      },
    })
  }
})

onBeforeUnmount(() => {
  graphInstance?.dispose()
  graphInstance = null
})
</script>

<template>
  <div ref="dagContainer" />
  <TeleportContainer />
</template>
