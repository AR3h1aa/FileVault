'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { animate, createTimeline } from 'animejs'
import { Button } from '@/components/ui/button'
import { Home, ArrowLeft, FileQuestion } from 'lucide-react'

export default function NotFound() {
  const containerRef = useRef<HTMLDivElement>(null)
  const codeRef = useRef<HTMLHeadingElement>(null)
  const iconRef = useRef<HTMLDivElement>(null)
  const line1Ref = useRef<HTMLParagraphElement>(null)
  const line2Ref = useRef<HTMLParagraphElement>(null)
  const btnRef = useRef<HTMLDivElement>(null)
  const particlesRef = useRef<HTMLDivElement>(null)

  // Entrance animation timeline
  useEffect(() => {
    const tl = createTimeline({ defaults: { ease: 'outCubic' } })

    if (codeRef.current) {
      tl.add(codeRef.current, {
        translateY: [-30, 0],
        opacity: [0, 1],
        scale: [0.8, 1],
        duration: 600,
      }, 0)
    }

    if (iconRef.current) {
      tl.add(iconRef.current, {
        scale: [0, 1],
        opacity: [0, 1],
        duration: 500,
        ease: 'outBack',
      }, 200)
    }

    if (line1Ref.current) {
      tl.add(line1Ref.current, {
        translateY: [15, 0],
        opacity: [0, 1],
        duration: 400,
      }, 500)
    }

    if (line2Ref.current) {
      tl.add(line2Ref.current, {
        translateY: [15, 0],
        opacity: [0, 1],
        duration: 400,
      }, 650)
    }

    if (btnRef.current) {
      tl.add(btnRef.current, {
        translateY: [15, 0],
        opacity: [0, 1],
        duration: 400,
      }, 800)
    }

    // Animate background particles
    if (particlesRef.current) {
      const particles = particlesRef.current.children
      tl.add(particles, {
        scale: [0, 1],
        opacity: [0, 0.15],
        duration: 800,
        delay: 100,
      }, 300)
    }
  }, [])

  // Floating animation on the 404 code
  useEffect(() => {
    if (codeRef.current) {
      animate(codeRef.current, {
        translateY: [-5, 5],
        duration: 3000,
        loop: true,
        ease: 'inOutSine',
        direction: 'alternate',
      })
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="min-h-screen flex flex-col items-center justify-center bg-background relative overflow-hidden selection:bg-flow-primary/20 selection:text-flow-primary"
    >
      {/* Background particles */}
      <div
        ref={particlesRef}
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
      >
        {/* Fixed-position floating particles — positions are deterministic for SSR */}
        {[
          { w: 6, h: 6, left: '15%', top: '45%' },
          { w: 8, h: 8, left: '33%', top: '35%' },
          { w: 5, h: 5, left: '51%', top: '60%' },
          { w: 10, h: 10, left: '69%', top: '40%' },
          { w: 4, h: 4, left: '85%', top: '55%' },
        ].map((p, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-flow-primary"
            style={{
              width: p.w,
              height: p.h,
              left: p.left,
              top: p.top,
              opacity: 0,
            }}
          />
        ))}
      </div>

      <div className="relative flex flex-col items-center gap-6 px-4 max-w-md text-center">
        {/* Animated icon */}
        <div
          ref={iconRef}
          className="opacity-0"
        >
          <div className="p-5 rounded-2xl bg-muted/60 border border-border/40">
            <FileQuestion className="h-12 w-12 text-muted-foreground/60" aria-hidden="true" />
          </div>
        </div>

        {/* 404 code */}
        <h1
          ref={codeRef}
          className="opacity-0 text-7xl sm:text-8xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-flow-primary via-flow-accent to-flow-primary"
        >
          404
        </h1>

        {/* Error messages */}
        <div className="space-y-2">
          <p
            ref={line1Ref}
            className="opacity-0 text-xl font-semibold text-foreground text-balance"
          >
            صفحه‌ای که دنبال آن هستید پیدا نشد
          </p>
          <p
            ref={line2Ref}
            className="opacity-0 text-sm text-muted-foreground text-balance leading-relaxed"
          >
            ممکن است این صفحه حذف شده باشد، آدرس آن تغییر کرده باشد، یا هرگز وجود نداشته باشد
          </p>
        </div>

        {/* Back home button */}
        <div ref={btnRef} className="opacity-0 mt-2">
          <Link href="/">
            <Button
              size="lg"
              className="bg-flow-primary hover:bg-flow-primary/90 text-flow-primary-foreground shadow-lg hover:shadow-xl smooth-transition gap-2 px-6 group"
            >
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
              بازگشت به صفحه اصلی
            </Button>
          </Link>
        </div>
      </div>

      {/* Footer text */}
      <p className="absolute bottom-6 text-xs text-muted-foreground/30 tabular-nums">
        HTTP 404 — FileFlow
      </p>
    </div>
  )
}
