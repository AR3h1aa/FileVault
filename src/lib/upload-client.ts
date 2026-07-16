import { create } from 'zustand'

export interface UploadFile {
  id: string
  file: File
  filename: string
  mimeType: string
  size: number
  category: string
  totalChunks: number
  uploadedChunks: number[]
  progress: number // 0-100
  status: 'pending' | 'uploading' | 'paused' | 'completed' | 'error'
  error?: string
  abortController?: AbortController
}

interface UploadStore {
  files: UploadFile[]
  parallelUploads: boolean
  maxParallel: number

  addFiles: (files: File[]) => void
  removeFile: (id: string) => void
  updateFile: (id: string, updates: Partial<UploadFile>) => void
  startUpload: (id: string) => void
  pauseUpload: (id: string) => void
  resumeUpload: (id: string) => void
  retryUpload: (id: string) => void
  startAllUploads: () => void
  pauseAllUploads: () => void
  setParallelUploads: (enabled: boolean) => void
  clearCompleted: () => void
}

const CHUNK_SIZE = 1024 * 1024 // 1MB chunks

export function calculateTotalChunks(fileSize: number): number {
  return Math.ceil(fileSize / CHUNK_SIZE)
}

function categorizeFile(mimeType: string, filename: string): string {
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  if (mimeType.startsWith('audio/')) return 'audio'

  const ext = filename.split('.').pop()?.toLowerCase() || ''
  const archiveExts = ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'iso', 'dmg']
  const docExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf', 'odt']

  if (archiveExts.includes(ext)) return 'archive'
  if (mimeType.startsWith('application/') && docExts.includes(ext)) return 'document'
  if (docExts.includes(ext)) return 'document'

  return 'other'
}

export const useUploadStore = create<UploadStore>((set, get) => ({
  files: [],
  parallelUploads: true,
  maxParallel: 3,

  addFiles: (newFiles: File[]) => {
    const uploadFiles: UploadFile[] = newFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      filename: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      category: categorizeFile(file.type || 'application/octet-stream', file.name),
      totalChunks: calculateTotalChunks(file.size),
      uploadedChunks: [],
      progress: 0,
      status: 'pending' as const,
    }))
    set((state) => ({ files: [...state.files, ...uploadFiles] }))
  },

  removeFile: (id: string) => {
    set((state) => ({
      files: state.files.filter((f) => f.id !== id),
    }))
  },

  updateFile: (id: string, updates: Partial<UploadFile>) => {
    set((state) => ({
      files: state.files.map((f) => (f.id === id ? { ...f, ...updates } : f)),
    }))
  },

  startUpload: (id: string) => {
    const file = get().files.find((f) => f.id === id)
    if (!file) return
    get().updateFile(id, {
      status: 'uploading',
      abortController: new AbortController(),
    })
    uploadFileChunks(id, get, set)
  },

  pauseUpload: (id: string) => {
    const file = get().files.find((f) => f.id === id)
    if (file?.abortController) {
      file.abortController.abort()
    }
    get().updateFile(id, { status: 'paused' })
  },

  resumeUpload: (id: string) => {
    get().updateFile(id, {
      status: 'uploading',
      abortController: new AbortController(),
    })
    uploadFileChunks(id, get, set)
  },

  retryUpload: (id: string) => {
    get().updateFile(id, {
      status: 'uploading',
      error: undefined,
      abortController: new AbortController(),
    })
    uploadFileChunks(id, get, set)
  },

  startAllUploads: () => {
    const { files, parallelUploads } = get()
    const pendingFiles = files.filter(
      (f) => f.status === 'pending' || f.status === 'paused' || f.status === 'error'
    )

    if (parallelUploads) {
      // Start all pending uploads in parallel
      pendingFiles.forEach((f) => get().startUpload(f.id))
    } else {
      // Start uploads sequentially
      const startNext = (index: number) => {
        if (index >= pendingFiles.length) return
        const file = pendingFiles[index]
        get().updateFile(file.id, {
          status: 'uploading',
          abortController: new AbortController(),
        })
        uploadFileChunks(file.id, get, set, () => {
          startNext(index + 1)
        })
      }
      startNext(0)
    }
  },

  pauseAllUploads: () => {
    const { files } = get()
    files
      .filter((f) => f.status === 'uploading')
      .forEach((f) => get().pauseUpload(f.id))
  },

  setParallelUploads: (enabled: boolean) => {
    set({ parallelUploads: enabled })
  },

  clearCompleted: () => {
    set((state) => ({
      files: state.files.filter((f) => f.status !== 'completed'),
    }))
  },
}))

// Chunked upload logic
async function uploadFileChunks(
  fileId: string,
  get: () => UploadStore,
  set: (fn: (state: UploadStore) => Partial<UploadStore>) => void,
  onComplete?: () => void
) {
  const file = get().files.find((f) => f.id === fileId)
  if (!file) return

  try {
    // Step 1: Initialize or resume upload
    const initRes = await fetch('/api/upload/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileId,
        filename: file.filename,
        mimeType: file.mimeType,
        size: file.size,
        totalChunks: file.totalChunks,
      }),
    })

    if (!initRes.ok) {
      throw new Error('Failed to initialize upload')
    }

    const initData = await initRes.json()
    const uploadedChunks = new Set(initData.uploadedChunks || [])
    
    get().updateFile(fileId, { uploadedChunks: Array.from(uploadedChunks) })

    // Step 2: Upload remaining chunks
    for (let chunkIndex = 0; chunkIndex < file.totalChunks; chunkIndex++) {
      // Check if paused
      const currentState = get().files.find((f) => f.id === fileId)
      if (!currentState || currentState.status === 'paused') {
        return
      }

      // Skip already uploaded chunks
      if (uploadedChunks.has(chunkIndex)) continue

      const start = chunkIndex * CHUNK_SIZE
      const end = Math.min(start + CHUNK_SIZE, file.size)
      const chunk = file.file.slice(start, end)

      const formData = new FormData()
      formData.append('fileId', fileId)
      formData.append('chunkIndex', chunkIndex.toString())
      formData.append('chunk', chunk)

      const currentFile = get().files.find((f) => f.id === fileId)
      const signal = currentFile?.abortController?.signal

      const chunkRes = await fetch('/api/upload/chunk', {
        method: 'POST',
        body: formData,
        signal,
      })

      if (!chunkRes.ok) {
        throw new Error(`Failed to upload chunk ${chunkIndex}`)
      }

      uploadedChunks.add(chunkIndex)

      // Update progress
      const progress = Math.round((uploadedChunks.size / file.totalChunks) * 100)
      get().updateFile(fileId, {
        progress,
        uploadedChunks: Array.from(uploadedChunks),
      })
    }

    // Step 3: Complete upload
    const completeRes = await fetch('/api/upload/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileId,
        filename: file.filename,
        mimeType: file.mimeType,
        size: file.size,
        totalChunks: file.totalChunks,
      }),
    })

    if (!completeRes.ok) {
      throw new Error('Failed to complete upload')
    }

    const completeData = await completeRes.json()

    get().updateFile(fileId, {
      status: 'completed',
      progress: 100,
    })

    // Emit WebSocket notification
    try {
      const { io } = await import('socket.io-client')
      const socket = io('/?XTransformPort=3003', {
        path: '/',
        transports: ['websocket'],
      })
      socket.emit('file-uploaded', completeData.file)
      socket.disconnect()
    } catch (e) {
      console.error('WebSocket notification error:', e)
    }

    onComplete?.()
  } catch (error: unknown) {
    const currentFile = get().files.find((f) => f.id === fileId)
    if (currentFile?.status === 'paused') return

    const errorMessage = error instanceof Error ? error.message : 'Upload failed'
    get().updateFile(fileId, {
      status: 'error',
      error: errorMessage,
    })
    onComplete?.()
  }
}
