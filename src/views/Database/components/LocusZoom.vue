<script setup lang="ts">
import { computed, defineProps, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import LocusZoom from 'locuszoom'
import 'locuszoom/dist/locuszoom.css'
import { EqtlAPI } from '@/apis'
import { useThemeStore } from '@/stores'

const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

interface GeneInfo {
  gene_id: string
  gene: string
  chr: string
  pos: number
  variant_id: string
  variant_type: string
  pvalue: string
  pvalue_thresh: string
  beta: string
  se: string
}

const props = defineProps({
  gene_id: {
    type: String,
    required: true,
  },
  chr: {
    type: String,
    required: true,
  },
  pos: {
    type: Number,
    required: true,
  },
  geneInfo: {
    type: Object as () => GeneInfo, // 使用类型断言来声明 geneInfo 的类型
    required: true,
  },
})

const DARK_PLOT_THEME = {
  innerBorder: 'rgba(186, 222, 255, 0.32)',
  significanceStroke: 'rgba(203, 216, 236, 0.48)',
  recombStroke: '#38BDF8',
  leadVariantColor: '#E879F9',
  ldBinColors: ['#6C8CFF', '#38E8F8', '#4ADE80', '#FDE047', '#FF6B6B'],
  missingLdColor: '#B8C7DC',
  geneFill: '#7DD3FC',
  geneStroke: '#BAE6FD',
}

const ORIGINAL_PLOT_THEME = {
  innerBorder: 'rgb(210, 210, 210)',
  significanceStroke: '#D3D3D3',
  significanceStrokeWidth: '3px',
  significanceDasharray: '10px 10px',
  recombStroke: '#0000FF',
  recombStrokeWidth: '1.5px',
  leadVariantColor: '#9632b8',
  ldBinColors: [
    'rgb(70, 54, 153)',
    'rgb(38, 188, 225)',
    'rgb(110, 254, 104)',
    'rgb(248, 195, 42)',
    'rgb(219, 61, 17)',
  ],
  missingLdColor: '#AAAAAA',
  geneFill: '#363696',
  geneStroke: 'rgb(54, 54, 150)',
}

const DARK_TO_ORIGINAL_COLOR_MAP: Record<string, string> = {
  '#e879f9': ORIGINAL_PLOT_THEME.leadVariantColor,
  'rgb(232,121,249)': ORIGINAL_PLOT_THEME.leadVariantColor,
  '#6c8cff': ORIGINAL_PLOT_THEME.ldBinColors[0],
  'rgb(108,140,255)': ORIGINAL_PLOT_THEME.ldBinColors[0],
  '#38e8f8': ORIGINAL_PLOT_THEME.ldBinColors[1],
  'rgb(56,232,248)': ORIGINAL_PLOT_THEME.ldBinColors[1],
  '#4ade80': ORIGINAL_PLOT_THEME.ldBinColors[2],
  'rgb(74,222,128)': ORIGINAL_PLOT_THEME.ldBinColors[2],
  '#fde047': ORIGINAL_PLOT_THEME.ldBinColors[3],
  'rgb(253,224,71)': ORIGINAL_PLOT_THEME.ldBinColors[3],
  '#ff6b6b': ORIGINAL_PLOT_THEME.ldBinColors[4],
  'rgb(255,107,107)': ORIGINAL_PLOT_THEME.ldBinColors[4],
  '#b8c7dc': ORIGINAL_PLOT_THEME.missingLdColor,
  'rgb(184,199,220)': ORIGINAL_PLOT_THEME.missingLdColor,
}

const traitInfo = ref<any>(null)
const dataLoaded = ref(false)
const loadingData = ref(true)
const locusZoomContainer = ref<HTMLDivElement | null>(null)
const numericChr = computed(() => (props.chr || '').replace(/^chr/, ''))
let plotInstance: any = null

function normalizeColorKey(color: string | null): string {
  return (color || '').trim().toLowerCase().replace(/\s+/g, '')
}

function convertSvgMarkupToOriginalTheme(svgMarkup: string): string {
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(svgMarkup, 'image/svg+xml')
    if (doc.querySelector('parsererror')) {
      return svgMarkup
    }

    const svgEl = doc.documentElement
    const svgNs = 'http://www.w3.org/2000/svg'

    // 显式插入白底背景矩形，确保在所有 SVG 查看器和论文排版工具中都保持纯白底
    const bgRect = doc.createElementNS(svgNs, 'rect')
    bgRect.setAttribute('x', '0')
    bgRect.setAttribute('y', '0')
    bgRect.setAttribute('width', '100%')
    bgRect.setAttribute('height', '100%')
    bgRect.setAttribute('fill', '#ffffff')
    const styleNode = svgEl.querySelector('style')
    if (styleNode && styleNode.nextSibling) {
      svgEl.insertBefore(bgRect, styleNode.nextSibling)
    }
    else {
      svgEl.insertBefore(bgRect, svgEl.firstChild)
    }

    // 恢复面板内边框为原版浅灰
    doc.querySelectorAll('rect.lz-panel-background').forEach((el) => {
      const rect = el as SVGElement
      if (rect.style.stroke) {
        rect.style.stroke = ORIGINAL_PLOT_THEME.innerBorder
      }
    })

    // 恢复显著性阈值虚线样式
    doc.querySelectorAll('[id$=".significance"] path.lz-data_layer-line').forEach((el) => {
      const path = el as SVGElement
      path.style.stroke = ORIGINAL_PLOT_THEME.significanceStroke
      path.style.strokeWidth = ORIGINAL_PLOT_THEME.significanceStrokeWidth
      path.style.strokeDasharray = ORIGINAL_PLOT_THEME.significanceDasharray
    })

    // 恢复重组率曲线为原版蓝色
    doc.querySelectorAll('[id$=".recombrate"] path.lz-data_layer-line').forEach((el) => {
      const path = el as SVGElement
      path.style.stroke = ORIGINAL_PLOT_THEME.recombStroke
      path.style.strokeWidth = ORIGINAL_PLOT_THEME.recombStrokeWidth
    })

    // 恢复基因轨道填充和描边为原版深靛蓝
    doc.querySelectorAll('g.lz-data_layer-genes rect.lz-boundary, g.lz-data_layer-genes rect.lz-exon').forEach((el) => {
      const rect = el as SVGElement
      rect.style.fill = ORIGINAL_PLOT_THEME.geneFill
      rect.style.stroke = ORIGINAL_PLOT_THEME.geneStroke
    })

    // 将散点与图例色带的深色适配配色还原为原版 LD 配色
    doc.querySelectorAll('path.lz-data_layer-scatter, g.lz-legend rect:not(.lz-legend-background)').forEach((el) => {
      const attrFill = el.getAttribute('fill')
      const mappedAttr = DARK_TO_ORIGINAL_COLOR_MAP[normalizeColorKey(attrFill)]
      if (mappedAttr) {
        el.setAttribute('fill', mappedAttr)
      }
      const styleFill = (el as SVGElement).style.fill
      const mappedStyle = DARK_TO_ORIGINAL_COLOR_MAP[normalizeColorKey(styleFill)]
      if (mappedStyle) {
        (el as SVGElement).style.fill = mappedStyle
      }
    })

    return new XMLSerializer().serializeToString(svgEl)
  }
  catch {
    return svgMarkup
  }
}

function registerOriginalExportWidgets() {
  const BaseDownloadSVG = LocusZoom.Widgets.get('download')
  const BaseDownloadPNG = LocusZoom.Widgets.get('download_png')

  if (!LocusZoom.Widgets.has('download_original_svg') && BaseDownloadSVG) {
    class DownloadOriginalSVG extends BaseDownloadSVG {
      _generateSVG() {
        return super._generateSVG().then((markup: string) => convertSvgMarkupToOriginalTheme(markup))
      }
    }
    LocusZoom.Widgets.add('download_original_svg', DownloadOriginalSVG)
  }

  if (!LocusZoom.Widgets.has('download_original_png') && BaseDownloadPNG) {
    class DownloadOriginalPNG extends BaseDownloadPNG {
      _generateSVG() {
        return super._generateSVG().then((markup: string) => convertSvgMarkupToOriginalTheme(markup))
      }
    }
    LocusZoom.Widgets.add('download_original_png', DownloadOriginalPNG)
  }
}

function applyExportWidgets(layout: any) {
  // 替换下载控件为“原版配色导出”版本，确保白底高质量论文配图
  if (Array.isArray(layout.toolbar?.widgets)) {
    layout.toolbar.widgets.forEach((widget: any) => {
      if (widget.type === 'download') {
        widget.type = 'download_original_svg'
      }
      else if (widget.type === 'download_png') {
        widget.type = 'download_original_png'
      }
    })
  }
}

function applyDarkThemeToLayout(layout: any) {
  applyExportWidgets(layout)

  const assocPanel = layout.panels?.find((panel: any) => panel.id === 'association')
  if (assocPanel) {
    assocPanel.inner_border = DARK_PLOT_THEME.innerBorder
    assocPanel.margin = {
      ...assocPanel.margin,
      right: 70,
    }

    const sigLayer = assocPanel.data_layers?.find((layer: any) => layer.id === 'significance')
    if (sigLayer) {
      sigLayer.style = {
        ...sigLayer.style,
        'stroke': DARK_PLOT_THEME.significanceStroke,
        'stroke-width': '1.5px',
        'stroke-dasharray': '6px 6px',
      }
    }

    const recombLayer = assocPanel.data_layers?.find((layer: any) => layer.id === 'recombrate')
    if (recombLayer) {
      recombLayer.style = {
        ...recombLayer.style,
        'stroke': DARK_PLOT_THEME.recombStroke,
        'stroke-width': '1.8px',
      }
    }

    const assocLayer = assocPanel.data_layers?.find((layer: any) => layer.id === 'associationpvalues')
    if (assocLayer) {
      if (Array.isArray(assocLayer.color)) {
        assocLayer.color = assocLayer.color.map((rule: any) => {
          if (typeof rule === 'string') {
            return DARK_PLOT_THEME.missingLdColor
          }
          if (rule?.scale_function === 'if' && rule?.field === 'lz_is_ld_refvar') {
            return {
              ...rule,
              parameters: {
                ...rule.parameters,
                then: DARK_PLOT_THEME.leadVariantColor,
              },
            }
          }
          if (rule?.scale_function === 'numerical_bin' && rule?.field === 'ld:correlation') {
            return {
              ...rule,
              parameters: {
                ...rule.parameters,
                values: [...DARK_PLOT_THEME.ldBinColors],
              },
            }
          }
          return rule
        })
      }

      if (Array.isArray(assocLayer.legend)) {
        assocLayer.legend = assocLayer.legend.map((item: any) => {
          if (item?.shape === 'ribbon') {
            return {
              ...item,
              color_stops: [...DARK_PLOT_THEME.ldBinColors],
            }
          }
          return item
        })
      }
    }
  }

  const genesPanel = layout.panels?.find((panel: any) => panel.id === 'genes')
  if (genesPanel) {
    genesPanel.margin = {
      ...genesPanel.margin,
      right: 70,
    }
    const genesLayer = genesPanel.data_layers?.find((layer: any) => layer.id === 'genes')
    if (genesLayer) {
      genesLayer.color = DARK_PLOT_THEME.geneFill
      genesLayer.stroke = DARK_PLOT_THEME.geneStroke
    }
  }
}

function createCustomStaticAssociation(staticData: any) {
  const AssociationLZ = LocusZoom.Adapters.get('AssociationLZ')
  class CustomStaticAssociation extends AssociationLZ {
    _performRequest() {
      return new Promise((resolve) => {
        resolve(staticData)
      })
    }
  }
  return CustomStaticAssociation
}

function renderPlot() {
  if (!locusZoomContainer.value || !dataLoaded.value || !traitInfo.value)
    return

  try {
    plotInstance?.destroy()
  }
  catch {
    // 忽略销毁旧实例时的异常
  }
  finally {
    plotInstance = null
  }

  locusZoomContainer.value.innerHTML = ''
  const apiBase = 'https://portaldev.sph.umich.edu/api/v1/'
  const data_sources = new LocusZoom.DataSources()
    .add('ld', ['LDServer', { url: 'https://portaldev.sph.umich.edu/ld/', source: '1000G', population: 'ALL', build: 'GRCh38' }])
    .add('recomb', ['RecombLZ', { url: `${apiBase}annotation/recomb/results/`, build: 'GRCh38' }])
    .add('gene', ['GeneLZ', { url: `${apiBase}annotation/genes/`, build: 'GRCh38' }])
    .add('constraint', ['GeneConstraintLZ', { url: 'https://gnomad.broadinstitute.org/api/', build: 'GRCh38' }])
    .add('assoc', ['CustomStaticAssociation'])
  const pos_start = props.pos - 1000000
  const pos_end = props.pos + 1000000
  const layout = LocusZoom.Layouts.get('plot', 'standard_association', {
    state: {
      genome_build: 'GRCh38',
      chr: numericChr.value,
      start: pos_start,
      end: pos_end,
    },
  })

  const parentWidth = locusZoomContainer.value.parentElement?.clientWidth
  const plotWidth = parentWidth && parentWidth > 0
    ? Math.max(parentWidth, 600)
    : window.innerWidth * 0.9

  layout.width = plotWidth
  layout.height = 900
  layout.toolbar.widgets[0] = {
    type: 'title',
    title: '',
    subtitle: '',
    position: 'left',
    color: 'gray',
  }
  layout.panels[0].height = 450
  layout.panels[0].width = plotWidth
  layout.panels[1].height = 400
  layout.panels[1].width = plotWidth

  if (isDark.value) {
    applyDarkThemeToLayout(layout)
  }
  else {
    applyExportWidgets(layout)
    const assocPanel = layout.panels?.find((panel: any) => panel.id === 'association')
    if (assocPanel) {
      assocPanel.margin = { ...assocPanel.margin, right: 70 }
    }
    const genesPanel = layout.panels?.find((panel: any) => panel.id === 'genes')
    if (genesPanel) {
      genesPanel.margin = { ...genesPanel.margin, right: 70 }
    }
  }

  locusZoomContainer.value.style.width = `${layout.width}px`
  locusZoomContainer.value.style.minHeight = `${layout.height}px`

  plotInstance = LocusZoom.populate('#lz-plot', data_sources, layout)
}

watch(isDark, () => {
  renderPlot()
})

onMounted(async () => {
  registerOriginalExportWidgets()
  loadingData.value = true

  try {
    traitInfo.value = await EqtlAPI.getEqtlInfo({ gene_id: props.gene_id })
    dataLoaded.value = true

    const createAndRegisterCustomAdapter = (data: any) => {
      const CustomStaticAssociation = createCustomStaticAssociation(data)
      if (LocusZoom.Adapters.has('CustomStaticAssociation')) {
        LocusZoom.Adapters.remove('CustomStaticAssociation')
      }
      LocusZoom.Adapters.add('CustomStaticAssociation', CustomStaticAssociation)
    }
    createAndRegisterCustomAdapter(traitInfo.value)
    renderPlot()
  }
  finally {
    loadingData.value = false
  }
})

onBeforeUnmount(() => {
  try {
    plotInstance?.destroy()
  }
  catch {
    // 忽略卸载时容器已移除导致的异常
  }
  finally {
    plotInstance = null
  }
})
</script>

<template>
  <div id="eQTL" class="lz-wrapper" style="transform: translateX(0); margin-top: 4px;">
    <div v-if="loadingData" class="lz-loading-state">
      Loading LocusZoom data…
    </div>
    <div id="lz-plot" ref="locusZoomContainer" />
  </div>
</template>

<style lang="less">
/*
 * 注意：所有 SVG 主题覆盖规则均位于 :root[data-theme=...] #lz-plot 下（不以 svg.lz-locuszoom 开头），
 * 使导出 SVG/PNG 时（仅抽取 /^svg\.lz-locuszoom/ 规则）自动回退到原版白底配色，
 * 配合导出控件还原内联色值，实现“深浅色自由切换 + 原版配色导出”。
 */
.lz-wrapper {
  position: relative;
  min-height: 900px;
}

.lz-loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 460px;
  font-size: 14px;
  color: var(--text-muted);
}

#lz-plot .lz-plot-toolbar {
  padding: 2px 4px 10px;
}

#lz-plot .lz-loader {
  margin-top: -400px;
  margin-left: -50px;
}

.lz-panel-toolbar {
  margin-top: -90px; /* 调整负值上移 */
  margin-left: -30px;
}

:root[data-theme="light"] {
  #lz-plot {
    color: #0f172a;
  }

  #lz-plot svg.lz-locuszoom {
    font-family: Inter, Poppins, "Helvetica Neue", Helvetica, Arial, sans-serif;
  }

  #lz-plot .lz-toolbar-button-gray {
    background-color: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    color: #334155;
    transition: all 0.18s ease;
  }

  #lz-plot .lz-toolbar-button-gray:not(.lz-toolbar-button-gray-disabled):not(.lz-toolbar-button-gray-highlighted):hover {
    background-color: #f0fdfa;
    border-color: #0f766e;
    color: #0f172a;
  }

  #lz-plot .lz-toolbar-button-gray-highlighted {
    background-color: rgba(15, 118, 110, 0.12);
    border: 1px solid #0f766e;
    color: #0f766e !important;
  }

  #lz-plot .lz-toolbar-button-blue {
    background-color: #f0fdfa;
    border: 1px solid #99f6e4;
    border-radius: 6px;
    color: #0f766e;
    transition: all 0.18s ease;
  }

  #lz-plot .lz-toolbar-button-blue:not(.lz-toolbar-button-blue-disabled):not(.lz-toolbar-button-blue-highlighted):hover {
    background-color: #ccfbf1;
    border-color: #0f766e;
    color: #115e59;
  }

  #lz-plot div.lz-data_layer-tooltip,
  #lz-plot div.lz-toolbar-menu,
  #lz-plot .lz-toolbar-menu-gray,
  #lz-plot .lz-toolbar-menu-blue,
  #lz-plot .lz-toolbar-menu-red {
    background-color: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    box-shadow: 0 10px 28px rgba(15, 23, 42, 0.1);
    color: #0f172a;
  }
}

:root[data-theme="dark"] {
  #lz-plot {
    background-color: transparent;
    color: #f0f6ff;
  }

  #lz-plot svg.lz-locuszoom {
    background-color: transparent;
    color: #f0f6ff;
    font-family: Inter, Poppins, "Helvetica Neue", Helvetica, Arial, sans-serif;
  }

  #lz-plot svg.lz-locuszoom .lz-panel-background {
    fill: #06122a;
    fill-opacity: 0.01;
  }

  #lz-plot svg.lz-locuszoom .lz-mouse_guide rect {
    fill: rgba(186, 222, 255, 0.3);
    fill-opacity: 1;
  }

  #lz-plot svg.lz-locuszoom .lz-axis path,
  #lz-plot svg.lz-locuszoom .lz-axis line {
    stroke: rgba(186, 222, 255, 0.42);
  }

  #lz-plot svg.lz-locuszoom .lz-axis text {
    fill: #cbd8ec;
  }

  #lz-plot svg.lz-locuszoom .lz-axis .lz-label,
  #lz-plot svg.lz-locuszoom .lz-panel-title {
    fill: #f0f6ff;
  }

  #lz-plot svg.lz-locuszoom .tick text:focus {
    outline-color: #5eead4;
  }

  /* 图例样式 */
  #lz-plot svg.lz-locuszoom .lz-legend-background {
    fill: rgba(15, 34, 66, 0.94);
    fill-opacity: 1;
    stroke: rgba(186, 222, 255, 0.3);
  }

  #lz-plot svg.lz-locuszoom .lz-legend text {
    fill: #f0f6ff;
  }

  #lz-plot svg.lz-locuszoom .lz-legend .lz-axis path,
  #lz-plot svg.lz-locuszoom .lz-legend .lz-axis line {
    stroke: rgba(186, 222, 255, 0.45);
  }

  #lz-plot svg.lz-locuszoom .lz-legend rect:not(.lz-legend-background) {
    stroke: rgba(186, 222, 255, 0.36);
  }

  /* 散点描边与交互高亮 */
  #lz-plot svg.lz-locuszoom path.lz-data_layer-scatter,
  #lz-plot svg.lz-locuszoom path.lz-data_layer-category_scatter {
    stroke: rgba(11, 27, 54, 0.8);
    stroke-opacity: 0.9;
    stroke-width: 0.9px;
  }

  #lz-plot svg.lz-locuszoom path.lz-data_layer-scatter-highlighted,
  #lz-plot svg.lz-locuszoom path.lz-data_layer-category_scatter-highlighted {
    stroke: #ffffff;
    stroke-opacity: 0.95;
    stroke-width: 2.5px;
  }

  #lz-plot svg.lz-locuszoom path.lz-data_layer-scatter-selected,
  #lz-plot svg.lz-locuszoom path.lz-data_layer-category_scatter-selected {
    stroke: #5eead4;
    stroke-opacity: 1;
    stroke-width: 3px;
  }

  #lz-plot svg.lz-locuszoom text.lz-data_layer-scatter-label,
  #lz-plot svg.lz-locuszoom text.lz-data_layer-category_scatter-label {
    fill: #f0f6ff;
  }

  #lz-plot svg.lz-locuszoom line.lz-data_layer-scatter-label,
  #lz-plot svg.lz-locuszoom line.lz-data_layer-category_scatter-label {
    stroke: rgba(186, 222, 255, 0.6);
  }

  /* 基因轨道文字与选中态 */
  #lz-plot svg.lz-locuszoom text.lz-data_layer-genes.lz-label {
    fill: #f0f6ff;
  }

  #lz-plot svg.lz-locuszoom rect.lz-data_layer-genes.lz-data_layer-genes-statusnode {
    fill: #38bdf8;
    fill-opacity: 0;
  }

  #lz-plot svg.lz-locuszoom rect.lz-data_layer-genes.lz-data_layer-genes-statusnode-highlighted {
    fill: #38bdf8;
    fill-opacity: 0.14;
  }

  #lz-plot svg.lz-locuszoom rect.lz-data_layer-genes.lz-data_layer-genes-statusnode-selected {
    fill: #38bdf8;
    fill-opacity: 0.2;
    stroke: #5eead4;
    stroke-opacity: 1;
    stroke-width: 1px;
  }

  /* Tooltip 浮层 */
  #lz-plot div.lz-data_layer-tooltip {
    background: rgba(9, 24, 54, 0.96);
    border: 1px solid rgba(165, 220, 255, 0.24);
    border-radius: 6px;
    box-shadow: 0 12px 32px rgba(2, 8, 20, 0.65);
    color: #f0f6ff;
    padding: 8px 10px;
  }

  #lz-plot div.lz-data_layer-tooltip a,
  #lz-plot div.lz-toolbar-menu a {
    color: #5eead4;
  }

  #lz-plot div.lz-data_layer-tooltip a:hover,
  #lz-plot div.lz-toolbar-menu a:hover {
    color: #99f6e4;
  }

  #lz-plot div.lz-data_layer-tooltip th,
  #lz-plot div.lz-data_layer-tooltip td {
    border-bottom: 1px solid rgba(165, 220, 255, 0.14);
    color: #e2eeff;
  }

  #lz-plot div.lz-data_layer-tooltip th {
    color: rgba(214, 230, 252, 0.78);
  }

  #lz-plot div.lz-data_layer-tooltip button {
    background-color: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(165, 220, 255, 0.24);
    color: #e2eeff;
  }

  #lz-plot div.lz-data_layer-tooltip button:hover {
    background-color: rgba(94, 234, 212, 0.16);
    border-color: rgba(94, 234, 212, 0.5);
    color: #ffffff;
  }

  #lz-plot div.lz-data_layer-tooltip .lz-tooltip-close-button {
    background-color: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(165, 220, 255, 0.2);
    color: rgba(214, 230, 252, 0.72);
  }

  #lz-plot div.lz-data_layer-tooltip .lz-tooltip-close-button:hover {
    background-color: rgba(248, 113, 113, 0.2);
    border-color: rgba(248, 113, 113, 0.5);
    color: #ffffff;
  }

  #lz-plot div.lz-data_layer-tooltip-arrow_up {
    border-bottom-color: rgba(165, 220, 255, 0.35);
  }

  #lz-plot div.lz-data_layer-tooltip-arrow_down {
    border-top-color: rgba(165, 220, 255, 0.35);
  }

  #lz-plot div.lz-data_layer-tooltip-arrow_right {
    border-left-color: rgba(165, 220, 255, 0.35);
  }

  #lz-plot div.lz-data_layer-tooltip-arrow_left {
    border-right-color: rgba(165, 220, 255, 0.35);
  }

  #lz-plot div.lz-data_layer-tooltip-arrow_top_left {
    border-top-color: rgba(165, 220, 255, 0.35);
    border-left-color: rgba(165, 220, 255, 0.35);
  }

  #lz-plot div.lz-data_layer-tooltip-arrow_top_right {
    border-top-color: rgba(165, 220, 255, 0.35);
    border-right-color: rgba(165, 220, 255, 0.35);
  }

  #lz-plot div.lz-data_layer-tooltip-arrow_bottom_left {
    border-bottom-color: rgba(165, 220, 255, 0.35);
    border-left-color: rgba(165, 220, 255, 0.35);
  }

  #lz-plot div.lz-data_layer-tooltip-arrow_bottom_right {
    border-bottom-color: rgba(165, 220, 255, 0.35);
    border-right-color: rgba(165, 220, 255, 0.35);
  }

  /* 工具栏按钮 */
  #lz-plot .lz-toolbar-button-gray {
    background-color: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(165, 220, 255, 0.2);
    color: #e2eeff;
    transition: all 0.18s ease;
  }

  #lz-plot .lz-toolbar-button-gray:not(.lz-toolbar-button-gray-disabled):not(.lz-toolbar-button-gray-highlighted):hover {
    background-color: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(94, 234, 212, 0.5);
    color: #ffffff;
  }

  #lz-plot .lz-toolbar-button-gray-highlighted {
    background-color: rgba(94, 234, 212, 0.18);
    border: 1px solid #5eead4;
    color: #5eead4 !important;
  }

  #lz-plot .lz-toolbar-button-gray-disabled {
    background-color: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(165, 220, 255, 0.12);
    color: rgba(214, 230, 252, 0.4);
  }

  #lz-plot .lz-toolbar-button-blue {
    background-color: rgba(30, 71, 255, 0.2);
    border: 1px solid rgba(96, 165, 250, 0.42);
    color: #bfdbfe;
    transition: all 0.18s ease;
  }

  #lz-plot .lz-toolbar-button-blue:not(.lz-toolbar-button-blue-disabled):not(.lz-toolbar-button-blue-highlighted):hover {
    background-color: rgba(30, 71, 255, 0.34);
    border: 1px solid rgba(94, 234, 212, 0.55);
    color: #ffffff;
  }

  #lz-plot .lz-toolbar-button-blue-highlighted {
    background-color: rgba(30, 71, 255, 0.42);
    border: 1px solid #5eead4;
    color: #ffffff !important;
  }

  #lz-plot .lz-toolbar-button-blue-disabled {
    background-color: rgba(30, 71, 255, 0.1);
    border: 1px solid rgba(96, 165, 250, 0.2);
    color: rgba(191, 219, 254, 0.4);
  }

  #lz-plot .lz-toolbar-button-red {
    background-color: rgba(239, 68, 68, 0.16);
    border: 1px solid rgba(248, 113, 113, 0.38);
    color: #fca5a5;
    transition: all 0.18s ease;
  }

  #lz-plot .lz-toolbar-button-red:not(.lz-toolbar-button-red-disabled):not(.lz-toolbar-button-red-highlighted):hover {
    background-color: rgba(239, 68, 68, 0.3);
    border: 1px solid #f87171;
    color: #ffffff;
  }

  #lz-plot .lz-toolbar-button-red-highlighted {
    background-color: rgba(220, 38, 38, 0.5);
    border: 1px solid #f87171;
    color: #ffffff !important;
  }

  #lz-plot .lz-toolbar-button-red-disabled {
    background-color: rgba(239, 68, 68, 0.08);
    border: 1px solid rgba(248, 113, 113, 0.18);
    color: rgba(252, 165, 165, 0.4);
  }

  /* 工具栏下拉菜单 */
  #lz-plot div.lz-toolbar-menu,
  #lz-plot .lz-toolbar-menu-gray,
  #lz-plot .lz-toolbar-menu-blue,
  #lz-plot .lz-toolbar-menu-red {
    background-color: #091836;
    border: 1px solid rgba(165, 220, 255, 0.24);
    border-radius: 6px;
    box-shadow: 0 12px 32px rgba(2, 8, 20, 0.65);
    color: #f0f6ff;
  }

  #lz-plot div.lz-toolbar-menu tr:nth-child(odd) {
    background-color: rgba(255, 255, 255, 0.04);
  }

  #lz-plot div.lz-toolbar-menu input[type="radio"],
  #lz-plot div.lz-toolbar-menu input[type="checkbox"] {
    accent-color: #5eead4;
  }

  /* 遮罩与加载条 */
  #lz-plot .lz-curtain {
    background: rgba(2, 8, 20, 0.78);
    color: #f0f6ff;
  }

  #lz-plot .lz-curtain .lz-curtain-dismiss {
    background-color: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(165, 220, 255, 0.24);
    color: #e2eeff;
  }

  #lz-plot .lz-curtain .lz-curtain-dismiss:hover {
    background-color: rgba(94, 234, 212, 0.18);
    border-color: #5eead4;
    color: #ffffff;
  }

  #lz-plot .lz-loader {
    background: rgba(9, 24, 54, 0.94);
    border: 1px solid rgba(165, 220, 255, 0.24);
    border-radius: 6px;
    box-shadow: 0 8px 24px rgba(2, 8, 20, 0.6);
    color: #f0f6ff;
  }

  #lz-plot .lz-loader .lz-loader-progress {
    background-color: #5eead4;
  }

  /* 面板缩放拖拽线 */
  #lz-plot div.lz-panel-boundary:hover span {
    background: rgba(94, 234, 212, 0.35);
    border: 1px solid #5eead4;
  }

  #lz-plot div.lz-panel-boundary:active span {
    background: rgba(94, 234, 212, 0.6);
    border: 1px solid #5eead4;
  }

  #lz-plot div.lz-panel-corner-boundary:hover span.lz-panel-corner-boundary-outer {
    border-bottom-color: #5eead4;
  }

  #lz-plot div.lz-panel-corner-boundary:hover span.lz-panel-corner-boundary-inner {
    border-bottom-color: #091836;
  }
}
</style>
