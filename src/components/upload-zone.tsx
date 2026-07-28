'use client'

import { useCallback, useRef, useState, useEffect } from 'react'
import { useUploadStore } from '@/lib/upload-client'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Upload, Zap, Pause, Play, X, Trash2 } from 'lucide-react'
import { animate } from 'animejs'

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
  const dropZoneRef = useRef<HTMLDivElement>(null)
  const listContainerRef = useRef<HTMLDivElement>(null)

  // Animate file items on mount
  useEffect(() => {
    if (listContainerRef.current && files.length > 0) {
      const items = listContainerRef.current.querySelectorAll('.file-item')
      animate(items, {
        translateY: [20, 0],
        opacity: [0, 1],
        duration: 300,
        ease: 'easeOutCubic',
        delay: 50,
      })
    }
  }, [files.length])

  // Animate drop zone on drag state change
  useEffect(() => {
    if (dropZoneRef.current) {
      animate(dropZoneRef.current, {
        scale: isDragging ? [1, 1.02] : [1.02, 1],
        duration: 200,
        ease: 'easeOutCubic',
      })
    }
  }, [isDragging])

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

  const animateRemove = useCallback((id: string, element: HTMLElement | null) => {
    if (element) {
      animate(element, {
        translateX: -50,
        opacity: 0,
        height: 0,
        marginBottom: 0,
        paddingTop: 0,
        paddingBottom: 0,
        duration: 300,
        ease: 'easeInCubic',
        onComplete: () => removeFile(id),
      })
    } else {
      removeFile(id)
    }
  }, [removeFile])

  const hasPendingFiles = files.some(
    (f) => f.status === 'pending' || f.status === 'paused' || f.status === 'error'
  )
  const hasUploadingFiles = files.some((f) => f.status === 'uploading')
  const hasCompletedFiles = files.some((f) => f.status === 'completed')

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0\u00a0B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))}\u00a0${sizes[i]}`
  }

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        ref={dropZoneRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center transition-colors duration-200 cursor-pointer focus-ring
          ${isDragging
            ? 'border-flow-primary bg-flow-primary/10'
            : 'border-border hover:border-flow-primary/50 hover:bg-accent/50'
          }
        `}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            fileInputRef.current?.click()
          }
        }}
        tabIndex={0}
        role="button"
        aria-label="انتخاب فایل برای آپلود. فایل\u200cها را بکشید و رها کنید یا کلیک کنید."
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          aria-label="فایل\u200cها برای آپلود"
        />
        <div className="flex flex-col items-center gap-3">
          <div className={`p-4 rounded-full transition-colors duration-200 ${isDragging ? 'bg-flow-primary/20' : 'bg-muted'}`}>
            <Upload className={`h-8 w-8 transition-colors duration-200 ${isDragging ? 'text-flow-primary' : 'text-muted-foreground'}`} aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-medium text-wrap:balance">
              {isDragging ? 'فایل\u200cها را اینجا رها کنید' : 'فایل\u200cها را بکشید و رها کنید'}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              یا برای انتخاب فایل کلیک کنید (آپلود چندتایی پشتیبانی می\u200cشود)
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 p-3 bg-card rounded-lg border border-border animate-flow-slide-up">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-flow-primary" aria-hidden="true" />
            <span className="text-sm font-medium">آپلود موازی</span>
            <Switch
              checked={parallelUploads}
              onCheckedChange={setParallelUploads}
              aria-label="آپلود موازی"
            />
          </div>

          <div className="flex-1" />

          {hasPendingFiles && (
            <Button
              size="sm"
              onClick={startAllUploads}
              className="bg-flow-primary hover:bg-flow-primary/90 text-flow-primary-foreground focus-ring"
              aria-label="شروع آپلود همه فایل\u200cها"
            >
              <Play className="h-4 w-4 mr-1" aria-hidden="true" />
              شروع همه
            </Button>
          )}

          {hasUploadingFiles && (
            <Button
              size="sm"
              variant="outline"
              onClick={pauseAllUploads}
              className="focus-ring"
              aria-label="توقف آپلود همه فایل\u200cها"
            >
              <Pause className="h-4 w-4 mr-1" aria-hidden="true" />
              توقف همه
            </Button>
          )}

          {hasCompletedFiles && (
            <Button
              size="sm"
              variant="ghost"
              onClick={clearCompleted}
              className="text-muted-foreground focus-ring"
              aria-label="پاک کردن فایل\u200cهای تکمیل\u200cشده از لیست"
            >
              <Trash2 className="h-4 w-4 mr-1" aria-hidden="true" />
              پاک کردن تکمیل\u200cشده\u200cها
            </Button>
          )}
        </div>
      )}

      {/* Upload List */}
      {files.length > 0 && (
        <div ref={listContainerRef} className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar" role="list" aria-label="لیست فایل\u200cهای آپلود">
          {files.map((file) => (
            <div
              key={file.id}
              className="file-item flex items-center gap-3 p-3 bg-card rounded-lg border border-border group min-w-0 focus-ring"
              role="listitem"
              id={`file-${file.id}`}
            >
              {/* File Icon */}
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-muted flex items-center justify-center" aria-hidden="true">
                <span className="text-lg">
                  {file.mimeType.startsWith('image/') ? '\uD83D\uDDBC' :
                   file.mimeType.startsWith('video/') ? '\uD83C\uDFA5' :
                   file.mimeType.startsWith('audio/') ? '\uD83C\uDFA7' :
                   file.category === 'archive' ? '\uD83D\uDCE6' :
                   file.category === 'document' ? '\uD83D\uDCC4' : '\uD83D\uDCC7'}
                </span>
              </div>

              {/* File Info & Progress */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium truncate" title={file.filename}>{file.filename}</p>
                  <span className="text-xs text-muted-foreground flex-shrink-0 tabular-nums">
                    {formatSize(file.size)}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-1.5 relative h-2 bg-muted rounded-full overflow-hidden" role="progressbar" aria-valuenow={file.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`پیشرفت آپلود ${file.filename}`}>
                  <div
                    className={`absolute inset-y-0 left-0 rounded-full ${
                      file.status === 'error' ? 'bg-flow-danger' :
                      file.status === 'completed' ? 'bg-flow-success' :
                      file.status === 'paused' ? 'bg-flow-warning' :
                      'bg-flow-primary'
                    }`}
                    style={{ width: `${file.progress}%`, transitionProperty: 'width', transitionDuration: '300ms', transitionTimingFunction: 'ease-out' }}
                  />
                  {file.status === 'uploading' && (
                    <div className="absolute inset-y-0 left-0 rounded-full animate-flow-shimmer" style={{ width: `${file.progress}%` }} />
                  )}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {file.status === 'pending' && 'در انتظار\u2026'}
                    {file.status === 'uploading' && `آپلود\u2026 ${file.progress}%`}
                    {file.status === 'paused' && `متوقف\u200c شده ${file.progress}%`}
                    {file.status === 'completed' && 'تکمیل شد'}
                    {file.status === 'error' && `خطا: ${file.error || 'آپلود ناموفق'}`}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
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
                    className="h-8 w-8 text-flow-primary hover:text-flow-primary/80 focus-ring"
                    onClick={() => file.status === 'error' ? retryUpload(file.id) : startUpload(file.id)}
                    aria-label={file.status === 'error' ? `تلاش مجدد آپلود ${file.filename}` : `شروع آپلود ${file.filename}`}
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
                {file.status === 'uploading' && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-flow-warning hover:text-flow-warning/80 focus-ring"
                    onClick={() => pauseUpload(file.id)}
                    aria-label={`توقف آپلود ${file.filename}`}
                  >
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
                {file.status === 'paused' && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-flow-primary hover:text-flow-primary/80 focus-ring"
                    onClick={() => resumeUpload(file.id)}
                    aria-label={`ادامه آپلود ${file.filename}`}
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-flow-danger focus-ring"
                  onClick={(e) => animateRemove(file.id, e.currentTarget.closest('.file-item') as HTMLElement | null)}
                  aria-label={`حذف ${file.filename} از لیست`}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
