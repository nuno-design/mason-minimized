"use client"

import { InfraContainer } from "@/components/infra-container"
import { InfraEdgeChip } from "@/components/infra-edge-chip"
import { InfraNode } from "@/components/infra-node"
import { type Resource } from "@/lib/data/apps"
import { usePreferences } from "@/lib/preferences"
import { playClick } from "@/lib/sounds"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

const DENSITY_SCALES = { compact: 0.88, comfortable: 1.12, roomy: 1.32 } as const

type Position = { x: number; y: number }

type InfraCanvasProps = {
  resources: Resource[]
  selectedResourceId?: string
  onSelectResource: (resourceId: string) => void
  positions: Record<string, Position>
  onPositionsChange: (positions: Record<string, Position>) => void
  zoom: number
  onZoomChange: (zoom: number) => void
  pan: Position
  onPanChange: (pan: Position) => void
  /** Change this value to re-trigger edge draw animations */
  animationKey?: number
  onInspectResource?: (id: string) => void
  onRenameResource?: (id: string) => void
  onDuplicateResource?: (id: string) => void
  onDeleteResource?: (id: string) => void
  onDeselectResource?: () => void
}

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
const ZOOM_SENSITIVITY = 0.003
const PAN_DAMPING = 0.6

// Click-ripple tunables (module-scope so Fast Refresh picks them up)
const RIPPLE_LIFESPAN_MS = 500
const RIPPLE_REACH_PX = 150
const RIPPLE_ALPHA_MAX = 0.15
const RIPPLE_RADIUS_BUMP = 0.35
const RIPPLE_BASE_RADIUS = 1
const RIPPLE_INTENSITY_FLOOR = 0.04

// Stack-detection tunables: when 3+ nodes pile onto the same spot, fan them out.
const STACK_OVERLAP_RADIUS_PX = 30
const STACK_MIN_COUNT = 3
const STACK_FAN_RADIUS_PX = 110
const STACK_FAN_RADIUS_PER_NODE = 18
const STACK_COOLDOWN_MS = 600

function clampZoom(z: number) {
  return Math.min(Math.max(z, MIN_ZOOM), MAX_ZOOM)
}

function getNodeCenter(pos: Position): { cx: number; cy: number } {
  const nodeWidth = 200
  const nodeHeight = 96
  return { cx: pos.x + nodeWidth / 2, cy: pos.y + nodeHeight / 2 }
}

/** Derive a short connection label from the two resource types */
function getEdgeLabel(fromType: string, toType: string): string {
  const f = fromType.toLowerCase()
  const t = toType.toLowerCase()

  // Database connections
  if (t.includes("rds") || t.includes("postgres") || t.includes("mysql") || t.includes("database")) return "tcp/5432"
  if (t.includes("elasticache") || t.includes("redis")) return "tcp/6379"

  // Load balancer
  if (t.includes("load balancer") || t.includes("alb")) return "HTTPS"
  if (f.includes("load balancer") || f.includes("alb")) return "HTTP/80"

  // Storage
  if (t.includes("s3") || t.includes("bucket")) return "HTTPS"
  if (t.includes("ebs") || t.includes("volume")) return "block I/O"

  // Network
  if (t.includes("vpc")) return "private"
  if (t.includes("security group")) return "rules"
  if (t.includes("nat")) return "outbound"
  if (t.includes("internet gateway") || t.includes("igw")) return "public"
  if (t.includes("cloudfront")) return "CDN"
  if (t.includes("vpc endpoint")) return "private link"

  // Secrets
  if (t.includes("secret")) return "env"

  // Compute
  if (t.includes("ecs") || t.includes("fargate") || t.includes("ec2") || t.includes("eks")) return "traffic"

  // IAM
  if (t.includes("iam")) return "assume"

  return ""
}

type EdgeData = {
  from: Position
  to: Position
  key: string
  fromId: string
  toId: string
  label: string
}

function EdgePath({
  from,
  to,
  index,
  label,
  highlighted,
}: {
  from: Position
  to: Position
  index: number
  label: string
  highlighted: boolean
}) {
  const { cx: x1, cy: y1 } = getNodeCenter(from)
  const { cx: x2, cy: y2 } = getNodeCenter(to)
  const pathRef = useRef<SVGPathElement>(null)
  const [pathLength, setPathLength] = useState(0)

  const midX = (x1 + x2) / 2
  const midY = (y1 + y2) / 2
  const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`

  useEffect(() => {
    if (pathRef.current) {
      setPathLength(pathRef.current.getTotalLength())
    }
  }, [d])

  const drawDelay = 0.4 + index * 0.08
  const dashFlowDelay = drawDelay + 0.6

  return (
    <g className="group/edge">
      {/* Invisible wide hit area for hover */}
      <path
        d={d}
        fill="none"
        stroke="transparent"
        strokeWidth={20}
        style={{ pointerEvents: "stroke", cursor: "default" }}
      />

      {/* Visible dotted line — grows from source to target */}
      <path
        ref={pathRef}
        d={d}
        fill="none"
        stroke="var(--color-muted-foreground)"
        strokeWidth={1}
        strokeOpacity={highlighted ? 0.9 : 0.55}
        strokeDasharray="4 4"
        strokeLinecap="round"
        style={{
          pointerEvents: "none",
          transition: "stroke-opacity 0.15s ease-in-out",
          clipPath: pathLength > 0 ? undefined : "inset(0 100% 0 0)",
          animation: pathLength > 0
            ? `edge-reveal 0.6s ease-out ${drawDelay}s both, dash-flow 0.45s linear infinite ${drawDelay + 0.6}s`
            : undefined,
        }}
      />

      {/* Connection label — hidden by default, shown on hover */}
      {label && (
        <text
          x={midX}
          y={midY - 6}
          textAnchor="middle"
          className="select-none opacity-0 transition-opacity duration-150 group-hover/edge:opacity-100"
          style={{
            fontSize: 9,
            fontFamily: "var(--font-mono, monospace)",
            fill: "var(--color-muted-foreground)",
            pointerEvents: "none",
          }}
        >
          {label}
        </text>
      )}
    </g>
  )
}

export function InfraCanvas({
  resources,
  selectedResourceId,
  onSelectResource,
  positions,
  onPositionsChange,
  zoom,
  onZoomChange,
  pan,
  onPanChange,
  animationKey = 0,
  onInspectResource,
  onRenameResource,
  onDuplicateResource,
  onDeleteResource,
  onDeselectResource,
}: InfraCanvasProps) {
  const { density, clickSound } = usePreferences()
  const densityScale = DENSITY_SCALES[density]
  const [hoveredResourceId, setHoveredResourceId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const rippleCanvasRef = useRef<HTMLCanvasElement>(null)
  const ripplesRef = useRef<{ birth: number; cx: number; cy: number }[]>([])
  const rippleRafRef = useRef(0)
  const rippleRunningRef = useRef(false)
  const rippleDrawRef = useRef<(() => void) | null>(null)
  const rippleCfgRef = useRef({
    lifespan: RIPPLE_LIFESPAN_MS,
    reach: RIPPLE_REACH_PX,
    alphaMax: RIPPLE_ALPHA_MAX,
    radiusBump: RIPPLE_RADIUS_BUMP,
    baseRadius: RIPPLE_BASE_RADIUS,
    floor: RIPPLE_INTENSITY_FLOOR,
  })
  rippleCfgRef.current = {
    lifespan: RIPPLE_LIFESPAN_MS,
    reach: RIPPLE_REACH_PX,
    alphaMax: RIPPLE_ALPHA_MAX,
    radiusBump: RIPPLE_RADIUS_BUMP,
    baseRadius: RIPPLE_BASE_RADIUS,
    floor: RIPPLE_INTENSITY_FLOOR,
  }
  const isPanning = useRef(false)
  const didPan = useRef(false)
  const mouseDownPos = useRef({ x: 0, y: 0 })
  const panStart = useRef({ x: 0, y: 0 })
  const touchPanStart = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null)
  const pinchStart = useRef<{ dist: number; zoom: number; midX: number; midY: number; panX: number; panY: number } | null>(null)
  const positionsRef = useRef(positions)
  positionsRef.current = positions
  const panRef = useRef(pan)
  panRef.current = pan
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom

  const handleDrag = useCallback(
    (id: string, x: number, y: number) => {
      onPositionsChange({ ...positionsRef.current, [id]: { x, y } })
    },
    [onPositionsChange],
  )

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    function handleWheel(e: WheelEvent) {
      e.preventDefault()
      if (e.ctrlKey || e.metaKey) {
        const z = zoomRef.current
        const p = panRef.current
        const delta = -e.deltaY * ZOOM_SENSITIVITY
        const nextZoom = clampZoom(z + delta)
        const rect = el!.getBoundingClientRect()
        const cx = e.clientX - rect.left
        const cy = e.clientY - rect.top
        const scale = nextZoom / z
        onPanChange({
          x: cx - scale * (cx - p.x),
          y: cy - scale * (cy - p.y),
        })
        onZoomChange(nextZoom)
      } else {
        const p = panRef.current
        onPanChange({
          x: p.x - e.deltaX * PAN_DAMPING,
          y: p.y - e.deltaY * PAN_DAMPING,
        })
      }
    }

    function handleMouseDown(e: MouseEvent) {
      const target = e.target as HTMLElement
      const isCanvas = target === el || target.parentElement === el
      if (e.button === 1 || (e.button === 0 && isCanvas)) {
        e.preventDefault()
        isPanning.current = true
        didPan.current = false
        mouseDownPos.current = { x: e.clientX, y: e.clientY }
        panStart.current = { x: e.clientX - panRef.current.x, y: e.clientY - panRef.current.y }
        el!.style.cursor = "grabbing"
      }
    }

    function handleMouseMove(e: MouseEvent) {
      if (!isPanning.current) return
      const dx = e.clientX - mouseDownPos.current.x
      const dy = e.clientY - mouseDownPos.current.y
      if (dx * dx + dy * dy > 9) didPan.current = true
      onPanChange({
        x: e.clientX - panStart.current.x,
        y: e.clientY - panStart.current.y,
      })
    }

    function handleMouseUp() {
      if (isPanning.current) {
        if (!didPan.current) {
          onDeselectResource?.()
        }
        isPanning.current = false
        didPan.current = false
        el!.style.cursor = ""
      }
    }

    // Ripple tracking — capture phase so it fires even when a child
    // (e.g. InfraNode) calls stopPropagation on mousedown.
    const downPos = { x: 0, y: 0, t: 0 }
    function onDownCapture(e: MouseEvent) {
      if (e.button !== 0) return
      downPos.x = e.clientX
      downPos.y = e.clientY
      downPos.t = performance.now()
    }
    function onUpCapture(e: MouseEvent) {
      if (e.button !== 0) return
      const dx = e.clientX - downPos.x
      const dy = e.clientY - downPos.y
      const dt = performance.now() - downPos.t
      if (dx * dx + dy * dy > 25 || dt > 500) return
      const rect = el!.getBoundingClientRect()
      ripplesRef.current.push({
        birth: performance.now(),
        cx: e.clientX - rect.left,
        cy: e.clientY - rect.top,
      })
      if (!rippleRunningRef.current && rippleDrawRef.current) {
        rippleRunningRef.current = true
        rippleRafRef.current = requestAnimationFrame(rippleDrawRef.current)
      }
    }
    el.addEventListener("mousedown", onDownCapture, true)
    el.addEventListener("mouseup", onUpCapture, true)

    // Touch pan and pinch-to-zoom
    function getTouchDist(touches: TouchList) {
      const dx = touches[0].clientX - touches[1].clientX
      const dy = touches[0].clientY - touches[1].clientY
      return Math.sqrt(dx * dx + dy * dy)
    }

    function handleTouchStart(e: TouchEvent) {
      if (e.touches.length === 1) {
        const t = e.touches[0]
        touchPanStart.current = { x: t.clientX, y: t.clientY, panX: panRef.current.x, panY: panRef.current.y }
        pinchStart.current = null
        didPan.current = false
      } else if (e.touches.length === 2) {
        const dist = getTouchDist(e.touches)
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2
        pinchStart.current = { dist, zoom: zoomRef.current, midX, midY, panX: panRef.current.x, panY: panRef.current.y }
        touchPanStart.current = null
      }
    }

    function handleTouchMove(e: TouchEvent) {
      e.preventDefault()
      if (e.touches.length === 1 && touchPanStart.current) {
        const t = e.touches[0]
        const dx = t.clientX - touchPanStart.current.x
        const dy = t.clientY - touchPanStart.current.y
        if (dx * dx + dy * dy > 9) didPan.current = true
        onPanChange({ x: touchPanStart.current.panX + dx, y: touchPanStart.current.panY + dy })
      } else if (e.touches.length === 2 && pinchStart.current) {
        const dist = getTouchDist(e.touches)
        const nextZoom = clampZoom(pinchStart.current.zoom * (dist / pinchStart.current.dist))
        const actualScale = nextZoom / pinchStart.current.zoom
        const rect = el!.getBoundingClientRect()
        const curMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2
        const curMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2
        const originX = pinchStart.current.midX - rect.left
        const originY = pinchStart.current.midY - rect.top
        const panOffX = (curMidX - pinchStart.current.midX)
        const panOffY = (curMidY - pinchStart.current.midY)
        onPanChange({
          x: (originX - actualScale * (originX - pinchStart.current.panX)) + panOffX,
          y: (originY - actualScale * (originY - pinchStart.current.panY)) + panOffY,
        })
        onZoomChange(nextZoom)
      }
    }

    function handleTouchEnd(e: TouchEvent) {
      if (e.touches.length === 0) {
        if (!didPan.current && touchPanStart.current) {
          onDeselectResource?.()
        }
        touchPanStart.current = null
        pinchStart.current = null
        didPan.current = false
      } else if (e.touches.length === 1) {
        // Lifted one finger from pinch — restart single-finger pan
        pinchStart.current = null
        const t = e.touches[0]
        touchPanStart.current = { x: t.clientX, y: t.clientY, panX: panRef.current.x, panY: panRef.current.y }
      }
    }

    // Prevent browser back/forward swipe and native pinch-zoom gestures
    function preventGesture(e: Event) { e.preventDefault() }

    el.addEventListener("wheel", handleWheel, { passive: false })
    el.addEventListener("mousedown", handleMouseDown)
    el.addEventListener("touchstart", handleTouchStart, { passive: true })
    el.addEventListener("touchmove", handleTouchMove, { passive: false })
    el.addEventListener("touchend", handleTouchEnd, { passive: true })
    el.addEventListener("gesturestart", preventGesture)
    el.addEventListener("gesturechange", preventGesture)
    el.addEventListener("gestureend", preventGesture)
    window.addEventListener("mousemove", handleMouseMove)
    window.addEventListener("mouseup", handleMouseUp)

    // Set overscroll-behavior on html to prevent browser navigation
    const html = document.documentElement
    const prevOverscroll = html.style.overscrollBehaviorX
    html.style.overscrollBehaviorX = "none"

    return () => {
      el.removeEventListener("wheel", handleWheel)
      el.removeEventListener("mousedown", handleMouseDown)
      el.removeEventListener("touchstart", handleTouchStart)
      el.removeEventListener("touchmove", handleTouchMove)
      el.removeEventListener("touchend", handleTouchEnd)
      el.removeEventListener("gesturestart", preventGesture)
      el.removeEventListener("gesturechange", preventGesture)
      el.removeEventListener("gestureend", preventGesture)
      el.removeEventListener("mousedown", onDownCapture, true)
      el.removeEventListener("mouseup", onUpCapture, true)
      window.removeEventListener("mousemove", handleMouseMove)
      window.removeEventListener("mouseup", handleMouseUp)
      html.style.overscrollBehaviorX = prevOverscroll
    }
  }, [onPanChange, onZoomChange, onDeselectResource])

  // Build resource lookup for label generation
  const resourceMap = useMemo(() => {
    const map: Record<string, Resource> = {}
    for (const r of resources) map[r.id] = r
    return map
  }, [resources])

  // Partition resources by layout role
  const { containers, nodeResources, edgeChips, attachmentsByNode } = useMemo(() => {
    const containers: Resource[] = []
    const nodeResources: Resource[] = []
    const edgeChips: Resource[] = []
    const attachmentsByNode: Record<string, Resource[]> = {}

    for (const r of resources) {
      if (r.layout === "container") {
        containers.push(r)
      } else if (r.layout === "edge") {
        edgeChips.push(r)
      } else if (r.layout === "attached") {
        for (const targetId of r.attachedTo ?? []) {
          if (!attachmentsByNode[targetId]) attachmentsByNode[targetId] = []
          attachmentsByNode[targetId].push(r)
        }
      } else {
        nodeResources.push(r)
      }
    }
    // Render outer containers (VPC) before nested ones (subnets) so subnets paint on top
    containers.sort((a, b) => (a.parentId ? 1 : 0) - (b.parentId ? 1 : 0))
    return { containers, nodeResources, edgeChips, attachmentsByNode }
  }, [resources])

  // Edges only connect real nodes — skip containers, edge chips, and attached metadata
  const edges: EdgeData[] = []
  for (const r of nodeResources) {
    for (const targetId of r.connections) {
      const target = resourceMap[targetId]
      if (!target || target.layout === "container" || target.layout === "edge" || target.layout === "attached") continue
      const fromPos = positions[r.id]
      const toPos = positions[targetId]
      if (fromPos && toPos) {
        edges.push({
          from: fromPos,
          to: toPos,
          key: `${r.id}-${targetId}`,
          fromId: r.id,
          toId: targetId,
          label: getEdgeLabel(r.type, target.type),
        })
      }
    }
  }

  // Compute drag bounds for each node based on its parent container.
  // Nodes are clamped to stay inside their parent (subnet or VPC) with a small inset.
  const NODE_W = 200
  const NODE_H = 120 // approx card height including any SG pills
  const INSET = 12
  const nodeBoundsMap = useMemo(() => {
    const out: Record<string, { minX: number; minY: number; maxX: number; maxY: number }> = {}
    for (const r of nodeResources) {
      if (!r.parentId) continue
      const parent = resourceMap[r.parentId]
      if (!parent || !parent.size) continue
      const pPos = positions[parent.id] ?? parent.position
      out[r.id] = {
        minX: pPos.x + INSET,
        minY: pPos.y + INSET,
        maxX: pPos.x + parent.size.width - NODE_W - INSET,
        maxY: pPos.y + parent.size.height - NODE_H - INSET,
      }
    }
    return out
  }, [nodeResources, positions, resourceMap])

  // Stack-detection easter egg: when a dropped node lands on top of 2+ siblings
  // (same parentId, centers within STACK_OVERLAP_RADIUS_PX), spring them all
  // outward into a fan around their centroid. Cooldown prevents re-firing
  // during a chain of small drags inside the freshly-fanned cluster.
  const lastFanRef = useRef(0)
  const nodeBoundsRef = useRef(nodeBoundsMap)
  nodeBoundsRef.current = nodeBoundsMap
  const nodeResourcesRef = useRef(nodeResources)
  nodeResourcesRef.current = nodeResources
  const resourceMapRef = useRef(resourceMap)
  resourceMapRef.current = resourceMap
  const clickSoundRef = useRef(clickSound)
  clickSoundRef.current = clickSound

  const handleNodeDropped = useCallback((droppedId: string, droppedX: number, droppedY: number) => {
    const now = performance.now()
    if (now - lastFanRef.current < STACK_COOLDOWN_MS) return

    const dropped = resourceMapRef.current[droppedId]
    if (!dropped) return
    // The dropped node's authoritative position is the value passed in —
    // React may not have flushed the last setNodePositions call by now.
    const droppedCenter = getNodeCenter({ x: droppedX, y: droppedY })
    const droppedParent = dropped.parentId ?? null

    const pos = positionsRef.current
    const cluster: string[] = [droppedId]
    let sumX = droppedCenter.cx
    let sumY = droppedCenter.cy
    const radiusSq = STACK_OVERLAP_RADIUS_PX * STACK_OVERLAP_RADIUS_PX
    for (const r of nodeResourcesRef.current) {
      if (r.id === droppedId) continue
      if ((r.parentId ?? null) !== droppedParent) continue
      const p = pos[r.id]
      if (!p) continue
      const c = getNodeCenter(p)
      const dx = c.cx - droppedCenter.cx
      const dy = c.cy - droppedCenter.cy
      if (dx * dx + dy * dy <= radiusSq) {
        cluster.push(r.id)
        sumX += c.cx
        sumY += c.cy
      }
    }
    if (cluster.length < STACK_MIN_COUNT) return

    const count = cluster.length
    const centroidX = sumX / count
    const centroidY = sumY / count
    const radius = STACK_FAN_RADIUS_PX + Math.max(0, count - 3) * STACK_FAN_RADIUS_PER_NODE
    const NODE_HALF_W = 100
    const NODE_HALF_H = 48

    const patch: Record<string, Position> = {}
    const bounds = nodeBoundsRef.current
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2
      const targetCx = centroidX + Math.cos(angle) * radius
      const targetCy = centroidY + Math.sin(angle) * radius
      let x = targetCx - NODE_HALF_W
      let y = targetCy - NODE_HALF_H
      const b = bounds[cluster[i]]
      if (b) {
        x = Math.min(Math.max(x, b.minX), b.maxX)
        y = Math.min(Math.max(y, b.minY), b.maxY)
      }
      patch[cluster[i]] = { x, y }
    }

    lastFanRef.current = now
    onPositionsChange({ ...pos, ...patch })
    if (clickSoundRef.current) playClick()
  }, [onPositionsChange])

  // Compute edge-chip positions on parent container borders.
  // Multiple chips on the same side of the same parent are distributed
  // evenly along that side instead of stacking at the midpoint.
  const edgeChipPositions = useMemo(() => {
    const out: Record<string, { x: number; y: number }> = {}

    // Group chips by parent+side so we know each chip's index within its group.
    const groups: Record<string, typeof edgeChips> = {}
    for (const chip of edgeChips) {
      const key = `${chip.parentId ?? ""}::${chip.edgeSide ?? "top"}`
      if (!groups[key]) groups[key] = []
      groups[key].push(chip)
    }

    for (const chip of edgeChips) {
      const parent = chip.parentId ? resourceMap[chip.parentId] : undefined
      if (!parent || !parent.size) continue
      const parentPos = positions[parent.id] ?? parent.position
      const w = parent.size.width
      const h = parent.size.height
      const side = chip.edgeSide ?? "top"
      const key = `${chip.parentId ?? ""}::${side}`
      const group = groups[key] ?? [chip]
      const idx = group.indexOf(chip)
      const fraction = (idx + 1) / (group.length + 1)
      let cx = parentPos.x + w / 2
      let cy = parentPos.y
      if (side === "top") {
        cx = parentPos.x + w * fraction
        cy = parentPos.y
      } else if (side === "bottom") {
        cx = parentPos.x + w * fraction
        cy = parentPos.y + h
      } else if (side === "left") {
        cx = parentPos.x
        cy = parentPos.y + h * fraction
      } else if (side === "right") {
        cx = parentPos.x + w
        cy = parentPos.y + h * fraction
      }
      out[chip.id] = { x: cx, y: cy }
    }
    return out
  }, [edgeChips, positions, resourceMap])

  // Build the set of related ids: connections, containment (parent/children),
  // and attachment (attachedTo). Containers select all their descendants.
  function relatedIds(rootId: string): Set<string> {
    const ids = new Set<string>([rootId])
    const root = resourceMap[rootId]
    if (!root) return ids
    for (const r of resources) {
      if (r.id === rootId) {
        for (const cid of r.connections) ids.add(cid)
      }
      if (r.connections.includes(rootId)) ids.add(r.id)
      // Container ↔ children
      if (r.parentId === rootId) ids.add(r.id)
      // Attached metadata ↔ targets
      if (r.layout === "attached" && r.attachedTo?.includes(rootId)) ids.add(r.id)
    }
    if (root.parentId) ids.add(root.parentId)
    if (root.layout === "attached") {
      for (const tid of root.attachedTo ?? []) ids.add(tid)
    }
    return ids
  }

  const connectedIds = useMemo(() => {
    if (!selectedResourceId) return null
    return relatedIds(selectedResourceId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedResourceId, resources])

  const hoveredConnectedIds = useMemo(() => {
    if (!hoveredResourceId || hoveredResourceId === selectedResourceId) return null
    return relatedIds(hoveredResourceId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoveredResourceId, selectedResourceId, resources])

  // Dot grid as CSS background on the container — synced to pan/zoom mathematically
  const dotSpacing = 20 * zoom
  const bgSize = `${dotSpacing}px ${dotSpacing}px`
  const bgPosX = pan.x % dotSpacing
  const bgPosY = pan.y % dotSpacing
  const bgPos = `${bgPosX}px ${bgPosY}px`

  // Ripple canvas — brightens dots in an expanding ring on click.
  // Mirrors the dot-grid-bg ripple feel: ~2.5s lifespan, soft falloff.
  useEffect(() => {
    const canvas = rippleCanvasRef.current
    const el = containerRef.current
    if (!canvas || !el) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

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
    } catch { /* fallback */ }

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

      const cfg = rippleCfgRef.current
      const now = performance.now()
      ripplesRef.current = ripplesRef.current.filter((r) => now - r.birth < cfg.lifespan)

      if (ripplesRef.current.length === 0) {
        rippleRunningRef.current = false
        return
      }

      // Match the CSS dot-grid lattice exactly so highlighted dots line up.
      const spacing = 20 * zoomRef.current
      const offX = ((panRef.current.x % spacing) + spacing) % spacing + spacing / 2
      const offY = ((panRef.current.y % spacing) + spacing) % spacing + spacing / 2
      const cols = Math.ceil(w / spacing) + 1
      const rows = Math.ceil(h / spacing) + 1

      for (let col = -1; col < cols; col++) {
        for (let row = -1; row < rows; row++) {
          const x = offX + col * spacing
          const y = offY + row * spacing
          if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue

          let intensity = 0
          for (const ripple of ripplesRef.current) {
            const dx = x - ripple.cx
            const dy = y - ripple.cy
            const dist = Math.sqrt(dx * dx + dy * dy)
            if (dist > cfg.reach) continue
            const age = (now - ripple.birth) / cfg.lifespan
            const radial = Math.max(0, 1 - dist / cfg.reach)
            const fade = Math.max(0, 1 - age)
            intensity = Math.max(intensity, radial * fade)
          }

          if (intensity < cfg.floor) continue
          const radius = cfg.baseRadius + intensity * cfg.radiusBump
          const alpha = intensity * cfg.alphaMax
          ctx!.beginPath()
          ctx!.arc(x, y, radius, 0, Math.PI * 2)
          ctx!.fillStyle = `rgba(${dotColor}, ${alpha})`
          ctx!.fill()
        }
      }

      rippleRafRef.current = requestAnimationFrame(draw)
    }

    rippleDrawRef.current = draw

    function handleResize() {
      if (!rippleRunningRef.current && rippleDrawRef.current) {
        rippleRunningRef.current = true
        rippleRafRef.current = requestAnimationFrame(rippleDrawRef.current)
      }
    }
    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
      cancelAnimationFrame(rippleRafRef.current)
      rippleRunningRef.current = false
      rippleDrawRef.current = null
    }
  }, [
    RIPPLE_LIFESPAN_MS,
    RIPPLE_REACH_PX,
    RIPPLE_ALPHA_MAX,
    RIPPLE_RADIUS_BUMP,
    RIPPLE_BASE_RADIUS,
    RIPPLE_INTENSITY_FLOOR,
  ])

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-background touch-none"
      style={{
        backgroundImage: `radial-gradient(circle, color-mix(in oklch, var(--color-foreground) 12%, transparent) 1px, transparent 1px)`,
        backgroundSize: bgSize,
        backgroundPosition: bgPos,
        overscrollBehavior: "none",
      }}
    >
      {/* CSS animation for dashed flow */}
      <style>{`
        @keyframes dash-flow {
          to { stroke-dashoffset: -8; }
        }
        @keyframes edge-reveal {
          from { clip-path: inset(0 100% 0 0); }
          to { clip-path: inset(0 0% 0 0); }
        }
      `}</style>

      {/* Ripple canvas — brightens dots in an expanding ring on click */}
      <canvas
        ref={rippleCanvasRef}
        className="pointer-events-none absolute inset-0"
        style={{ width: "100%", height: "100%" }}
        aria-hidden
      />

      {/* Single transform layer — everything inside moves together */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          transformOrigin: "0 0",
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom * densityScale})`,
        }}
      >
        {/* Containers (VPC, subnets) — rendered first so they sit behind nodes */}
        {containers.map((container, i) => {
          const dimmed = connectedIds ? !connectedIds.has(container.id) : false
          return (
            <InfraContainer
              key={`${container.id}-${animationKey}`}
              resource={container}
              index={i}
              position={positions[container.id] ?? container.position}
              isSelected={container.id === selectedResourceId}
              dimmed={dimmed}
              onSelect={onSelectResource}
            />
          )
        })}

        {/* Edges SVG */}
        <svg
          className="pointer-events-none absolute left-0 top-0"
          width="2000"
          height="2000"
          style={{ overflow: "visible" }}
        >
          {edges.map((edge, i) => {
            const selectedHighlight = connectedIds
              ? connectedIds.has(edge.fromId) && connectedIds.has(edge.toId)
              : false
            const hoverHighlight = hoveredConnectedIds
              ? hoveredConnectedIds.has(edge.fromId) && hoveredConnectedIds.has(edge.toId)
              : false
            return (
              <EdgePath
                key={`${edge.key}-${animationKey}`}
                from={edge.from}
                to={edge.to}
                index={i}
                label={edge.label}
                highlighted={selectedHighlight || hoverHighlight}
              />
            )
          })}
        </svg>

        {/* Nodes */}
        {nodeResources.map((resource, i) => {
          const dimmed = connectedIds ? !connectedIds.has(resource.id) : false
          const attachments = (attachmentsByNode[resource.id] ?? []).map((a) => ({
            id: a.id,
            name: a.name,
            icon: a.icon,
            isSelected: a.id === selectedResourceId,
          }))
          return (
            <InfraNode
              key={`${resource.id}-${animationKey}`}
              resource={resource}
              index={i}
              position={positions[resource.id] ?? resource.position}
              onDrag={handleDrag}
              isSelected={resource.id === selectedResourceId}
              dimmed={dimmed}
              onSelect={onSelectResource}
              onHover={setHoveredResourceId}
              onHoverEnd={() => setHoveredResourceId(null)}
              onInspect={onInspectResource}
              onRename={onRenameResource}
              onDuplicate={onDuplicateResource}
              onDelete={onDeleteResource}
              attachments={attachments.length > 0 ? attachments : undefined}
              onSelectAttachment={onSelectResource}
              bounds={nodeBoundsMap[resource.id]}
              onDragEnd={handleNodeDropped}
            />
          )
        })}

        {/* Edge chips (IGW, VPC Endpoint) anchored to container borders */}
        {edgeChips.map((chip) => {
          const pos = edgeChipPositions[chip.id]
          if (!pos) return null
          const dimmed = connectedIds ? !connectedIds.has(chip.id) : false
          return (
            <InfraEdgeChip
              key={`${chip.id}-${animationKey}`}
              resource={chip}
              position={pos}
              isSelected={chip.id === selectedResourceId}
              dimmed={dimmed}
              onSelect={onSelectResource}
            />
          )
        })}
      </div>
    </div>
  )
}
