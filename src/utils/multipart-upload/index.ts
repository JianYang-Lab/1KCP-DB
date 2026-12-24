import SparkMD5 from 'spark-md5'
import { FileAPI } from '@/apis'
import { useAuthStore } from '@/stores'

const MB = 1024 * 1024
const DEFAULT_CONCURRENCY = 3
const MAX_RETRY_COUNT = 3
const CHECKPOINT_VERSION = 1

interface MultipartCheckpoint {
  version: 1
  fingerprint: string
  fileName: string
  fileSize: number
  lastModified: number
  path: string
  uploadId: string
  chunkSize: number
  parts: FileAPI.MultipartPart[]
  createdAt: number
  updatedAt: number
}

interface UploadPartTask {
  partNumber: number
  start: number
  end: number
}

interface UploadingPartProgress {
  loaded: number
  total: number
}

export type MultipartUploadStage = 'preparing' | 'checking' | 'uploading' | 'finalizing'

export interface MultipartUploadProgress {
  stage: MultipartUploadStage
  percent: number
  loadedBytes: number
  totalBytes: number
  uploadedUnits: number
  totalUnits: number
  speedBytesPerSecond: number
  canResume: boolean
}

export interface MultipartUploadOptions {
  path: string
  userId: string
  concurrency?: number
  signal?: AbortSignal
  onProgress?: (progress: MultipartUploadProgress) => void
}

export interface MultipartUploadResult {
  path: string
  uploadId: string
}

function getChunkSize(fileSize: number) {
  if (fileSize < 512 * MB)
    return 16 * MB

  if (fileSize < 5 * 1024 * MB)
    return 32 * MB

  if (fileSize < 20 * 1024 * MB)
    return 64 * MB

  return 128 * MB
}

function normalizePath(path: string) {
  return path.replace(/^\/+/, '')
}

function normalizeETag(etag: string | null) {
  return (etag || '').replace(/^"+|"+$/g, '')
}

function getUploadUrl(signedUrl: string) {
  return signedUrl
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++)
    binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

async function blobToArrayBuffer(blob: Blob) {
  return await blob.arrayBuffer()
}

async function calculateMd5Base64(blob: Blob) {
  const buffer = await blobToArrayBuffer(blob)
  const binaryMd5 = SparkMD5.ArrayBuffer.hash(buffer, true)
  const bytes = new Uint8Array(binaryMd5.length)
  for (let i = 0; i < binaryMd5.length; i++)
    bytes[i] = binaryMd5.charCodeAt(i)
  return arrayBufferToBase64(bytes.buffer)
}

async function calculateMd5Hex(blob: Blob) {
  const buffer = await blobToArrayBuffer(blob)
  return SparkMD5.ArrayBuffer.hash(buffer)
}

async function calculateFingerprint(file: globalThis.File) {
  const sampleSize = Math.min(file.size, MB)
  const firstChunk = file.slice(0, sampleSize)
  const lastChunk = file.slice(Math.max(file.size - sampleSize, 0), file.size)
  const [firstMd5, lastMd5] = await Promise.all([
    calculateMd5Hex(firstChunk),
    calculateMd5Hex(lastChunk),
  ])

  return [
    file.name,
    file.size,
    file.lastModified,
    firstMd5,
    lastMd5,
  ].join(':')
}

function getCheckpointKey(userId: string, fingerprint: string) {
  const { tenantId } = useAuthStore()
  return `1kcp:multipart-upload:${tenantId || '_'}:${userId}:${fingerprint}`
}

function readCheckpoint(key: string): MultipartCheckpoint | null {
  const raw = localStorage.getItem(key)
  if (!raw)
    return null

  try {
    const checkpoint = JSON.parse(raw) as MultipartCheckpoint
    if (checkpoint.version !== CHECKPOINT_VERSION)
      return null
    return checkpoint
  }
  catch {
    return null
  }
}

function writeCheckpoint(key: string, checkpoint: MultipartCheckpoint) {
  localStorage.setItem(key, JSON.stringify({
    ...checkpoint,
    updatedAt: Date.now(),
  }))
}

function removeCheckpoint(key: string) {
  localStorage.removeItem(key)
}

function mergeParts(parts: FileAPI.MultipartPart[]) {
  const map = new Map<number, FileAPI.MultipartPart>()
  for (const part of parts) {
    if (part.PartNumber && part.ETag) {
      map.set(part.PartNumber, {
        PartNumber: part.PartNumber,
        ETag: normalizeETag(part.ETag),
      })
    }
  }
  return [...map.values()].sort((a, b) => a.PartNumber - b.PartNumber)
}

function createPartTasks(file: globalThis.File, chunkSize: number) {
  const tasks: UploadPartTask[] = []
  const total = Math.ceil(file.size / chunkSize)

  for (let i = 0; i < total; i++) {
    tasks.push({
      partNumber: i + 1,
      start: i * chunkSize,
      end: Math.min((i + 1) * chunkSize, file.size),
    })
  }

  return tasks
}

function ensureNotAborted(signal?: AbortSignal) {
  if (signal?.aborted)
    throw new DOMException('Upload aborted', 'AbortError')
}

function putPart({
  signedUrl,
  chunk,
  contentMd5,
  signal,
  onProgress,
}: {
  signedUrl: string
  chunk: Blob
  contentMd5: string
  signal?: AbortSignal
  onProgress?: (loaded: number) => void
}) {
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    const abort = () => xhr.abort()
    signal?.addEventListener('abort', abort, { once: true })

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable)
        onProgress?.(event.loaded)
    }

    xhr.onload = () => {
      signal?.removeEventListener('abort', abort)
      if (xhr.status >= 200 && xhr.status < 300) {
        const etag = normalizeETag(xhr.getResponseHeader('ETag'))
        if (!etag)
          reject(new Error('Upload part succeeded but ETag is missing. Please check OBS CORS Expose-Headers.'))
        else
          resolve(etag)
      }
      else {
        reject(new Error(`Upload part failed with HTTP ${xhr.status}`))
      }
    }

    xhr.onerror = () => {
      signal?.removeEventListener('abort', abort)
      reject(new Error('Upload part failed'))
    }

    xhr.onabort = () => {
      signal?.removeEventListener('abort', abort)
      reject(new DOMException('Upload aborted', 'AbortError'))
    }

    xhr.open('PUT', signedUrl)
    xhr.setRequestHeader('Content-Type', 'application/octet-stream')
    xhr.setRequestHeader('Content-MD5', contentMd5)
    xhr.send(chunk)
  })
}

async function uploadTask({
  file,
  path,
  uploadId,
  task,
  signal,
  onProgress,
}: {
  file: globalThis.File
  path: string
  uploadId: string
  task: UploadPartTask
  signal?: AbortSignal
  onProgress?: (loaded: number) => void
}) {
  const chunk = file.slice(task.start, task.end)

  for (let attempt = 1; attempt <= MAX_RETRY_COUNT; attempt++) {
    ensureNotAborted(signal)
    try {
      const contentMd5 = await calculateMd5Base64(chunk)
      const signedUrl = await FileAPI.multipartSignUrl({
        path,
        uploadId,
        partNumber: task.partNumber,
        contentMd5,
      })

      const etag = await putPart({
        signedUrl: getUploadUrl(signedUrl),
        chunk,
        contentMd5,
        signal,
        onProgress,
      })

      return {
        PartNumber: task.partNumber,
        ETag: etag,
      }
    }
    catch (error) {
      ensureNotAborted(signal)
      if (attempt === MAX_RETRY_COUNT)
        throw error
      await sleep(attempt * 500)
    }
  }

  throw new Error(`Upload part ${task.partNumber} failed`)
}

export async function uploadMultipart(file: globalThis.File, options: MultipartUploadOptions): Promise<MultipartUploadResult> {
  const path = normalizePath(options.path)
  const concurrency = options.concurrency || DEFAULT_CONCURRENCY
  const fingerprint = await calculateFingerprint(file)
  const checkpointKey = getCheckpointKey(options.userId, fingerprint)
  const existingCheckpoint = readCheckpoint(checkpointKey)
  const now = Date.now()
  let currentStage: MultipartUploadStage = 'preparing'
  let speedStartedAt = Date.now()
  let speedStartedBytes = 0
  let lastEmittedLoadedBytes = 0

  ensureNotAborted(options.signal)

  const emitProgress = ({
    loadedBytes = 0,
    uploadedUnits = 0,
    totalUnits = 0,
    canResume = false,
  }: {
    loadedBytes?: number
    uploadedUnits?: number
    totalUnits?: number
    canResume?: boolean
  } = {}) => {
    const safeLoadedBytes = Math.max(lastEmittedLoadedBytes, Math.min(loadedBytes, file.size))
    lastEmittedLoadedBytes = safeLoadedBytes
    const elapsedSeconds = Math.max((Date.now() - speedStartedAt) / 1000, 0.1)
    const speedBytesPerSecond = currentStage === 'uploading'
      ? Math.max((safeLoadedBytes - speedStartedBytes) / elapsedSeconds, 0)
      : 0
    const percent = file.size === 0 ? 100 : Math.floor((safeLoadedBytes / file.size) * 100)

    options.onProgress?.({
      stage: currentStage,
      percent: Math.min(percent, currentStage === 'finalizing' ? 100 : 99),
      loadedBytes: safeLoadedBytes,
      totalBytes: file.size,
      uploadedUnits,
      totalUnits,
      speedBytesPerSecond,
      canResume,
    })
  }

  emitProgress()

  let checkpoint: MultipartCheckpoint
  if (
    existingCheckpoint
    && existingCheckpoint.fileName === file.name
    && existingCheckpoint.fileSize === file.size
    && existingCheckpoint.lastModified === file.lastModified
  ) {
    checkpoint = existingCheckpoint
  }
  else {
    const uploadId = await FileAPI.multipartInit(path)
    checkpoint = {
      version: CHECKPOINT_VERSION,
      fingerprint,
      fileName: file.name,
      fileSize: file.size,
      lastModified: file.lastModified,
      path,
      uploadId,
      chunkSize: getChunkSize(file.size),
      parts: [],
      createdAt: now,
      updatedAt: now,
    }
    writeCheckpoint(checkpointKey, checkpoint)
  }

  try {
    currentStage = 'checking'
    emitProgress()
    checkpoint.parts = mergeParts(await FileAPI.multipartListParts({
      path: checkpoint.path,
      uploadId: checkpoint.uploadId,
    }))
    writeCheckpoint(checkpointKey, checkpoint)
  }
  catch {
    const uploadId = await FileAPI.multipartInit(path)
    checkpoint = {
      version: CHECKPOINT_VERSION,
      fingerprint,
      fileName: file.name,
      fileSize: file.size,
      lastModified: file.lastModified,
      path,
      uploadId,
      chunkSize: getChunkSize(file.size),
      parts: [],
      createdAt: now,
      updatedAt: now,
    }
    writeCheckpoint(checkpointKey, checkpoint)
  }

  const tasks = createPartTasks(file, checkpoint.chunkSize)
  const uploadedPartNumbers = new Set(checkpoint.parts.map(part => part.PartNumber))
  const pendingTasks = tasks.filter(task => !uploadedPartNumbers.has(task.partNumber))
  const uploadedBytesByPart = new Map<number, number>()
  const uploadingProgress = new Map<number, UploadingPartProgress>()
  const hadSavedProgress = checkpoint.parts.length > 0

  for (const part of checkpoint.parts) {
    const task = tasks[part.PartNumber - 1]
    if (task)
      uploadedBytesByPart.set(part.PartNumber, task.end - task.start)
  }

  const updateProgress = () => {
    const uploadedBytes = [...uploadedBytesByPart.values()].reduce((sum, bytes) => sum + bytes, 0)
    const currentBytes = [...uploadingProgress.values()].reduce((sum, part) => sum + Math.min(part.loaded, part.total), 0)
    emitProgress({
      loadedBytes: uploadedBytes + currentBytes,
      uploadedUnits: uploadedBytesByPart.size,
      totalUnits: tasks.length,
      canResume: hadSavedProgress || uploadedBytesByPart.size > 0,
    })
  }

  currentStage = pendingTasks.length ? 'uploading' : 'finalizing'
  speedStartedAt = Date.now()
  speedStartedBytes = [...uploadedBytesByPart.values()].reduce((sum, bytes) => sum + bytes, 0)
  updateProgress()

  let nextIndex = 0

  async function worker() {
    while (nextIndex < pendingTasks.length) {
      ensureNotAborted(options.signal)
      const task = pendingTasks[nextIndex++]
      const partSize = task.end - task.start
      uploadingProgress.set(task.partNumber, {
        loaded: 0,
        total: partSize,
      })

      const part = await uploadTask({
        file,
        path: checkpoint.path,
        uploadId: checkpoint.uploadId,
        task,
        signal: options.signal,
        onProgress: (loaded) => {
          uploadingProgress.set(task.partNumber, {
            loaded,
            total: partSize,
          })
          updateProgress()
        },
      })

      uploadingProgress.delete(task.partNumber)
      uploadedBytesByPart.set(task.partNumber, partSize)
      checkpoint.parts = mergeParts([...checkpoint.parts, part])
      writeCheckpoint(checkpointKey, checkpoint)
      updateProgress()
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, pendingTasks.length) }, () => worker()))

  currentStage = 'finalizing'
  updateProgress()
  const completedParts = mergeParts(checkpoint.parts)
  await FileAPI.multipartComplete({
    path: checkpoint.path,
    uploadId: checkpoint.uploadId,
    parts: completedParts,
  })

  removeCheckpoint(checkpointKey)
  emitProgress({
    loadedBytes: file.size,
    uploadedUnits: tasks.length,
    totalUnits: tasks.length,
  })

  return {
    path: checkpoint.path,
    uploadId: checkpoint.uploadId,
  }
}

export async function abortMultipartUpload(file: globalThis.File, userId: string) {
  const fingerprint = await calculateFingerprint(file)
  const checkpointKey = getCheckpointKey(userId, fingerprint)
  const checkpoint = readCheckpoint(checkpointKey)

  if (!checkpoint)
    return

  try {
    await FileAPI.multipartAbort({
      path: checkpoint.path,
      uploadId: checkpoint.uploadId,
    })
  }
  finally {
    removeCheckpoint(checkpointKey)
  }
}
