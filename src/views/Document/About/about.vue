<script setup lang="ts">
import MarkdownIt from 'markdown-it'
import MarkdownItAnchor from 'markdown-it-anchor'
import MarkdownItTocDoneRight from 'markdown-it-toc-done-right'
import MarkdownItSub from 'markdown-it-sub'
import MarkdownItSup from 'markdown-it-sup'
import { computed, nextTick, onMounted, ref } from 'vue'
import uslang from 'uslug'
import { Anchor } from 'ant-design-vue'
import en from './about.md?raw'

interface TOC {
  l: number
  n: string
  c?: TOC[]
}

interface ANCHORR {
  key: string
  href: string
  title: string
  children?: ANCHORR[]
}

const toc = ref<TOC>()
const body = ref<string>()

const anchor = computed<ANCHORR[]>(() => {
  return toc.value?.c?.map(item => ({
    key: item.n,
    href: `#${uslang(item.n)}`,
    title: item.n,
    children: item.c?.map(sub => ({
      key: sub.n,
      href: `#${uslang(sub.n)}`,
      title: sub.n,
    })),
  })) || []
})

onMounted(() => {
  const md = new MarkdownIt({ html: true }).use(MarkdownItSub).use(MarkdownItSup).use(MarkdownItAnchor, {
    level: [1, 2],
    permalink: true,
    slugify: uslang,
  }).use(MarkdownItTocDoneRight, {
    level: [1, 2],
    listType: 'ul',
    containerClass: 'markdown-toc',
    callback: async (html: string, ast: TOC) => {
      toc.value = ast
      await nextTick()
      if (location.hash) {
        const el = document.querySelector(`#toc a[href="${location.hash}"]`) as HTMLAnchorElement
        el?.click()
      }
    },
  })
  body.value = md.render(en)
})
</script>

<template>
  <div class="about-stage">
    <div class="min-h-screen max-w-[1280px] mx-auto py-10 px-8 flex gap-8">
      <div class="flex-1 about-panel">
        <div class="markdown-body" v-html="body" />
      </div>
      <div id="toc" class="w-[260px] h-full hidden lg:block">
        <Anchor
          :items="anchor"
          :offset-top="110"
          :target-offset="90"
        />
      </div>
    </div>
  </div>
</template>

<style lang="less">
:root[data-theme="light"] {
  @import (less) "github-markdown-css/github-markdown-light.css";
}

:root[data-theme="dark"] {
  @import (less) "github-markdown-css/github-markdown-dark.css";
}

.about-stage {
  background: var(--bg-page);
}

.about-panel {
  padding: clamp(24px, 4vw, 44px);
  border-radius: 16px;
  background: var(--bg-surface-soft);
  border: 1px solid var(--border-color);
  box-shadow: var(--panel-shadow);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

#toc {
  .ant-anchor::before {
    border-inline-start-color: var(--border-color) !important;
  }

  .ant-anchor-ink {
    background-color: var(--accent) !important;
  }

  .ant-anchor-link-title {
    color: var(--text-secondary) !important;
    transition: color 0.2s ease;

    &:hover {
      color: var(--text-heading) !important;
    }
  }

  .ant-anchor-link-title-active {
    color: var(--accent) !important;
    font-weight: 500;
  }
}

.markdown-body {
  background: transparent !important;
  color: var(--text-body) !important;

  h1, h2, h3, h4 {
    color: var(--text-heading) !important;
    border-bottom-color: var(--border-subtle) !important;
  }

  a {
    color: var(--accent) !important;
  }

  ol {
    list-style: upper-roman;
  }
  ol ol ol ol {
    list-style: decimal;
  }
  pre > code {
    white-space: pre-wrap;
  }
  *:focus-visible {
    outline: none;
  }
}
</style>
