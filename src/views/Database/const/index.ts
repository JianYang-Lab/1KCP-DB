import type { ColumnsType } from 'ant-design-vue/es/table'

export const chrOptions = [
  { value: 'chr1', label: 'chr1' },
  { value: 'chr2', label: 'chr2' },
  { value: 'chr3', label: 'chr3' },
  { value: 'chr4', label: 'chr4' },
  { value: 'chr5', label: 'chr5' },
  { value: 'chr6', label: 'chr6' },
  { value: 'chr7', label: 'chr7' },
  { value: 'chr8', label: 'chr8' },
  { value: 'chr9', label: 'chr9' },
  { value: 'chr10', label: 'chr10' },
  { value: 'chr11', label: 'chr11' },
  { value: 'chr12', label: 'chr12' },
  { value: 'chr13', label: 'chr13' },
  { value: 'chr14', label: 'chr14' },
  { value: 'chr15', label: 'chr15' },
  { value: 'chr16', label: 'chr16' },
  { value: 'chr17', label: 'chr17' },
  { value: 'chr18', label: 'chr18' },
  { value: 'chr19', label: 'chr19' },
  { value: 'chr20', label: 'chr20' },
  { value: 'chr21', label: 'chr21' },
  { value: 'chr22', label: 'chr22' },
  { value: 'chrX', label: 'chrX' },
  { value: 'chrY', label: 'chrY' },
  { value: 'chrM', label: 'chrM' },
]

export const typeOptions = [
  { value: 'SNV', label: 'SNV' },
  { value: 'INDEL', label: 'INDEL' },
  { value: 'Nested Variant', label: 'Nested Variant' },
  { value: 'SV', label: 'SV' },
  { value: 'TR Length', label: 'TR Length' },
  { value: 'TR Motif', label: 'TR Motif' },
  { value: 'HLA', label: 'HLA' },
]

export const annotationOptions = [
  { value: 'CDS', label: 'CDS' },
  { value: 'UTR', label: 'UTR' },
  { value: 'Intron', label: 'Intron' },
]

export const typeColors = {
  'SNV': 'pink',
  'INDEL': 'green',
  'Nested Variant': 'cyan',
  'SV': 'blue',
  'TR Length': 'purple',
  'TR Motif': 'orange',
  'HLA': 'red',
}

export const consColors = {
  CDS: 'geekblue',
  UTR: 'gold',
  Intron: 'lime',
}

export const variantsColumns: ColumnsType = [
  {
    title: 'VariantID',
    dataIndex: 'variant_id',
    key: 'variant_id',
    width: 360,
  },
  // {
  //   title: 'rsID',
  //   key: 'rs_id',
  //   dataIndex: 'rs_id',
  // },
  {
    title: 'Type',
    dataIndex: 'variant_type',
    key: 'variant_type',
    width: 130,
  },
  {
    title: 'Chr',
    dataIndex: 'chr',
    key: 'chr',
    width: 80,
  },
  {
    title: 'Pos',
    key: 'pos',
    dataIndex: 'pos',
    width: 110,
  },
  {
    title: 'AlleleFreq',
    key: 'allele_freq',
    dataIndex: 'allele_freq',
    width: 110,
  },
  {
    title: 'Consequence',
    key: 'consequence',
    dataIndex: 'consequence',
    width: 120,
  },
  {
    title: 'Gene',
    key: 'gene',
    dataIndex: 'gene',
    width: 130,
  },
]

export const eqtlColumns: ColumnsType = [
  {
    title: 'GeneID',
    key: 'gene_id',
    dataIndex: 'gene_id',
    width: 155,
  },
  {
    title: 'Gene',
    key: 'gene',
    dataIndex: 'gene',
    width: 105,
  },
  {
    title: 'Chr',
    dataIndex: 'chr',
    key: 'chr',
    width: 65,
  },
  {
    title: 'Pos',
    key: 'pos',
    dataIndex: 'pos',
    width: 90,
  },
  {
    title: 'VariantID',
    dataIndex: 'variant_id',
    key: 'variant_id',
    width: 240,
  },
  {
    title: 'Type',
    dataIndex: 'variant_type',
    key: 'variant_type',
    width: 120,
  },
  {
    title: 'P_value',
    key: 'pvalue',
    dataIndex: 'pvalue',
    width: 100,
  },
  {
    title: 'P_value threshold',
    key: 'pvalue_thresh',
    dataIndex: 'pvalue_thresh',
    width: 115,
  },
  {
    title: 'BETA',
    key: 'beta',
    dataIndex: 'beta',
    width: 85,
  },
  {
    title: 'SE',
    key: 'se',
    dataIndex: 'se',
    width: 85,
  },
]
