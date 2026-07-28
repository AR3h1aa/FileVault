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
import { animate } from 'animejs'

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

  // Animate grid items on data change
  useEffect(() => {
    if (gridRef.current && files.length > 0 && !loading) {
      const cards = gridRef.current.querySelectorAll('.gallery-card')
      animate(cards, {
        translateY: [30, 0],
        opacity: [0, 1],
        scale: [0.95, 1],
        duration: 400,
        ease: 'easeOutCubic',
        delay: 80,
      })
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
            scale: [1, 0.8],
            opacity: [1, 0],
            duration: 300,
            ease: 'easeInCubic',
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
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <Tabs value={activeCategory} onValueChange={(v) => setActiveCategory(v as Category)} aria-label="فیلتر فایل\u200cها بر اساس نوع">
          <TabsList className="bg-muted/50 flex-wrap h-auto gap-1 p-1">
            {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
              <TabsTrigger
                key={key}
                value={key}
                className="text-xs data-[state=active]:bg-flow-primary data-[state=active]:text-flow-primary-foreground focus-ring"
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
          className="gap-1 focus-ring"
          aria-label="بروزرسانی لیست فایل\u200cها"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          بروزرسانی
        </Button>
      </div>

      {/* Files Grid */}
      {loading && files.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" aria-label="در حال بارگذاری\u2026" role="status">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="animate-flow-pulse">
              <div className="aspect-square bg-muted rounded-t-lg" />
              <CardContent className="p-3">
                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : files.length === 0 ? (
        <div className="text-center py-16 animate-flow-fade-in" role="status">
          <FolderOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" aria-hidden="true" />
          <p className="text-lg text-muted-foreground text-balance">هنوز فایلی آپلود نشده</p>
          <p className="text-sm text-muted-foreground mt-1 text-balance">
            فایل\u200cهای خود را آپلود کنید تا اینجا نمایش داده شوند
          </p>
        </div>
      ) : (
        <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" role="list" aria-label="لیست فایل\u200cها">
          {files.map((file) => (
            <Card
              key={file.id}
              id={`gallery-${file.id}`}
              className="gallery-card group overflow-hidden hover:shadow-lg transition-colors duration-200 hover:border-flow-primary/30 focus-ring"
              role="listitem"
            >
              {/* Thumbnail / Preview */}
              <div className="relative aspect-square bg-muted/30 flex items-center justify-center overflow-hidden">
                {file.category === 'image' && file.hasThumbnail ? (
                  <img
                    src={`/api/files/${file.id}/thumbnail`}
                    alt={file.originalName}
                    width={200}
                    height={200}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : file.category === 'video' ? (
                  <div className="relative w-full h-full">
                    <VideoThumbnail fileId={file.id} hasThumbnail={file.hasThumbnail} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 bg-black/50 rounded-full flex items-center justify-center">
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
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    {getFileIcon(file.category)}
                    <span className="text-xs text-muted-foreground uppercase font-medium">
                      {file.originalName.split('.').pop()}
                    </span>
                  </div>
                )}

                {/* Overlay Actions */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="h-10 w-10 rounded-full bg-white/90 hover:bg-white text-black focus-ring"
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
                        className="h-10 w-10 rounded-full bg-white/90 hover:bg-white text-flow-danger focus-ring"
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
                          className="bg-flow-danger hover:bg-flow-danger/90 text-white"
                        >
                          حذف
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>

                {/* Category Badge */}
                <Badge
                  className="absolute top-2 right-2 text-[10px] bg-black/60 text-white border-0"
                >
                  {(CATEGORY_CONFIG[file.category as Category] || CATEGORY_CONFIG.other).label}
                </Badge>
              </div>

              {/* File Info */}
              <CardContent className="p-3">
                <p className="text-sm font-medium truncate" title={file.originalName}>
                  {file.originalName}
                </p>
                <div className="flex items-center justify-between mt-1">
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
        alt="پیش\u200cنمایش ویدیو"
        width={200}
        height={200}
        className="w-full h-full object-cover"
        loading="lazy"
        onError={() => setError(true)}
      />
    )
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-flow-accent/30 to-flow-primary/30 flex items-center justify-center">
      <Video className="h-12 w-12 text-flow-accent/50" aria-hidden="true" />
    </div>
  )
}
