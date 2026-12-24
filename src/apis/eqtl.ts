import axios from './axios'

interface Links {
  source: number
  target: number
}

interface Nodes {
  category: string
  id: number
  name: string
  value: {
    'Allele frequency': number
    'Annotation': string[]
    'Length': number
    'Sequence': string
    'Status': string
  }
  x: number
  y: number
}

export interface ElementResult {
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
    graph: {
      links: Links[]
      nodes: Nodes[]
    }
}

export async function getEqtlList({
  current,
  pageSize,
  q,
  type,
  chr,
}: {
  current: number
  pageSize: number
  q?: string
  type?: string
  chr?: string
}) {
  const { data } = await axios.get <Response<{
    data: ElementResult[]
    total: number
    offset: number
    limit: number
  }>>(`/api/data/1kcp/eqtls`, {
    params: {
      offset: (current - 1) * pageSize + 1,
      limit: pageSize,
      q,
      type,
      chr,
    },
  })

  return {
    data: data.data.eqtls,
    pagination: {
      total: data.data.total,
      current: Math.round(data.data.offset / data.data.limit) + 1,
      pageSize: data.data.limit,
    } as Pagination,
  }
}

export async function getEqtlInfo({
  gene_id,
}: {
  gene_id: string
}) {
  const { data } = await axios.get<Response<ElementResult>>(`/api/data/1kcp/statistic/single/results/${gene_id}/results`)
  return data.data
}
