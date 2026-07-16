// In-memory upload state store for chunked uploads
// Key: fileId, Value: upload metadata and chunk tracking

interface UploadState {
  fileId: string
  filename: string
  mimeType: string
  size: number
  totalChunks: number
  uploadedChunks: Set<number>
  createdAt: number
  lastActivity: number
}

const uploadStates = new Map<string, UploadState>()

// Clean up stale uploads older than 24 hours
const CLEANUP_INTERVAL = 1000 * 60 * 60 // 1 hour
const STALE_THRESHOLD = 1000 * 60 * 60 * 24 // 24 hours

setInterval(() => {
  const now = Date.now()
  for (const [key, state] of uploadStates.entries()) {
    if (now - state.lastActivity > STALE_THRESHOLD) {
      uploadStates.delete(key)
    }
  }
}, CLEANUP_INTERVAL)

export function initUpload(
  fileId: string,
  filename: string,
  mimeType: string,
  size: number,
  totalChunks: number
): number[] {
  const existing = uploadStates.get(fileId)
  if (existing) {
    // Resume: return already uploaded chunk indices
    return Array.from(existing.uploadedChunks)
  }

  uploadStates.set(fileId, {
    fileId,
    filename,
    mimeType,
    size,
    totalChunks,
    uploadedChunks: new Set(),
    createdAt: Date.now(),
    lastActivity: Date.now(),
  })

  return []
}

export function markChunkUploaded(fileId: string, chunkIndex: number): boolean {
  const state = uploadStates.get(fileId)
  if (!state) return false

  state.uploadedChunks.add(chunkIndex)
  state.lastActivity = Date.now()
  return true
}

export function getUploadState(fileId: string): UploadState | undefined {
  return uploadStates.get(fileId)
}

export function isUploadComplete(fileId: string): boolean {
  const state = uploadStates.get(fileId)
  if (!state) return false
  return state.uploadedChunks.size === state.totalChunks
}

export function getUploadedChunks(fileId: string): number[] {
  const state = uploadStates.get(fileId)
  if (!state) return []
  return Array.from(state.uploadedChunks)
}

export function removeUploadState(fileId: string): void {
  uploadStates.delete(fileId)
}

export function categorizeFile(mimeType: string, filename: string): string {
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
