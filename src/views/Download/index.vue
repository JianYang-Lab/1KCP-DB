<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import { DownOutlined, DownloadOutlined, LinkOutlined } from '@ant-design/icons-vue'
import { Select, message } from 'ant-design-vue'
import copy from 'copy-to-clipboard'
import dayjs from 'dayjs'
import type { DownloadFile, DownloadVersion, FileList } from '@/apis/downloads'
import { getDownloadFileList } from '@/apis/downloads'

const collections = [
  {
    key: 'pangenome',
    hash: '#Pangenome-Graph',
    title: 'Pangenome graph',
    archive: '1kcp.gfa.tar.gz',
  },
  {
    key: 'annotation',
    hash: '#Pangenome-annotation',
    title: 'Pangenome annotation',
    archive: '1kcp.annotation.tsv.tar.gz',
  },
  {
    key: 'variant',
    hash: '#Variant',
    title: 'Genetic variant',
    archive: '1kcp.varaint.vcf.tar.gz',
  },
  {
    key: 'eqtl',
    hash: '#eQTL-Summary',
    title: 'eQTL summary',
    archive: '1kcp.eqtl.summary.tar.gz',
  },
] as const

const route = useRoute()
const router = useRouter()
const versionKey = computed<DownloadVersion>(() => route.query.version === 'v1' ? 'v1' : 'v2')
const version = computed(() => versionKey.value.toUpperCase() as 'V1' | 'V2')

const versionOptions: { value: DownloadVersion, label: string }[] = [
  { value: 'v1', label: 'V1 update date: 2025-12-02' },
  { value: 'v2', label: 'V2 update date: 2026-12-04' },
]

function handleVersionChange(next: DownloadVersion) {
  if (next === versionKey.value)
    return
  return router.push({ query: { ...route.query, version: next }, hash: route.hash })
}
const fileLists = ref<Partial<Record<DownloadVersion, FileList>>>({})
const loadingVersion = ref<DownloadVersion | null>(null)
const failedVersions = ref<Partial<Record<DownloadVersion, boolean>>>({})
const fileList = computed(() => fileLists.value[versionKey.value])
const loading = computed(() => loadingVersion.value === versionKey.value)
const failed = computed(() => Boolean(failedVersions.value[versionKey.value]))
const pageSize = 9
function createDefaultLimits(): Record<keyof FileList, number> {
  return {
    pangenome: pageSize,
    annotation: pageSize,
    variant: pageSize,
    eqtl: pageSize,
  }
}
const limits = ref<Record<keyof FileList, number>>(createDefaultLimits())
const sections = computed(() => collections.map(collection => ({
  ...collection,
  files: fileList.value?.[collection.key] ?? [],
  archiveUrl: `${resourcePath(collection.key)}merge/${collection.archive}`,
})))

function resourcePath(key: keyof FileList) {
  const versionSegment = versionKey.value === 'v2' ? 'v2/' : ''
  return `https://yanglab.westlake.edu.cn/resources/1kcp/${versionSegment}${key}/`
}

async function loadFiles(targetVersion: DownloadVersion = versionKey.value) {
  if (loadingVersion.value === targetVersion || fileLists.value[targetVersion])
    return
  loadingVersion.value = targetVersion
  failedVersions.value[targetVersion] = false
  try {
    const data = await getDownloadFileList(targetVersion)
    if (!collections.every(item => Array.isArray(data?.[item.key])))
      throw new Error('Invalid file list')
    fileLists.value[targetVersion] = data
  }
  catch {
    failedVersions.value[targetVersion] = true
  }
  finally {
    if (loadingVersion.value === targetVersion)
      loadingVersion.value = null
  }
}

const catalogNavigation = ref<HTMLElement>()
const catalog = ref<HTMLElement>()
const activeCollection = ref<string>(collections[0].hash)

function updateActiveCollection() {
  if (!catalogNavigation.value)
    return

  const boundary = catalogNavigation.value.getBoundingClientRect().bottom + 30
  let visibleCollection: string = collections[0].hash
  for (const { hash } of collections) {
    const section = document.getElementById(hash.slice(1))
    if (section && section.getBoundingClientRect().top <= boundary)
      visibleCollection = hash
  }

  const { scrollHeight, clientHeight } = document.documentElement
  if (scrollHeight > clientHeight && window.scrollY >= scrollHeight - clientHeight - 2)
    visibleCollection = collections[collections.length - 1].hash

  activeCollection.value = visibleCollection
}

useEventListener('scroll', updateActiveCollection, { passive: true })
useEventListener('resize', updateActiveCollection)
useResizeObserver(catalog, updateActiveCollection)

async function scrollToCollection(hash: string) {
  if (!collections.some(collection => collection.hash === hash))
    return
  await nextTick()
  const section = document.getElementById(hash.slice(1))
  const navigation = catalogNavigation.value
  if (!section || !navigation)
    return

  const stickyTop = Number.parseFloat(getComputedStyle(navigation).top)
  const offset = stickyTop + navigation.offsetHeight + 12
  window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top - offset })
  updateActiveCollection()
}

onMounted(async () => {
  await loadFiles()
  if (route.hash)
    await scrollToCollection(route.hash)
})
watch(versionKey, (nextVersion) => {
  limits.value = createDefaultLimits()
  loadFiles(nextVersion)
})
watch(() => route.hash, scrollToCollection)

function fileUrl(key: keyof FileList, file: DownloadFile) {
  return resourcePath(key) + file.name.split('/').map(encodeURIComponent).join('/')
}

function formatSize(bytes: DownloadFile['size']) {
  const size = Number(bytes)
  if (bytes == null || bytes === '' || !Number.isFinite(size) || size < 0)
    return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  const index = size < 1 ? 0 : Math.min(Math.floor(Math.log2(size) / 10), units.length - 1)
  return `${Number((size / 1024 ** index).toFixed(2))} ${units[index]}`
}

function formatDate(value: DownloadFile['release_time']) {
  if (value == null || value === '')
    return '—'
  const numeric = Number(value)
  const date = Number.isFinite(numeric) ? dayjs.unix(numeric) : dayjs(value)
  return date.isValid() ? date.format('YYYY-MM-DD') : '—'
}

async function copyLink(url: string) {
  try {
    if (navigator.clipboard)
      await navigator.clipboard.writeText(url)
    else if (!copy(url))
      throw new Error('Clipboard unavailable')
    message.success('Download link copied')
  }
  catch {
    message.error('Could not copy the download link')
  }
}
</script>

<template>
  <main class="download-page">
    <div class="download-inner">
      <h1 class="sr-only">
        Download
      </h1>
      <div ref="catalogNavigation" class="catalog-navigation">
        <nav class="collection-links" aria-label="Collections">
          <RouterLink
            v-for="item in collections" :key="item.key" :to="{ query: route.query, hash: item.hash }"
            :aria-current="activeCollection === item.hash ? 'location' : undefined"
            @click="route.hash === item.hash && scrollToCollection(item.hash)"
          >
            {{ item.title }}
          </RouterLink>
        </nav>
        <Select
          :value="versionKey"
          :options="versionOptions"
          size="small"
          class="version-select"
          aria-label="Dataset version"
          @change="(value) => handleVersionChange(value as DownloadVersion)"
        />
      </div>

      <div v-if="loading" class="catalog-state" role="status">
        Loading files…
      </div>
      <div v-else-if="failed" class="catalog-state" role="status">
        <span>Couldn’t load the file list.</span>
        <button class="text-action" type="button" @click="loadFiles()">
          Try again
        </button>
      </div>

      <div ref="catalog" class="catalog">
        <section v-for="collection in sections" :id="collection.hash.slice(1)" :key="collection.key" class="collection-panel" :aria-labelledby="`${collection.key}-title`">
          <header class="collection-header">
            <div class="collection-heading">
              <h2 :id="`${collection.key}-title`">
                {{ collection.title }}
              </h2>
              <div class="archive-actions">
                <a :href="collection.archiveUrl" :download="collection.archive" :aria-label="`Download ${collection.title} ${version} archive`">
                  <DownloadOutlined aria-hidden="true" /> Download all
                </a>
                <button type="button" :aria-label="`Copy ${collection.title} ${version} archive link`" title="Copy archive link" @click="copyLink(collection.archiveUrl)">
                  <LinkOutlined aria-hidden="true" />
                </button>
              </div>
            </div>
          </header>
          <div v-if="fileList && !collection.files.length" class="catalog-state">
            No individual files in this collection.
          </div>
          <template v-if="collection.files.length">
            <table class="file-table">
              <caption class="sr-only">
                {{ collection.title }} files, {{ version }}
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span class="sr-only">File name</span>
                  </th>
                  <th scope="col">
                    <span class="sr-only">Size</span>
                  </th>
                  <th scope="col">
                    <span class="sr-only">Released</span>
                  </th>
                  <th scope="col">
                    <span class="sr-only">File actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="file in collection.files.slice(0, limits[collection.key])" :key="file.name">
                  <td class="name-cell">
                    <div>
                      <a class="filename" :href="fileUrl(collection.key, file)" :download="file.name">{{ file.name }}</a>
                      <span class="mobile-meta">{{ formatSize(file.size) }} · {{ formatDate(file.release_time) }}</span>
                    </div>
                  </td>
                  <td class="file-meta">
                    {{ formatSize(file.size) }}
                  </td>
                  <td class="file-meta">
                    {{ formatDate(file.release_time) }}
                  </td>
                  <td class="file-actions">
                    <a :href="fileUrl(collection.key, file)" :download="file.name" :aria-label="`Download ${file.name}`" title="Download file"><DownloadOutlined /></a>
                    <button type="button" :aria-label="`Copy link to ${file.name}`" title="Copy file link" @click="copyLink(fileUrl(collection.key, file))">
                      <LinkOutlined />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
            <footer v-if="collection.files.length > pageSize" class="list-footer">
              <span>Showing {{ Math.min(limits[collection.key], collection.files.length) }} of {{ collection.files.length }} files</span>
              <button v-if="limits[collection.key] < collection.files.length" class="text-action" type="button" @click="limits[collection.key] += pageSize">
                Show more <DownOutlined />
              </button>
              <button v-else class="text-action" type="button" @click="limits[collection.key] = pageSize">
                Show less <DownOutlined class="rotate-180" />
              </button>
            </footer>
          </template>
        </section>
      </div>
    </div>
  </main>
</template>

<style scoped src="./download.css"></style>
