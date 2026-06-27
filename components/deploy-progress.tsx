"use client"

import { type Resource } from "@/lib/data/apps"
import { cn } from "@/lib/utils"
import { AnimatePresence, motion } from "framer-motion"
import {
 Activity,
 ArrowUpRight,
 Check,
 Container,
 Database,
 Globe,
 HardDrive,
 Inbox,
 Loader2,
 MemoryStick,
 Network,
 Shield,
 Zap,
} from "lucide-react"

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

export type DeployStatus = "pending" | "provisioning" | "complete"

type DeployProgressProps = {
 resources: Resource[]
 statuses: Record<string, DeployStatus>
 completedCount: number
}

export function DeployProgress({
 resources,
 statuses,
 completedCount,
}: DeployProgressProps) {
 const total = resources.length
 const percent = Math.round((completedCount / total) * 100)

 return (
 <div className="flex w-full flex-col gap-4">
 {/* Progress header */}
 <div className="flex items-center justify-between">
 <span className="text-sm">
 {completedCount < total
 ? `Deploying ${completedCount + 1} of ${total} resources...`
 : "Deployment complete"}
 </span>
 <span className="text-sm tabular-nums">
 {percent}%
 </span>
 </div>

 {/* Progress bar */}
 <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
 <motion.div
 className="h-full rounded-full bg-primary"
 initial={{ width: 0 }}
 animate={{ width: `${percent}%` }}
 transition={{ duration: 0.4, ease: "easeOut" }}
 />
 </div>

 {/* Resource list */}
 <div className="flex flex-col gap-1">
 {resources.map((resource, i) => {
 const status = statuses[resource.id] ?? "pending"
 const Icon = iconMap[resource.icon] ?? Database

 return (
 <motion.div
 key={resource.id}
 className="flex items-center gap-3 rounded-md py-2"
 initial={{ opacity: 0, x: -8 }}
 animate={{ opacity: 1, x: 0 }}
 transition={{
 duration: 0.2,
 ease: "easeOut",
 delay: Math.min(i * 0.015, 0.25),
 }}
 >
 <div
 className={cn(
 "flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-clip-padding",
 status === "complete" ? "bg-foreground/10" : "bg-card",
 )}
 >
 <Icon
 className={cn(
 "size-3.5",
 status === "complete"
 ? "text-foreground"
 : "text-muted-foreground",
 )}
 />
 </div>
 <div className="flex min-w-0 flex-1 flex-col">
 <span
 className={cn(
 "text-sm",
 status === "complete"
 ? ""
 : "text-muted-foreground",
 )}
 >
 {resource.name}
 </span>
 <span className="text-sm text-muted-foreground">
 {resource.type}
 </span>
 </div>
 <div className="relative flex size-5 shrink-0 items-center justify-center">
 <AnimatePresence mode="wait">
 {status === "pending" && (
 <motion.span
 key="pending"
 className="absolute text-sm text-muted-foreground"
 initial={{ opacity: 0, scale: 0.8 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.8 }}
 transition={{ duration: 0.15 }}
 >
 Pending
 </motion.span>
 )}
 {status === "provisioning" && (
 <motion.div
 key="provisioning"
 initial={{ opacity: 0, scale: 0.5 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.5 }}
 transition={{ duration: 0.15 }}
 >
 <Loader2 className="size-3.5 animate-spin text-primary" />
 </motion.div>
 )}
 {status === "complete" && (
 <motion.div
 key="complete"
 initial={{ opacity: 0, scale: 0 }}
 animate={{ opacity: 1, scale: 1 }}
 transition={{ type: "spring", stiffness: 500, damping: 25 }}
 >
 <Check className="size-3.5 text-foreground" />
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 </motion.div>
 )
 })}
 </div>
 </div>
 )
}
