'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { UploadZone } from '@/components/upload-zone'
import { Gallery } from '@/components/gallery'
import { NotificationProvider, useNotifications } from '@/components/notification-provider'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Upload, FolderOpen, Bell, BellOff, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { animate, createTimeline } from 'animejs'

const STORAGE_KEY = 'fileflow-active-tab'

function AppContent() {
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(STORAGE_KEY) || 'upload'
    }
    return 'upload'
  })
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [headerScrolled, setHeaderScrolled] = useState(false)
  const { hasPermission, requestPermission } = useNotifications()
  const { theme, setTheme } = useTheme()
  const headerRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const logoRef = useRef<HTMLDivElement>(null)
  const brandRef = useRef<HTMLDivElement>(null)
  const themeBtnRef = useRef<HTMLButtonElement>(null)

  // Scroll-aware header
  useEffect(() => {
    const handleScroll = () => {
      setHeaderScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Orchestrated entrance animation using timeline
  useEffect(() => {
    const tl = createTimeline({ defaults: { ease: 'outCubic' } })

    if (logoRef.current) {
      tl.add(logoRef.current, {
        scale: [0.8, 1],
        opacity: [0, 1],
        duration: 500,
      }, 0)
    }

    if (brandRef.current) {
      tl.add(brandRef.current, {
        translateY: [-15, 0],
        opacity: [0, 1],
        duration: 450,
      }, 150)
    }

    if (headerRef.current) {
      const tabs = headerRef.current.querySelector('[role="tablist"]')
      if (tabs) {
        tl.add(tabs.children, {
          translateY: [-10, 0],
          opacity: [0, 1],
          duration: 350,
          delay: 80,
        }, 350)
      }
    }

    if (mainRef.current) {
      tl.add(mainRef.current, {
        translateY: [15, 0],
        opacity: [0, 1],
        duration: 500,
      }, 500)
    }
  }, [])

  // Persist active tab to localStorage + animate transition
  const handleTabChange = useCallback((value: string) => {
    setActiveTab(value)
    localStorage.setItem(STORAGE_KEY, value)
    if (value === 'gallery') {
      setRefreshTrigger((prev) => prev + 1)
    }
    // Animate content transition with crossfade
    if (mainRef.current) {
      const content = mainRef.current.firstElementChild
      if (content) {
        animate(content, {
          opacity: [0.6, 1],
          translateY: [8, 0],
          duration: 250,
          ease: 'outCubic',
        })
      }
    }
  }, [])

  // Theme toggle with rotation
  const handleThemeToggle = useCallback(() => {
    const newTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(newTheme)
    // Subtle rotation feedback via ref
    if (themeBtnRef.current) {
      const svg = themeBtnRef.current.querySelector('svg')
      if (svg) {
        animate(svg, {
          rotate: [0, 360],
          scale: [1, 1.2, 1],
          duration: 400,
          ease: 'outCubic',
        })
      }
    }
  }, [theme, setTheme])

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-flow-primary/20 selection:text-flow-primary">
      {/* Header */}
      <header
        ref={headerRef}
        className={`sticky top-0 z-40 transition-all duration-300 ${
          headerScrolled
            ? 'border-b border-border/50 bg-background/85 shadow-sm'
            : 'border-b border-transparent bg-background/80'
        } backdrop-blur-xl`}
      >
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                ref={logoRef}
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-flow-primary to-flow-accent flex items-center justify-center shadow-glow"
              >
                <Upload className="h-5 w-5 text-flow-primary-foreground" aria-hidden="true" />
              </div>
              <div ref={brandRef}>
                <h1 className="text-lg font-bold text-balance tracking-tight">FileFlow</h1>
                <p className="text-xs text-muted-foreground">انتقال فایل آسان و سریع</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                size="icon"
                variant="ghost"
                onClick={requestPermission}
                className={`h-9 w-9 focus-ring smooth-transition ${
                  hasPermission
                    ? 'text-flow-primary hover:text-flow-primary/80 hover:bg-flow-primary/10'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-label={hasPermission ? 'اعلان‌ها فعال هستند' : 'فعال‌سازی اعلان‌ها'}
              >
                {hasPermission ? (
                  <Bell className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BellOff className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
              <Button
                ref={themeBtnRef}
                size="icon"
                variant="ghost"
                onClick={handleThemeToggle}
                className="h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-accent focus-ring smooth-transition"
                aria-label={theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="mt-3">
            <Tabs value={activeTab} onValueChange={handleTabChange} aria-label="انتخاب بخش">
              <TabsList className="w-full bg-muted/60 p-0.5 rounded-lg">
                <TabsTrigger
                  value="upload"
                  className="flex-1 gap-2 data-[state=active]:bg-flow-primary data-[state=active]:text-flow-primary-foreground data-[state=active]:shadow-sm focus-ring rounded-md py-1.5 smooth-transition"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  آپلود فایل
                </TabsTrigger>
                <TabsTrigger
                  value="gallery"
                  className="flex-1 gap-2 data-[state=active]:bg-flow-primary data-[state=active]:text-flow-primary-foreground data-[state=active]:shadow-sm focus-ring rounded-md py-1.5 smooth-transition"
                >
                  <FolderOpen className="h-4 w-4" aria-hidden="true" />
                  گالری فایل‌ها
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main
        ref={mainRef}
        className="flex-1 max-w-6xl mx-auto w-full px-4 py-6"
        id="main-content"
      >
        {activeTab === 'upload' ? (
          <section aria-label="آپلود فایل" className="animate-flow-fade-in">
            <UploadZone />
          </section>
        ) : (
          <section aria-label="گالری فایل‌ها" className="animate-flow-fade-in">
            <Gallery onRefreshTrigger={refreshTrigger} />
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-background/80 backdrop-blur-lg mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="tabular-nums">FileFlow — انتقال فایل آسان</span>
            <span className="tabular-nums hidden sm:inline">آپلود تیکه‌ای • توقف/ادامه • آپلود موازی</span>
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
