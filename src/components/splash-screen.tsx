'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, createTimeline, stagger } from 'animejs'
import { Upload } from 'lucide-react'

const SPLASH_DURATION = 2000
const FADE_OUT_DURATION = 500

export function SplashScreen() {
  const [visible, setVisible] = useState(true)
  const [exiting, setExiting] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const logoBgRef = useRef<HTMLDivElement>(null)
  const logoIconRef = useRef<HTMLDivElement>(null)
  const brandRef = useRef<HTMLDivElement>(null)
  const subtitleRef = useRef<HTMLParagraphElement>(null)
  const dotsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Build the animation timeline
    const tl = createTimeline({
      defaults: { ease: 'outCubic' },
    })

    // 1. Logo background ring expand & pulse
    if (logoBgRef.current) {
      tl.add(logoBgRef.current, {
        scale: [0.5, 1],
        opacity: [0, 1],
        duration: 600,
      }, 0)
    }

    // 2. Logo icon scale in with a slight bounce
    if (logoIconRef.current) {
      tl.add(logoIconRef.current, {
        scale: [0, 1],
        opacity: [0, 1],
        duration: 500,
        ease: 'outBack',
      }, 200)
    }

    // 3. Brand name slide up
    if (brandRef.current) {
      tl.add(brandRef.current, {
        translateY: [20, 0],
        opacity: [0, 1],
        duration: 450,
      }, 600)
    }

    // 4. Subtitle fade in
    if (subtitleRef.current) {
      tl.add(subtitleRef.current, {
        translateY: [10, 0],
        opacity: [0, 1],
        duration: 400,
      }, 800)
    }

    // 5. Loading dots stagger
    if (dotsRef.current) {
      const dots = dotsRef.current.children
      tl.add(dots, {
        translateY: [-8, 0],
        opacity: [0, 1],
        duration: 300,
        delay: stagger(120),
      }, 900)
    }

    // 6. Auto-dismiss after full duration
    const dismissTimer = setTimeout(() => {
      setExiting(true)
      if (containerRef.current) {
        animate(containerRef.current, {
          opacity: [1, 0],
          scale: [1, 0.98],
          duration: FADE_OUT_DURATION,
          ease: 'inCubic',
          onComplete: () => setVisible(false),
        })
      }
    }, SPLASH_DURATION)

    return () => clearTimeout(dismissTimer)
  }, [])

  // Pulsing animation on the logo ring
  useEffect(() => {
    if (!logoBgRef.current || exiting) return

    const pulse = animate(logoBgRef.current, {
      scale: [1, 1.06, 1],
      opacity: [0.8, 1, 0.8],
      duration: 2000,
      loop: true,
      ease: 'inOutSine',
    })

    return () => {
      try { pulse.pause() } catch { /* already complete */ }
    }
  }, [exiting])

  if (!visible) return null

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background"
      aria-label="در حال بارگذاری FileFlow"
      role="status"
    >
      {/* Logo Section */}
      <div className="relative flex flex-col items-center gap-6">
        {/* Outer glow ring */}
        <div className="relative">
          {/* Animated ring background */}
          <div
            ref={logoBgRef}
            className="w-24 h-24 rounded-full bg-gradient-to-br from-flow-primary/20 via-flow-accent/10 to-flow-primary/5 flex items-center justify-center"
          >
            {/* Inner gradient ring */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-flow-primary to-flow-accent flex items-center justify-center shadow-lg shadow-flow-primary/25">
              <div
                ref={logoIconRef}
                className="flex items-center justify-center"
              >
                <Upload className="h-9 w-9 text-white" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* Decorative orbiting rings */}
          <div className="absolute inset-0 -m-2">
            <div
              className="w-full h-full rounded-full border border-flow-primary/10"
              style={{
                animation: exiting ? 'none' : 'splash-ring-rotate 3s linear infinite',
              }}
            />
          </div>
          <div className="absolute inset-0 -m-4">
            <div
              className="w-full h-full rounded-full border border-flow-accent/5"
              style={{
                animation: exiting ? 'none' : 'splash-ring-rotate 4s linear infinite reverse',
              }}
            />
          </div>
        </div>

        {/* Brand Text */}
        <div className="text-center overflow-hidden">
          <div ref={brandRef} className="opacity-0">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              FileFlow
            </h1>
          </div>
          <p
            ref={subtitleRef}
            className="text-sm text-muted-foreground mt-1 opacity-0"
          >
            انتقال فایل آسان و سریع
          </p>
        </div>

        {/* Loading Dots */}
        <div
          ref={dotsRef}
          className="flex items-center gap-1.5 mt-2"
          aria-hidden="true"
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-flow-primary/60 opacity-0"
              style={{
                animation: exiting
                  ? 'none'
                  : `splash-dot-bounce 1.4s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Version / Bottom text */}
      <p className="absolute bottom-8 text-xs text-muted-foreground/40 tabular-nums">
        v0.2.1
      </p>
    </div>
  )
}
