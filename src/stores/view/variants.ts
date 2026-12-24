import { defineStore } from 'pinia'
import { computed, nextTick, ref } from 'vue'
import debounce from 'lodash/debounce'
import { VariantsAPI } from '@/apis'

interface ElementResult {
  variant_id: string
  rs_id: string
  type: string
  chr: string
  pos: number
  end: number
  consequence: string
  gene: string
  variant_size: number
  ref_sequence: string
  alt_sequence: string
  allele_freq: number
  geno_rate: number
  ref_path: string
  alt_path: string
  length_distribution: string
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
  pos?: number
  end?: number
  cons?: string
}

export const useViewVariantsListStore = defineStore('viewVariantsListStore', () => {
  const data = ref<ElementResult[] | null>(null)
  const loading = ref<boolean>(true)
  const pagination = ref<Pagination>({
    current: 1,
    pageSize: 10,
    total: 0,
  })
  const getSearchParams = (params: SearchParams): SearchParams => {
    const searchParams: SearchParams = {
      current: params.current ?? pagination.value.current,
      pageSize: params.limit ?? pagination.value.pageSize,
      q: params.q,
      type: params.type,
      chr: params.chr,
      pos: params.pos,
      end: params.end,
      cons: params.cons,
    }

    return Object.fromEntries(
      Object.entries(searchParams).filter(([_, value]) => value !== undefined),
    ) as SearchParams
  }

  const refresh = debounce(async (params: SearchParams) => {
    loading.value = true

    const searchParams = getSearchParams(params)

    await VariantsAPI.getVariantsList(searchParams)
      .then(({ data: list, pagination: _p }) => {
        data.value = list
        pagination.value = _p
      })
      .finally(() => {
        loading.value = false
      })

    await nextTick()
  }, 500)

  const load = async () => {
    if (data.value === null) {
      loading.value = true
      await refresh({ limit: pagination.value.pageSize, current: pagination.value.current })
      loading.value = false
    }
  }

  return {
    data: computed(() => data.value),
    pagination: computed(() => pagination.value),
    loading: computed(() => loading.value),
    load,
    refresh,
  }
})
