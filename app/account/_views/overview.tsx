"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useCountUp } from "@/hooks/use-count-up"
import {
 ACCOUNT_META,
 ACTIVITY_EVENTS,
 AWS_HEALTH_EVENTS,
 COMPLIANCE_FINDINGS,
 DRIFT_ITEMS,
 ORPHANS,
 ORPHANS_TOTAL_RECLAIMABLE,
 PERFORMANCE_FINDINGS,
 RELIABILITY_FINDINGS,
 SERVICE_QUOTAS,
} from "@/lib/data/account-mock"
import {
 MOCK_COST_FINDINGS,
 MOCK_SCAN_REGIONS_FOUND,
 MOCK_SCAN_SAVINGS_POTENTIAL,
 MOCK_SCAN_TOTAL,
 MOCK_SCAN_TOTAL_MONTHLY_COST,
 MOCK_SECURITY_FINDINGS,
} from "@/lib/data/connect-mock"
import { motion } from "framer-motion"
import {
 Activity,
 ArrowRight,
 Box,
 CircleDollarSign,
 Cloud,
 Gauge,
 GitCompareArrows,
 RefreshCw,
 Rocket,
 Shield,
 ShieldCheck,
 Sparkles,
 TriangleAlert,
 UserPlus,
 Wrench,
 Zap,
} from "lucide-react"

function compactCurrency(n: number) {
 if (n >= 1000) return `$${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`
 return `$${n}`
}

const eventIcon: Record<string, React.ComponentType<{ className?: string }>> = {
 "drift.detected": GitCompareArrows,
 "drift.reconciled": Wrench,
 "scan.completed": Sparkles,
 "deploy.succeeded": Rocket,
 "deploy.failed": TriangleAlert,
 "settings.changed": Wrench,
 "iam.user_invited": UserPlus,
 "iam.access_granted": ShieldCheck,
 "account.connected": Cloud,
}

export function OverviewTab({ onNavigate }: { onNavigate?: (tab: string) => void }) {
 const allInsights = [
 ...MOCK_SECURITY_FINDINGS.map((f) => ({ ...f, category: "security" as const })),
 ...MOCK_COST_FINDINGS.map((f) => ({ ...f, category: "cost" as const })),
 ...RELIABILITY_FINDINGS.map((f) => ({ ...f, category: "reliability" as const })),
 ...PERFORMANCE_FINDINGS.map((f) => ({ ...f, category: "performance" as const })),
 ...COMPLIANCE_FINDINGS.map((f) => ({ ...f, category: "compliance" as const })),
 ].sort((a, b) =>
 a.severity === b.severity ? 0 : a.severity === "high" ? -1 : b.severity === "high" ? 1 : a.severity === "medium" ? -1 : 1,
 )

 const quotasNearLimit = SERVICE_QUOTAS.filter((q) => q.used / q.limit >= 0.8)

 const openIssuesCount = DRIFT_ITEMS.length + allInsights.length + ORPHANS.length

 // Unified action list — replaces separate Drift, Orphans, and Top Insights cards
 type Attention = {
 id: string
 icon: React.ComponentType<{ className?: string }>
 title: string
 detail: string
 severity: "high" | "medium" | "low"
 actionLabel: string
 onAction?: () => void
 }
 const attentionItems: Attention[] = [
 ...(DRIFT_ITEMS.length > 0
 ? [
 {
 id: "drift",
 icon: GitCompareArrows,
 title: "Resources differ from spec",
 detail: `${DRIFT_ITEMS.length} drifted resource${DRIFT_ITEMS.length === 1 ? "" : "s"}`,
 severity: (DRIFT_ITEMS.length >= 5 ? "high" : "medium") as "high" | "medium",
 actionLabel: "Review",
 onAction: () => onNavigate?.("drift"),
 },
 ]
 : []),
 ...allInsights.map((ins) => ({
 id: ins.id,
 icon: categoryIcon(ins.category),
 title: ins.title,
 detail: ins.detail,
 severity: ins.severity as "high" | "medium" | "low",
 actionLabel: "Fix",
 onAction: () => onNavigate?.("insights"),
 })),
 ...ORPHANS.slice(0, 2).map((o) => ({
 id: `orphan-${o.id}`,
 icon: Sparkles,
 title: `${o.count} ${o.label.toLowerCase()}`,
 detail: o.monthlyCost > 0 ? `$${o.monthlyCost}/mo reclaimable` : "Cleanup opportunity",
 severity: (o.monthlyCost > 50 ? "medium" : "low") as "medium" | "low",
 actionLabel: "Clean up",
 onAction: () => onNavigate?.("insights"),
 })),
 ]
 .sort((a, b) => {
 const rank = (s: string) => (s === "high" ? 0 : s === "medium" ? 1 : 2)
 return rank(a.severity) - rank(b.severity)
 })
 .slice(0, 6)

 return (
 <div className="relative flex-1 overflow-y-auto">
 <motion.div
 className="mx-auto max-w-5xl px-4 pb-12 pt-10 sm:px-8"
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, ease: "easeOut" }}
 >
 {/* Header */}
 <div className="mb-7 flex flex-wrap items-start justify-between gap-3">
 <div>
 <div className="flex items-center gap-2.5">
 <h1 className="text-xl font-normal tracking-tight">{ACCOUNT_META.alias}</h1>
 <Badge variant="outline" className="gap-1.5 text-xs">
 <span className="size-1.5 rounded-full bg-emerald-500" />
 Connected
 </Badge>
 </div>
 <p className="mt-1.5 text-sm text-muted-foreground tabular-nums">
 AWS account {ACCOUNT_META.accountId} · {ACCOUNT_META.region} · {ACCOUNT_META.trustScope}
 </p>
 </div>
 <div className="flex items-center gap-3">
 <span className="hidden text-sm text-muted-foreground sm:inline">Last scan {ACCOUNT_META.lastScanAt}</span>
 <Button variant="secondary" size="sm">
 <RefreshCw className="size-4" />
 <span className="hidden sm:inline">Sync now</span>
 </Button>
 </div>
 </div>

 {/* Hero KPIs — 3 stats, not 6 */}
 <div className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
 <StatTile
 icon={Box}
 value={MOCK_SCAN_TOTAL}
 label="Resources"
 sub={`${MOCK_SCAN_REGIONS_FOUND} regions`}
 />
 <StatTile
 icon={CircleDollarSign}
 value={MOCK_SCAN_TOTAL_MONTHLY_COST}
 prefix="$"
 label="Monthly spend"
 sub={`$${MOCK_SCAN_SAVINGS_POTENTIAL.toLocaleString()} potential savings`}
 />
 <StatTile
 icon={TriangleAlert}
 value={openIssuesCount}
 label="Open issues"
 sub={`${compactCurrency(ORPHANS_TOTAL_RECLAIMABLE)}/mo reclaimable`}
 onClick={() => onNavigate?.("insights")}
 />
 </div>

 {/* Needs your attention — unified action list (drift + insights + orphans) */}
 <Card>
 <CardHeader
 label="Needs your attention"
 right={
 <button
 onClick={() => onNavigate?.("insights")}
 className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
 >
 View all
 <ArrowRight className="size-3" />
 </button>
 }
 badge={
 <Badge variant="outline" className="gap-1.5 text-xs">
 <span className="size-1.5 rounded-full bg-orange-500" />
 {openIssuesCount} open
 </Badge>
 }
 />
 <div className="divide-y divide-separator">
 {attentionItems.map((item, i) => {
 const Icon = item.icon
 return (
 <motion.div
 key={item.id}
 className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-2 py-3 text-sm"
 initial={{ opacity: 0, y: 4 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.25, ease: "easeOut", delay: i * 0.03 }}
 >
 <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card bg-clip-padding">
 <Icon className="size-4 text-primary" />
 </div>
 <div className="min-w-0">
 <p className="truncate text-sm">{item.title}</p>
 <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.detail}</p>
 </div>
 <Button variant="secondary" size="xs" onClick={item.onAction}>
 {item.actionLabel}
 </Button>
 </motion.div>
 )
 })}
 </div>
 </Card>

 {/* AWS Health — full-width, only when there's an event */}
 {AWS_HEALTH_EVENTS.length > 0 && (
 <div className="mt-10">
 <Card>
 <CardHeader
 label="AWS Health"
 badge={
 <Badge variant="outline" className="gap-1.5 text-xs">
 <span className="size-1.5 rounded-full bg-orange-500" />
 {AWS_HEALTH_EVENTS.filter((e) => e.status === "open").length} active
 </Badge>
 }
 />
 <div className="divide-y divide-separator">
 {AWS_HEALTH_EVENTS.map((e) => (
 <div key={e.id} className="px-2 py-3 text-sm">
 <div className="flex items-center justify-between">
 <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
 {e.service} · {e.region}
 </span>
 <Badge variant="outline" className="text-xs capitalize">
 {e.status}
 </Badge>
 </div>
 <p className="mt-1.5 text-sm">{e.summary}</p>
 <p className="text-xs text-muted-foreground">{e.detectedAt}</p>
 </div>
 ))}
 </div>
 </Card>
 </div>
 )}

 {/* Service quotas — full-width, only when something's near limit */}
 {quotasNearLimit.length > 0 && (
 <div className="mt-10">
 <Card>
 <CardHeader label="Service quotas near limit" />
 <div className="divide-y divide-separator">
 {quotasNearLimit.map((q) => {
 const pct = Math.round((q.used / q.limit) * 100)
 return (
 <div key={q.id} className="px-2 py-3">
 <div className="flex items-center justify-between text-sm">
 <span>
 <span className="text-muted-foreground">{q.service}</span> · {q.label}
 </span>
 <span className="text-sm tabular-nums text-muted-foreground">
 {q.used.toLocaleString()} / {q.limit.toLocaleString()}
 </span>
 </div>
 <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
 <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
 </div>
 </div>
 )
 })}
 </div>
 </Card>
 </div>
 )}

 {/* Recent activity */}
 <div className="mt-10">
 <Card>
 <CardHeader
 label="Recent activity"
 right={
 <button
 onClick={() => onNavigate?.("activity")}
 className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
 >
 View full log
 <ArrowRight className="size-3" />
 </button>
 }
 />
 <div className="divide-y divide-separator">
 {ACTIVITY_EVENTS.slice(0, 3).map((e, i) => {
 const Icon = eventIcon[e.type] ?? Activity
 return (
 <motion.div
 key={e.id}
 className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-1.5 py-2.5 text-sm"
 initial={{ opacity: 0, y: 4 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.25, ease: "easeOut", delay: i * 0.03 }}
 >
 <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card bg-clip-padding">
 <Icon className="size-4 text-primary" />
 </div>
 <div className="min-w-0">
 <p className="truncate">
 <span className="text-muted-foreground">{e.actor}</span> · {e.target}
 </p>
 <p className="mt-0.5 truncate text-xs text-muted-foreground">{e.detail}</p>
 </div>
 <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{e.timestamp}</span>
 </motion.div>
 )
 })}
 </div>
 </Card>
 </div>
 </motion.div>
 </div>
 )
}

function categoryIcon(cat: string) {
 switch (cat) {
 case "security": return Shield
 case "cost": return CircleDollarSign
 case "reliability": return Activity
 case "performance": return Gauge
 case "compliance": return ShieldCheck
 case "hygiene": return Sparkles
 case "drift": return GitCompareArrows
 default: return Zap
 }
}

function StatTile({
 icon: Icon,
 label,
 value,
 prefix,
 suffix,
 sub,
 onClick,
}: {
 icon: React.ComponentType<{ className?: string }>
 label: string
 value: number
 prefix?: string
 suffix?: string
 sub?: string
 onClick?: () => void
}) {
 const animated = useCountUp(value)
 const display = Number(animated).toLocaleString()
 const Wrapper: React.ElementType = onClick ? "button" : "div"
 return (
 <Wrapper
 onClick={onClick}
 className={`rounded-lg border border-border bg-card bg-clip-padding shadow-sm p-5 text-left ${onClick ? "transition-colors hover:bg-muted/30" : ""}`}
 >
 <div className="flex items-center gap-1.5">
 <Icon className="size-4 text-muted-foreground" />
 <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
 </div>
 <p className="mt-3 text-2xl font-normal tabular-nums">
 {prefix}{display}{suffix}
 </p>
 {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
 </Wrapper>
 )
}

function Card({ children }: { children: React.ReactNode }) {
 return <div>{children}</div>
}

function CardHeader({
 label,
 right,
 badge,
}: {
 label: string
 right?: React.ReactNode
 badge?: React.ReactNode
}) {
 return (
 <div className="flex items-center justify-between border-b border-separator px-2 py-3">
 <div className="flex items-center gap-2.5">
 <h1 className="text-xl font-normal tracking-tight text-foreground">{label}</h1>
 {badge}
 </div>
 {right}
 </div>
 )
}

