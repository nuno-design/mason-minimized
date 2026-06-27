"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

export type SidebarNavItem<K extends string = string> = {
 key: K
 label: string
 icon: React.ComponentType<{ className?: string }>
}

export function SidebarNav<K extends string>({
 items,
 activeKey,
 onSelect,
 layoutId = "sidebar-active-indicator",
 className,
}: {
 items: SidebarNavItem<K>[]
 activeKey: K
 onSelect: (key: K) => void
 layoutId?: string
 className?: string
}) {
 return (
 <nav
 data-slot="sidebar"
 className={cn("flex w-52 shrink-0 flex-col gap-0.5 border-r border-separator p-3", className)}
 >
 {items.map((item) => {
 const isActive = activeKey === item.key
 return (
 <button
 key={item.key}
 type="button"
 onClick={() => onSelect(item.key)}
 className={`relative flex items-center gap-2 rounded-md p-1 text-sm transition-colors ${
 isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
 }`}
 >
 {isActive && (
 <motion.div
 layoutId={layoutId}
 className="absolute -left-1 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary"
 transition={{ type: "spring", stiffness: 500, damping: 35 }}
 />
 )}
 <span className="relative flex items-center gap-2">
 <item.icon className="size-4" />
 {item.label}
 </span>
 </button>
 )
 })}
 </nav>
 )
}
