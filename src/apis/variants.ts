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
  variant_id: string
  rs_id: string
  variant_type: string
  chr: string
  pos: number
  end: number
  consequence: string
  variant_size: number
  ref_sequence: string
  alt_sequence: string
  allele_freq: number
  geno_rate: number
  ref_path: string
  alt_path: string
  length_distribution: string
  graph: {
    links: Links[]
    nodes: Nodes[]
  }
}

export async function getVariantsList({
  current,
  pageSize,
  q,
  type,
  chr,
  pos,
  end,
  cons,
}: {
  current: number
  pageSize: number
  q?: string
  type?: string
  chr?: string
  pos?: number
  end?: number
  cons?: string
}) {
  const { data } = await axios.get <Response<{
    data: ElementResult[]
    total: number
    offset: number
    limit: number
  }>>(`/api/data/1kcp/variants`, {
    params: {
      offset: (current - 1) * pageSize + 1,
      limit: pageSize,
      q,
      type,
      chr,
      pos,
      end,
      cons,
    },
  })

  return {
    data: data.data.variants,
    pagination: {
      total: data.data.total,
      current: Math.round(data.data.offset / data.data.limit) + 1,
      pageSize: data.data.limit,
    } as Pagination,
  }
}

export async function getVariantInfo({
  variant_id,
}: {
  variant_id: string
}) {
  const { data } = await axios.get<Response<ElementResult>>(`/api/data/1kcp/variants/detail`, {
    params: {
      id: variant_id,
    },
  })
  return data.data
}
