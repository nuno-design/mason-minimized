"use client"

import { useEffect, useRef } from "react"

type DotGridBgProps = {
  /** Optional rectangular dead zone where the hover effect is suppressed */
  deadZone?: { width: number; height: number }
  /** 0–1 progress value that drives a radial pulse ripple outward from center */
  progress?: number
}

export function DotGridBg({ deadZone, progress }: DotGridBgProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mouse = useRef({ x: -1000, y: -1000 })
  const animationRef = useRef<number>(0)
  const heatMap = useRef<Float32Array | null>(null)
  const gridSize = useRef({ cols: 0, rows: 0 })
  const progressRef = useRef(progress ?? 0)
  const ripples = useRef<{ birth: number; cx: number; cy: number }[]>([])
  const lastProgress = useRef(0)
  const lastRippleAt = useRef(0)
  const isRunning = useRef(false)
  const drawFn = useRef<(() => void) | null>(null)

  // Track progress changes and spawn ripples
  progressRef.current = progress ?? 0

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const spacing = 28
    const baseRadius = 0.8
    const maxRadius = 1.6
    const influenceRadius = 90
    const riseSpeed = 0.12
    const decaySpeed = 0.03

    // Read the theme's foreground color for dot rendering
    // Use an offscreen canvas to resolve the CSS color to RGB
    let dotColor = "255, 255, 255"
    try {
      const probe = document.createElement("canvas")
      probe.width = 1
      probe.height = 1
      const pCtx = probe.getContext("2d")!
      pCtx.fillStyle = getComputedStyle(document.body).color
      pCtx.fillRect(0, 0, 1, 1)
      const [pr, pg, pb] = pCtx.getImageData(0, 0, 1, 1).data
      dotColor = `${pr}, ${pg}, ${pb}`
    } catch {
      // fallback to white
    }

    function wake() {
      if (!isRunning.current) {
        isRunning.current = true
        animationRef.current = requestAnimationFrame(draw)
      }
    }

    function handleMouseMove(e: MouseEvent) {
      const rect = canvas!.getBoundingClientRect()
      mouse.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      wake()
    }

    function handleMouseLeave() {
      mouse.current = { x: -1000, y: -1000 }
      wake()
    }

    function handleClick(e: MouseEvent) {
      const rect = canvas!.getBoundingClientRect()
      ripples.current.push({
        birth: performance.now(),
        cx: e.clientX - rect.left,
        cy: e.clientY - rect.top,
      })
      wake()
    }

    function ensureHeatMap(cols: number, rows: number) {
      if (gridSize.current.cols !== cols || gridSize.current.rows !== rows) {
        gridSize.current = { cols, rows }
        heatMap.current = new Float32Array(cols * rows)
      }
    }

    function draw() {
      const dpr = window.devicePixelRatio || 1
      const w = canvas!.clientWidth
      const h = canvas!.clientHeight

      if (canvas!.width !== w * dpr || canvas!.height !== h * dpr) {
        canvas!.width = w * dpr
        canvas!.height = h * dpr
        ctx!.scale(dpr, dpr)
      }

      ctx!.clearRect(0, 0, w, h)

      const cols = Math.ceil(w / spacing)
      const rows = Math.ceil(h / spacing)
      ensureHeatMap(cols, rows)

      const heat = heatMap.current!
      const mx = mouse.current.x
      const my = mouse.current.y
      const now = performance.now()
      const cx = w / 2
      const cy = h / 2

      // Spawn ripple at a constant cadence while progress is advancing,
      // independent of how fast resources complete (deploy ramps up speed).
      const currentProgress = progressRef.current
      const RIPPLE_INTERVAL_MS = 1500
      if (
        currentProgress > 0 &&
        currentProgress < 1 &&
        now - lastRippleAt.current >= RIPPLE_INTERVAL_MS
      ) {
        ripples.current.push({ birth: now, cx, cy })
        lastRippleAt.current = now
      }
      lastProgress.current = currentProgress

      // Clean old ripples (>2.5s)
      ripples.current = ripples.current.filter((r) => now - r.birth < 2500)

      // Dead zone check
      let inDeadZone = false
      if (deadZone) {
        const hw = deadZone.width / 2
        const hh = deadZone.height / 2
        inDeadZone =
          mx > cx - hw && mx < cx + hw &&
          my > cy - hh && my < cy + hh
      }

      // Max diagonal distance for ripple normalization
      const maxDist = Math.sqrt(cx * cx + cy * cy)

      let maxDelta = 0

      for (let col = 0; col < cols; col++) {
        for (let row = 0; row < rows; row++) {
          const i = col * rows + row
          const x = spacing / 2 + col * spacing
          const y = spacing / 2 + row * spacing

          // Mouse hover target
          let target = 0
          if (!inDeadZone) {
            const dx = x - mx
            const dy = y - my
            const dist = Math.sqrt(dx * dx + dy * dy)
            target = Math.max(0, 1 - dist / influenceRadius)
          }

          // Ripple contribution — softened: narrower ring, slower travel, shorter fade
          let rippleIntensity = 0
          for (const ripple of ripples.current) {
            const age = (now - ripple.birth) / 1000 // seconds
            const rippleRadius = age * maxDist * 0.4
            const ringWidth = 70
            const dx = x - ripple.cx
            const dy = y - ripple.cy
            const dist = Math.sqrt(dx * dx + dy * dy)
            const distFromRing = Math.abs(dist - rippleRadius)
            const fade = Math.max(0, 1 - age / 1.4)
            const ring = Math.max(0, 1 - distFromRing / ringWidth)
            rippleIntensity = Math.max(rippleIntensity, ring * fade)
          }

          // Cap ripple's contribution so it sits behind hover, not overpowering it
          const combinedTarget = Math.min(1, target + rippleIntensity * 0.7)

          // Lerp heat
          const prev = heat[i]
          if (combinedTarget > prev) {
            heat[i] = prev + (combinedTarget - prev) * riseSpeed
          } else {
            heat[i] = prev + (combinedTarget - prev) * decaySpeed
          }

          const delta = Math.abs(heat[i] - prev)
          if (delta > maxDelta) maxDelta = delta

          const t = heat[i] < 0.001 ? 0 : heat[i]
          const radius = baseRadius + t * (maxRadius - baseRadius)
          const alpha = 0.06 + t * 0.44

          ctx!.beginPath()
          ctx!.arc(x, y, radius, 0, Math.PI * 2)
          ctx!.fillStyle = `rgba(${dotColor}, ${alpha})`
          ctx!.fill()
        }
      }

      // Only keep looping while something is visually changing
      if (maxDelta > 0.00005 || ripples.current.length > 0) {
        animationRef.current = requestAnimationFrame(draw)
      } else {
        isRunning.current = false
      }
    }

    drawFn.current = draw

    function handleResize() { wake() }

    window.addEventListener("mousemove", handleMouseMove)
    window.addEventListener("mouseleave", handleMouseLeave)
    window.addEventListener("click", handleClick)
    window.addEventListener("resize", handleResize)
    isRunning.current = true
    animationRef.current = requestAnimationFrame(draw)

    return () => {
      window.removeEventListener("mousemove", handleMouseMove)
      window.removeEventListener("mouseleave", handleMouseLeave)
      window.removeEventListener("click", handleClick)
      window.removeEventListener("resize", handleResize)
      cancelAnimationFrame(animationRef.current)
      isRunning.current = false
      drawFn.current = null
    }
  }, [deadZone])

  // Wake the loop when progress changes (e.g. deploy page)
  useEffect(() => {
    if (progress !== undefined && drawFn.current && !isRunning.current) {
      isRunning.current = true
      animationRef.current = requestAnimationFrame(drawFn.current)
    }
  }, [progress])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  )
}
