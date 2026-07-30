'use client'

import { useCallback, useRef, useState, useEffect } from 'react'
import { useUploadStore } from '@/lib/upload-client'
import { useNotifications } from '@/components/notification-provider'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Upload, Zap, Pause, Play, X, Trash2, CheckCircle2, AlertCircle, FileUp, Image, Video, Music, FileArchive, FileText, File } from 'lucide-react'
import { animate, stagger } from 'animejs'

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

  const { addNotification } = useNotifications()

  const [isDragging, setIsDragging] = useState(false)
  const dragCounterRef = useRef(0)
  const notifiedIds = useRef<Set<string>>(new Set())
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dropZoneRef = useRef<HTMLDivElement>(null)
  const listContainerRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HTMLDivElement>(null)

  // Animate controls on mount
  useEffect(() => {
    if (controlsRef.current && files.length > 0) {
      animate(controlsRef.current, {
        translateY: [-10, 0],
        opacity: [0, 1],
        duration: 300,
        ease: 'outCubic',
      })
    }
  }, [files.length])

  // Fire toast notifications for newly completed files
  useEffect(() => {
    files.forEach((file) => {
      if (file.status === 'completed' && !notifiedIds.current.has(file.id)) {
        notifiedIds.current.add(file.id)
        addNotification('file-uploaded', {
          id: file.id,
          originalName: file.filename,
          category: file.category,
        })
      }
    })
  }, [files, addNotification])

  // Stagger file items entrance
  useEffect(() => {
    if (listContainerRef.current && files.length > 0) {
      const items = listContainerRef.current.querySelectorAll('.file-item')
      animate(items, {
        translateY: [15, 0],
        opacity: [0, 1],
        scale: [0.98, 1],
        duration: 300,
        ease: 'outCubic',
        delay: stagger(40),
      })
    }
  }, [files.length])

  // Drag enter/leave with ref counter for nested elements
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    dragCounterRef.current += 1
    if (dragCounterRef.current === 1) {
      setIsDragging(true)
    }
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    dragCounterRef.current -= 1
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0
      setIsDragging(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    dragCounterRef.current = 0
    const droppedFiles = Array.from(e.dataTransfer.files)
    if (droppedFiles.length > 0) {
      addFiles(droppedFiles)
      // Animate icon on successful drop
      if (dropZoneRef.current) {
        const icon = dropZoneRef.current.querySelector('.drop-icon')
        if (icon) {
          animate(icon, {
            scale: [1, 1.15, 1],
            duration: 300,
            ease: 'outCubic',
          })
        }
      }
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
        translateX: -40,
        opacity: 0,
        height: 0,
        marginBottom: 0,
        paddingTop: 0,
        paddingBottom: 0,
        duration: 300,
        ease: 'inCubic',
        onComplete: () => removeFile(id),
      })
    } else {
      removeFile(id)
    }
  }, [removeFile])

  const totalFileCount = files.length
  const totalSize = files.reduce((sum, f) => sum + f.size, 0)
  const completedCount = files.filter((f) => f.status === 'completed').length
  const overallProgress = totalFileCount > 0
    ? Math.round((completedCount / totalFileCount) * 100)
    : 0
  const hasActiveUploads = files.some((f) => f.status === 'uploading' || f.status === 'pending' || f.status === 'paused')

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

  // Warn before close if uploads are in progress
  useEffect(() => {
    if (!hasActiveUploads) return

    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      // Modern browsers ignore custom messages; the flag alone triggers the dialog
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [hasActiveUploads])

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        ref={dropZoneRef}
        onDragOver={handleDragOver}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-xl p-8 sm:p-12 text-center cursor-pointer overflow-hidden
          smooth-transition focus-ring
          ${isDragging
            ? 'border-flow-primary bg-flow-primary/5 dropzone-checkered'
            : 'border-border/60 hover:border-flow-primary/40 hover:bg-accent/30'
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
        aria-label="انتخاب فایل برای آپلود. فایل‌ها را بکشید و رها کنید یا کلیک کنید."
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          aria-label="فایل‌ها برای آپلود"
        />

        {/* Drag overlay ring */}
        {isDragging && (
          <div className="absolute inset-0 rounded-xl border-2 border-flow-primary/30 animate-pulse-ring pointer-events-none" />
        )}

        <div className="relative flex flex-col items-center gap-4">
          <div
            className="drop-icon p-4 sm:p-5 rounded-full smooth-transition"
            style={{
              background: isDragging
                ? 'oklch(0.55 0.2 260 / 0.12)'
                : 'oklch(0.96 0.01 250)',
            }}
          >
            <FileUp
              className={`h-8 w-8 sm:h-10 sm:w-10 smooth-transition ${
                isDragging
                  ? 'text-flow-primary scale-110'
                  : 'text-muted-foreground group-hover:text-flow-primary/60'
              }`}
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="text-base sm:text-lg font-medium text-balance">
              {isDragging ? 'فایل‌ها را اینجا رها کنید' : 'فایل‌ها را بکشید و رها کنید'}
            </p>
            <p className="text-sm text-muted-foreground mt-1.5">
              یا برای انتخاب فایل کلیک کنید
            </p>
            <p className="text-xs text-muted-foreground/70 mt-0.5">
              آپلود چندتایی و فایل‌های حجیم پشتیبانی می‌شود
            </p>
          </div>
        </div>
      </div>

      {/* File summary badge */}
      {totalFileCount > 0 && (
        <div className="flex items-center justify-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/70 border border-border/40 text-xs text-muted-foreground tabular-nums">
            <File className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {totalFileCount} فایل
            </span>
            <span className="text-muted-foreground/40" aria-hidden="true">|</span>
            <span>
              {formatSize(totalSize)}
            </span>
          </div>
        </div>
      )}

      {/* Overall progress summary */}
      {files.length > 0 && hasActiveUploads && (
        <div className="animate-slide-down">
          <div className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border/60">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-medium text-foreground/80">
                  پیشرفت کلی
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {completedCount} از {totalFileCount} فایل
                </span>
              </div>
              <div
                className="h-1.5 bg-muted/80 rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={overallProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="پیشرفت کلی آپلود"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-flow-primary to-flow-accent smooth-transition"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums flex-shrink-0">
              {overallProgress}%
            </span>
          </div>
        </div>
      )}

      {/* Controls Header */}
      {files.length > 0 && (
        <div
          ref={controlsRef}
          className="flex flex-wrap items-center gap-3 p-3 bg-card rounded-lg border border-border/60"
        >
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-flow-primary" aria-hidden="true" />
            <span className="text-sm font-medium">آپلود موازی</span>
            <Switch
              checked={parallelUploads}
              onCheckedChange={setParallelUploads}
              aria-label="آپلود موازی"
              className="data-[state=checked]:bg-flow-primary"
            />
          </div>

          <div className="flex-1 min-w-[1px]" />

          <div className="flex items-center gap-1.5 flex-wrap">
            {hasPendingFiles && (
              <Button
                size="sm"
                onClick={startAllUploads}
                className="bg-flow-primary hover:bg-flow-primary/90 text-flow-primary-foreground shadow-sm hover:shadow-md smooth-transition focus-ring"
                aria-label="شروع آپلود همه فایل‌ها"
              >
                <Play className="h-4 w-4 ml-1" aria-hidden="true" />
                شروع همه
              </Button>
            )}

            {hasUploadingFiles && (
              <Button
                size="sm"
                variant="outline"
                onClick={pauseAllUploads}
                className="focus-ring smooth-transition"
                aria-label="توقف آپلود همه فایل‌ها"
              >
                <Pause className="h-4 w-4 ml-1" aria-hidden="true" />
                توقف همه
              </Button>
            )}

            {hasCompletedFiles && (
              <Button
                size="sm"
                variant="ghost"
                onClick={clearCompleted}
                className="text-muted-foreground hover:text-foreground smooth-transition focus-ring"
                aria-label="پاک کردن فایل‌های تکمیل‌شده از لیست"
              >
                <Trash2 className="h-4 w-4 ml-1" aria-hidden="true" />
                پاک کردن
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Upload List */}
      {files.length > 0 && (
        <div
          ref={listContainerRef}
          className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar pr-1"
          role="list"
          aria-label="لیست فایل‌های آپلود"
        >
          {files.map((file) => {
            const isCompleted = file.status === 'completed'
            const isError = file.status === 'error'
            const isUploading = file.status === 'uploading'
            const isPaused = file.status === 'paused'

            return (
              <div
                key={file.id}
                className={`
                  file-item flex items-center gap-3 p-3 bg-card rounded-lg border min-w-0
                  smooth-transition focus-ring
                  ${isCompleted
                    ? 'border-flow-success/20 bg-flow-success/[0.03]'
                    : isError
                      ? 'border-flow-danger/20 bg-flow-danger/[0.03]'
                      : 'border-border/60 hover:border-border'
                  }
                `}
                role="listitem"
                id={`file-${file.id}`}
              >
                {/* Status Icon */}
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
                  {isCompleted ? (
                    <CheckCircle2 className="h-6 w-6 text-flow-success check-icon" aria-hidden="true" />
                  ) : isError ? (
                    <AlertCircle className="h-6 w-6 text-flow-danger" aria-hidden="true" />
                  ) : (
                    <div className="text-muted-foreground/60" aria-hidden="true">
                      {file.mimeType.startsWith('image/')
                        ? <Image className="h-5 w-5" />
                        : file.mimeType.startsWith('video/')
                          ? <Video className="h-5 w-5" />
                          : file.mimeType.startsWith('audio/')
                            ? <Music className="h-5 w-5" />
                            : file.category === 'archive'
                              ? <FileArchive className="h-5 w-5" />
                              : file.category === 'document'
                                ? <FileText className="h-5 w-5" />
                                : <File className="h-5 w-5" />
                      }
                    </div>
                  )}
                </div>

                {/* File Info & Progress */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium truncate" title={file.filename}>
                      {file.filename}
                    </p>
                    <span className="text-xs text-muted-foreground flex-shrink-0 tabular-nums">
                      {formatSize(file.size)}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div
                    className="mt-1.5 relative h-1.5 bg-muted/80 rounded-full overflow-hidden"
                    role="progressbar"
                    aria-valuenow={file.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`پیشرفت آپلود ${file.filename}`}
                  >
                    <div
                      className={`
                        absolute inset-y-0 left-0 rounded-full smooth-transition
                        ${isCompleted ? 'bg-flow-success' :
                          isError ? 'bg-flow-danger' :
                          isPaused ? 'bg-flow-warning' :
                          'bg-gradient-to-r from-flow-primary to-flow-accent'}
                      `}
                      style={{
                        width: `${file.progress}%`,
                      }}
                    />
                    {isUploading && (
                      <div
                        className="absolute inset-y-0 left-0 w-full"
                        style={{
                          background: 'repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(255,255,255,0.15) 8px, rgba(255,255,255,0.15) 16px)',
                          animation: 'progress-stripe 1s linear infinite',
                          width: `${file.progress}%`,
                        }}
                      />
                    )}
                  </div>

                  {/* Status text */}
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs tabular-nums" style={{
                      color: isCompleted
                        ? 'oklch(0.7 0.18 150)'
                        : isError
                          ? 'oklch(0.6 0.24 25)'
                          : isPaused
                            ? 'oklch(0.8 0.15 90)'
                            : 'oklch(0.5 0.02 250)',
                    }}>
                      {file.status === 'pending' && 'در انتظار...'}
                      {isUploading && `آپلود... ${file.progress}%`}
                      {isPaused && `متوقف شده ${file.progress}%`}
                      {isCompleted && 'تکمیل شد'}
                      {isError && `خطا: ${file.error || 'آپلود ناموفق'}`}
                    </span>
                    {!isCompleted && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {file.uploadedChunks.length}/{file.totalChunks} بخش
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-0.5 flex-shrink-0">
                  {(file.status === 'pending' || file.status === 'error') && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-flow-primary hover:text-flow-primary/80 hover:bg-flow-primary/10 smooth-transition focus-ring"
                      onClick={() => file.status === 'error' ? retryUpload(file.id) : startUpload(file.id)}
                      aria-label={file.status === 'error' ? `تلاش مجدد آپلود ${file.filename}` : `شروع آپلود ${file.filename}`}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                  {isUploading && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-flow-warning hover:text-flow-warning/80 hover:bg-flow-warning/10 smooth-transition focus-ring"
                      onClick={() => pauseUpload(file.id)}
                      aria-label={`توقف آپلود ${file.filename}`}
                    >
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                  {isPaused && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-flow-primary hover:text-flow-primary/80 hover:bg-flow-primary/10 smooth-transition focus-ring"
                      onClick={() => resumeUpload(file.id)}
                      aria-label={`ادامه آپلود ${file.filename}`}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground/60 hover:text-flow-danger hover:bg-flow-danger/10 smooth-transition focus-ring"
                    onClick={(e) => animateRemove(file.id, e.currentTarget.closest('.file-item') as HTMLElement | null)}
                    aria-label={`حذف ${file.filename} از لیست`}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
