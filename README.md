# 1KCP-DB

**[1KCP-DB](https://yanglab.westlake.edu.cn/1kcp/)** is a database of human genetic variation built from diploid genome assemblies of **1,116 Chinese individuals** in the 1000 Chinese Pangenome Project (1KCP). The updated catalog contains approximately **61.5 million variants**, including small variants, structural variants (SVs), tandem repeats (TRs), variants nested within non-reference sequences and human leukocyte antigen (HLA) alleles. The assemblies capture variation that short reads often miss, such as differences in repeat composition and sequence changes within large insertions.

![Overview of the 1KCP-DB](1kcp-db-overview.png)

## Variant query and visualization

The variant browser lets you query SNVs, small indels, SVs, nested variants, TR length and motif variants, and HLA alleles in one place. Search by gene, variant ID or genomic interval, then filter by variant type or functional consequence. Open a record to inspect allele sequences, population frequencies and gene annotations. Interactive graphs show the paths of reference and alternative alleles through the pangenome, while TR plots show how repeat copy numbers vary across the population.

## eQTL query and visualization

The eQTL browser provides association statistics for 15,664 genes in peripheral blood, covering both small and complex variants. Search by gene symbol or Ensembl ID to find the variant most strongly associated with a gene’s expression, or by variant ID to find the genes for which it is the lead eQTL. Filter by variant class, compare effect estimates, standard errors and *P* values, and explore nearby associations in an interactive LocusZoom plot.

## Pan-variant imputation

The 1KCP imputation server uses a single pan-variant reference panel to impute small variants, SVs, nested variants, TRs and high-resolution HLA alleles from the genotype data. For TRs, the server estimates both total and motif-specific copy numbers, so association studies can examine repeat length and composition separately. 

## SV and TR prioritization

1KCP-DB supports SV and TR prioritization using reference data from the 1KCP population. For SVs, the allele frequency of the best population match and the CADD-SV score of the submitted variant help identify rare, potentially deleterious variants. For TRs, the allele length percentile at each locus and the pure length variability index (PLVI) help identify unusually long alleles at highly variable loci.

## Development

The 1KCP-DB frontend uses Vue 3 and TypeScript. Search, sign-in and job submission require a separate backend. To run the frontend locally with Node.js 22 and npm, use the following commands.

```bash
npm ci --ignore-scripts
npm run dev
```

## Contact

Jian Yang, Westlake University · [jian.yang@westlake.edu.cn](mailto:jian.yang@westlake.edu.cn)
