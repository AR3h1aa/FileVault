'use client'

import { useEffect, useRef, useState, createContext, useContext, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'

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
  const socketRef = useRef<Socket | null>(null)
  const hasPermissionRef = useRef(hasPermission)

  // Keep ref in sync
  useEffect(() => {
    hasPermissionRef.current = hasPermission
  }, [hasPermission])

  const addNotification = useCallback((type: Notification['type'], data: Notification['data']) => {
    const notification: Notification = {
      id: crypto.randomUUID(),
      type,
      data,
      timestamp: new Date(),
    }
    setNotifications((prev) => [notification, ...prev].slice(0, 20))

    // Browser notification
    if (hasPermissionRef.current && document.hidden) {
      const title = type === 'file-uploaded' ? 'فایل جدید آپلود شد' : 'فایل حذف شد'
      const body = data.originalName || 'فایل'
      new Notification(title, { body, icon: '/logo.svg' })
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

  useEffect(() => {
    // Connect to WebSocket
    const socket = io('/?XTransformPort=3003', {
      path: '/',
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    })

    socket.on('connect', () => {
      console.log('Notification WebSocket connected')
    })

    socket.on('new-file', (data) => {
      addNotification('file-uploaded', data)
    })

    socket.on('file-removed', (data) => {
      addNotification('file-deleted', data)
    })

    socket.on('disconnect', () => {
      console.log('Notification WebSocket disconnected')
    })

    socketRef.current = socket

    return () => {
      socket.disconnect()
    }
  }, [addNotification])

  return (
    <NotificationContext.Provider value={{ notifications, dismiss, requestPermission, hasPermission }}>
      {children}
      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {notifications.map((n) => (
          <div
            key={n.id}
            className="bg-blue-600 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-in"
            onClick={() => dismiss(n.id)}
          >
            <span className="text-lg">
              {n.type === 'file-uploaded' ? '📁' : '🗑️'}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {n.type === 'file-uploaded' ? 'فایل جدید آپلود شد' : 'فایل حذف شد'}
              </p>
              <p className="text-xs text-blue-100 truncate">
                {n.data.originalName || 'نامشخص'}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                dismiss(n.id)
              }}
              className="text-blue-200 hover:text-white"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  )
}
