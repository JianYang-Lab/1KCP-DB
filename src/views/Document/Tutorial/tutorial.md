# Online 1KCP analysis

## Upload somatic mutation data file

Please upload the somatic mutation data (a demo is available here example.txt). It is recommend to use the 1-index-like vcf format.
<div style="display: flex; justify-content: center; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2); width: 90%">
  <img src="/1KCP/images/step.png" alt="My Image"/>
</div>

### 1-index-like vcf format (a table)

**mySomaticMut.txt**

```
sample chr pos ref alt
sample1 1 1001 A C
sample1 10 8001 G C
sample2 2 2001 T C
sample2 4 3001 C A
......
```

Columns are sample, chromosome, coordinate, reference allele, and alternative allel. Important: if you have data confidential, you can use the pseudo-sample name. Online version would not remove any mutation, thus please make sure you couldn’t put the mutation of one individual twice. It will influence the analysis result.

## Select in-built sub-model

The platform offers six built-in analysis modules: coding, splice site, 5’ UTR, 3’ UTR, promoter, and whole-gene (combining the others). Choose based on your data type: for whole-exome sequencing, use the coding module; for whole-genome sequencing, use all six; for targeted sequencing of specific genes, download the codes from GitHub for personalized analysis.

## Select the genome version

The platform provide 2 genome version, including GRCh37 and GRCh38. Please select the corresponding genome version based on your somatic mutations.

## Download the report

You can download your report at any time within half a year in your account.
<br><br><br>

# 1KCP database

## Querying the 1KCP database

Querying the 1KCP database: User can search for a global- and local- selection signatures of interest in the 1KCP dataset.

## Global selection signatures

Columns are genomic region, ω ratio, lower 95% confidence of ω ratio. higher 95% confidence of ω ratio, pvalue (deviated from 1).
<div style="display: flex; justify-content: center; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2); width: 90%">
<img src="/1KCP/images/global.png" alt="My Image"/>
</div>

## Gene- or element-based selection signatures

Columns are element-name, the number of less functional mutations, the number of more functional mutations, ω ratio, pvalue, qvalue of Bonferroni correction, User can search for a genomic region, cancer subtype, or chromosome of interest.
<div style="display: flex; justify-content: center; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2); width: 90%">
  <img src=" /1KCP/images/positive.png" alt="My Image"/>
</div>
