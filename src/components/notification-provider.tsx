'use client'

import { useEffect, useRef, useState, createContext, useContext, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { animate } from 'animejs'

interface Notification {
  id: string
  type: 'file-uploaded' | 'file-deleted'
  data: {
    id?: string
    originalName?: string
    category?: string
  }
  timestamp: Date
}

interface NotificationContextType {
  notifications: Notification[]
  dismiss: (id: string) => void
  requestPermission: () => void
  hasPermission: boolean
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  dismiss: () => {},
  requestPermission: () => {},
  hasPermission: false,
})

export const useNotifications = () => useContext(NotificationContext)

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [hasPermission, setHasPermission] = useState(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted'
    }
    return false
  })
  const toastContainerRef = useRef<HTMLDivElement>(null)

  const addNotification = useCallback((type: Notification['type'], data: Notification['data']) => {
    const notification: Notification = {
      id: uuidv4(),
      type,
      data,
      timestamp: new Date(),
    }
    setNotifications((prev) => [notification, ...prev].slice(0, 20))

    // Browser notification when page hidden
    if (typeof document !== 'undefined' && document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      const title = type === 'file-uploaded' ? 'فایل جدید آپلود شد' : 'فایل حذف شد'
      const body = data.originalName || 'فایل'
      new window.Notification(title, { body, icon: '/logo.svg' })
    }

    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== notification.id))
    }, 5000)
  }, [])

  const requestPermission = useCallback(async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      setHasPermission(permission === 'granted')
    }
  }, [])

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }, [])

  // Animate toasts on mount
  useEffect(() => {
    if (toastContainerRef.current && notifications.length > 0) {
      const newestToast = toastContainerRef.current.lastElementChild
      if (newestToast) {
        animate(newestToast, {
          translateX: [-40, 0],
          opacity: [0, 1],
          duration: 400,
          ease: 'easeOutCubic',
        })
      }
    }
  }, [notifications])

  return (
    <NotificationContext.Provider value={{ notifications, dismiss, requestPermission, hasPermission }}>
      {children}
      {/* Toast Notifications */}
      <div
        ref={toastContainerRef}
        role="status"
        aria-live="polite"
        aria-label="اعلان‌ها"
        className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
      >
        {notifications.map((n) => (
          <div
            key={n.id}
            className="flow-glass dark:flow-glass light:flow-glass-light rounded-xl px-4 py-3 shadow-lg flex items-center gap-3 cursor-pointer focus-ring"
            onClick={() => dismiss(n.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                dismiss(n.id)
              }
            }}
            tabIndex={0}
            aria-label={`${n.type === 'file-uploaded' ? 'فایل جدید آپلود شد' : 'فایل حذف شد'}: ${n.data.originalName || 'نامشخص'}. کلیک برای بستن.`}
          >
            <span className="text-lg" aria-hidden="true">
              {n.type === 'file-uploaded' ? '\uD83D\uDCC1' : '\uD83D\uDDD1\uFE0F'}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {n.type === 'file-uploaded' ? 'فایل جدید آپلود شد' : 'فایل حذف شد'}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {n.data.originalName || 'نامشخص'}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                dismiss(n.id)
              }}
              className="text-muted-foreground hover:text-foreground focus-ring p-1"
              aria-label="بستن اعلان"
            >
              <span aria-hidden="true">\u2715</span>
            </button>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  )
}
