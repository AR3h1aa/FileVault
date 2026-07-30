'use client'

import { useEffect, useRef, useState, createContext, useContext, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Check, X } from 'lucide-react'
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
  addNotification: (type: Notification['type'], data: Notification['data']) => void
  requestPermission: () => void
  hasPermission: boolean
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  dismiss: () => {},
  addNotification: () => {},
  requestPermission: () => {},
  hasPermission: false,
})

export const useNotifications = () => useContext(NotificationContext)

const DISMISS_DURATION = 5000

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [hasPermission, setHasPermission] = useState(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted'
    }
    return false
  })
  const toastContainerRef = useRef<HTMLDivElement>(null)
  const timersRef = useRef<Map<string, { timer: ReturnType<typeof setTimeout>; startTime: number; remaining: number }>>(new Map())
  const mountedRef = useRef(true)

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false
      timersRef.current.forEach((data) => clearTimeout(data.timer))
      timersRef.current.clear()
    }
  }, [])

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

    // Start auto-dismiss timer
    timersRef.current.set(notification.id, {
      timer: setTimeout(() => {
        if (mountedRef.current) {
          dismissToast(notification.id)
        }
      }, DISMISS_DURATION),
      startTime: Date.now(),
      remaining: DISMISS_DURATION,
    })
  }, [])

  const dismissToast = useCallback((id: string) => {
    // Clear timer
    const timerData = timersRef.current.get(id)
    if (timerData) {
      clearTimeout(timerData.timer)
      timersRef.current.delete(id)
    }

    // Animate out
    const toast = document.getElementById(`toast-${id}`)
    if (toast) {
      animate(toast, {
        translateX: [0, 60],
        opacity: [1, 0],
        scale: [1, 0.9],
        duration: 250,
        ease: 'inCubic',
        onComplete: () => {
          setNotifications((prev) => prev.filter((n) => n.id !== id))
        },
      })
    } else {
      setNotifications((prev) => prev.filter((n) => n.id !== id))
    }
  }, [])

  const requestPermission = useCallback(async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      setHasPermission(permission === 'granted')
    }
  }, [])

  const dismiss = useCallback((id: string) => {
    dismissToast(id)
  }, [dismissToast])

  // Animate toasts entering (newest at the top of visual stack = last in DOM if using flex-col-reverse)
  useEffect(() => {
    if (toastContainerRef.current && notifications.length > 0) {
      const newestToast = toastContainerRef.current.querySelector('[id^="toast-"]')
      if (newestToast) {
        animate(newestToast, {
          translateX: [40, 0],
          opacity: [0, 1],
          scale: [0.95, 1],
          duration: 350,
          ease: 'outCubic',
        })
      }
    }
  }, [notifications])

  return (
    <NotificationContext.Provider value={{ notifications, dismiss, addNotification, requestPermission, hasPermission }}>
      {children}

      {/* Toast Notifications - stacked bottom-right for desktop, top for mobile */}
      <div
        ref={toastContainerRef}
        role="status"
        aria-live="polite"
        aria-label="اعلان‌ها"
        className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-50 flex flex-col-reverse gap-2.5 max-w-sm w-[calc(100%-2rem)] sm:w-80 pointer-events-none"
      >
        {notifications.map((n) => (
          <div
            key={n.id}
            id={`toast-${n.id}`}
            className={`
              pointer-events-auto
              ${n.type === 'file-uploaded'
                ? 'bg-gradient-to-r from-flow-primary/10 to-transparent dark:from-flow-primary/5'
                : 'bg-gradient-to-r from-flow-danger/10 to-transparent dark:from-flow-danger/5'
              }
              bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-lg overflow-hidden
              cursor-pointer focus-ring
            `}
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
            <div className="flex items-center gap-3 px-4 py-3">
              {/* Icon */}
              <div
                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  n.type === 'file-uploaded'
                    ? 'bg-flow-primary/15 text-flow-primary'
                    : 'bg-flow-danger/15 text-flow-danger'
                }`}
                aria-hidden="true"
              >
                {n.type === 'file-uploaded'
                  ? <Check className="h-4 w-4" strokeWidth={3} />
                  : <X className="h-4 w-4" strokeWidth={3} />
                }
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {n.type === 'file-uploaded' ? 'فایل جدید آپلود شد' : 'فایل حذف شد'}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {n.data.originalName || 'نامشخص'}
                </p>
              </div>

              {/* Close button */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  dismiss(n.id)
                }}
                className="flex-shrink-0 text-muted-foreground/50 hover:text-foreground smooth-transition focus-ring p-0.5 rounded"
                aria-label="بستن اعلان"
              >
                <X className="h-3 w-3" aria-hidden="true" strokeWidth={2} />
              </button>
            </div>

            {/* Auto-dismiss progress bar */}
            <div className="h-0.5 bg-muted/50 w-full">
              <div
                className={`h-full rounded-full ${
                  n.type === 'file-uploaded' ? 'bg-flow-primary/40' : 'bg-flow-danger/40'
                }`}
                style={{
                  animation: `shrink-width ${DISMISS_DURATION}ms linear forwards`,
                  transformOrigin: 'right center',
                }}
              />
            </div>
          </div>
        ))}
      </div>


    </NotificationContext.Provider>
  )
}
