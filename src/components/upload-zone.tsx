'use client'

import { useCallback, useRef, useState } from 'react'
import { useUploadStore } from '@/lib/upload-client'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Upload, Zap, Pause, Play, X, Trash2 } from 'lucide-react'

export function UploadZone() {
  const {
    files,
    parallelUploads,
    addFiles,
    removeFile,
    startUpload,
    pauseUpload,
    resumeUpload,
    retryUpload,
    startAllUploads,
    pauseAllUploads,
    setParallelUploads,
    clearCompleted,
  } = useUploadStore()

  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const droppedFiles = Array.from(e.dataTransfer.files)
    if (droppedFiles.length > 0) {
      addFiles(droppedFiles)
    }
  }, [addFiles])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : []
    if (selectedFiles.length > 0) {
      addFiles(selectedFiles)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [addFiles])

  const hasPendingFiles = files.some(
    (f) => f.status === 'pending' || f.status === 'paused' || f.status === 'error'
  )
  const hasUploadingFiles = files.some((f) => f.status === 'uploading')
  const hasCompletedFiles = files.some((f) => f.status === 'completed')

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
  }

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer
          ${isDragging
            ? 'border-blue-400 bg-blue-500/10 scale-[1.02]'
            : 'border-border hover:border-blue-400/50 hover:bg-accent/50'
          }
        `}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        <div className="flex flex-col items-center gap-3">
          <div className={`p-4 rounded-full ${isDragging ? 'bg-blue-500/20' : 'bg-muted'}`}>
            <Upload className={`h-8 w-8 ${isDragging ? 'text-blue-400' : 'text-muted-foreground'}`} />
          </div>
          <div>
            <p className="text-lg font-medium">
              {isDragging ? 'فایل‌ها را اینجا رها کنید' : 'فایل‌ها را بکشید و رها کنید'}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              یا برای انتخاب فایل کلیک کنید (آپلود چندتایی پشتیبانی می‌شود)
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 p-3 bg-card rounded-lg border border-border">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-blue-400" />
            <span className="text-sm font-medium">آپلود موازی</span>
            <Switch
              checked={parallelUploads}
              onCheckedChange={setParallelUploads}
            />
          </div>

          <div className="flex-1" />

          {hasPendingFiles && (
            <Button
              size="sm"
              onClick={startAllUploads}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Play className="h-4 w-4 mr-1" />
              شروع همه
            </Button>
          )}

          {hasUploadingFiles && (
            <Button
              size="sm"
              variant="outline"
              onClick={pauseAllUploads}
            >
              <Pause className="h-4 w-4 mr-1" />
              توقف همه
            </Button>
          )}

          {hasCompletedFiles && (
            <Button
              size="sm"
              variant="ghost"
              onClick={clearCompleted}
              className="text-muted-foreground"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              پاک کردن تکمیل‌شده‌ها
            </Button>
          )}
        </div>
      )}

      {/* Upload List */}
      {files.length > 0 && (
        <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border group"
            >
              {/* File Icon */}
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <span className="text-lg">
                  {file.mimeType.startsWith('image/') ? '🖼️' :
                   file.mimeType.startsWith('video/') ? '🎬' :
                   file.mimeType.startsWith('audio/') ? '🎵' :
                   file.category === 'archive' ? '📦' :
                   file.category === 'document' ? '📄' : '📎'}
                </span>
              </div>

              {/* File Info & Progress */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium truncate">{file.filename}</p>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {formatSize(file.size)}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-1.5 relative h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ${
                      file.status === 'error' ? 'bg-red-500' :
                      file.status === 'completed' ? 'bg-green-500' :
                      file.status === 'paused' ? 'bg-yellow-500' :
                      'bg-blue-500'
                    }`}
                    style={{ width: `${file.progress}%` }}
                  />
                </div>

                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">
                    {file.status === 'pending' && 'در انتظار...'}
                    {file.status === 'uploading' && `آپلود... ${file.progress}%`}
                    {file.status === 'paused' && `متوقف شده ${file.progress}%`}
                    {file.status === 'completed' && '✅ تکمیل شد'}
                    {file.status === 'error' && `❌ ${file.error || 'خطا'}`}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {file.uploadedChunks.length}/{file.totalChunks} بخش
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {(file.status === 'pending' || file.status === 'error') && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-blue-400 hover:text-blue-300"
                    onClick={() => file.status === 'error' ? retryUpload(file.id) : startUpload(file.id)}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                )}
                {file.status === 'uploading' && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-yellow-400 hover:text-yellow-300"
                    onClick={() => pauseUpload(file.id)}
                  >
                    <Pause className="h-4 w-4" />
                  </Button>
                )}
                {file.status === 'paused' && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-blue-400 hover:text-blue-300"
                    onClick={() => resumeUpload(file.id)}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => removeFile(file.id)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
