<script setup lang="ts">
import { nextTick, onMounted } from 'vue'
import { CopyOutlined, GithubOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'

function copyToClipboard(copyStr: string) {
  navigator.clipboard.writeText(copyStr).then(() => {
    message.success('Copied to clipboard successfully!')
  }).catch((err) => {
    message.error('Failed to copy: ', err)
  })
}

onMounted(async () => {
  await nextTick()
  const hash = window.location.hash
  if (hash) {
    const targetElement = document.querySelector(hash) as HTMLAnchorElement
    if (targetElement)
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
})
</script>

<template>
  <div class="min-h-screen max-w-[1280px] mx-auto py-10 px-8 space-y-16">
    <div class="space-y-3">
      <div class="text-center">
        <h5 class="font-lexend text-gamma text-xl">
          About 1KCP Portal
        </h5>
      </div>
      <p>
        The  <b class="font-lexend">1000 Chinese Pangenome (1KCP) project </b>  enrolled thousands of individuals to conduct both short-read and long-read whole-genome sequencing. The project aims to establish a large-scale diploid assembly panel and capture the full-spectrum genetic variation within the Han Chinese population.
      </p>
      <p>
        To date, the 1KCP project has generated 1,116 high-quality diploid genome assemblies and constructed a comprehensive profile of genetic variation, including 38 million small variants, 280,503 structural variants, 493,296 tandem repeats, 1.8 million nested variant sites, and 2,805 HLA gene alleles. This dataset serves as a valuable resource for advancing genetic research and clinical applications in the East Asian population.
      </p>
    </div>

    <div class="space-y-3 relative">
      <div class="text-center">
        <h5 class="font-lexend text-gamma text-xl">
          Ethical and Legal Compliance Statement
        </h5>
        <a id="about_online_selection_signature_analysis" class="absolute -top-24" />
      </div>
      <p>
        The study was approved by the Ethics Committee of Wenzhou Medical University (approval no. 2019-107) and the Ethics Committee of Westlake University (approval no. 20201127YJ001). All genome data used in this study were obtained with explicit informed consent from participants.  To ensure participant privacy, genome data were rigorously anonymized, preventing the tracing of individual identities.
      </p>
    </div>

    <div class="space-y-3 relative">
      <div class="text-center">
        <h5 class="font-lexend text-gamma text-xl">
          Contact
        </h5>
        <a id="about_online_selection_signature_database" class="absolute -top-24" />
      </div>
      <p>
        If you have any questions about the 1KCP project or website, please contact us via email at jian.yang@westlake.edu.cn
      </p>
    </div>

    <div class="space-y-3">
      <div class="text-center">
        <h5 class="font-lexend text-gamma text-xl">
          Citations
        </h5>
      </div>
      <p>
        Wang, Y., Duan, Z., Chen, D. et al. The 1000 Chinese Pangenome empowers medical and population genetics. Nature (2026).
        <CopyOutlined
          class="ml-2 cursor-pointer color-[#4659d0]" :style="{ color: '#4659d0' }"
          @click="copyToClipboard('Zheng M†, Sun X†, Hou J, Guo M, Liu X, Yang W, Yang J (2024) Characterizing selection signatures in coding and noncoding regions of 14,886 cancer genomes. Submitted. († Equal contribution).')"
        />
      </p>
    </div>

    <!-- <div class="space-y-3">
      <div class="text-center">
        <h5 class="font-lexend text-gamma text-xl">
          Acknowledgements
        </h5>
      </div>
      <p>
        We gratefully acknowledge the contributions of Mengyue Zheng (method development, data analysis, and documentation), Minmin Guo (online portal development and maintenance), Weixi Sun (project oversight, method development), and Jian Yang (project oversight, method development, maintenance).We thank the Westlake University High-Performance Computing Center for providing the infrastructure to host the online portal and database.
      </p>
    </div> -->

    <div class="space-y-3">
      <div class="text-center">
        <h5 class="font-lexend text-gamma text-xl">
          Links
        </h5>
      </div>
      <div class="flex gap-2 items-center">
        <div class="flex items-center">
          <img src="/images/yanglab.png" class="max-h-[20px] max-w-[80px]">
          <span>:</span>
        </div>
        <a class="underline" href="https://yanglab.westlake.edu.cn/" target="_blank">YangLab</a>
      </div>
      <div class="flex gap-2 items-center">
        <div class="flex items-center">
          <GithubOutlined class="mx-1" />
          <span>:</span>
        </div>
        <a class="underline" href="https://github.com/jianyanglab/1KCP" target="_blank">GitHub</a>
      </div>
    </div>
  </div>
</template>
