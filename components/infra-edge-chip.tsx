"use client"

import { type Resource } from "@/lib/data/apps"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { ArrowUpRight, Globe, Network } from "lucide-react"

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
 ArrowUpRight,
 Globe,
 Network,
}

type InfraEdgeChipProps = {
 resource: Resource
 position: { x: number; y: number }
 isSelected: boolean
 dimmed?: boolean
 onSelect: (id: string) => void
}

export function InfraEdgeChip({
 resource,
 position,
 isSelected,
 dimmed = false,
 onSelect,
}: InfraEdgeChipProps) {
 const Icon = iconMap[resource.icon] ?? Globe

 return (
 <motion.button
 type="button"
 className={cn(
 "group/edge-chip absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card bg-clip-padding shadow-sm p-2 text-xs leading-none tracking-wide backdrop-blur-md transition-[colors,box-shadow] select-none cursor-pointer hover:bg-card/20 hover:border-primary hover:shadow-lg",
 isSelected && "border-primary bg-card",
 dimmed && "opacity-50",
 )}
 style={{ left: position.x, top: position.y }}
 onMouseDown={(e) => {
 e.stopPropagation()
 }}
 onClick={(e) => {
 e.stopPropagation()
 onSelect(resource.id)
 }}
 initial={{ opacity: 0, scale: 0.9 }}
 animate={{ opacity: 1, scale: 1 }}
 transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
 >
 <Icon className={cn(
 "size-3.5 transition-colors",
 isSelected ? "text-primary" : "text-foreground",
 )} />
 <span className={cn("transition-colors", isSelected ? "text-primary" : "text-foreground")}>{resource.name}</span>
 </motion.button>
 )
}
