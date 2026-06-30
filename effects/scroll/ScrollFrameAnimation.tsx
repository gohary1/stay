"use client"

import { useRef, useLayoutEffect, useCallback } from "react"
import { gsap, ScrollTrigger } from "@/lib/gsap"
import { frameNumber } from "@/lib/utils"

interface ScrollFrameAnimationProps {
  /** Base path without frame number: "/assets/frames/frame_" */
  basePath: string
  /** File extension: "jpg" | "png" | "webp" */
  ext?: string
  totalFrames: number
  padding?: number
  className?: string
  /** Alt text for the canvas */
  alt?: string
}

export default function ScrollFrameAnimation({
  basePath,
  ext = "jpg",
  totalFrames,
  padding = 4,
  className = "",
  alt = ""
}: ScrollFrameAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const framesRef = useRef<HTMLImageElement[]>([])
  const frameIndexRef = useRef({ value: 0 })

  const drawFrame = useCallback((index: number) => {
    const canvas = canvasRef.current
    const img = framesRef.current[index]
    if (!canvas || !img || !img.complete) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  }, [])

  useLayoutEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    // Pre-load all frames
    const images: HTMLImageElement[] = []
    let loaded = 0

    for (let i = 0; i < totalFrames; i++) {
      const img = new Image()
      img.src = `${basePath}${frameNumber(i, padding)}.${ext}`
      img.onload = () => {
        loaded++
        if (loaded === 1) {
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
          drawFrame(0)
        }
        if (loaded === totalFrames) ScrollTrigger.refresh()
      }
      images.push(img)
    }
    framesRef.current = images

    const ctx = gsap.context(() => {
      gsap.to(frameIndexRef.current, {
        value: totalFrames - 1,
        ease: "none",
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "bottom bottom",
          pin: canvas,
          scrub: 0.5,
          onUpdate: self => drawFrame(Math.round(self.progress * (totalFrames - 1)))
        }
      })
    }, container)

    return () => ctx.revert()
  }, [basePath, ext, totalFrames, padding, drawFrame])

  return (
    <div ref={containerRef} className={`relative ${className}`} style={{ height: `${totalFrames * 4}px` }}>
      <canvas
        ref={canvasRef}
        aria-label={alt}
        className="sticky top-0 w-full h-screen object-cover"
      />
    </div>
  )
}
