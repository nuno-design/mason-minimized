"use client"

import { type Resource } from "@/lib/data/apps"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { Network } from "lucide-react"

type InfraContainerProps = {
 resource: Resource
 index: number
 position: { x: number; y: number }
 isSelected: boolean
 dimmed?: boolean
 onSelect: (id: string) => void
}

// ──────────────────────────────────────────────────────────
// Container styling — edit these to tweak VPC vs Subnet looks
// ──────────────────────────────────────────────────────────

// Shared by both VPC and Subnet — mirrors the resource-node card styling
const containerBase =
 "group/container absolute select-none rounded-xl border transition-colors cursor-pointer"

// Resource-node parity styles (see components/infra-node.tsx)
// Border tokens are standardized across the canvas:
// default → border-border/80
// hover → border-muted-foreground/30
// selected → border-muted-foreground/30
const nodeParityStyles = {
 base: "border-border bg-transparent",
 hover: "hover:border-primary",
 selected: "border-primary",
}

// VPC (outer bounding region) — same as resource node
const vpcStyles = nodeParityStyles

// Subnet (nested inside VPC) — same as resource node
const subnetStyles = nodeParityStyles

export function InfraContainer({
 resource,
 index,
 position,
 isSelected,
 dimmed = false,
 onSelect,
}: InfraContainerProps) {
 const size = resource.size ?? { width: 600, height: 360 }
 const isVpc = resource.containerKind === "vpc"
 const styles = isVpc ? vpcStyles : subnetStyles

 return (
 <motion.div
 data-sound
 className={cn(
 containerBase,
 styles.base,
 styles.hover,
 isSelected && styles.selected,
 dimmed && "opacity-40",
 )}
 style={{
 left: position.x,
 top: position.y,
 width: size.width,
 height: size.height,
 }}
 onMouseDown={(e) => {
 if (e.button !== 0) return
 e.stopPropagation()
 onSelect(resource.id)
 }}
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 transition={{
 duration: 0.5,
 ease: [0.16, 1, 0.3, 1],
 delay: index * 0.05,
 }}
 >
 <div
 aria-hidden
 className={cn(
 "pointer-events-none absolute inset-0 rounded-[inherit] bg-hatch-foreground opacity-0 transition-opacity duration-150 group-hover/container:opacity-100",
 isSelected && "opacity-100",
 )}
 />
 {/* Group label — pinned to top-left, Figma-style (sits just inside the corner) */}
 <div
 className={cn(
 "group/container-label absolute -top-11 left-0 flex items-center gap-1.5 rounded-md border border-border bg-card bg-clip-padding shadow-sm hover:border-primary hover:bg-card/20 hover:shadow-lg p-2 backdrop-blur-md transition-[colors,box-shadow] cursor-pointer",
 isSelected && "border-primary bg-card",
 )}
 >
 <Network className={cn(
 "size-3 transition-colors",
 isSelected ? "text-primary" : "text-foreground",
 )} />
 <span className={cn(
 "text-xs tracking-wide transition-colors",
 isSelected ? "text-primary" : "text-foreground",
 )}>
 {resource.name}
 </span>
 <span className="text-xs tabular-nums text-muted-foreground">
 {resource.spec}
 </span>
 </div>
 </motion.div>
 )
}
