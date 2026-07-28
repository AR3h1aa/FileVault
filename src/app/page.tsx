'use client'

import { useState, useEffect, useRef } from 'react'
import { UploadZone } from '@/components/upload-zone'
import { Gallery } from '@/components/gallery'
import { NotificationProvider, useNotifications } from '@/components/notification-provider'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Upload, FolderOpen, Bell, BellOff, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { animate } from 'animejs'

function AppContent() {
  const [activeTab, setActiveTab] = useState('upload')
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const { hasPermission, requestPermission } = useNotifications()
  const { theme, setTheme } = useTheme()
  const headerRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)

  // Entrance animation
  useEffect(() => {
    if (headerRef.current) {
      animate(headerRef.current, {
        translateY: [-30, 0],
        opacity: [0, 1],
        duration: 600,
        ease: 'easeOutCubic',
      })
    }
    if (mainRef.current) {
      animate(mainRef.current, {
        translateY: [20, 0],
        opacity: [0, 1],
        duration: 600,
        delay: 200,
        ease: 'easeOutCubic',
      })
    }
  }, [])

  // Tab transition animation
  const handleTabChange = (value: string) => {
    setActiveTab(value)
    if (value === 'gallery') {
      setRefreshTrigger((prev) => prev + 1)
    }
    // Animate content transition
    if (mainRef.current) {
      animate(mainRef.current.children, {
        opacity: [0.5, 1],
        translateY: [10, 0],
        duration: 300,
        ease: 'easeOutCubic',
      })
    }
  }

  // Theme toggle animation
  const handleThemeToggle = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(newTheme)
    // Subtle scale animation on the button
    if (mainRef.current) {
      animate(mainRef.current, {
        opacity: [0.8, 1],
        duration: 300,
        ease: 'easeOutCubic',
      })
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header ref={headerRef} className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-flow-primary flex items-center justify-center">
                <Upload className="h-5 w-5 text-flow-primary-foreground" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-balance">FileFlow</h1>
                <p className="text-xs text-muted-foreground">انتقال فایل آسان و سریع</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={requestPermission}
                className={`h-9 w-9 focus-ring ${hasPermission ? 'text-flow-primary' : 'text-muted-foreground'}`}
                aria-label={hasPermission ? 'اعلان\u200cها فعال هستند' : 'فعال\u200cسازی اعلان\u200cها'}
              >
                {hasPermission ? <Bell className="h-4 w-4" aria-hidden="true" /> : <BellOff className="h-4 w-4" aria-hidden="true" />}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleThemeToggle}
                className="h-9 w-9 text-muted-foreground focus-ring"
                aria-label={theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="mt-3">
            <Tabs value={activeTab} onValueChange={handleTabChange} aria-label="انتخاب بخش">
              <TabsList className="w-full bg-muted/50">
                <TabsTrigger value="upload" className="flex-1 gap-2 data-[state=active]:bg-flow-primary data-[state=active]:text-flow-primary-foreground focus-ring">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  آپلود فایل
                </TabsTrigger>
                <TabsTrigger value="gallery" className="flex-1 gap-2 data-[state=active]:bg-flow-primary data-[state=active]:text-flow-primary-foreground focus-ring">
                  <FolderOpen className="h-4 w-4" aria-hidden="true" />
                  گالری فایل\u200cها
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main ref={mainRef} className="flex-1 max-w-6xl mx-auto w-full px-4 py-6" id="main-content">
        {activeTab === 'upload' ? (
          <section aria-label="آپلود فایل">
            <UploadZone />
          </section>
        ) : (
          <section aria-label="گالری فایل\u200cها">
            <Gallery onRefreshTrigger={refreshTrigger} />
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background/80 backdrop-blur-lg mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>FileFlow \u2014 انتقال فایل آسان</span>
            <span>آپلود تیکه\u200cای \u2022 توقف/ادامه \u2022 آپلود موازی</span>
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
