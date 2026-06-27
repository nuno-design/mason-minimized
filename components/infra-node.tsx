"use client"

import { type Resource } from "@/lib/data/apps"
import { cn } from "@/lib/utils"
import { motion, useReducedMotion } from "framer-motion"
import {
 Activity,
 ArrowUpRight,
 Container,
 Copy,
 Database,
 Globe,
 HardDrive,
 Inbox,
 Info,
 MemoryStick,
 Network,
 Pencil,
 Shield,
 SquarePen,
 Trash2,
 Zap,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
 Activity,
 ArrowUpRight,
 Container,
 Database,
 Globe,
 HardDrive,
 Inbox,
 MemoryStick,
 Network,
 Shield,
 Zap,
}

type AttachedBadge = { id: string; name: string; icon: string; isSelected?: boolean }

type InfraNodeProps = {
 resource: Resource
 index: number
 position: { x: number; y: number }
 onDrag: (id: string, x: number, y: number) => void
 isSelected: boolean
 dimmed?: boolean
 onSelect: (id: string) => void
 onHover?: (id: string) => void
 onHoverEnd?: () => void
 onInspect?: (id: string) => void
 onRename?: (id: string) => void
 onDuplicate?: (id: string) => void
 onDelete?: (id: string) => void
 attachments?: AttachedBadge[]
 onSelectAttachment?: (id: string) => void
 /** Optional drag clamp — if set, drag positions stay within these bounds. */
 bounds?: { minX: number; minY: number; maxX: number; maxY: number }
 /** Fired on mouseup after a drag that actually moved, with the final
  *  (clamped) drop position. The canvas uses these coords directly because
  *  React state from the last mousemoves may not have flushed yet. */
 onDragEnd?: (id: string, x: number, y: number) => void
}

export function InfraNode({
 resource,
 index,
 position,
 onDrag,
 isSelected,
 dimmed = false,
 onSelect,
 onHover,
 onHoverEnd,
 onInspect,
 onRename,
 onDuplicate,
 onDelete,
 attachments,
 onSelectAttachment,
 bounds,
 onDragEnd,
}: InfraNodeProps) {
 const Icon = iconMap[resource.icon] ?? Database
 const prefersReducedMotion = useReducedMotion()
 const isDragging = useRef(false)
 const [isDraggingState, setIsDraggingState] = useState(false)
 const dragStart = useRef({ x: 0, y: 0, posX: 0, posY: 0 })
 const [mounted, setMounted] = useState(false)
 const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
 const menuRef = useRef<HTMLDivElement>(null)
 const nodeRef = useRef<HTMLDivElement>(null)

 useEffect(() => {
 setMounted(true)
 }, [])

 // Close context menu on outside click or escape
 useEffect(() => {
 if (!contextMenu) return
 const handleClick = (e: MouseEvent) => {
 if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
 setContextMenu(null)
 }
 }
 const handleKey = (e: KeyboardEvent) => {
 if (e.key === "Escape") setContextMenu(null)
 }
 window.addEventListener("mousedown", handleClick)
 window.addEventListener("keydown", handleKey)
 return () => {
 window.removeEventListener("mousedown", handleClick)
 window.removeEventListener("keydown", handleKey)
 }
 }, [contextMenu])

 const handleMouseDown = useCallback((e: React.MouseEvent) => {
 if (e.button !== 0) return
 e.stopPropagation()

 // Find the zoom scale from the canvas transform parent
 const transformLayer = nodeRef.current?.parentElement
 const zoom = transformLayer
 ? parseFloat(transformLayer.style.transform?.match(/scale\(([^)]+)\)/)?.[1] ?? "1")
 : 1

 isDragging.current = false
 dragStart.current = { x: e.clientX, y: e.clientY, posX: position.x, posY: position.y }
 // Snapshot bounds at drag start so they don't shift mid-drag
 const dragBounds = bounds
 // Track the last applied (clamped) position so mouseup can hand it to
 // onDragEnd without round-tripping through React state.
 let lastX = position.x
 let lastY = position.y

 const handleMouseMove = (ev: MouseEvent) => {
 const dx = (ev.clientX - dragStart.current.x) / zoom
 const dy = (ev.clientY - dragStart.current.y) / zoom
 if (!isDragging.current && (dx * dx + dy * dy > 4)) {
 isDragging.current = true
 setIsDraggingState(true)
 }
 if (isDragging.current) {
 let nextX = dragStart.current.posX + dx
 let nextY = dragStart.current.posY + dy
 if (dragBounds) {
 nextX = Math.min(Math.max(nextX, dragBounds.minX), dragBounds.maxX)
 nextY = Math.min(Math.max(nextY, dragBounds.minY), dragBounds.maxY)
 }
 lastX = nextX
 lastY = nextY
 onDrag(resource.id, nextX, nextY)
 }
 }

 const handleMouseUp = () => {
 window.removeEventListener("mousemove", handleMouseMove)
 window.removeEventListener("mouseup", handleMouseUp)
 const movedDuringDrag = isDragging.current
 if (!movedDuringDrag) {
 onSelect(resource.id)
 }
 isDragging.current = false
 setIsDraggingState(false)
 if (movedDuringDrag) {
 onDragEnd?.(resource.id, lastX, lastY)
 }
 }

 window.addEventListener("mousemove", handleMouseMove)
 window.addEventListener("mouseup", handleMouseUp)
 }, [position.x, position.y, onDrag, onSelect, resource.id, bounds, onDragEnd])

 const handleContextMenu = useCallback((e: React.MouseEvent) => {
 e.preventDefault()
 e.stopPropagation()
 setContextMenu({ x: e.clientX, y: e.clientY })
 }, [])

 const menuItems = [
 { label: "Inspect", icon: Info, action: () => onInspect?.(resource.id) },
 { label: "Rename", icon: Pencil, action: () => onRename?.(resource.id) },
 { label: "Duplicate", icon: Copy, action: () => onDuplicate?.(resource.id) },
 { type: "separator" as const },
 { label: "Delete", icon: Trash2, action: () => onDelete?.(resource.id), variant: "destructive" as const },
 ]

 return (
 <motion.div
 ref={nodeRef}
 data-sound
 className={cn(
 "group/node absolute flex w-[200px] flex-col rounded-xl border border-border bg-card bg-clip-padding backdrop-blur-md p-3.5 shadow-sm select-none hover:border-primary hover:shadow-lg hover:bg-card/20",
 isDraggingState ? "cursor-grabbing" : "cursor-pointer",
 isSelected && "border-primary shadow-lg bg-card",
 dimmed && "opacity-60",
 )}
 style={isDraggingState ? { left: position.x, top: position.y } : undefined}
 onMouseDown={handleMouseDown}
 onMouseEnter={() => onHover?.(resource.id)}
 onMouseLeave={() => onHoverEnd?.()}
 onContextMenu={handleContextMenu}
 initial={false}
 animate={
 isDraggingState
 ? {
 opacity: mounted ? 1 : 0,
 filter: mounted ? "blur(0px)" : "blur(8px)",
 scale: mounted ? 1 : 0.97,
 }
 : {
 left: position.x,
 top: position.y,
 opacity: mounted ? 1 : 0,
 filter: mounted ? "blur(0px)" : "blur(8px)",
 scale: mounted ? 1 : 0.97,
 }
 }
 transition={{
 default: {
 duration: 0.5,
 ease: [0.16, 1, 0.3, 1],
 delay: mounted ? index * 0.08 : 0,
 },
 left: prefersReducedMotion
 ? { duration: 0 }
 : { type: "spring", stiffness: 220, damping: 18, mass: 0.7 },
 top: prefersReducedMotion
 ? { duration: 0 }
 : { type: "spring", stiffness: 220, damping: 18, mass: 0.7 },
 }}
 >
 <div className="flex items-start justify-between">
 <Icon className={cn(
 "size-[18px] shrink-0 transition-colors",
 isSelected ? "text-primary" : "text-foreground",
 )} />
 {resource.isDraft ? (
 <SquarePen
 aria-label="Draft — not yet deployed"
 className="size-3 shrink-0 text-muted-foreground"
 />
 ) : (
 <span className="relative mt-0.5 flex size-1.5 items-center justify-center">
 <span className="absolute size-1.5 animate-ping rounded-full bg-emerald-500/60" style={{ animationDuration: "2s" }} />
 <span className="absolute size-1.5 rounded-full bg-emerald-500" />
 </span>
 )}
 </div>
 <div className="mt-5 flex flex-col gap-0.5 whitespace-nowrap">
 <span className={cn("text-sm transition-colors", isSelected && "text-primary")}>{resource.name}</span>
 <span className="text-xs text-muted-foreground">{resource.type}</span>
 </div>

 {attachments && attachments.length > 0 && (() => {
 const MAX_PILLS = 4
 const visible = attachments.slice(0, MAX_PILLS)
 const overflow = attachments.length - visible.length
 const hasSelectedHidden = overflow > 0 && attachments.slice(MAX_PILLS).some((b) => b.isSelected)
 return (
 <div className="mt-5 flex flex-wrap gap-2">
 {visible.map((badge) => {
 const BadgeIcon = iconMap[badge.icon] ?? Shield
 return (
 <button
 key={badge.id}
 type="button"
 onClick={(e) => {
 e.stopPropagation()
 onSelectAttachment?.(badge.id)
 }}
 onMouseDown={(e) => e.stopPropagation()}
 className={cn(
 "flex items-center gap-1 rounded-md border p-1 text-xs leading-none transition-colors cursor-pointer",
 badge.isSelected
 ? "border-primary bg-card/20 text-primary"
 : "border-border bg-card text-muted-foreground hover:border-primary hover:bg-card/20 hover:text-foreground",
 )}
 title={badge.name}
 >
 <BadgeIcon className="size-3" />
 <span>{badge.name}</span>
 </button>
 )
 })}
 {overflow > 0 && (
 <button
 type="button"
 onClick={(e) => {
 e.stopPropagation()
 onInspect?.(resource.id)
 }}
 onMouseDown={(e) => e.stopPropagation()}
 className={cn(
 "flex items-center rounded-md border p-1 text-xs transition-colors cursor-pointer",
 hasSelectedHidden
 ? "border-primary bg-card/20 text-primary"
 : "border-border bg-card text-muted-foreground hover:border-primary hover:bg-card/20 hover:text-foreground",
 )}
 title={`${overflow} more attached`}
 >
 +{overflow}
 </button>
 )}
 </div>
 )
 })()}

 {contextMenu && createPortal(
 <div
 ref={menuRef}
 className="fixed z-999 min-w-36 overflow-hidden rounded-lg bg-popover p-2 text-popover-foreground shadow-md ring-1 ring-border animate-in fade-in-0 zoom-in-95 duration-100"
 style={{ left: contextMenu.x, top: contextMenu.y }}
 >
 {menuItems.map((item, i) =>
 "type" in item && item.type === "separator" ? (
 <div key={i} className="-mx-2 my-2 h-px bg-border" />
 ) : (
 <button
 key={item.label}
 className={cn(
 "flex w-full cursor-default items-center gap-1.5 rounded-md p-1 text-sm text-muted-foreground outline-hidden select-none hover:bg-foreground/4 hover:text-foreground",
 item.variant === "destructive" && "text-destructive hover:bg-foreground/4 hover:text-destructive",
 )}
 onClick={(e) => {
 e.stopPropagation()
 setContextMenu(null)
 item.action?.()
 }}
 >
 {item.icon && <item.icon className="size-4" />}
 {item.label}
 </button>
 ),
 )}
 </div>,
 document.body,
 )}
 </motion.div>
 )
}
