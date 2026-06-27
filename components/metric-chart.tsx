"use client"

import { type MetricSnapshot } from "@/lib/data/mock-monitoring"
import { motion } from "framer-motion"
import { ArrowDown, ArrowUp, Minus } from "lucide-react"
import { useMemo, useRef, useState } from "react"

// ──────────────────────────────────────────────────────────
// Time series generation
// ──────────────────────────────────────────────────────────

const POINTS = 60 // 60-minute window at 1-minute resolution
const WINDOW_MS = 60 * 60 * 1000

function seedFromString(s: string): number {
 let h = 0
 for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
 return Math.abs(h) || 1
}

function nextRandom(seed: number): { next: number; value: number } {
 const next = (seed * 16807 + 7) % 2147483647
 return { next, value: (next % 10000) / 10000 }
}

type Point = { t: number; v: number }

/**
 * Build a believable time series for a given metric. Uses:
 * - random walk anchored to the metric's current/max ratio
 * - low-frequency sine for time-of-day style drift
 * - occasional spikes for error/latency/eviction-style metrics
 * - clamped to [0, max]
 */
function generateSeries(metric: MetricSnapshot, seedKey: string): Point[] {
 const data: Point[] = []
 const now = Date.now()
 const ratio = metric.max > 0 ? metric.current / metric.max : 0.5
 const label = metric.label.toLowerCase()
 const isSpiky = /error|latency|eviction|5xx|4xx/.test(label)
 const isSteady = /storage|objects|active|connections|tasks/.test(label)

 let seed = seedFromString(seedKey + metric.label)
 // Initial value somewhere near current ratio with a touch of noise
 const r0 = nextRandom(seed); seed = r0.next
 let walk = Math.max(0, Math.min(1, ratio + (r0.value - 0.5) * 0.06))

 for (let i = 0; i < POINTS; i++) {
 const r = nextRandom(seed); seed = r.next
 const noiseScale = isSteady ? 0.012 : isSpiky ? 0.025 : 0.02
 walk = Math.max(0.02, Math.min(0.98, walk + (r.value - 0.5) * noiseScale * 2))

 // Slow drift: gentle sine, half a cycle over the window
 const drift = Math.sin((i / POINTS) * Math.PI) * 0.04

 let v = walk + drift

 // Spike for error/latency metrics: ~3-5% of points jump up
 if (isSpiky) {
 const r2 = nextRandom(seed); seed = r2.next
 if (r2.value < 0.05) v += 0.18 + r2.value * 0.4
 }

 v = Math.max(0, Math.min(1, v))
 const value = +(v * (metric.max || 1)).toFixed(metric.max < 10 ? 2 : metric.max < 100 ? 1 : 0)
 const t = now - (POINTS - 1 - i) * (WINDOW_MS / POINTS)
 data.push({ t, v: value })
 }

 // Force the last point to equal `current` so the headline number aligns visually
 data[data.length - 1] = { t: now, v: metric.current }
 return data
}

// ──────────────────────────────────────────────────────────
// Trend indicator
// ──────────────────────────────────────────────────────────

function TrendIndicator({ trend, percent }: { trend: "up" | "down" | "stable"; percent: number }) {
 if (trend === "stable" || percent === 0) {
 return (
 <span className="inline-flex items-center gap-0.5 text-sm text-muted-foreground">
 <Minus className="size-3" />
 stable
 </span>
 )
 }
 if (trend === "up") {
 return (
 <span className="inline-flex items-center gap-0.5 text-sm text-foreground">
 <ArrowUp className="size-3" />
 {percent}%
 </span>
 )
 }
 return (
 <span className="inline-flex items-center gap-0.5 text-sm text-muted-foreground">
 <ArrowDown className="size-3" />
 {percent}%
 </span>
 )
}

// ──────────────────────────────────────────────────────────
// Time formatting
// ──────────────────────────────────────────────────────────

function formatRelative(ms: number): string {
 if (ms < 60_000) return "now"
 const m = Math.round(ms / 60_000)
 if (m < 60) return `${m}m ago`
 const h = Math.round(m / 60)
 return `${h}h ago`
}

function formatClock(t: number): string {
 const d = new Date(t)
 return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
}

// ──────────────────────────────────────────────────────────
// MetricChart — full chart with hover + crosshair tooltip
// ──────────────────────────────────────────────────────────

export function MetricChart({
 metric,
 index,
 seedKey,
}: {
 metric: MetricSnapshot
 index: number
 seedKey: string
}) {
 const data = useMemo(() => generateSeries(metric, seedKey), [metric, seedKey])
 const [hoverIdx, setHoverIdx] = useState<number | null>(null)
 const containerRef = useRef<HTMLDivElement>(null)

 const W = 400
 const H = 90
 const padTop = 6
 const padBottom = 6

 const max = Math.max(metric.max || 1, ...data.map((d) => d.v)) || 1
 const xFor = (i: number) => (i / (data.length - 1)) * W
 const yFor = (v: number) => H - padBottom - (v / max) * (H - padTop - padBottom)

 const linePath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xFor(i)} ${yFor(d.v)}`).join(" ")
 const areaPath = `${linePath} L ${W} ${H} L 0 ${H} Z`

 const gradId = `metric-grad-${seedKey}-${index}`
 const clipId = `metric-clip-${seedKey}-${index}`

 function handleMove(e: React.MouseEvent<SVGSVGElement>) {
 const rect = e.currentTarget.getBoundingClientRect()
 const relX = (e.clientX - rect.left) / rect.width
 const idx = Math.round(relX * (data.length - 1))
 setHoverIdx(Math.max(0, Math.min(data.length - 1, idx)))
 }

 const hovered = hoverIdx != null ? data[hoverIdx] : null
 const tooltipLeft = hoverIdx != null ? (hoverIdx / (data.length - 1)) * 100 : 0

 // X-axis ticks at start, middle, end
 const ticks = [
 { i: 0, label: formatRelative(Date.now() - data[0].t) },
 { i: Math.floor((data.length - 1) / 2), label: formatRelative(Date.now() - data[Math.floor((data.length - 1) / 2)].t) },
 { i: data.length - 1, label: "now" },
 ]

 return (
 <motion.div
 className="relative rounded-lg border border-border bg-card bg-clip-padding shadow-sm p-4"
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: index * 0.06 }}
 >
 <div className="flex items-center justify-between">
 <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
 {metric.label}
 </span>
 <TrendIndicator trend={metric.trend} percent={metric.trendPercent} />
 </div>
 <div className="mt-1 flex items-baseline gap-1.5">
 <span className="text-xl font-normal tabular-nums">
 {hovered ? hovered.v : metric.current}
 </span>
 {metric.unit && <span className="text-sm text-muted-foreground">{metric.unit}</span>}
 {metric.max > 0 && (
 <span className="text-sm text-muted-foreground">
 / {metric.max} {metric.unit}
 </span>
 )}
 </div>

 <div ref={containerRef} className="relative mt-3">
 <svg
 viewBox={`0 0 ${W} ${H}`}
 className="h-16 w-full text-primary"
 preserveAspectRatio="none"
 onMouseMove={handleMove}
 onMouseLeave={() => setHoverIdx(null)}
 >
 <defs>
 <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
 <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
 </linearGradient>
 <clipPath id={clipId}>
 <rect x="0" y="0" width={W} height={H}>
 <animate
 attributeName="width"
 from="0"
 to={W}
 dur="0.6s"
 fill="freeze"
 calcMode="spline"
 keySplines="0.16 1 0.3 1"
 />
 </rect>
 </clipPath>
 </defs>
 <g clipPath={`url(#${clipId})`}>
 <path d={areaPath} fill={`url(#${gradId})`} className="text-primary" />
 <path
 d={linePath}
 fill="none"
 stroke="currentColor"
 strokeWidth="1.5"
 vectorEffect="non-scaling-stroke"
 className="text-primary"
 />
 </g>
 {hoverIdx != null && (
 <g pointerEvents="none">
 <line
 x1={xFor(hoverIdx)}
 x2={xFor(hoverIdx)}
 y1={0}
 y2={H}
 stroke="currentColor"
 strokeWidth="1"
 vectorEffect="non-scaling-stroke"
 className="text-foreground/40"
 strokeDasharray="2 3"
 />
 </g>
 )}
 </svg>

 {/* Hover marker — positioned with CSS so it stays perfectly round
 (the SVG above uses preserveAspectRatio="none" which would stretch a <circle>) */}
 {hoverIdx != null && (
 <div
 className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-primary bg-card"
 style={{
 left: `${(xFor(hoverIdx) / W) * 100}%`,
 top: `${(yFor(data[hoverIdx].v) / H) * 100}%`,
 }}
 />
 )}

 {/* Tooltip */}
 {hovered && (
 <div
 className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-card bg-clip-padding p-1.5 text-sm text-foreground shadow-md"
 style={{ left: `${tooltipLeft}%` }}
 >
 <div className="tabular-nums">
 {hovered.v}
 {metric.unit && <span className="ml-0.5 text-muted-foreground">{metric.unit}</span>}
 </div>
 <div className="text-muted-foreground">{formatClock(hovered.t)}</div>
 </div>
 )}
 </div>

 {/* X-axis time labels */}
 <div className="mt-1.5 flex justify-between px-0.5 text-[9px] tabular-nums text-muted-foreground/70">
 {ticks.map((tk) => (
 <span key={tk.i}>{tk.label}</span>
 ))}
 </div>
 </motion.div>
 )
}

// ──────────────────────────────────────────────────────────
// Sparkline — used in the global Monitoring index row
// ──────────────────────────────────────────────────────────

export function MetricSparkline({
 metric,
 seedKey,
 width = 96,
 height = 28,
}: {
 metric: MetricSnapshot
 seedKey: string
 width?: number
 height?: number
}) {
 const data = useMemo(() => generateSeries(metric, seedKey), [metric, seedKey])
 const max = Math.max(metric.max || 1, ...data.map((d) => d.v)) || 1
 const sample = useMemo(() => {
 const target = 18
 const step = Math.max(1, Math.floor(data.length / target))
 const out: Point[] = []
 for (let i = 0; i < data.length; i += step) out.push(data[i])
 if (out[out.length - 1] !== data[data.length - 1]) out.push(data[data.length - 1])
 return out
 }, [data])

 const yFor = (v: number) => height - (v / max) * (height - 2) - 1
 const linePath = sample
 .map((d, i) => `${i === 0 ? "M" : "L"} ${(i / (sample.length - 1)) * width} ${yFor(d.v)}`)
 .join(" ")
 const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`
 const gradId = `spark-grad-${seedKey}-${metric.label.replace(/\s+/g, "-")}`

 return (
 <svg
 viewBox={`0 0 ${width} ${height}`}
 style={{ width, height }}
 preserveAspectRatio="none"
 className="block shrink-0 text-primary"
 >
 <defs>
 <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
 <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
 </linearGradient>
 </defs>
 <path d={areaPath} fill={`url(#${gradId})`} className="text-primary" />
 <path
 d={linePath}
 fill="none"
 stroke="currentColor"
 strokeWidth="1.5"
 vectorEffect="non-scaling-stroke"
 className="text-primary"
 />
 </svg>
 )
}
