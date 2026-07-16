'use client'

import { useState } from 'react'
import { UploadZone } from '@/components/upload-zone'
import { Gallery } from '@/components/gallery'
import { NotificationProvider, useNotifications } from '@/components/notification-provider'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Upload, FolderOpen, Bell, BellOff, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

function AppContent() {
  const [activeTab, setActiveTab] = useState('upload')
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const { hasPermission, requestPermission } = useNotifications()
  const { theme, setTheme } = useTheme()

  const handleTabChange = (value: string) => {
    setActiveTab(value)
    if (value === 'gallery') {
      setRefreshTrigger((prev) => prev + 1)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
                <Upload className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold">FileFlow</h1>
                <p className="text-xs text-muted-foreground">انتقال فایل آسان و سریع</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={requestPermission}
                className={`h-9 w-9 ${hasPermission ? 'text-blue-400' : 'text-muted-foreground'}`}
                title={hasPermission ? 'اعلان‌ها فعال هستند' : 'فعال‌سازی اعلان‌ها'}
              >
                {hasPermission ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="h-9 w-9 text-muted-foreground"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <Tabs value={activeTab} onValueChange={handleTabChange} className="mt-3">
            <TabsList className="w-full bg-muted/50">
              <TabsTrigger value="upload" className="flex-1 gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                <Upload className="h-4 w-4" />
                آپلود فایل
              </TabsTrigger>
              <TabsTrigger value="gallery" className="flex-1 gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                <FolderOpen className="h-4 w-4" />
                گالری فایل‌ها
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {activeTab === 'upload' ? (
          <div className="space-y-6">
            <UploadZone />
          </div>
        ) : (
          <Gallery onRefreshTrigger={refreshTrigger} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background/80 backdrop-blur-lg mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>FileFlow — انتقال فایل آسان</span>
            <span>آپلود تیکه‌ای • توقف/ادامه • آپلود موازی</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default function HomePage() {
  return (
    <NotificationProvider>
      <AppContent />
    </NotificationProvider>
  )
}
