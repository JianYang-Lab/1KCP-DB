import axios from './axios'

interface ElementResult {
  'Chr': string
  'Start': string
  'End': string
  'Tissue': string
  'Region': string
  'Mutation': string
  'dN/ds': string
  'P-value': string
  'Q-value': string
  'Gene': string
  'Cohort': string
  'Selection': string
}

interface GlobalResult {
  'tissue': string
  'region': string
  'dn_ds': string
  'dN/dS_ci_low': string
  'dN/dS_ci_high': string
  'cohort': string
}

interface filterItems {
  tissue: string[]
  region: string[]
  cohort: string[]
}

interface filtersData {
  positive: filterItems
  negative: filterItems
  global: filterItems
}

export async function getElementList({
  current,
  pageSize,
  keyword,
  type,
  tissue,
  region,
  cohort,
  mutation,
  dn_ds,
  p_value,
  q_value,
}: {
  current: number
  pageSize: number
  keyword?: string
  type: string
  tissue?: string
  region?: string
  cohort?: string
  mutation?: string
  dn_ds?: string
  p_value?: string
  q_value?: string
}) {
  const { data } = await axios.get <Response<{
    data: ElementResult[]
    total: number
    offset: number
    limit: number
  }>>(`/api/data/element`, {
    params: {
      offset: (current - 1) * pageSize + 1,
      limit: pageSize,
      keyword,
      type,
      ...(tissue ? { tissue } : {}),
      ...(region ? { region } : {}),
      ...(cohort ? { cohort } : {}),
      ...(mutation ? { mutation } : {}),
      ...(dn_ds ? { dn_ds } : {}),
      ...(p_value ? { p_value } : {}),
      ...(q_value ? { q_value } : {}),
    },
  })

  return {
    data: data.data.items,
    pagination: {
      total: data.data.total,
      current: Math.round(data.data.offset / data.data.limit) + 1,
      pageSize: data.data.limit,
    } as Pagination,
  }
}

export async function getGlobalList({
  current,
  pageSize,
  tissue,
  region,
  cohort,
  mutation,
  dn_ds,
  p_value,
  q_value,
}: {
  current: number
  pageSize: number
  tissue?: string
  region?: string
  cohort?: string
  mutation?: string
  dn_ds?: string
  p_value?: string
  q_value?: string
}) {
  const { data } = await axios.get <Response<{
    data: GlobalResult[]
    total: number
    offset: number
    limit: number
  }>>(`/api/data/global`, {
    params: {
      offset: (current - 1) * pageSize + 1,
      limit: pageSize,
      ...(tissue ? { tissue } : {}),
      ...(region ? { region } : {}),
      ...(cohort ? { cohort } : {}),
      ...(mutation ? { mutation } : {}),
      ...(dn_ds ? { dn_ds } : {}),
      ...(p_value ? { p_value } : {}),
      ...(q_value ? { q_value } : {}),
    },
  })
  return {
    data: data.data.items,
    pagination: {
      total: data.data.total,
      current: Math.round(data.data.offset / data.data.limit) + 1,
      pageSize: data.data.limit,
    } as Pagination,
  }
}

export async function getFilters() {
  const { data } = await axios.get<Response<{
    status: number
    message: string
    data: filtersData
  }>>(`/api/data/options`)
  console.log('data', data)
  return data.data
}
