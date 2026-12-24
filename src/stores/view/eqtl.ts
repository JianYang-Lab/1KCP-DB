import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { EqtlAPI } from '@/apis'

interface ElementResult {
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

interface Pagination {
  current: number
  pageSize: number
  total: number
}

interface SearchParams {
  limit?: number
  current?: number
  pageSize?: number
  q?: string
  type?: string
  chr?: string
}


export const usePramsEqtlStore = defineStore('dateEqtlStore', {
  state: () => ({
    geneInfo: JSON.parse(localStorage.getItem('geneInfo') || '{}') || {
      gene_id: '',
      chr: '',
      pos: null,
      gene: '',
      variant_id: '',
      variant_type: '',
      pvalue: '',
      pvalue_thresh: '',
      beta: '',
      se: ''
    }
  }),

  actions: {
    setGeneInfo(geneInfo: typeof this.geneInfo) {
      this.geneInfo = geneInfo;
      // 将 geneInfo 存储到 localStorage
      localStorage.setItem('geneInfo', JSON.stringify(geneInfo));
    }
  }
})

export const useViewEqtlStore = defineStore('viewEqtl', () => {
  const data = ref<ElementResult[] | null>(null)
  const pagination = ref<Pagination>({
    current: 1,
    pageSize: 10,
    total: 0,
  })

  // 合并默认参数和传入的搜索参数，避免重复代码
  const getSearchParams = (params: SearchParams): SearchParams => {
    const searchParams: SearchParams = {
      current: params.current ?? pagination.value.current,
      pageSize: params.limit ?? pagination.value.pageSize,
      q: params.q,
      type: params.type,
      chr: params.chr,
    }

    return Object.fromEntries(
      Object.entries(searchParams).filter(([_, value]) => value !== undefined),
    ) as SearchParams
  }

  const refresh = async (params: SearchParams) => {
    const searchParams = getSearchParams(params)
    const { data: list, pagination: _p } = await EqtlAPI.getEqtlList(searchParams)
    data.value = list
    pagination.value = _p
  }

  const load = async () => {
    if (data.value === null)
      await refresh({ limit: pagination.value.pageSize, current: pagination.value.current })
  }

  return {
    data: computed(() => data.value),
    pagination: computed(() => pagination.value),
    load,
    refresh,
  }
})
