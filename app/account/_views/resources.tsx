"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { AnimatePresence, motion } from "framer-motion"
import { ButtonGroup } from "@/components/ui/button-group"
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuItem,
 DropdownMenuPortal,
 DropdownMenuSub,
 DropdownMenuSubContent,
 DropdownMenuSubTrigger,
 DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import {
 Tooltip,
 TooltipContent,
 TooltipProvider,
 TooltipTrigger,
} from "@/components/ui/tooltip"
import { InfraCanvas } from "@/components/infra-canvas"
import { InlineTabs } from "@/components/ui/inline-tabs"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { type DemoApp, type Resource } from "@/lib/data/apps"
import { resourceCatalog, type ResourceTemplate } from "@/lib/data/resource-catalog"
import { getResourceTypeConfig, type ConfigField } from "@/lib/data/resource-configs"
import { validateField } from "@/lib/utils/field-validation"
import {
 fieldCostDelta,
 fieldRisk,
 newResourceCost,
 currentMonthlyCost,
 type RiskFlag,
} from "@/lib/data/cost-estimates"
import type { Deployment } from "@/lib/data/mock-deployments"
import { appendExtraActivity, appendExtraLogs } from "@/lib/data/extra-activity"
import { getResourceMetrics } from "@/lib/data/mock-monitoring"
import { MetricChart } from "@/components/metric-chart"
import {
 Activity,
 AlertTriangle,
 ArrowDownRight,
 ArrowUpRight,
 CheckCircle2,
 ArrowLeft,
 Boxes,
 ChevronDown,
 ChevronRight,
 CircleDollarSign,
 CircleDot,
 Clock,
 Container,
 Database,
 Fingerprint,
 Gauge,
 Globe,
 GitFork,
 HardDrive,
 Inbox,
 LayoutGrid,
 Link,
 List,
 Loader2,
 Lock,
 MemoryStick,
 Minus,
 MousePointerClick,
 Network,
 Pencil,
 Plus,
 Redo2,
 Rocket,
 Server,
 SquareMinus,
 SquarePen,
 SquarePlus,
 Settings,
 Shield,
 Tag,
 Undo2,
 X,
 Zap,
} from "lucide-react"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"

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

type InspectorTabKey = "status" | "metrics" | "connection" | "backups" | "config"
type InspectorMode = "detail" | "config"

type InspectorRow = {
 label: string
 value: string
 icon?: React.ComponentType<{ className?: string }>
}

const detailSections: { key: Exclude<InspectorTabKey, "config">; label: string }[] = [
 { key: "status", label: "Status" },
 { key: "connection", label: "Connection" },
 { key: "backups", label: "Backups" },
 { key: "metrics", label: "Monitoring" },
]

/**
 * Lay out a resource list so subnet & VPC containers size to fit their
 * children, and child nodes are centered/distributed inside their parent.
 *
 * - Subnets resize to fit a single horizontal row of their child nodes.
 * - VPCs resize to fit their subnets laid out horizontally.
 * - Child nodes are repositioned in a centered row inside their subnet.
 *
 * Edge chips and attached badges keep their layout role; their absolute
 * positions are derived from the (now updated) parent positions/sizes by
 * `InfraCanvas` at render time.
 */
function layoutResources(input: Resource[]): Resource[] {
 const NODE_W = 200
 const NODE_H = 120
 const NODE_GAP = 32
 const SUBNET_HEADER = 36
 const SUBNET_INSET_X = 24
 const SUBNET_INSET_Y = 20
 const SUBNET_GAP = 32
 const VPC_HEADER = 40
 // Match horizontal subnet-to-VPC gap with the vertical gap from a top edge
 // chip (Internet Gateway) to the subnet header (VPC_HEADER + VPC_INSET_Y).
 const VPC_INSET_Y = 48
 const VPC_INSET_X = VPC_HEADER + VPC_INSET_Y

 const out = input.map((r) => ({
 ...r,
 position: { ...r.position },
 size: r.size ? { ...r.size } : undefined,
 }))

 const isPlainNode = (r: Resource) =>
 r.layout !== "container" && r.layout !== "edge" && r.layout !== "attached"

 // Pass 1: size each subnet to fit its plain-node children. Height accounts
 // for the header on top *and* a matching reserve on the bottom so nodes
 // can sit at the geometric center of the subnet rect.
 const subnets = out.filter(
 (r) => r.layout === "container" && r.containerKind === "subnet",
 )
 for (const subnet of subnets) {
 const children = out.filter((r) => r.parentId === subnet.id && isPlainNode(r))
 if (children.length === 0) continue
 const requiredW =
 children.length * NODE_W +
 (children.length + 1) * NODE_GAP +
 2 * SUBNET_INSET_X
 const requiredH = 2 * (SUBNET_HEADER + SUBNET_INSET_Y) + NODE_H
 subnet.size = {
 width: Math.max(subnet.size?.width ?? 0, requiredW),
 height: Math.max(subnet.size?.height ?? 0, requiredH),
 }
 }

 // Pass 2: size each VPC to fit its child subnets and lay them out horizontally.
 // While resizing, capture how much the VPC grew so we can shift any
 // unparented neighbor resources to stay outside the new bounds.
 const vpcs = out.filter(
 (r) => r.layout === "container" && r.containerKind === "vpc",
 )
 const vpcShifts: {
 vpcId: string
 originalRight: number
 originalBottom: number
 deltaX: number
 deltaY: number
 }[] = []
 for (const vpc of vpcs) {
 const childSubnets = subnets.filter((s) => s.parentId === vpc.id)
 if (childSubnets.length === 0) continue
 const subnetsTotalW = childSubnets.reduce(
 (sum, s) => sum + (s.size?.width ?? 0),
 0,
 )
 const interSubnetGap = SUBNET_GAP * (childSubnets.length - 1)
 const requiredW = subnetsTotalW + interSubnetGap + 2 * VPC_INSET_X
 const maxSubnetH = Math.max(
 ...childSubnets.map((s) => s.size?.height ?? 0),
 )
 // Mirror the header on the bottom so subnets sit at the geometric
 // vertical center of the VPC rect.
 const requiredH = 2 * (VPC_HEADER + VPC_INSET_Y) + maxSubnetH
 const originalW = vpc.size?.width ?? 0
 const originalH = vpc.size?.height ?? 0
 const newW = Math.max(originalW, requiredW)
 const newH = Math.max(originalH, requiredH)
 vpcShifts.push({
 vpcId: vpc.id,
 originalRight: vpc.position.x + originalW,
 originalBottom: vpc.position.y + originalH,
 deltaX: newW - originalW,
 deltaY: newH - originalH,
 })
 vpc.size = { width: newW, height: newH }

 // Position subnets horizontally inside the VPC, vertically centered.
 const innerW = vpc.size.width - 2 * VPC_INSET_X
 const rowW = subnetsTotalW + interSubnetGap
 const startX = vpc.position.x + VPC_INSET_X + Math.max(0, (innerW - rowW) / 2)
 const subnetY = vpc.position.y + (vpc.size.height - maxSubnetH) / 2
 let cursorX = startX
 for (const s of childSubnets) {
 s.position = { x: cursorX, y: subnetY }
 cursorX += (s.size?.width ?? 0) + SUBNET_GAP
 }
 }

 // Shift any non-container resource that lived to the right or below an
 // expanded VPC by the VPC's growth delta, so it stays outside.
 for (const shift of vpcShifts) {
 if (shift.deltaX === 0 && shift.deltaY === 0) continue
 for (const r of out) {
 if (r.layout === "container" || r.layout === "attached") continue
 if (r.parentId) continue // children already positioned by their parent
 if (r.id === shift.vpcId) continue
 if (r.position.x >= shift.originalRight - 1) {
 r.position.x += shift.deltaX
 }
 if (r.position.y >= shift.originalBottom - 1) {
 r.position.y += shift.deltaY
 }
 }
 }

 // Pass 3: position plain-node children inside each (now sized) subnet,
 // vertically centered in the full subnet rect.
 for (const subnet of subnets) {
 const children = out.filter((r) => r.parentId === subnet.id && isPlainNode(r))
 if (children.length === 0 || !subnet.size) continue
 const px = subnet.position.x
 const py = subnet.position.y
 const pw = subnet.size.width
 const ph = subnet.size.height
 const cy = py + (ph - NODE_H) / 2

 if (children.length === 1) {
 children[0].position = {
 x: px + pw / 2 - NODE_W / 2,
 y: cy,
 }
 } else {
 const innerW = pw - 2 * SUBNET_INSET_X
 const totalRow =
 children.length * NODE_W + (children.length - 1) * NODE_GAP
 const startX = px + SUBNET_INSET_X + Math.max(0, (innerW - totalRow) / 2)
 for (let i = 0; i < children.length; i++) {
 children[i].position = {
 x: startX + i * (NODE_W + NODE_GAP),
 y: cy,
 }
 }
 }
 }

 return out
}

function getResourceFamily(resource: Resource): string {
 const type = resource.type.toLowerCase()
 if (type.includes("postgresql") || type.includes("rds")) return "Database"
 if (type.includes("redis") || type.includes("elasticache")) return "Cache"
 if (type.includes("fargate") || type.includes("ecs")) return "Compute"
 if (type.includes("load balancer")) return "Load Balancer"
 if (type.includes("vpc") || type.includes("nat") || type.includes("security group")) {
 return "Network"
 }
 if (type.includes("cloudwatch")) return "Observability"
 if (type.includes("sqs")) return "Queue"
 if (type.includes("s3") || type.includes("cloudfront")) return "Storage"
 return "Infrastructure"
}

function getInspectorRows(
 resource: Resource,
 tab: InspectorTabKey,
 appId: string,
 inboundDependencies: string[],
 outboundDependencies: string[],
 isDavi: boolean = false,
): InspectorRow[] {
 const domain = isDavi ? "davi.io" : "sandbox.mason.dev"
 const namespace = isDavi ? `${appId}-prod` : `${appId}-sandbox`
 const internalSuffix = isDavi
 ? "us-east-1.compute.internal"
 : "us-east-1.mason.internal"
 const family = getResourceFamily(resource)
 const endpointHost = `${appId}-${resource.id}.abc.${internalSuffix}`

 const commonStatusRows: InspectorRow[] = [
 { label: "Type", icon: Server, value: resource.type },
 { label: "Resource ID", icon: Fingerprint, value: `${appId}-${resource.id}` },
 { label: "Monthly cost", icon: CircleDollarSign, value: `$${resource.monthlyCost}/mo` },
 ]

 if (family === "Database") {
 if (tab === "status") {
 return [
 ...commonStatusRows,
 {
 label: "DB status",
 icon: CircleDot,
 value: resource.isDraft ? "Pending deploy" : "Available",
 },
 { label: "Uptime", icon: Clock, value: resource.isDraft ? "—" : "2 min" },
 {
 label: "Connections",
 icon: Network,
 value: resource.isDraft ? "—" : "1 active / 87 max",
 },
 { label: "Last backup", icon: Shield, value: "Pending (first)" },
 { label: "Replication lag", icon: GitFork, value: "n/a (single-az)" },
 { label: "Maintenance", icon: Settings, value: "None pending" },
 ]
 }
 if (tab === "metrics") {
 return [
 { label: "CPU", icon: Gauge, value: "3%" },
 { label: "Freeable memory", icon: MemoryStick, value: "820 MiB / 1 GiB" },
 { label: "Storage used", icon: HardDrive, value: "142 MiB / 20 GiB" },
 { label: "Read IOPS", icon: ArrowDownRight, value: "12" },
 { label: "Write IOPS", icon: ArrowUpRight, value: "4" },
 { label: "Read latency", icon: Clock, value: "0.3 ms" },
 ]
 }
 if (tab === "connection") {
 return [
 { label: "Endpoint", icon: Globe, value: `${endpointHost}:5432` },
 { label: "Port", icon: Network, value: "5432" },
 { label: "Database", icon: Database, value: "postgres" },
 { label: "Username", icon: Fingerprint, value: "mason_admin" },
 { label: "Password", icon: Shield, value: "Stored in secrets manager" },
 { label: "SSL mode", icon: Shield, value: "require" },
 ]
 }
 if (tab === "backups") {
 return [
 { label: "Last snapshot", icon: Clock, value: "Pending" },
 { label: "Next scheduled", icon: Clock, value: "03:00 UTC tomorrow" },
 { label: "Retention", icon: Shield, value: "1 day" },
 { label: "Backup window", icon: Clock, value: "03:00-04:00 UTC" },
 { label: "Available snapshots", icon: Database, value: "0" },
 ]
 }
 return [
 { label: "Engine", icon: Server, value: "PostgreSQL 16.4" },
 { label: "Instance class", icon: Container, value: resource.spec.split(",")[0] ?? resource.spec },
 { label: "Storage", icon: HardDrive, value: resource.spec.split(",")[1]?.trim() ?? "20 GB" },
 { label: "Public access", icon: Globe, value: "No" },
 { label: "Deletion protection", icon: Shield, value: "Off" },
 { label: "Auto minor upgrade", icon: Settings, value: "Enabled" },
 ]
 }

 if (family === "Compute") {
 if (tab === "status") {
 return [
 ...commonStatusRows,
 {
 label: "Service status",
 icon: CircleDot,
 value: resource.isDraft ? "Pending deploy" : "Healthy",
 },
 { label: "Desired tasks", icon: LayoutGrid, value: "2" },
 {
 label: "Running tasks",
 icon: Activity,
 value: resource.isDraft ? "0" : "2",
 },
 {
 label: "Last deploy",
 icon: Rocket,
 value: resource.isDraft ? "Pending first deploy" : "Just now",
 },
 {
 label: "Image digest",
 icon: Tag,
 value: resource.isDraft ? "—" : "sha256:ac2f...1db9",
 },
 ]
 }
 if (tab === "metrics") {
 return [
 { label: "CPU usage", icon: Gauge, value: "27%" },
 { label: "Memory usage", icon: MemoryStick, value: "46%" },
 { label: "Request rate", icon: ArrowUpRight, value: "34 req/min" },
 { label: "P95 latency", icon: Clock, value: "58 ms" },
 { label: "Error rate", icon: AlertTriangle, value: "0.1%" },
 ]
 }
 if (tab === "connection") {
 return [
 { label: "Service endpoint", icon: Globe, value: `https://${appId}.${domain}` },
 { label: "Health check", icon: Activity, value: "/healthz" },
 { label: "Target port", icon: Network, value: "3000" },
 { label: "Task role", icon: Fingerprint, value: `${appId}-task-role` },
 { label: "Security group", icon: Shield, value: `${appId}-app-sg` },
 ]
 }
 if (tab === "backups") {
 return [
 { label: "State backups", icon: Database, value: "Managed by database layer" },
 { label: "Image backups", icon: Container, value: "Container registry lifecycle policy" },
 { label: "Log retention", icon: Clock, value: "14 days" },
 ]
 }
 return [
 { label: "Compute profile", icon: Server, value: resource.spec },
 { label: "Min tasks", icon: Minus, value: "2" },
 { label: "Max tasks", icon: Plus, value: "6" },
 { label: "Autoscaling", icon: Zap, value: "CPU and memory based" },
 { label: "Rolling deploy", icon: Rocket, value: "Enabled" },
 ]
 }

 if (tab === "status") {
 return [
 ...commonStatusRows,
 {
 label: "Resource status",
 icon: CircleDot,
 value: resource.isDraft ? "Pending deploy" : "Live",
 },
 { label: "Category", icon: Tag, value: family },
 ]
 }
 if (tab === "metrics") {
 return [
 { label: "Health score", icon: Activity, value: "99.9%" },
 { label: "Alerts", icon: AlertTriangle, value: "0 active" },
 { label: "Throughput", icon: Gauge, value: "Stable" },
 { label: "Saturation", icon: Zap, value: "Low" },
 ]
 }
 if (tab === "connection") {
 return [
 {
 label: "Depends on",
 icon: ArrowDownRight,
 value: inboundDependencies.length > 0 ? inboundDependencies.join(", ") : "None",
 },
 {
 label: "Links to",
 icon: ArrowUpRight,
 value: outboundDependencies.length > 0 ? outboundDependencies.join(", ") : "None",
 },
 { label: "Resource ID", icon: Fingerprint, value: resource.id },
 { label: "Namespace", icon: Boxes, value: namespace },
 ]
 }
 if (tab === "backups") {
 return [
 { label: "Backup policy", icon: Shield, value: "Inherited from platform default" },
 { label: "Retention", icon: Clock, value: "7 days" },
 { label: "Last verification", icon: CircleDot, value: "Pending (first deploy)" },
 ]
 }
 return [
 { label: "Type", icon: Server, value: resource.type },
 { label: "Spec", icon: Settings, value: resource.spec },
 {
 label: "Role",
 icon: Tag,
 value: resource.category === "primary" ? "Primary resource" : "Supporting resource",
 },
 { label: "Managed by", icon: Rocket, value: "Mason auto-configuration" },
 ]
}

function InspectorTable({ rows }: { rows: InspectorRow[] }) {
 return (
 <div className="divide-y divide-separator">
 {rows.map((row, idx) => {
 const Icon = row.icon
 return (
 <div
 key={`${row.label}-${idx}`}
 className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-3 py-2.5 text-sm"
 >
 <p className="flex items-center gap-1.5 text-muted-foreground">
 {Icon && <Icon className="size-4 shrink-0" />}
 {row.label}
 </p>
 <p className="flex items-center justify-end gap-1.5 break-words text-right">
 {(row.value === "Healthy" || row.value === "Available" || row.value === "Live") && (
 <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
 )}
 {row.value === "Pending deploy" && (
 <span className="size-1.5 shrink-0 rounded-full bg-amber-400" />
 )}
 <span className="min-w-0 break-words">{row.value}</span>
 </p>
 </div>
 )
 })}
 </div>
 )
}

function formatRelativeTime(ts: number) {
 const diff = Math.max(0, Date.now() - ts)
 const sec = Math.floor(diff / 1000)
 if (sec < 5) return "just now"
 if (sec < 60) return `${sec}s ago`
 const min = Math.floor(sec / 60)
 if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`
 const hr = Math.floor(min / 60)
 if (hr < 24) return `${hr} hour${hr === 1 ? "" : "s"} ago`
 const day = Math.floor(hr / 24)
 return `${day} day${day === 1 ? "" : "s"} ago`
}

function ConfigPanel({
 resource,
 staged,
 stagedAt,
 onStageChange,
 activeConfigTab,
}: {
 resource: Resource
 staged: Record<string, string | boolean>
 stagedAt: Record<string, number>
 onStageChange: (field: ConfigField, value: string | boolean) => void
 activeConfigTab: string
}) {
 const config = getResourceTypeConfig(resource.type)

 function effectiveValue(field: ConfigField): string | boolean {
 if (field.key in staged) return staged[field.key]
 if (resource.configValues && field.key in resource.configValues) {
 return resource.configValues[field.key]
 }
 return field.defaultValue
 }

 function persistedValue(field: ConfigField): string | boolean {
 if (resource.configValues && field.key in resource.configValues) {
 return resource.configValues[field.key]
 }
 return field.defaultValue
 }

 function handleChange(field: ConfigField, value: string | boolean) {
 if (field.immutable) return
 onStageChange(field, value)
 }

 return (
 <TooltipProvider delayDuration={150}>
 <div className="px-1">
 {(config.tabs.length > 1
 ? config.tabs.filter((t) => t.label === activeConfigTab)
 : config.tabs
 ).map((tab) => (
 <div key={tab.label} className="py-2 first:pt-0">
 <div className="space-y-5">
 {tab.fields.map((field) => {
 const value = effectiveValue(field)
 const isImmutable = Boolean(field.immutable)
 const isDirty = field.key in staged && staged[field.key] !== persistedValue(field)
 const labelNode = (
 <Label
 htmlFor={field.key}
 className={cn(
 "flex items-center gap-1.5 text-sm",
 isImmutable && "text-muted-foreground",
 )}
 >
 {field.label}
 {isImmutable && (
 <Tooltip>
 <TooltipTrigger asChild>
 <span className="inline-flex cursor-help items-center text-muted-foreground/70">
 <Lock className="size-3.5" />
 </span>
 </TooltipTrigger>
 <TooltipContent side="top" className="max-w-[240px] text-sm">
 {field.immutableReason ?? "This field cannot be changed after creation."}
 </TooltipContent>
 </Tooltip>
 )}
 {isDirty && (
 <Tooltip>
 <TooltipTrigger asChild>
 <span className="inline-flex cursor-help items-center text-muted-foreground">
 <SquarePen aria-label="Modified" className="size-3.5" />
 </span>
 </TooltipTrigger>
 <TooltipContent side="top" className="text-sm">
 <span className="">You</span>
 <span className="text-muted-foreground"> · {stagedAt[field.key] ? formatRelativeTime(stagedAt[field.key]) : "just now"}</span>
 </TooltipContent>
 </Tooltip>
 )}
 </Label>
 )
 return (
 <div key={field.key}>
 {field.control === "text" && (() => {
 const stringValue = typeof value === "string" ? value : ""
 const error = validateField(stringValue, {
 validator: field.validator,
 min: field.min,
 max: field.max,
 pattern: field.pattern,
 patternMessage: field.patternMessage,
 })
 const errorId = `${field.key}-error`
 return (
 <div className="space-y-1.5">
 {labelNode}
 <Input
 id={field.key}
 value={stringValue}
 onChange={(e) => handleChange(field, e.target.value)}
 disabled={isImmutable}
 inputMode={field.inputMode}
 aria-invalid={error ? true : undefined}
 aria-describedby={error ? errorId : undefined}
 />
 {error && (
 <p id={errorId} className="text-xs text-destructive">
 {error}
 </p>
 )}
 </div>
 )
 })()}
 {field.control === "select" && (
 <div className="space-y-1.5">
 {labelNode}
 <Select
 value={typeof value === "string" ? value : ""}
 onValueChange={(v) => handleChange(field, v)}
 disabled={isImmutable}
 >
 <SelectTrigger id={field.key} className="w-full">
 <SelectValue />
 </SelectTrigger>
 <SelectContent>
 {(field.options ?? []).map((opt) => (
 <SelectItem key={opt} value={opt}>{opt}</SelectItem>
 ))}
 </SelectContent>
 </Select>
 </div>
 )}
 {field.control === "toggle" && (
 <div className="flex items-center justify-between">
 {labelNode}
 <Switch
 id={field.key}
 checked={Boolean(value)}
 onCheckedChange={(checked) => handleChange(field, checked)}
 disabled={isImmutable}
 />
 </div>
 )}
 {field.control === "checkbox" && (
 <div className="flex items-center gap-3">
 <Checkbox
 id={field.key}
 checked={Boolean(value)}
 onCheckedChange={(checked) => handleChange(field, checked === true)}
 disabled={isImmutable}
 />
 {labelNode}
 </div>
 )}
 </div>
 )
 })}
 </div>
 </div>
 ))}
 </div>
 </TooltipProvider>
 )
}

type ResourceFocus = { id: string; tab?: string; nonce: number } | null

type StagedChanges = Record<string, Record<string, string | boolean>>
type StagedAt = Record<string, Record<string, number>>

export function ResourcesTab({
 app,
 appId,
 isActive,
 focus,
 onFocusConsumed,
 stagedChanges,
 setStagedChanges,
 stagedAt,
 setStagedAt,
 stagedAdditions,
 setStagedAdditions,
 reviewOpen,
 setReviewOpen,
 awsAccount,
 onDeploymentApplied,
}: {
 app: DemoApp
 appId: string
 isActive: boolean
 focus?: ResourceFocus
 onFocusConsumed?: () => void
 stagedChanges: StagedChanges
 setStagedChanges: React.Dispatch<React.SetStateAction<StagedChanges>>
 stagedAt: StagedAt
 setStagedAt: React.Dispatch<React.SetStateAction<StagedAt>>
 stagedAdditions: string[]
 setStagedAdditions: React.Dispatch<React.SetStateAction<string[]>>
 reviewOpen: boolean
 setReviewOpen: React.Dispatch<React.SetStateAction<boolean>>
 awsAccount?: string
 onDeploymentApplied?: (deployment: Deployment) => void
}) {
 const initialLaidOutResources = useMemo(
 () => layoutResources(app.resources),
 [app.resources],
 )
 const [resources, setResources] = useState<Resource[]>(initialLaidOutResources)
 const [deployState, setDeployState] = useState<"idle" | "deploying" | "done">("idle")
 const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null)
 const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTabKey>("status")
 const [inspectorMode, setInspectorMode] = useState<InspectorMode>("detail")
 const [activeConfigTab, setActiveConfigTab] = useState<string>("")
 const [breakdownOpen, setBreakdownOpen] = useState(false)
 const detailScrollRef = useRef<HTMLDivElement | null>(null)
 const mobileDetailScrollRef = useRef<HTMLDivElement | null>(null)
 const sectionRefs = useRef<Record<string, HTMLElement | null>>({})

 function scrollToSection(key: Exclude<InspectorTabKey, "config">) {
 const target = sectionRefs.current[key]
 const container = detailScrollRef.current
 if (target && container) {
 const top = target.offsetTop
 container.scrollTo({ top: Math.max(0, top - 8), behavior: "smooth" })
 }
 }

 const isMobile = useIsMobile()
 const hasAppliedMobileDefaults = useRef(false)

 const [isInspectorOpen, setIsInspectorOpen] = useState(false)
 const [inspectorWidth, setInspectorWidth] = useState(456)
 const [isResizingInspector, setIsResizingInspector] = useState(false)
 const [costRailWidth, setCostRailWidth] = useState(384)
 const [isResizingCostRail, setIsResizingCostRail] = useState(false)
 const [reviewWidth, setReviewWidth] = useState(640)
 const [isResizingReview, setIsResizingReview] = useState(false)
 const [viewMode, setViewMode] = useState<"canvas" | "list">("canvas")
 const [zoom, setZoom] = useState(1)
 const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>(() => {
 const map: Record<string, { x: number; y: number }> = {}
 for (const r of initialLaidOutResources) {
 map[r.id] = r.position
 }
 return map
 })
 const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
 const canvasContainerRef = useRef<HTMLDivElement>(null)
 const hasCenteredRef = useRef(false)

 // On mobile: default to list view and keep inspector closed until tapped
 useEffect(() => {
 if (isMobile && !hasAppliedMobileDefaults.current) {
 setViewMode("list")
 setIsInspectorOpen(false)
 hasAppliedMobileDefaults.current = true
 }
 }, [isMobile])

 // Reset mobile sheet scroll position to top when resource changes
 useEffect(() => {
 if (isMobile && mobileDetailScrollRef.current) {
 mobileDetailScrollRef.current.scrollTop = 0
 }
 }, [selectedResourceId, isMobile])
 const [animationKey, setAnimationKey] = useState(0)

 // Undo/redo history
 type CanvasSnapshot = { resources: Resource[]; positions: Record<string, { x: number; y: number }> }
 const undoStack = useRef<CanvasSnapshot[]>([])
 const redoStack = useRef<CanvasSnapshot[]>([])

 function pushSnapshot() {
 undoStack.current.push({
 resources: [...resources],
 positions: { ...nodePositions },
 })
 redoStack.current = []
 }

 function undo() {
 const prev = undoStack.current.pop()
 if (!prev) return
 redoStack.current.push({
 resources: [...resources],
 positions: { ...nodePositions },
 })
 setResources(prev.resources)
 setNodePositions(prev.positions)
 }

 function redo() {
 const next = redoStack.current.pop()
 if (!next) return
 undoStack.current.push({
 resources: [...resources],
 positions: { ...nodePositions },
 })
 setResources(next.resources)
 setNodePositions(next.positions)
 }

 function persistedFieldValue(resource: Resource, field: ConfigField): string | boolean {
 if (resource.configValues && field.key in resource.configValues) {
 return resource.configValues[field.key]
 }
 return field.defaultValue
 }

 function stageFieldChange(resourceId: string, field: ConfigField, value: string | boolean) {
 if (field.immutable) return
 const now = Date.now()
 setStagedChanges((prev) => {
 const target = resources.find((r) => r.id === resourceId)
 const persisted = target ? persistedFieldValue(target, field) : field.defaultValue
 const prevForResource = { ...(prev[resourceId] ?? {}) }
 if (value === persisted) {
 delete prevForResource[field.key]
 } else {
 prevForResource[field.key] = value
 }
 const next = { ...prev }
 if (Object.keys(prevForResource).length === 0) {
 delete next[resourceId]
 } else {
 next[resourceId] = prevForResource
 }
 return next
 })
 setStagedAt((prev) => {
 const target = resources.find((r) => r.id === resourceId)
 const persisted = target ? persistedFieldValue(target, field) : field.defaultValue
 const prevForResource = { ...(prev[resourceId] ?? {}) }
 if (value === persisted) {
 delete prevForResource[field.key]
 } else {
 prevForResource[field.key] = now
 }
 const next = { ...prev }
 if (Object.keys(prevForResource).length === 0) {
 delete next[resourceId]
 } else {
 next[resourceId] = prevForResource
 }
 return next
 })
 }

 function discardStagedChanges() {
 if (stagedAdditions.length > 0) {
 setResources((prev) => prev.filter((r) => !stagedAdditions.includes(r.id)))
 setNodePositions((prev) => {
 const next = { ...prev }
 for (const id of stagedAdditions) delete next[id]
 return next
 })
 setStagedAdditions([])
 if (selectedResourceId && stagedAdditions.includes(selectedResourceId)) {
 setSelectedResourceId(null)
 setIsInspectorOpen(false)
 }
 }
 setStagedChanges({})
 setStagedAt({})
 setReviewOpen(false)
 }

 function discardStagedAddition(id: string) {
 setResources((prev) => prev.filter((r) => r.id !== id))
 setNodePositions((prev) => {
 const next = { ...prev }
 delete next[id]
 return next
 })
 setStagedAdditions((prev) => prev.filter((x) => x !== id))
 setStagedChanges((prev) => {
 if (!(id in prev)) return prev
 const next = { ...prev }
 delete next[id]
 return next
 })
 setStagedAt((prev) => {
 if (!(id in prev)) return prev
 const next = { ...prev }
 delete next[id]
 return next
 })
 if (selectedResourceId === id) {
 setSelectedResourceId(null)
 setIsInspectorOpen(false)
 }
 }

 function discardStagedResource(resourceId: string) {
 setStagedChanges((prev) => {
 if (!(resourceId in prev)) return prev
 const next = { ...prev }
 delete next[resourceId]
 return next
 })
 setStagedAt((prev) => {
 if (!(resourceId in prev)) return prev
 const next = { ...prev }
 delete next[resourceId]
 return next
 })
 }

 function discardStagedField(resourceId: string, fieldKey: string) {
 setStagedChanges((prev) => {
 const forR = { ...(prev[resourceId] ?? {}) }
 delete forR[fieldKey]
 const next = { ...prev }
 if (Object.keys(forR).length === 0) delete next[resourceId]
 else next[resourceId] = forR
 return next
 })
 setStagedAt((prev) => {
 const forR = { ...(prev[resourceId] ?? {}) }
 delete forR[fieldKey]
 const next = { ...prev }
 if (Object.keys(forR).length === 0) delete next[resourceId]
 else next[resourceId] = forR
 return next
 })
 }

 function applyStagedChanges() {
 // Capture plan summary before state is cleared.
 const additions = addedResources.slice()
 const modifications = stagedSummary.map(({ resource, fields }) => ({
 resource,
 fieldLabels: fields.map((f) => f.field.label),
 }))
 const totalChanges = additions.length + modifications.reduce((s, m) => s + m.fieldLabels.length, 0)

 setDeployState("deploying")
 setTimeout(() => {
 setResources((prev) =>
 prev.map((r) => {
 const updates = stagedChanges[r.id]
 const wasDraft = r.isDraft === true
 if (!updates && !wasDraft) return r
 const merged = updates ? { ...(r.configValues ?? {}), ...updates } : r.configValues
 // Rebuild spec from Overview tab fields if any string values present.
 const cfg = getResourceTypeConfig(r.type)
 const overviewTab = cfg.tabs.find((t) => t.label === "Overview")
 let nextSpec = r.spec
 if (updates && overviewTab) {
 const specParts: string[] = []
 for (const f of overviewTab.fields) {
 const v = (merged ?? {})[f.key] ?? f.defaultValue
 if (typeof v === "string" && v) specParts.push(v)
 }
 if (specParts.length > 0) nextSpec = specParts.join(", ")
 }
 const next: Resource = { ...r, spec: nextSpec }
 if (merged) next.configValues = merged
 if (wasDraft) delete next.isDraft
 return next
 }),
 )

 // Record this apply as a new deployment row + activity event + log entries.
 if (totalChanges > 0) {
 const changelog = [
 ...additions.map((r) => `Provisioned ${r.name} (${r.type})`),
 ...modifications.map(
 ({ resource, fieldLabels }) =>
 `Updated ${resource.name}: ${fieldLabels.join(", ")}`,
 ),
 ]
 const summaryParts: string[] = []
 if (additions.length > 0)
 summaryParts.push(`${additions.length} new resource${additions.length === 1 ? "" : "s"}`)
 if (modifications.length > 0) {
 const fieldCount = modifications.reduce((s, m) => s + m.fieldLabels.length, 0)
 summaryParts.push(
 `${fieldCount} edit${fieldCount === 1 ? "" : "s"} to ${modifications.length} resource${modifications.length === 1 ? "" : "s"}`,
 )
 }
 const summary = summaryParts.join(" · ") || `${totalChanges} changes`
 const id = `dep-${Date.now().toString(36)}`
 const shortHash = id.slice(-8).padStart(8, "0")
 const version = `v1.${Math.floor(Date.now() / 1000) % 1000}.0`

 if (onDeploymentApplied) {
 onDeploymentApplied({
 id,
 version,
 status: "succeeded",
 trigger: "manual",
 triggeredBy: "you",
 branch: "main",
 commitHash: shortHash,
 commitMessage: `Plan applied: ${summary}`,
 startedAt: "Just now",
 duration: "1s",
 resourcesAffected: additions.length + modifications.length,
 changelog,
 })
 }

 // Account-level activity feed
 appendExtraActivity({
 id: `act-${id}`,
 type: "deploy.succeeded",
 actor: "you",
 target: `${app.name} / sandbox`,
 detail: `${app.name}@${version} — ${summary}`,
 timestamp: "Just now",
 appId: app.id,
 })

 // Project-level log entries
 const now = new Date()
 const ts = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`
 const logs = [
 {
 id: `log-${id}-start`,
 timestamp: ts,
 level: "info" as const,
 source: "mason/deploy",
 resourceId: "",
 message: `Applying plan ${version} (${summary})`,
 },
 ...additions.map((r, i) => ({
 id: `log-${id}-add-${i}`,
 timestamp: ts,
 level: "info" as const,
 source: "mason/deploy",
 resourceId: r.id,
 message: `Provisioned ${r.name} (${r.type})`,
 })),
 ...modifications.map((m, i) => ({
 id: `log-${id}-mod-${i}`,
 timestamp: ts,
 level: "info" as const,
 source: "mason/deploy",
 resourceId: m.resource.id,
 message: `Updated ${m.resource.name}: ${m.fieldLabels.join(", ")}`,
 })),
 {
 id: `log-${id}-done`,
 timestamp: ts,
 level: "info" as const,
 source: "mason/deploy",
 resourceId: "",
 message: `Deploy ${version} succeeded`,
 },
 ]
 appendExtraLogs(app.id, logs)
 }

 setStagedChanges({})
 setStagedAt({})
 setStagedAdditions([])
 setDeployState("done")
 setTimeout(() => {
 setDeployState("idle")
 setReviewOpen(false)
 }, 800)
 }, 1200)
 }

 const stagedSummary = useMemo(() => {
 const items: Array<{
 resource: Resource
 fields: Array<{ field: ConfigField; from: string | boolean; to: string | boolean }>
 }> = []
 for (const [rid, edits] of Object.entries(stagedChanges)) {
 const resource = resources.find((r) => r.id === rid)
 if (!resource) continue
 const cfg = getResourceTypeConfig(resource.type)
 const allFields = cfg.tabs.flatMap((t) => t.fields)
 const fields: Array<{ field: ConfigField; from: string | boolean; to: string | boolean }> = []
 for (const [key, to] of Object.entries(edits)) {
 const field = allFields.find((f) => f.key === key)
 if (!field) continue
 fields.push({ field, from: persistedFieldValue(resource, field), to })
 }
 if (fields.length > 0) items.push({ resource, fields })
 }
 return items
 }, [stagedChanges, resources])

 const stagedFieldCount = useMemo(
 () => stagedSummary.reduce((acc, item) => acc + item.fields.length, 0),
 [stagedSummary],
 )

 // Plan-screen derived data
 const addedResources = useMemo(
 () => resources.filter((r) => stagedAdditions.includes(r.id)),
 [resources, stagedAdditions],
 )
 const baselineMonthlyCost = useMemo(
 () => currentMonthlyCost(resources.filter((r) => !stagedAdditions.includes(r.id))),
 [resources, stagedAdditions],
 )
 const addMonthlyCost = useMemo(
 () => addedResources.reduce((sum, r) => sum + newResourceCost(r), 0),
 [addedResources],
 )
 const modifyMonthlyDelta = useMemo(
 () =>
 stagedSummary.reduce(
 (sum, { resource, fields }) =>
 sum + fields.reduce((s, { field, from, to }) => s + fieldCostDelta(resource, field, from, to), 0),
 0,
 ),
 [stagedSummary],
 )
 const projectedMonthlyCost = baselineMonthlyCost + addMonthlyCost + modifyMonthlyDelta
 const totalMonthlyDelta = addMonthlyCost + modifyMonthlyDelta

 const riskFlags = useMemo(() => {
 const out: RiskFlag[] = []
 for (const { resource, fields } of stagedSummary) {
 for (const { field, from, to } of fields) {
 const flag = fieldRisk(resource, field, from, to)
 if (flag) out.push(flag)
 }
 }
 return out
 }, [stagedSummary])

 const planAddCount = stagedAdditions.length
 const planModifyCount = stagedSummary.length
 const totalAffectedResources = planAddCount + planModifyCount

 const [undoCount, setUndoCount] = useState(0)
 const [redoCount, setRedoCount] = useState(0)

 // Keep counts in sync for re-renders
 useEffect(() => {
 setUndoCount(undoStack.current.length)
 setRedoCount(redoStack.current.length)
 }, [resources, nodePositions])

 // Keyboard undo/redo
 useEffect(() => {
 function handleKeyDown(e: KeyboardEvent) {
 if (!(e.metaKey || e.ctrlKey)) return
 if (e.key === "z" && !e.shiftKey) {
 e.preventDefault()
 undo()
 } else if ((e.key === "z" && e.shiftKey) || e.key === "y") {
 e.preventDefault()
 redo()
 }
 }
 window.addEventListener("keydown", handleKeyDown)
 return () => window.removeEventListener("keydown", handleKeyDown)
 })

 // Add resource state
 const [addOpen, setAddOpen] = useState(false)

 const selectedResource = resources.find((r) => r.id === selectedResourceId)

 useEffect(() => {
 if (!selectedResource) return
 const cfg = getResourceTypeConfig(selectedResource.type)
 setActiveConfigTab(cfg.tabs[0]?.label ?? "")
 }, [selectedResource?.id, selectedResource?.type])

 // Measure the rendered config tab strip when entering config mode and grow
 // the panel if tabs would clip. Per-tab widths vary, so we measure rather
 // than assume a fixed per-tab width.
 useEffect(() => {
 if (inspectorMode !== "config" || !selectedResource) return
 const rafId = window.requestAnimationFrame(() => {
 const strip = document.querySelector<HTMLElement>("[data-config-tab-strip] > div")
 if (!strip) return
 // 32px = inspector body horizontal padding (px-4 on each side)
 const required = strip.scrollWidth + 32
 const max = Math.floor(window.innerWidth * 0.6)
 if (required > inspectorWidth) {
 setInspectorWidth(Math.min(required, max))
 }
 })
 return () => window.cancelAnimationFrame(rafId)
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [inspectorMode, selectedResource?.id, selectedResource?.type])

 const inboundDependencies = resources
 .filter((resource) => resource.connections.includes(selectedResourceId ?? ""))
 .map((resource) => resource.name)
 const outboundDependencies =
 selectedResource?.connections
 .map((connectionId) => resources.find((resource) => resource.id === connectionId))
 .filter((resource) => Boolean(resource))
 .map((resource) => resource!.name) ?? []

 // Infer logical connections based on AWS architecture patterns.
 // Only creates edges between *real nodes* — containers (VPC/Subnet),
 // edge chips (IGW/VPC Endpoint), and attached metadata (SG/IAM) are
 // wired through `parentId`/`attachedTo`, not edges.
 function inferConnections(templateId: string, existingResources: Resource[]): string[] {
 const has = (type: string) => existingResources.find((r) => r.type.toLowerCase().includes(type.toLowerCase()))

 const rules: Record<string, string[]> = {
 "ec2": ["ebs"],
 "ecs": ["load balancer", "rds", "elasticache", "secret"],
 "eks": ["load balancer", "rds"],
 "rds": [],
 "elasticache": [],
 "alb": ["ecs", "eks", "ec2"],
 "s3": ["cloudfront"],
 "ebs": ["ec2"],
 "secrets": ["ecs", "eks", "rds"],
 }

 const targetTypes = rules[templateId] ?? []
 const connections: string[] = []

 for (const targetType of targetTypes) {
 const match = has(targetType)
 if (match && match.layout !== "container" && match.layout !== "edge" && match.layout !== "attached") {
 connections.push(match.id)
 }
 }

 return connections
 }

 function handleSelectTemplate(template: ResourceTemplate) {
 setAddOpen(false)
 pushSnapshot()

 // Immediately add to canvas with defaults
 const id = `${template.id}-${Date.now().toString(36)}`

 // Place new resource at the centre of the current viewport
 let newX = 300
 let newY = 200
 const container = canvasContainerRef.current
 if (container) {
 const rect = container.getBoundingClientRect()
 newX = (rect.width / 2 - pan.x) / zoom
 newY = (rect.height / 2 - pan.y) / zoom
 }
 // Jitter slightly so stacked adds don't overlap
 newX += (Math.random() - 0.5) * 60
 newY += (Math.random() - 0.5) * 60

 const basicParts: string[] = []
 for (const field of template.configFields) {
 if (field.advanced) continue
 if (typeof field.defaultValue === "string" && field.defaultValue) basicParts.push(field.defaultValue)
 }

 const connections = inferConnections(template.id, resources)
 const vpc = resources.find((r) => r.containerKind === "vpc")
 const publicSubnet = resources.find(
 (r) => r.containerKind === "subnet" && r.name?.toLowerCase().includes("public"),
 )
 const privateSubnet = resources.find(
 (r) => r.containerKind === "subnet" && r.name?.toLowerCase().includes("private"),
 )

 const layoutOverrides: Partial<Resource> = (() => {
 switch (template.id) {
 case "vpc":
 return {
 layout: "container",
 containerKind: "vpc",
 size: { width: 880, height: 360 },
 }
 case "subnet":
 return {
 layout: "container",
 containerKind: "subnet",
 parentId: vpc?.id,
 size: { width: 380, height: 280 },
 }
 case "igw":
 return { layout: "edge", parentId: vpc?.id, edgeSide: "top" }
 case "vpc-endpoint":
 return { layout: "edge", parentId: vpc?.id, edgeSide: "right" }
 case "sg":
 return { layout: "attached", attachedTo: [] }
 case "iam-role":
 case "iam-policy":
 case "iam-user":
 case "instance-profile":
 case "key-pair":
 case "route-table":
 return { layout: "attached", attachedTo: [] }
 default:
 return {}
 }
 })()

 // Auto-place real nodes inside the appropriate subnet, growing
 // the subnet (and VPC if needed) to make room.
 let parentId: string | undefined
 if (!layoutOverrides.layout) {
 const PUBLIC_TYPES = ["alb", "nat"]
 const PRIVATE_TYPES = ["ec2", "ecs", "eks", "rds", "elasticache"]
 if (PUBLIC_TYPES.includes(template.id)) parentId = publicSubnet?.id
 else if (PRIVATE_TYPES.includes(template.id)) parentId = privateSubnet?.id
 }

 let subnetSizeUpdate: { id: string; size: { width: number; height: number } } | null = null
 let vpcSizeUpdate: { id: string; size: { width: number; height: number } } | null = null

 if (parentId) {
 const parent = resources.find((r) => r.id === parentId)
 if (parent && parent.size) {
 const parentPos = nodePositions[parentId] ?? parent.position
 const NODE_W = 200, NODE_H = 96
 const PAD_TOP = 80, PAD_LEFT = 40, PAD_BOTTOM = 60, GAP_Y = 40

 // Find the bottom-most sibling so we can stack below it
 const siblings = resources.filter((r) => r.parentId === parentId && !r.layout)
 let nextY = parentPos.y + PAD_TOP
 if (siblings.length > 0) {
 const maxBottom = Math.max(
 ...siblings.map((s) => (nodePositions[s.id] ?? s.position).y + NODE_H),
 )
 nextY = maxBottom + GAP_Y
 }

 newX = parentPos.x + PAD_LEFT
 newY = nextY

 // Grow the subnet vertically if the new node doesn't fit
 const requiredHeight = newY + NODE_H + PAD_BOTTOM - parentPos.y
 if (requiredHeight > parent.size.height) {
 subnetSizeUpdate = {
 id: parentId,
 size: { width: parent.size.width, height: requiredHeight },
 }

 // Grow the VPC if the larger subnet pushes past its bottom
 if (vpc && vpc.size) {
 const vpcPos = nodePositions[vpc.id] ?? vpc.position
 const VPC_BOTTOM_PAD = 60
 const newSubnetBottom = parentPos.y + requiredHeight
 const requiredVpcHeight = newSubnetBottom + VPC_BOTTOM_PAD - vpcPos.y
 if (requiredVpcHeight > vpc.size.height) {
 vpcSizeUpdate = {
 id: vpc.id,
 size: { width: vpc.size.width, height: requiredVpcHeight },
 }
 }
 }
 }
 }
 }

 const newResource: Resource = {
 id,
 name: template.name,
 type: template.type,
 category: template.category,
 icon: template.icon,
 monthlyCost: template.defaultCost,
 spec: basicParts.join(", ") || template.defaultSpec,
 position: { x: newX, y: newY },
 connections,
 isDraft: true,
 ...(parentId ? { parentId } : {}),
 ...layoutOverrides,
 }

 setResources((prev) => {
 let next: Resource[] = [...prev, newResource]
 if (subnetSizeUpdate) {
 next = next.map((r) => (r.id === subnetSizeUpdate!.id ? { ...r, size: subnetSizeUpdate!.size } : r))
 }
 if (vpcSizeUpdate) {
 next = next.map((r) => (r.id === vpcSizeUpdate!.id ? { ...r, size: vpcSizeUpdate!.size } : r))
 }
 return next
 })
 setNodePositions((prev) => ({ ...prev, [id]: { x: newX, y: newY } }))
 setStagedAdditions((prev) => (prev.includes(id) ? prev : [...prev, id]))
 setSelectedResourceId(id)
 setActiveInspectorTab("config")
 setInspectorMode("config")
 setIsInspectorOpen(true)
 setViewMode("canvas")
 }


 const handleSelectResource = useCallback((resourceId: string) => {
 setSelectedResourceId(resourceId)
 setActiveInspectorTab("status")
 setInspectorMode("detail")
 setIsInspectorOpen(true)
 }, [])

 const handleInspectResource = useCallback((id: string) => {
 setSelectedResourceId(id)
 setActiveInspectorTab("status")
 setInspectorMode("detail")
 setIsInspectorOpen(true)
 }, [])

 const handleRenameResource = useCallback((id: string) => {
 const resource = resources.find((r) => r.id === id)
 if (!resource) return
 const newName = window.prompt("Rename resource", resource.name)
 if (newName && newName !== resource.name) {
 pushSnapshot()
 setResources((prev) => prev.map((r) => (r.id === id ? { ...r, name: newName } : r)))
 }
 }, [resources])

 const handleDuplicateResource = useCallback((id: string) => {
 const resource = resources.find((r) => r.id === id)
 if (!resource) return
 pushSnapshot()
 const newId = `${resource.id}-copy-${Date.now().toString(36)}`
 const pos = nodePositions[id] ?? resource.position
 const newResource: Resource = {
 ...resource,
 id: newId,
 name: `${resource.name} (copy)`,
 position: { x: pos.x + 40, y: pos.y + 40 },
 }
 setResources((prev) => [...prev, newResource])
 setNodePositions((prev) => ({ ...prev, [newId]: newResource.position }))
 setSelectedResourceId(newId)
 setIsInspectorOpen(true)
 }, [resources, nodePositions])

 const handleDeleteResource = useCallback((id: string) => {
 pushSnapshot()
 setResources((prev) => prev.filter((r) => r.id !== id).map((r) => ({
 ...r,
 connections: r.connections.filter((c) => c !== id),
 })))
 setNodePositions((prev) => {
 const next = { ...prev }
 delete next[id]
 return next
 })
 if (selectedResourceId === id) {
 setSelectedResourceId(null)
 setIsInspectorOpen(false)
 }
 }, [selectedResourceId])

 // Center nodes once when the tab becomes visible
 useEffect(() => {
 if (hasCenteredRef.current || !isActive) return
 const container = canvasContainerRef.current
 if (!container) return

 const rect = container.getBoundingClientRect()
 if (rect.width === 0 || rect.height === 0) return

 hasCenteredRef.current = true
 const nodeW = 200, nodeH = 96

 let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
 for (const r of resources) {
 // Skip resources that aren't laid out at their own coordinates
 if (r.layout === "edge" || r.layout === "attached") continue
 const pos = nodePositions[r.id] ?? r.position
 const w = r.layout === "container" ? (r.size?.width ?? nodeW) : nodeW
 const h = r.layout === "container" ? (r.size?.height ?? nodeH) : nodeH
 minX = Math.min(minX, pos.x)
 minY = Math.min(minY, pos.y)
 maxX = Math.max(maxX, pos.x + w)
 maxY = Math.max(maxY, pos.y + h)
 }

 const clusterCenterX = (minX + maxX) / 2
 const clusterCenterY = (minY + maxY) / 2
 // Offset left to account for the inspector panel covering the right side
 const inspectorOffset = inspectorWidth / 2
 setPan({
 x: rect.width / 2 - clusterCenterX - inspectorOffset,
 y: rect.height / 2 - clusterCenterY,
 })
 }, [app, resources, nodePositions, isActive])

 // Re-trigger edge animations when tab becomes active
 useEffect(() => {
 if (isActive) {
 setAnimationKey((k) => k + 1)
 }
 }, [isActive])

 // Honor an external focus request (e.g. from the global Monitoring page)
 useEffect(() => {
 if (!isActive || !focus) return
 setSelectedResourceId(focus.id)
 if (focus.tab === "config") {
 setInspectorMode("config")
 } else if (focus.tab) {
 setInspectorMode("detail")
 setActiveInspectorTab(focus.tab as InspectorTabKey)
 // wait for layout, then scroll to the section
 setTimeout(() => scrollToSection(focus.tab as Exclude<InspectorTabKey, "config">), 50)
 } else {
 setInspectorMode("detail")
 }
 setIsInspectorOpen(true)
 setViewMode("canvas")
 onFocusConsumed?.()
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [isActive, focus?.nonce])

 useEffect(() => {
 if (!isResizingInspector) return

 const minWidth = 280

 function handleMouseMove(event: MouseEvent) {
 const maxWidth = Math.floor(window.innerWidth * 0.6)
 const nextWidth = window.innerWidth - event.clientX
 const clampedWidth = Math.min(Math.max(nextWidth, minWidth), maxWidth)
 setInspectorWidth(clampedWidth)
 }

 function handleMouseUp() {
 setIsResizingInspector(false)
 }

 document.body.style.cursor = "col-resize"
 document.body.style.userSelect = "none"
 window.addEventListener("mousemove", handleMouseMove)
 window.addEventListener("mouseup", handleMouseUp)

 return () => {
 document.body.style.cursor = ""
 document.body.style.userSelect = ""
 window.removeEventListener("mousemove", handleMouseMove)
 window.removeEventListener("mouseup", handleMouseUp)
 }
 }, [isResizingInspector])

 useEffect(() => {
 if (!isResizingCostRail) return

 const minWidth = 260

 function handleMouseMove(event: MouseEvent) {
 const maxWidth = Math.floor(window.innerWidth * 0.6)
 const nextWidth = window.innerWidth - event.clientX
 const clampedWidth = Math.min(Math.max(nextWidth, minWidth), maxWidth)
 setCostRailWidth(clampedWidth)
 }

 function handleMouseUp() {
 setIsResizingCostRail(false)
 }

 document.body.style.cursor = "col-resize"
 document.body.style.userSelect = "none"
 window.addEventListener("mousemove", handleMouseMove)
 window.addEventListener("mouseup", handleMouseUp)

 return () => {
 document.body.style.cursor = ""
 document.body.style.userSelect = ""
 window.removeEventListener("mousemove", handleMouseMove)
 window.removeEventListener("mouseup", handleMouseUp)
 }
 }, [isResizingCostRail])

 useEffect(() => {
 if (!isResizingReview) return

 const minWidth = 420

 function handleMouseMove(event: MouseEvent) {
 const maxWidth = Math.floor(window.innerWidth * 0.9)
 const nextWidth = window.innerWidth - event.clientX
 const clampedWidth = Math.min(Math.max(nextWidth, minWidth), maxWidth)
 setReviewWidth(clampedWidth)
 }

 function handleMouseUp() {
 setIsResizingReview(false)
 }

 document.body.style.cursor = "col-resize"
 document.body.style.userSelect = "none"
 window.addEventListener("mousemove", handleMouseMove)
 window.addEventListener("mouseup", handleMouseUp)

 return () => {
 document.body.style.cursor = ""
 document.body.style.userSelect = ""
 window.removeEventListener("mousemove", handleMouseMove)
 window.removeEventListener("mouseup", handleMouseUp)
 }
 }, [isResizingReview])

 return (
 <div className={isActive ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
 <div className="flex min-h-0 flex-1">
 <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
 {/* Floating controls */}
 <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3">
 <div className="pointer-events-auto">
 <DropdownMenu open={addOpen} onOpenChange={setAddOpen}>
 <DropdownMenuTrigger asChild>
 <Button variant="secondary" size="sm">
 <Plus />
 Add
 </Button>
 </DropdownMenuTrigger>
 <DropdownMenuContent align="start" className="w-48">
 {resourceCatalog.map((group) => {
 const GroupIcon = iconMap[group.icon] ?? Database
 return (
 <DropdownMenuSub key={group.label}>
 <DropdownMenuSubTrigger>
 <GroupIcon className="size-4 text-muted-foreground" />
 {group.label}
 </DropdownMenuSubTrigger>
 <DropdownMenuPortal>
 <DropdownMenuSubContent>
 {group.items.map((template) => {
 const Icon = iconMap[template.icon] ?? Database
 return (
 <DropdownMenuItem
 key={template.id}
 onClick={() => handleSelectTemplate(template)}
 >
 <Icon className="size-4 text-muted-foreground" />
 {template.name}
 </DropdownMenuItem>
 )
 })}
 </DropdownMenuSubContent>
 </DropdownMenuPortal>
 </DropdownMenuSub>
 )
 })}
 </DropdownMenuContent>
 </DropdownMenu>
 </div>
 <div className="pointer-events-auto">
 <SegmentedControl
 layoutId="resources-view-toggle"
 value={viewMode}
 onChange={(v) => setViewMode(v as "canvas" | "list")}
 options={[
 { value: "canvas", icon: LayoutGrid, ariaLabel: "Canvas view" },
 { value: "list", icon: List, ariaLabel: "List view" },
 ]}
 />
 </div>
 </div>

 {/* Canvas view — always mounted, hidden via CSS */}
 <div ref={canvasContainerRef} className={`relative min-w-0 flex-1 ${viewMode !== "canvas" ? "hidden" : ""}`}>
 <InfraCanvas
 resources={resources}
 selectedResourceId={selectedResourceId ?? undefined}
 onSelectResource={handleSelectResource}
 positions={nodePositions}
 onPositionsChange={setNodePositions}
 zoom={zoom}
 onZoomChange={setZoom}
 pan={pan}
 onPanChange={setPan}
 animationKey={animationKey}
 onInspectResource={handleInspectResource}
 onRenameResource={handleRenameResource}
 onDuplicateResource={handleDuplicateResource}
 onDeleteResource={handleDeleteResource}
 onDeselectResource={() => setSelectedResourceId(null)}
 />
 {/* Canvas controls */}
 <div className="absolute bottom-3 left-3 flex items-center gap-2">
 <ButtonGroup>
 <Button
 variant="secondary"
 size="icon-sm"
 onClick={() => setZoom((z) => Math.min(Math.max(z - 0.1, 0.25), 2))}
 aria-label="Zoom out"
 >
 <Minus />
 </Button>
 <Button
 variant="secondary"
 size="icon-sm"
 onClick={() => setZoom((z) => Math.min(Math.max(z + 0.1, 0.25), 2))}
 aria-label="Zoom in"
 >
 <Plus />
 </Button>
 </ButtonGroup>
 <ButtonGroup>
 <Button
 variant="secondary"
 size="icon-sm"
 onClick={undo}
 disabled={undoCount === 0}
 aria-label="Undo"
 >
 <Undo2 />
 </Button>
 <Button
 variant="secondary"
 size="icon-sm"
 onClick={redo}
 disabled={redoCount === 0}
 aria-label="Redo"
 >
 <Redo2 />
 </Button>
 </ButtonGroup>
 </div>
 </div>

 {/* List view — always mounted, hidden via CSS */}
 <div className={`min-w-0 flex-1 overflow-y-auto px-6 py-24 ${viewMode !== "list" ? "hidden" : ""}`}>
 <div className="mx-auto max-w-lg space-y-6">
 <section>
 <h2 className="mb-3 text-base text-foreground">
 Primary Resources
 </h2>
 <div>
 <div className="divide-y divide-separator border-t border-separator">
 {resources.filter((r) => r.category === "primary").map((resource) => {
 const Icon = iconMap[resource.icon] ?? Database
 return (
 <button
 key={resource.id}
 type="button"
 className="group flex w-full cursor-pointer items-center gap-3 px-2.5 py-3.5 text-left transition-colors hover:bg-muted"
 onClick={() => handleSelectResource(resource.id)}
 aria-label={`Inspect ${resource.name}`}
 >
 <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card bg-clip-padding">
 <Icon className="size-4 text-foreground transition-colors group-hover:text-primary" />
 </div>
 <div className="flex min-w-0 flex-1 flex-col gap-0.5">
 <span className="text-sm">{resource.name}</span>
 <span className="text-xs text-muted-foreground">{resource.type}</span>
 </div>
 <span className="text-sm text-muted-foreground">{resource.spec}</span>
 <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
 </button>
 )
 })}
 </div>
 </div>
 </section>

 <section>
 <h2 className="mb-3 text-base text-foreground">
 Supporting Infrastructure
 </h2>
 <div>
 <div className="divide-y divide-separator border-t border-separator">
 {resources.filter((r) => r.category === "secondary").map((resource) => {
 const Icon = iconMap[resource.icon] ?? Database
 return (
 <button
 key={resource.id}
 type="button"
 className="group flex w-full cursor-pointer items-center gap-3 px-2.5 py-3.5 text-left transition-colors hover:bg-muted"
 onClick={() => handleSelectResource(resource.id)}
 aria-label={`Inspect ${resource.name}`}
 >
 <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card bg-clip-padding">
 <Icon className="size-4 text-foreground transition-colors group-hover:text-primary" />
 </div>
 <div className="flex min-w-0 flex-1 flex-col gap-0.5">
 <span className="text-sm">{resource.name}</span>
 <span className="text-xs text-muted-foreground">{resource.type}</span>
 </div>
 <span className="text-sm text-muted-foreground">{resource.spec}</span>
 <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
 </button>
 )
 })}
 </div>
 </div>
 </section>
 </div>
 </div>

 </div>
 {/* Inspector — desktop: sliding aside panel */}
 {!isMobile && (
 <AnimatePresence>
 {isInspectorOpen && (
 <motion.aside
 initial={{ width: 0, opacity: 0 }}
 animate={{ width: inspectorWidth, opacity: 1 }}
 exit={{ width: 0, opacity: 0 }}
 transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
 className="relative flex shrink-0 flex-col overflow-hidden border-l border-separator"
 >
 <button
 aria-label="Resize panel"
 onMouseDown={(event) => {
 event.preventDefault()
 setIsResizingInspector(true)
 }}
 className="group absolute -left-1 top-0 h-full w-2 cursor-col-resize"
 >
 <span
 className={`absolute left-1/2 top-0 h-full w-px -translate-x-1/2 transition-colors ${
 isResizingInspector ? "bg-foreground/50" : "bg-transparent group-hover:bg-foreground/30"
 }`}
 />
 </button>
 {selectedResource ? (
 <div className="flex min-h-0 flex-1 flex-col text-sm">
 {(() => {
 const cfg = getResourceTypeConfig(selectedResource.type)
 const showConfigTabs = inspectorMode === "config" && cfg.tabs.length > 1
 return (
 <div className={cn("shrink-0", !showConfigTabs && "border-b border-separator")}>
 <div className={cn("flex items-center justify-between px-4 pt-3", showConfigTabs ? "pb-2" : "pb-3")}>
 {inspectorMode === "detail" ? (
 <div className="flex min-w-0 flex-1 items-center gap-2">
 {(() => {
 const Icon = iconMap[selectedResource.icon] ?? Database
 return <Icon className="size-4 shrink-0 text-foreground" />
 })()}
 <h2 className="truncate text-md">{selectedResource.name}</h2>
 {stagedChanges[selectedResource.id] && (
 <Badge variant="outline" className="text-muted-foreground">
 <SquarePen />
 Modified
 </Badge>
 )}
 </div>
 ) : (
 <div className="flex min-w-0 flex-1 items-center gap-2.5">
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={() => setInspectorMode("detail")}
 aria-label="Back to overview"
 className="-ml-1 shrink-0 text-muted-foreground"
 >
 <ArrowLeft className="size-4" />
 </Button>
 <div className="flex min-w-0 flex-col">
 <div className="flex min-h-6 items-center gap-2">
 <h2 className="truncate text-md leading-6">Config</h2>
 {stagedChanges[selectedResource.id] && (
 <Badge variant="outline" className="text-muted-foreground">
 <SquarePen />
 Modified
 </Badge>
 )}
 </div>
 <span className="truncate text-xs text-muted-foreground">{selectedResource.name}</span>
 </div>
 </div>
 )}
 <div className="ml-2 flex shrink-0 items-center gap-1">
 {inspectorMode === "detail" && (
 <Button
 variant="secondary"
 size="sm"
 onClick={() => setInspectorMode("config")}
 >
 <Settings className="size-3.5" />
 Config
 </Button>
 )}
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={() => { setIsInspectorOpen(false); setSelectedResourceId(null); setInspectorMode("detail") }}
 aria-label="Close panel"
 className="text-muted-foreground"
 >
 <X className="size-4" />
 </Button>
 </div>
 </div>
 {showConfigTabs && (
 <div data-config-tab-strip className="overflow-x-auto px-4">
 <InlineTabs
 layoutId="resource-config-tab-indicator"
 value={activeConfigTab}
 onValueChange={setActiveConfigTab}
 items={cfg.tabs.map((tab) => ({ value: tab.label, label: tab.label }))}
 />
 </div>
 )}
 </div>
 )
 })()}

 {inspectorMode === "detail" ? (
 <div ref={detailScrollRef} className="flex-1 overflow-y-auto">
 <div className="divide-y divide-separator">
 {detailSections.map((section) => (
 <section
 key={section.key}
 ref={(el) => { sectionRefs.current[section.key] = el }}
 className="p-4"
 >
 <h3 className="mb-3 text-[11px] uppercase tracking-wider text-muted-foreground">
 {section.label}
 </h3>
 {section.key === "metrics" ? (
 (() => {
 const allMetrics = getResourceMetrics(app)
 const charts = allMetrics[selectedResource.id]
 if (!charts || charts.length === 0) {
 return (
 <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
 This resource type doesn&apos;t expose monitoring data.
 </p>
 )
 }
 return (
 <div className="flex flex-col gap-2.5">
 {charts.map((m, i) => (
 <MetricChart
 key={m.label}
 metric={m}
 index={i}
 seedKey={selectedResource.id}
 />
 ))}
 </div>
 )
 })()
 ) : (
 <InspectorTable
 rows={getInspectorRows(
 selectedResource,
 section.key,
 appId,
 inboundDependencies,
 outboundDependencies,
 app.source === "davi",
 )}
 />
 )}
 </section>
 ))}
 </div>
 </div>
 ) : (
 <div className="flex-1 overflow-y-auto p-4">
 <ConfigPanel
 resource={selectedResource}
 staged={stagedChanges[selectedResource.id] ?? {}}
 stagedAt={stagedAt[selectedResource.id] ?? {}}
 onStageChange={(field, value) => stageFieldChange(selectedResource.id, field, value)}
 activeConfigTab={activeConfigTab}
 />
 </div>
 )}
 </div>
 ) : (
 <div className="flex h-full flex-col">
 <div className="flex justify-end p-3">
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={() => { setIsInspectorOpen(false); setSelectedResourceId(null) }}
 aria-label="Close panel"
 className="text-muted-foreground"
 >
 <X className="size-4" />
 </Button>
 </div>
 <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-6 pb-16">
 <MousePointerClick className="size-6 text-muted-foreground" strokeWidth={1.5} />
 <p className="text-center text-sm text-muted-foreground">No resource selected</p>
 <p className="text-center text-xs text-muted-foreground/70">Click a resource on the canvas to inspect its configuration and status.</p>
 </div>
 </div>
 )}
 </motion.aside>
 )}
 </AnimatePresence>
 )}

 {/* Inspector — mobile: bottom Sheet */}
 {isMobile && (
 <Sheet
 open={!!selectedResourceId}
 onOpenChange={(open) => {
 if (!open) {
 setSelectedResourceId(null)
 setInspectorMode("detail")
 setIsInspectorOpen(false)
 }
 }}
 >
 <SheetContent side="bottom" className="!h-[85svh] p-0" showCloseButton={false}>
 <SheetTitle className="sr-only">
 {selectedResource?.name ?? "Resource inspector"}
 </SheetTitle>
 {selectedResource && (
 <div className="flex h-full flex-col overflow-hidden text-sm">
 {(() => {
 const cfg = getResourceTypeConfig(selectedResource.type)
 const showConfigTabs = inspectorMode === "config" && cfg.tabs.length > 1
 return (
 <div className={cn("sticky top-0 z-10 shrink-0 bg-popover", !showConfigTabs && "border-b border-separator")}>
 <div className={cn("flex items-center justify-between px-4 pt-3", showConfigTabs ? "pb-2" : "pb-3")}>
 {inspectorMode === "detail" ? (
 <div className="flex min-w-0 flex-1 items-center gap-2">
 {(() => {
 const Icon = iconMap[selectedResource.icon] ?? Database
 return <Icon className="size-4 shrink-0 text-foreground" />
 })()}
 <h2 className="truncate text-md">{selectedResource.name}</h2>
 {stagedChanges[selectedResource.id] && (
 <Badge variant="outline" className="text-muted-foreground">
 <SquarePen />
 Modified
 </Badge>
 )}
 </div>
 ) : (
 <div className="flex min-w-0 flex-1 items-center gap-2.5">
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={() => setInspectorMode("detail")}
 aria-label="Back to overview"
 className="-ml-1 shrink-0 text-muted-foreground"
 >
 <ArrowLeft className="size-4" />
 </Button>
 <div className="flex min-w-0 flex-col">
 <div className="flex min-h-6 items-center gap-2">
 <h2 className="truncate text-md leading-6">Config</h2>
 {stagedChanges[selectedResource.id] && (
 <Badge variant="outline" className="text-muted-foreground">
 <SquarePen />
 Modified
 </Badge>
 )}
 </div>
 <span className="truncate text-xs text-muted-foreground">{selectedResource.name}</span>
 </div>
 </div>
 )}
 <div className="ml-2 flex shrink-0 items-center gap-1">
 {inspectorMode === "detail" && (
 <Button
 variant="secondary"
 size="sm"
 onClick={() => setInspectorMode("config")}
 >
 <Settings className="size-3.5" />
 Config
 </Button>
 )}
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={() => { setSelectedResourceId(null); setInspectorMode("detail") }}
 aria-label="Close panel"
 className="text-muted-foreground"
 >
 <X className="size-4" />
 </Button>
 </div>
 </div>
 {showConfigTabs && (
 <div data-config-tab-strip className="overflow-x-auto px-4">
 <InlineTabs
 layoutId="resource-config-tab-indicator-mobile"
 value={activeConfigTab}
 onValueChange={setActiveConfigTab}
 items={cfg.tabs.map((tab) => ({ value: tab.label, label: tab.label }))}
 />
 </div>
 )}
 </div>
 )
 })()}
 {inspectorMode === "detail" ? (
 <div ref={mobileDetailScrollRef} className="flex-1 overflow-y-auto">
 <div className="divide-y divide-separator">
 {detailSections.map((section) => (
 <section
 key={section.key}
 className="p-4"
 >
 <h3 className="mb-3 text-[11px] uppercase tracking-wider text-muted-foreground">
 {section.label}
 </h3>
 {section.key === "metrics" ? (
 (() => {
 const allMetrics = getResourceMetrics(app)
 const charts = allMetrics[selectedResource.id]
 if (!charts || charts.length === 0) {
 return (
 <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
 This resource type doesn&apos;t expose monitoring data.
 </p>
 )
 }
 return (
 <div className="flex flex-col gap-2.5">
 {charts.map((m, i) => (
 <MetricChart
 key={m.label}
 metric={m}
 index={i}
 seedKey={selectedResource.id}
 />
 ))}
 </div>
 )
 })()
 ) : (
 <InspectorTable
 rows={getInspectorRows(
 selectedResource,
 section.key,
 appId,
 inboundDependencies,
 outboundDependencies,
 app.source === "davi",
 )}
 />
 )}
 </section>
 ))}
 </div>
 </div>
 ) : (
 <div className="flex-1 overflow-y-auto p-4">
 <ConfigPanel
 resource={selectedResource}
 staged={stagedChanges[selectedResource.id] ?? {}}
 stagedAt={stagedAt[selectedResource.id] ?? {}}
 onStageChange={(field, value) => stageFieldChange(selectedResource.id, field, value)}
 activeConfigTab={activeConfigTab}
 />
 </div>
 )}
 </div>
 )}
 </SheetContent>
 </Sheet>
 )}
 </div>

 <Sheet
 open={reviewOpen}
 onOpenChange={(open) => {
 if (!open && deployState !== "idle") return
 setReviewOpen(open)
 }}
 >
 <SheetContent
 side="right"
 showCloseButton={false}
 className="flex w-full flex-col gap-0 bg-background"
 style={{ maxWidth: reviewWidth, width: reviewWidth }}
 >
 <button
 aria-label="Resize review panel"
 onMouseDown={(event) => {
 event.preventDefault()
 setIsResizingReview(true)
 }}
 className="group absolute -left-1 top-0 z-10 h-full w-2 cursor-col-resize"
 >
 <span
 className={`absolute left-1/2 top-0 h-full w-px -translate-x-1/2 transition-colors ${
 isResizingReview ? "bg-foreground/50" : "bg-transparent group-hover:bg-foreground/30"
 }`}
 />
 </button>
 {/* Header */}
 <header className="flex h-14 shrink-0 items-center justify-between border-b border-separator px-5">
 <div className="flex items-center gap-3">
 <div className="flex size-8 items-center justify-center rounded-md border border-border bg-secondary bg-clip-padding">
 <Rocket className="size-4 text-foreground" />
 </div>
 <div className="flex flex-col gap-0.5">
 <SheetTitle className="text-sm">Review plan</SheetTitle>
 <p className="text-xs text-muted-foreground">
 {[
 planAddCount > 0 && `${planAddCount} addition${planAddCount === 1 ? "" : "s"}`,
 planModifyCount > 0 && `${planModifyCount} modification${planModifyCount === 1 ? "" : "s"}`,
 ]
 .filter(Boolean)
 .join(" · ") || "No pending changes"}
 </p>
 </div>
 </div>
 <Button
 variant="ghost"
 size="icon"
 onClick={() => deployState === "idle" && setReviewOpen(false)}
 aria-label="Close plan"
 className="text-muted-foreground"
 disabled={deployState !== "idle"}
 >
 <X className="size-5" />
 </Button>
 </header>

 {/* Body */}
 <div className="min-h-0 flex-1 overflow-y-auto">
 <div className="space-y-8 px-5 py-6">
 {riskFlags.length > 0 && (
 <section>
 <h3 className="mb-3 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
 <AlertTriangle className="size-3" />
 Heads-up · {riskFlags.length}
 </h3>
 <div className="space-y-2">
 {riskFlags.map((flag, i) => (
 <div
 key={i}
 className="rounded-lg border border-border bg-card bg-clip-padding shadow-sm p-3 text-sm"
 >
 <p className="">{flag.label}</p>
 <p className="text-muted-foreground">{flag.detail}</p>
 </div>
 ))}
 </div>
 </section>
 )}
 <div className="space-y-10">
 {/* ADD */}
 <section id="plan-add">
 <header className="mb-3 flex items-baseline justify-between">
 <h2 className="inline-flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
 <SquarePlus className="size-3.5" />
 Adding
 <Badge variant="outline" className="px-1.5 py-0 text-[10px] tabular-nums text-muted-foreground">
 {planAddCount}
 </Badge>
 </h2>
 </header>
 {planAddCount === 0 ? (
 <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
 No new resources in this plan.
 </p>
 ) : (
 <div className="space-y-3">
 {addedResources.map((resource) => {
 const Icon = iconMap[resource.icon] ?? Database
 const cost = newResourceCost(resource)
 return (
 <div key={resource.id} className="group rounded-lg border border-border bg-card bg-clip-padding shadow-sm p-4">
 <div className="flex items-center gap-2.5">
 <div className="flex size-9 items-center justify-center rounded-md border border-border bg-secondary bg-clip-padding">
 <Icon className="size-4 text-foreground" />
 </div>
 <div className="min-w-0 flex-1">
 <p className="truncate text-sm">
 <span className="mr-1.5 font-mono text-foreground/80">+</span>
 {resource.name}
 </p>
 <p className="mt-0.5 truncate text-xs text-muted-foreground">
 {resource.type} · {resource.spec || "default config"}
 </p>
 </div>
 <span className="w-24 text-right text-sm tabular-nums text-foreground">
 {cost > 0 ? `+$${cost.toFixed(2)}/mo` : "$0/mo"}
 </span>
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={() => discardStagedAddition(resource.id)}
 aria-label={`Discard new ${resource.name}`}
 className="-mr-1.5 text-muted-foreground"
 >
 <X />
 </Button>
 </div>
 </div>
 )
 })}
 </div>
 )}
 </section>

 {/* MODIFY */}
 <section id="plan-modify">
 <header className="mb-3 flex items-baseline justify-between">
 <h2 className="inline-flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
 <SquarePen className="size-3.5" />
 Modifying
 <Badge variant="outline" className="px-1.5 py-0 text-[10px] tabular-nums text-muted-foreground">
 {planModifyCount}
 </Badge>
 </h2>
 </header>
 {planModifyCount === 0 ? (
 <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
 No edits to existing resources.
 </p>
 ) : (
 <div className="space-y-4">
 {stagedSummary.map(({ resource, fields }) => {
 const Icon = iconMap[resource.icon] ?? Database
 const resourceDelta = fields.reduce(
 (s, { field, from, to }) => s + fieldCostDelta(resource, field, from, to),
 0,
 )
 return (
 <div key={resource.id} className="rounded-lg border border-border bg-card bg-clip-padding shadow-sm">
 <div className="flex items-center gap-2.5 p-4">
 <div className="flex size-9 items-center justify-center rounded-md border border-border bg-secondary bg-clip-padding">
 <Icon className="size-4 text-foreground" />
 </div>
 <div className="min-w-0 flex-1">
 <p className="truncate text-sm">{resource.name}</p>
 <p className="mt-0.5 truncate text-xs text-muted-foreground">{resource.type}</p>
 </div>
 <span
 className={cn(
 "w-24 text-right text-sm tabular-nums",
 resourceDelta > 0 ? "text-foreground" : "text-muted-foreground",
 )}
 >
 {resourceDelta === 0
 ? ""
 : `${resourceDelta > 0 ? "+" : "−"}$${Math.abs(resourceDelta).toFixed(2)}/mo`}
 </span>
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={() => discardStagedResource(resource.id)}
 aria-label={`Discard all changes to ${resource.name}`}
 className="-mr-1.5 text-muted-foreground"
 >
 <X />
 </Button>
 </div>
 <div className="divide-y divide-separator border-t border-separator">
 {fields.map(({ field, from, to }) => {
 const delta = fieldCostDelta(resource, field, from, to)
 const textError =
 field.control === "text" && typeof to === "string"
 ? validateField(to, {
 validator: field.validator,
 min: field.min,
 max: field.max,
 pattern: field.pattern,
 patternMessage: field.patternMessage,
 })
 : undefined
 return (
 <div
 key={field.key}
 className="group grid grid-cols-[180px_minmax(0,1fr)_6rem_auto] items-start gap-2.5 p-4 text-sm"
 >
 <span className="pt-0.5 text-muted-foreground">{field.label}</span>
 <div className="flex flex-col gap-1 font-mono text-[13px]">
 <div className="flex items-baseline gap-2">
 <code className="w-3 select-none text-muted-foreground/50">-</code>
 <code className="text-muted-foreground/70 line-through decoration-muted-foreground/40">{String(from)}</code>
 </div>
 <div className="flex items-center gap-2">
 <code className="w-3 select-none text-foreground/80">+</code>
 <div className="min-w-0 flex-1">
 {field.control === "text" && (
 <Input
 value={typeof to === "string" ? to : ""}
 onChange={(e) => stageFieldChange(resource.id, field, e.target.value)}
 inputMode={field.inputMode}
 aria-invalid={textError ? true : undefined}
 className="h-7 font-mono text-[13px]"
 />
 )}
 {field.control === "select" && (
 <Select
 value={typeof to === "string" ? to : ""}
 onValueChange={(v) => stageFieldChange(resource.id, field, v)}
 >
 <SelectTrigger className="h-7 w-full font-mono text-[13px]">
 <SelectValue />
 </SelectTrigger>
 <SelectContent>
 {(field.options ?? []).map((opt) => (
 <SelectItem key={opt} value={opt}>{opt}</SelectItem>
 ))}
 </SelectContent>
 </Select>
 )}
 {field.control === "toggle" && (
 <Switch
 checked={Boolean(to)}
 onCheckedChange={(checked) => stageFieldChange(resource.id, field, checked)}
 />
 )}
 {field.control === "checkbox" && (
 <Checkbox
 checked={Boolean(to)}
 onCheckedChange={(checked) => stageFieldChange(resource.id, field, checked === true)}
 />
 )}
 </div>
 </div>
 {textError && (
 <p className="pl-5 font-sans text-xs text-destructive">{textError}</p>
 )}
 </div>
 <span
 className={cn(
 "pt-0.5 text-right tabular-nums",
 delta > 0 && "text-foreground",
 delta < 0 && "text-muted-foreground",
 )}
 >
 {delta === 0
 ? ""
 : `${delta > 0 ? "+" : "−"}$${Math.abs(delta).toFixed(2)}/mo`}
 </span>
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={() => discardStagedField(resource.id, field.key)}
 aria-label={`Discard change to ${field.label}`}
 className="mt-0.5 -mr-1.5 text-muted-foreground"
 >
 <X />
 </Button>
 </div>
 )
 })}
 </div>
 </div>
 )
 })}
 </div>
 )}
 </section>

 {/* DESTROY */}
 <section id="plan-destroy">
 <header className="mb-3 flex items-baseline justify-between">
 <h2 className="inline-flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
 <SquareMinus className="size-3.5" />
 Destroying
 <Badge variant="outline" className="px-1.5 py-0 text-[10px] tabular-nums text-muted-foreground">
 0
 </Badge>
 </h2>
 </header>
 <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
 Nothing scheduled for removal.
 </p>
 </section>
 </div>
 <dl className="space-y-2 border-t border-separator pt-6 text-sm">
 <div className="flex items-baseline justify-between">
 <dt className="text-muted-foreground">Deployment duration</dt>
 <dd className="tabular-nums">~{Math.max(1, Math.round((planAddCount * 1.5 + planModifyCount * 0.5) || 1))} min</dd>
 </div>
 <div className="flex items-baseline justify-between">
 <dt className="text-muted-foreground">Region</dt>
 <dd className="tabular-nums">us-east-1</dd>
 </div>
 <div className="flex items-baseline justify-between gap-2">
 <dt className="text-muted-foreground">Account</dt>
 <dd className="truncate">{awsAccount ?? "Sandbox"}</dd>
 </div>
 <div className="flex items-baseline justify-between gap-2">
 <dt className="text-muted-foreground">App</dt>
 <dd className="truncate">{app.name}</dd>
 </div>
 <div className="flex items-baseline justify-between">
 <dt className="text-muted-foreground">Current cost</dt>
 <dd className="tabular-nums">${baselineMonthlyCost.toFixed(2)}/mo</dd>
 </div>
 <div className="flex items-baseline justify-between">
 <dt className="text-muted-foreground">Projected cost</dt>
 <dd className="tabular-nums">${projectedMonthlyCost.toFixed(2)}/mo</dd>
 </div>
 <div className="flex items-baseline justify-between">
 <dt className="text-muted-foreground">Net change</dt>
 <dd
 className={cn(
 "tabular-nums",
 totalMonthlyDelta === 0 && "text-muted-foreground",
 totalMonthlyDelta > 0 && "text-foreground",
 totalMonthlyDelta < 0 && "text-muted-foreground",
 )}
 >
 {totalMonthlyDelta === 0
 ? "$0.00/mo"
 : `${totalMonthlyDelta > 0 ? "+" : "−"}$${Math.abs(totalMonthlyDelta).toFixed(2)}/mo`}
 </dd>
 </div>
 </dl>
 </div>
 </div>

 {/* Footer */}
 <footer className="flex h-14 shrink-0 items-center justify-between border-t border-separator px-5">
 <div className="text-sm text-muted-foreground">
 {deployState === "deploying" ? (
 <span className="inline-flex items-center gap-2 text-foreground">
 <Loader2 className="size-3.5 animate-spin" />
 Applying to AWS…
 </span>
 ) : deployState === "done" ? (
 <span className="inline-flex items-center gap-2 text-foreground">
 <CheckCircle2 className="size-3.5" />
 Deployed
 </span>
 ) : null}
 </div>
 <div className="flex items-center gap-2">
 <Button
 variant="secondary"
 onClick={discardStagedChanges}
 disabled={(stagedFieldCount + planAddCount) === 0 || deployState !== "idle"}
 >
 Discard all
 </Button>
 <Button
 onClick={applyStagedChanges}
 disabled={(stagedFieldCount + planAddCount) === 0 || deployState !== "idle"}
 >
 <Rocket className="size-4" />
 Deploy {stagedFieldCount + planAddCount} change{(stagedFieldCount + planAddCount) === 1 ? "" : "s"}
 </Button>
 </div>
 </footer>
 </SheetContent>
 </Sheet>

 </div>
 )
}
