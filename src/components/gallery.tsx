'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Download,
  Trash2,
  Image,
  Video,
  Music,
  FileArchive,
  FileText,
  File,
  RefreshCw,
  FolderOpen,
} from 'lucide-react'
import { animate, createTimeline, stagger } from 'animejs'

interface FileRecord {
  id: string
  originalName: string
  mimeType: string
  size: number
  category: string
  storedName: string
  hasThumbnail: boolean
  status: string
  createdAt: string
}

interface GalleryProps {
  onRefreshTrigger?: number
}

const CATEGORY_CONFIG = {
  all: { label: 'همه', icon: FolderOpen, color: 'text-flow-primary' },
  image: { label: 'تصاویر', icon: Image, color: 'text-flow-success' },
  video: { label: 'ویدیو', icon: Video, color: 'text-flow-accent' },
  audio: { label: 'صوتی', icon: Music, color: 'text-flow-warning' },
  archive: { label: 'فشرده', icon: FileArchive, color: 'text-yellow-400' },
  document: { label: 'اسناد', icon: FileText, color: 'text-cyan-400' },
  other: { label: 'سایر', icon: File, color: 'text-gray-400' },
} as const

type Category = keyof typeof CATEGORY_CONFIG

export function Gallery({ onRefreshTrigger }: GalleryProps) {
  const [files, setFiles] = useState<FileRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState<Category>('all')
  const [deleting, setDeleting] = useState<string | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const emptyRef = useRef<HTMLDivElement>(null)
  const categoryTabsRef = useRef<HTMLDivElement>(null)

  const fetchFiles = useCallback(async () => {
    try {
      setLoading(true)
      const category = activeCategory === 'all' ? '' : `&category=${activeCategory}`
      const res = await fetch(`/api/files?limit=100${category}`)
      if (res.ok) {
        const data = await res.json()
        setFiles(data.files || [])
      }
    } catch (error) {
      console.error('Failed to fetch files:', error)
    } finally {
      setLoading(false)
    }
  }, [activeCategory])

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles, onRefreshTrigger])

  // Stagger grid items entrance
  useEffect(() => {
    if (!loading && files.length > 0 && gridRef.current) {
      const cards = gridRef.current.querySelectorAll('.gallery-card')
      animate(cards, {
        translateY: [20, 0],
        opacity: [0, 1],
        scale: [0.97, 1],
        duration: 350,
        ease: 'outCubic',
        delay: stagger(60),
      })
    }
  }, [files, loading])

  // Animate empty state
  useEffect(() => {
    if (!loading && files.length === 0 && emptyRef.current) {
      const tl = createTimeline({ defaults: { ease: 'outCubic' } })
      const icon = emptyRef.current.querySelector('.empty-icon')
      const text = emptyRef.current.querySelector('.empty-text')
      const subtext = emptyRef.current.querySelector('.empty-subtext')

      if (icon) {
        tl.add(icon, {
          translateY: [-20, 0],
          opacity: [0, 1],
          scale: [0.8, 1],
          duration: 500,
        }, 0)
      }
      if (text) {
        tl.add(text, {
          translateY: [-10, 0],
          opacity: [0, 1],
          duration: 400,
        }, 200)
      }
      if (subtext) {
        tl.add(subtext, {
          translateY: [-10, 0],
          opacity: [0, 1],
          duration: 400,
        }, 300)
      }
    }
  }, [files, loading])

  const handleDelete = async (id: string, name: string) => {
    try {
      setDeleting(id)
      const res = await fetch(`/api/files/${id}`, { method: 'DELETE' })
      if (res.ok) {
        // Animate removal
        const card = document.getElementById(`gallery-${id}`)
        if (card) {
          animate(card, {
            scale: [1, 0.85],
            opacity: [1, 0],
            translateX: [0, -30],
            duration: 300,
            ease: 'inCubic',
            onComplete: () => setFiles((prev) => prev.filter((f) => f.id !== id)),
          })
        } else {
          setFiles((prev) => prev.filter((f) => f.id !== id))
        }
      }
    } catch (error) {
      console.error('Failed to delete file:', error)
    } finally {
      setDeleting(null)
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0\u00a0B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))}\u00a0${sizes[i]}`
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  const getFileIcon = (category: string) => {
    const config = CATEGORY_CONFIG[category as Category] || CATEGORY_CONFIG.other
    const Icon = config.icon
    return <Icon className={`h-8 w-8 ${config.color}`} aria-hidden="true" />
  }

  return (
    <div className="space-y-4">
      {/* Category Tabs */}
      <div
        ref={categoryTabsRef}
        className="flex items-center justify-between gap-4 flex-wrap"
      >
        <Tabs
          value={activeCategory}
          onValueChange={(v) => setActiveCategory(v as Category)}
          aria-label="فیلتر فایل‌ها بر اساس نوع"
        >
          <TabsList className="bg-muted/50 flex-wrap h-auto gap-1 p-1 rounded-lg">
            {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
              <TabsTrigger
                key={key}
                value={key}
                className="text-xs data-[state=active]:bg-flow-primary data-[state=active]:text-flow-primary-foreground data-[state=active]:shadow-sm focus-ring rounded-md smooth-transition"
              >
                <config.icon className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                {config.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Button
          size="sm"
          variant="outline"
          onClick={fetchFiles}
          disabled={loading}
          className="gap-1.5 focus-ring smooth-transition"
          aria-label="بروزرسانی لیست فایل‌ها"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          بروزرسانی
        </Button>
      </div>

      {/* Files Grid */}
      {loading && files.length === 0 ? (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          aria-label="در حال بارگذاری..."
          role="status"
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="overflow-hidden" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="aspect-square bg-muted/60 animate-shimmer-bg rounded-t-lg" />
              <CardContent className="p-3">
                <div className="h-4 bg-muted/60 animate-shimmer-bg rounded w-3/4 mb-2" />
                <div className="h-3 bg-muted/60 animate-shimmer-bg rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : files.length === 0 ? (
        <div ref={emptyRef} className="text-center py-20" role="status">
          <div className="empty-icon mb-6 inline-flex">
            <div className="p-5 rounded-full bg-muted/50">
              <FolderOpen className="h-14 w-14 text-muted-foreground/40" aria-hidden="true" />
            </div>
          </div>
          <p className="empty-text text-lg text-muted-foreground text-balance">
            هنوز فایلی آپلود نشده
          </p>
          <p className="empty-subtext text-sm text-muted-foreground/60 mt-1.5 text-balance max-w-xs mx-auto">
            فایل‌های خود را آپلود کنید تا اینجا نمایش داده شوند
          </p>
        </div>
      ) : (
        <div
          ref={gridRef}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          role="list"
          aria-label="لیست فایل‌ها"
        >
          {files.map((file) => (
            <Card
              key={file.id}
              id={`gallery-${file.id}`}
              className="gallery-card group overflow-hidden card-shadow-hover rounded-xl focus-ring border-border/60"
              role="listitem"
            >
              {/* Thumbnail / Preview */}
              <div className="relative aspect-square bg-muted/20 flex items-center justify-center overflow-hidden">
                {file.category === 'image' && file.hasThumbnail ? (
                  <img
                    src={`/api/files/${file.id}/thumbnail`}
                    alt={file.originalName}
                    width={200}
                    height={200}
                    className="w-full h-full object-cover group-hover:scale-105 smooth-transition"
                    loading="lazy"
                  />
                ) : file.category === 'video' ? (
                  <div className="relative w-full h-full">
                    <VideoThumbnail fileId={file.id} hasThumbnail={file.hasThumbnail} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:bg-black/60 group-hover:scale-110 smooth-transition">
                        <Video className="h-6 w-6 text-white" aria-hidden="true" />
                      </div>
                    </div>
                  </div>
                ) : file.category === 'image' ? (
                  <img
                    src={`/api/files/${file.id}/download`}
                    alt={file.originalName}
                    width={200}
                    height={200}
                    className="w-full h-full object-cover group-hover:scale-105 smooth-transition"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 group-hover:scale-105 smooth-transition">
                    {getFileIcon(file.category)}
                    <span className="text-xs text-muted-foreground uppercase font-medium">
                      {file.originalName.split('.').pop()}
                    </span>
                  </div>
                )}

                {/* Overlay Actions */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 smooth-transition flex items-end justify-center p-3 gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="h-9 w-9 rounded-full bg-white/90 hover:bg-white text-black shadow-sm hover:shadow-md smooth-transition focus-ring"
                    onClick={() => window.open(`/api/files/${file.id}/download`, '_blank')}
                    aria-label={`دانلود ${file.originalName}`}
                  >
                    <Download className="h-5 w-5" aria-hidden="true" />
                  </Button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-9 w-9 rounded-full bg-white/90 hover:bg-white text-flow-danger shadow-sm hover:shadow-md smooth-transition focus-ring"
                        disabled={deleting === file.id}
                        aria-label={`حذف ${file.originalName}`}
                      >
                        <Trash2 className="h-5 w-5" aria-hidden="true" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="overscroll-contain">
                      <AlertDialogHeader>
                        <AlertDialogTitle>حذف فایل</AlertDialogTitle>
                        <AlertDialogDescription>
                          آیا از حذف فایل &ldquo;{file.originalName}&rdquo; مطمئن هستید؟ این عمل قابل بازگشت نیست.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>انصراف</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(file.id, file.originalName)}
                          className="bg-flow-danger hover:bg-flow-danger/90 text-white smooth-transition"
                        >
                          حذف
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>

                {/* Category Badge */}
                <Badge
                  className="absolute top-2.5 right-2.5 text-[10px] font-normal bg-black/50 backdrop-blur-sm text-white border-0"
                >
                  {(CATEGORY_CONFIG[file.category as Category] || CATEGORY_CONFIG.other).label}
                </Badge>
              </div>

              {/* File Info */}
              <CardContent className="p-3">
                <p className="text-sm font-medium truncate" title={file.originalName}>
                  {file.originalName}
                </p>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-xs text-muted-foreground tabular-nums">{formatSize(file.size)}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{formatDate(file.createdAt)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

// Video thumbnail component
function VideoThumbnail({ fileId, hasThumbnail }: { fileId: string; hasThumbnail: boolean }) {
  const thumbnailSrc = hasThumbnail ? `/api/files/${fileId}/thumbnail` : null
  const [error, setError] = useState(false)
  const [serverThumbAvailable, setServerThumbAvailable] = useState(false)

  useEffect(() => {
    if (!hasThumbnail && !error && !serverThumbAvailable) {
      let cancelled = false
      const tryThumbnail = async () => {
        try {
          const res = await fetch(`/api/files/${fileId}/thumbnail`)
          if (!cancelled) {
            if (res.ok) {
              setServerThumbAvailable(true)
            } else {
              setError(true)
            }
          }
        } catch {
          if (!cancelled) setError(true)
        }
      }
      tryThumbnail()
      return () => { cancelled = true }
    }
  }, [fileId, hasThumbnail, error, serverThumbAvailable])

  const finalSrc = thumbnailSrc || (serverThumbAvailable ? `/api/files/${fileId}/thumbnail` : null)

  if (finalSrc && !error) {
    return (
      <img
        src={finalSrc}
        alt="پیش‌نمایش ویدیو"
        width={200}
        height={200}
        className="w-full h-full object-cover group-hover:scale-105 smooth-transition"
        loading="lazy"
        onError={() => setError(true)}
      />
    )
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-flow-accent/20 to-flow-primary/20 flex items-center justify-center">
      <Video className="h-12 w-12 text-flow-accent/40" aria-hidden="true" />
    </div>
  )
}
