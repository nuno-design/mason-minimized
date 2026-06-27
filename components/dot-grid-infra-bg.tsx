"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  Activity,
  Container,
  Database,
  Globe,
  HardDrive,
  Layers,
  Network,
  Shield,
  Zap,
  Radio,
  Lock,
  Cloud,
} from "lucide-react"

type NodeData = {
  id: string
  x: number
  y: number
  icon: keyof typeof ICON_MAP
  label: string
}

const ICON_MAP = {
  Globe,
  Network,
  Zap,
  HardDrive,
  Database,
  Shield,
  Activity,
  Container,
  Layers,
  Radio,
  Lock,
  Cloud,
} as const

type Edge = [string, string]

// Organic layout — loosely scattered, not perfectly mirrored
const INITIAL_NODES: NodeData[] = [
  // ── Visible area ──
  { id: "lb",       x: -420, y: -220, icon: "Network",   label: "Load Balancer" },
  { id: "compute",  x: 350,  y: -300, icon: "HardDrive", label: "Compute" },
  { id: "api",      x: -340, y: 300,  icon: "Zap",       label: "API Gateway" },
  { id: "worker",   x: 440,  y: 240,  icon: "Container", label: "Worker" },
  { id: "auth",     x: -560, y: 40,   icon: "Shield",    label: "Auth" },
  { id: "db",       x: 520,  y: -60,  icon: "Database",  label: "Database" },
  { id: "cdn",      x: -80,  y: -360, icon: "Globe",     label: "CDN" },
  { id: "store",    x: 100,  y: 350,  icon: "Database",  label: "Object Store" },

  // ── Off-screen (discoverable by panning) ──
  { id: "dns",      x: -760, y: -380, icon: "Radio",     label: "DNS" },
  { id: "secret",   x: 780,  y: -340, icon: "Lock",      label: "Secrets" },
  { id: "vpc",      x: -680, y: 460,  icon: "Cloud",     label: "VPC" },
  { id: "backup",   x: 760,  y: 380,  icon: "Cloud",     label: "Backup" },
  { id: "cache",    x: -880, y: 180,  icon: "Layers",    label: "Cache" },
  { id: "queue",    x: 860,  y: 100,  icon: "Layers",    label: "Queue" },
  { id: "proxy",    x: 140,  y: -580, icon: "Network",   label: "Proxy" },
  { id: "logs",     x: -200, y: 620,  icon: "Activity",  label: "Logs" },
  { id: "monitor",  x: -500, y: -520, icon: "Activity",  label: "Monitor" },
  { id: "edge",     x: 580,  y: -520, icon: "Globe",     label: "Edge" },
  { id: "reg",      x: -440, y: 580,  icon: "Container", label: "Registry" },
  { id: "alerts",   x: 640,  y: 540,  icon: "Activity",  label: "Alerts" },
]

// Sparse connections — each node has 1-2 edges, forming a loose tree
const EDGES: Edge[] = [
  ["cdn", "lb"],
  ["cdn", "compute"],
  ["lb", "auth"],
  ["lb", "api"],
  ["compute", "db"],
  ["db", "worker"],
  ["api", "store"],
  ["worker", "store"],
  // Extending off-screen
  ["dns", "lb"],
  ["monitor", "cdn"],
  ["proxy", "compute"],
  ["secret", "db"],
  ["edge", "compute"],
  ["queue", "worker"],
  ["backup", "worker"],
  ["cache", "auth"],
  ["vpc", "api"],
  ["logs", "store"],
  ["reg", "api"],
  ["alerts", "backup"],
]

const CARD_SIZE = 40
const SELECTION_GAP = 5
const OUTER_SIZE = CARD_SIZE + SELECTION_GAP * 2
const HANDLE_SIZE = 5
const DOT_SPACING = 28

export function DotGridInfraBg({
  centerDeadZone,
}: {
  /** Push out nodes that fall inside this rectangle centered on the viewport center */
  centerDeadZone?: { width: number; height: number }
} = {}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const initialNodes = centerDeadZone
    ? INITIAL_NODES.filter(
        (n) =>
          Math.abs(n.x) > centerDeadZone.width / 2 ||
          Math.abs(n.y) > centerDeadZone.height / 2,
      )
    : INITIAL_NODES
  const [nodes, setNodes] = useState<NodeData[]>(initialNodes)
  const panRef = useRef({ x: 0, y: 0 })
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const isPanning = useRef(false)
  const panStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 })
  const draggingNode = useRef<string | null>(null)
  const dragStart = useRef({ x: 0, y: 0, nodeX: 0, nodeY: 0 })
  const dotCanvasRef = useRef<HTMLCanvasElement>(null)
  const ripplesRef = useRef<{ birth: number; cx: number; cy: number }[]>([])
  const dotRafRef = useRef<number>(0)
  const heatMapRef = useRef<Float32Array | null>(null)
  const gridSizeRef = useRef({ cols: 0, rows: 0 })
  const isRunning = useRef(false)
  const drawFn = useRef<(() => void) | null>(null)
  const mouse = useRef({ x: -1000, y: -1000 })

  const wake = useCallback(() => {
    if (!isRunning.current && drawFn.current) {
      isRunning.current = true
      dotRafRef.current = requestAnimationFrame(drawFn.current)
    }
  }, [])

  panRef.current = pan

  // Spotlight mask on the overlay — direct DOM for 60fps
  useEffect(() => {
    const el = containerRef.current
    const overlay = overlayRef.current
    if (!el || !overlay) return

    const target = { x: -1000, y: -1000 }
    const current = { x: -1000, y: -1000 }
    let raf = 0

    function onMove(e: MouseEvent) {
      const rect = el!.getBoundingClientRect()
      target.x = e.clientX - rect.left
      target.y = e.clientY - rect.top
      mouse.current = { x: target.x, y: target.y }
      wake()
    }

    function onLeave() {
      target.x = -1000
      target.y = -1000
      mouse.current = { x: -1000, y: -1000 }
      wake()
    }

    function animate() {
      current.x += (target.x - current.x) * 0.12
      current.y += (target.y - current.y) * 0.12
      const mask = `radial-gradient(circle 400px at ${current.x}px ${current.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.5) 50%, rgba(0,0,0,0) 100%)`
      overlay!.style.maskImage = mask
      overlay!.style.webkitMaskImage = mask
      raf = requestAnimationFrame(animate)
    }

    // Trackpad/wheel → pan (prevent browser back/forward gesture)
    function onWheel(e: WheelEvent) {
      e.preventDefault()
      panRef.current = {
        x: panRef.current.x - e.deltaX * 0.6,
        y: panRef.current.y - e.deltaY * 0.6,
      }
      setPan({ ...panRef.current })
    }

    function preventGesture(e: Event) { e.preventDefault() }
    function preventTouch(e: TouchEvent) { if (e.touches.length >= 2) e.preventDefault() }

    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("gesturestart", preventGesture)
    el.addEventListener("gesturechange", preventGesture)
    el.addEventListener("gestureend", preventGesture)
    el.addEventListener("touchmove", preventTouch, { passive: false })
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseleave", onLeave)

    const html = document.documentElement
    const prevOverscroll = html.style.overscrollBehaviorX
    html.style.overscrollBehaviorX = "none"

    raf = requestAnimationFrame(animate)

    return () => {
      el.removeEventListener("wheel", onWheel)
      el.removeEventListener("gesturestart", preventGesture)
      el.removeEventListener("gesturechange", preventGesture)
      el.removeEventListener("gestureend", preventGesture)
      el.removeEventListener("touchmove", preventTouch)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseleave", onLeave)
      html.style.overscrollBehaviorX = prevOverscroll
      cancelAnimationFrame(raf)
    }
  }, [])

  // Pan
  const handleContainerMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-infra-node]")) return
    e.preventDefault()
    isPanning.current = true
    panStart.current = { x: e.clientX, y: e.clientY, panX: panRef.current.x, panY: panRef.current.y }
  }, [])

  // Node drag
  const handleNodeMouseDown = useCallback((e: React.MouseEvent, nodeId: string) => {
    e.preventDefault()
    e.stopPropagation()
    draggingNode.current = nodeId
    const node = nodes.find((n) => n.id === nodeId)
    if (node) {
      dragStart.current = { x: e.clientX, y: e.clientY, nodeX: node.x, nodeY: node.y }
    }
  }, [nodes])

  // Dot canvas — renders ALL dots; ripple modulates size/opacity via heat map
  useEffect(() => {
    const canvas = dotCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const baseRadius = 0.8
    const maxRadius = 1.2
    const influenceRadius = 260
    const riseSpeed = 0.18
    const decaySpeed = 0.05

    // Resolve foreground color for dot rendering (same as dot-grid-bg)
    let dotColor = "255, 255, 255"
    try {
      const probe = document.createElement("canvas")
      probe.width = 1
      probe.height = 1
      const pCtx = probe.getContext("2d")!
      pCtx.fillStyle = getComputedStyle(document.body).color
      pCtx.fillRect(0, 0, 1, 1)
      const [r, g, b] = pCtx.getImageData(0, 0, 1, 1).data
      dotColor = `${r}, ${g}, ${b}`
    } catch { /* fallback white */ }

    function ensureHeatMap(cols: number, rows: number) {
      if (gridSizeRef.current.cols !== cols || gridSizeRef.current.rows !== rows) {
        gridSizeRef.current = { cols, rows }
        heatMapRef.current = new Float32Array(cols * rows)
      }
    }

    function draw() {
      const dpr = window.devicePixelRatio || 1
      const w = canvas!.clientWidth
      const h = canvas!.clientHeight
      if (canvas!.width !== w * dpr || canvas!.height !== h * dpr) {
        canvas!.width = w * dpr
        canvas!.height = h * dpr
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx!.clearRect(0, 0, w, h)

      const now = performance.now()
      const mx = mouse.current.x
      const my = mouse.current.y
      const cx = w / 2
      const cy = h / 2
      const maxDist = Math.sqrt(cx * cx + cy * cy)

      // Clean old ripples
      ripplesRef.current = ripplesRef.current.filter((r) => now - r.birth < 2500)

      const bgOffX = (panRef.current.x % DOT_SPACING) + DOT_SPACING / 2
      const bgOffY = (panRef.current.y % DOT_SPACING) + DOT_SPACING / 2
      const offX = ((bgOffX % DOT_SPACING) + DOT_SPACING) % DOT_SPACING
      const offY = ((bgOffY % DOT_SPACING) + DOT_SPACING) % DOT_SPACING
      const cols = Math.ceil(w / DOT_SPACING) + 1
      const rows = Math.ceil(h / DOT_SPACING) + 1
      ensureHeatMap(cols, rows)
      const heat = heatMapRef.current!

      let maxDelta = 0

      for (let col = 0; col < cols; col++) {
        for (let row = 0; row < rows; row++) {
          const i = col * rows + row
          const x = offX + col * DOT_SPACING
          const y = offY + row * DOT_SPACING

          // Mouse hover target
          let target = 0
          {
            const dx = x - mx
            const dy = y - my
            const dist = Math.sqrt(dx * dx + dy * dy)
            target = Math.max(0, 1 - dist / influenceRadius)
          }

          // Ripple contribution — softened: narrower ring, slower travel, shorter fade
          let rippleIntensity = 0
          for (const ripple of ripplesRef.current) {
            const age = (now - ripple.birth) / 1000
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

          const combinedTarget = Math.min(1, target + rippleIntensity * 0.3)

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
          // Smoothstep so the spotlight has a soft glowing core instead of a
          // hard disc of bright dots.
          const eased = t * t * (3 - 2 * t)
          const radius = baseRadius + eased * (maxRadius - baseRadius)
          const alpha = 0.06 + eased * 0.55

          ctx!.beginPath()
          ctx!.arc(x, y, radius, 0, Math.PI * 2)
          ctx!.fillStyle = `rgba(${dotColor}, ${alpha})`
          ctx!.fill()
        }
      }

      if (maxDelta > 0.00005 || ripplesRef.current.length > 0) {
        dotRafRef.current = requestAnimationFrame(draw)
      } else {
        isRunning.current = false
      }
    }

    drawFn.current = draw

    function handleResize() { wake() }

    // Start initial draw
    isRunning.current = true
    dotRafRef.current = requestAnimationFrame(draw)

    window.addEventListener("resize", handleResize)
    return () => {
      window.removeEventListener("resize", handleResize)
      cancelAnimationFrame(dotRafRef.current)
      isRunning.current = false
      drawFn.current = null
    }
  }, [wake])

  // Wake draw loop when pan changes (dots need repositioning)
  useEffect(() => { wake() }, [pan, wake])

  // Auto-ripple from center on mount to hint at the interactive dot grid
  useEffect(() => {
    const timer = setTimeout(() => {
      const el = containerRef.current
      if (el) {
        const rect = el.getBoundingClientRect()
        ripplesRef.current.push({
          birth: performance.now(),
          cx: rect.width / 2,
          cy: rect.height / 2,
        })
        wake()
      }
    }, 800)
    return () => clearTimeout(timer)
  }, [wake])

  // Pan / drag / ripple mouse handling
  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (isPanning.current) {
        const dx = e.clientX - panStart.current.x
        const dy = e.clientY - panStart.current.y
        setPan({ x: panStart.current.panX + dx, y: panStart.current.panY + dy })
      }
      if (draggingNode.current) {
        const dx = e.clientX - dragStart.current.x
        const dy = e.clientY - dragStart.current.y
        setNodes((prev) =>
          prev.map((n) =>
            n.id === draggingNode.current
              ? { ...n, x: dragStart.current.nodeX + dx, y: dragStart.current.nodeY + dy }
              : n
          )
        )
      }
    }

    function triggerRipple(e: MouseEvent) {
      const rect = containerRef.current?.getBoundingClientRect()
      if (rect) {
        ripplesRef.current.push({
          birth: performance.now(),
          cx: e.clientX - rect.left,
          cy: e.clientY - rect.top,
        })
        wake()
      }
    }

    function handleMouseUp(e: MouseEvent) {
      const wasDragging = !!draggingNode.current
      const wasPanning = isPanning.current
      isPanning.current = false
      draggingNode.current = null

      if (wasDragging) {
        triggerRipple(e)
      } else if (!wasPanning || (Math.abs(e.clientX - panStart.current.x) < 4 && Math.abs(e.clientY - panStart.current.y) < 4)) {
        triggerRipple(e)
      }
    }

    window.addEventListener("mousemove", handleMouseMove)
    window.addEventListener("mouseup", handleMouseUp)
    return () => {
      window.removeEventListener("mousemove", handleMouseMove)
      window.removeEventListener("mouseup", handleMouseUp)
    }
  }, [wake])

  const posMap: Record<string, { x: number; y: number }> = {}
  for (const n of nodes) posMap[n.id] = { x: n.x, y: n.y }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-[1] active:cursor-grabbing"
      onMouseDown={handleContainerMouseDown}
    >
      <style>{`
        @keyframes hero-dash-flow {
          to { stroke-dashoffset: -8; }
        }
      `}</style>

      {/* Dot grid canvas — outside mask so ripple is visible across full viewport */}
      <canvas
        ref={dotCanvasRef}
        className="absolute inset-0 pointer-events-none"
        style={{ width: "100%", height: "100%" }}
      />

      {/* Masked overlay — nodes, connections revealed by spotlight */}
      <div
        ref={overlayRef}
        className="absolute inset-0"
        style={{
          maskImage: "radial-gradient(circle 400px at -1000px -1000px, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage: "radial-gradient(circle 400px at -1000px -1000px, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
        }}
      >
        {/* Transform layer */}
        <div
          className="absolute"
          style={{
            left: "50%",
            top: "50%",
            transform: `translate(${pan.x}px, ${pan.y}px)`,
          }}
        >
          {/* Connection lines */}
          <svg
            className="pointer-events-none absolute"
            style={{ left: -2000, top: -2000, width: 4000, height: 4000, overflow: "visible" }}
          >
            <g
              stroke="currentColor"
              fill="none"
              opacity="0.22"
              strokeWidth="1"
              strokeDasharray="4 4"
              style={{ animation: "hero-dash-flow 0.45s linear infinite" }}
            >
              {EDGES.map(([fromId, toId]) => {
                const from = posMap[fromId]
                const to = posMap[toId]
                if (!from || !to) return null
                const fx = from.x + 2000
                const fy = from.y + 2000
                const tx = to.x + 2000
                const ty = to.y + 2000
                const midX = (fx + tx) / 2
                const d = `M ${fx} ${fy} C ${midX} ${fy}, ${midX} ${ty}, ${tx} ${ty}`
                return <path key={`${fromId}-${toId}`} d={d} />
              })}
            </g>
          </svg>

          {/* Nodes */}
          {nodes.map((node) => {
            const Icon = ICON_MAP[node.icon]
            const outerHalf = OUTER_SIZE / 2
            return (
              <div
                key={node.id}
                data-infra-node
                className="group/node absolute select-none cursor-grab active:cursor-grabbing"
                style={{
                  left: node.x - outerHalf,
                  top: node.y - outerHalf,
                  width: OUTER_SIZE,
                  height: OUTER_SIZE,
                }}
                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
              >
                {/* Outer selection border */}
                <div className="absolute inset-0 rounded-sm border border-border transition-colors duration-150 group-hover/node:border-muted-foreground/30" />

                {/* Corner handles */}
                {[
                  { top: -HANDLE_SIZE / 2, left: -HANDLE_SIZE / 2 },
                  { top: -HANDLE_SIZE / 2, right: -HANDLE_SIZE / 2 },
                  { bottom: -HANDLE_SIZE / 2, left: -HANDLE_SIZE / 2 },
                  { bottom: -HANDLE_SIZE / 2, right: -HANDLE_SIZE / 2 },
                ].map((pos, i) => (
                  <span
                    key={i}
                    className="absolute border border-border bg-background bg-clip-padding transition-colors duration-150 group-hover/node:border-muted-foreground/30"
                    style={{ width: HANDLE_SIZE, height: HANDLE_SIZE, ...pos }}
                  />
                ))}

                {/* Inner card with icon */}
                <div
                  className="absolute flex items-center justify-center rounded-sm border border-border bg-card bg-clip-padding transition-all duration-150 group-hover/node:border-muted-foreground/30 group-hover/node:bg-muted"
                  style={{
                    top: SELECTION_GAP,
                    left: SELECTION_GAP,
                    width: CARD_SIZE,
                    height: CARD_SIZE,
                  }}
                >
                  <Icon className="size-[18px] text-muted-foreground/50 transition-colors duration-150 group-hover/node:text-muted-foreground/80" />
                </div>

                {/* Label */}
                <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-sm text-muted-foreground/35 transition-colors duration-150 group-hover/node:text-muted-foreground/60" style={{ top: OUTER_SIZE + 5 }}>
                  {node.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

    </div>
  )
}
