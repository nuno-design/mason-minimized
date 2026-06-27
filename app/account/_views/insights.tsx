"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { FilterCheckRow, FilterGroup, FilterPopover, toggleSet } from "@/components/filter-popover"
import {
 ACCOUNT_META,
 COMPLIANCE_FINDINGS,
 DRIFT_ITEMS,
 HYGIENE_FINDINGS,
 OPERATIONAL_FINDINGS,
 PERFORMANCE_FINDINGS,
 RELIABILITY_FINDINGS,
} from "@/lib/data/account-mock"
import { MOCK_COST_FINDINGS, MOCK_SECURITY_FINDINGS, type Finding } from "@/lib/data/connect-mock"
import { motion } from "framer-motion"
import {
 Activity,
 CheckCircle2,
 CircleDollarSign,
 Cog,
 Gauge,
 GitCompareArrows,
 RefreshCw,
 Shield,
 ShieldCheck,
 Sparkles,
 Wrench,
} from "lucide-react"
import { useMemo, useState } from "react"

type Category =
 | "security"
 | "cost"
 | "reliability"
 | "performance"
 | "hygiene"
 | "compliance"
 | "drift"
 | "operational"

type StatusFilter = "open" | "resolved"

type AggInsight = {
 id: string
 title: string
 detail: string
 severity: "high" | "medium" | "low"
 category: Category
}

function fromFindings(findings: Finding[], category: Category): AggInsight[] {
 return findings.map((f) => ({
 id: `${category}-${f.id}`,
 title: f.title,
 detail: f.detail,
 severity: f.severity,
 category,
 }))
}

const CAT_META: Record<Category, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
 security: { label: "Security", icon: Shield },
 cost: { label: "Cost", icon: CircleDollarSign },
 reliability: { label: "Reliability", icon: Activity },
 performance: { label: "Performance", icon: Gauge },
 hygiene: { label: "Hygiene", icon: Sparkles },
 compliance: { label: "Compliance", icon: ShieldCheck },
 drift: { label: "Drift", icon: GitCompareArrows },
 operational: { label: "Operational", icon: Cog },
}

function severityRank(s: "high" | "medium" | "low") {
 return s === "high" ? 0 : s === "medium" ? 1 : 2
}

// Pre-resolved insights (deterministic — first low-severity in each category feels handled)
const RESOLVED_IDS = new Set([
 "security-sec-5",
 "cost-cost-5",
 "hygiene-hyg-eni",
 "operational-ops-2",
])

export function InsightsTab() {
 const [catSet, setCatSet] = useState<Set<Category>>(new Set())
 const [activeStatus, setActiveStatus] = useState<StatusFilter>("open")

 const all = useMemo<AggInsight[]>(() => {
 const driftAsInsights: AggInsight[] = DRIFT_ITEMS.map((d) => ({
 id: `drift-${d.id}`,
 title: `Drift: ${d.resourceName}`,
 detail: d.summary,
 severity: d.severity,
 category: "drift",
 }))
 return [
 ...fromFindings(MOCK_SECURITY_FINDINGS, "security"),
 ...fromFindings(MOCK_COST_FINDINGS, "cost"),
 ...fromFindings(RELIABILITY_FINDINGS, "reliability"),
 ...fromFindings(PERFORMANCE_FINDINGS, "performance"),
 ...fromFindings(HYGIENE_FINDINGS, "hygiene"),
 ...fromFindings(COMPLIANCE_FINDINGS, "compliance"),
 ...fromFindings(OPERATIONAL_FINDINGS, "operational"),
 ...driftAsInsights,
 ]
 }, [])

 const filtered = useMemo(() => {
 return all
 .filter((i) => catSet.size === 0 || catSet.has(i.category))
 .filter((i) => (activeStatus === "resolved" ? RESOLVED_IDS.has(i.id) : !RESOLVED_IDS.has(i.id)))
 .sort((a, b) => severityRank(a.severity) - severityRank(b.severity))
 }, [all, catSet, activeStatus])

 const counts = useMemo(() => {
 const by: Partial<Record<Category, number>> = {}
 for (const i of all) {
 if (RESOLVED_IDS.has(i.id)) continue
 by[i.category] = (by[i.category] ?? 0) + 1
 }
 return by
 }, [all])

 const openTotal = useMemo(() => all.filter((i) => !RESOLVED_IDS.has(i.id)).length, [all])

 return (
 <div className="relative flex-1 overflow-y-auto">
 {/* Header */}
 <motion.div
 className="mx-auto max-w-5xl px-4 pt-10 sm:px-8"
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, ease: "easeOut" }}
 >
 <div className="flex flex-wrap items-center justify-between gap-3">
 <h1 className="min-w-0 text-xl font-normal tracking-tight">
 Insights <span className="text-muted-foreground tabular-nums">({activeStatus === "resolved" ? all.length - openTotal : openTotal})</span>
 </h1>
 <div className="flex flex-wrap items-center gap-2">
 <span className="text-sm text-muted-foreground">Last sync {ACCOUNT_META.lastScanAt}</span>
 <Button variant="secondary" size="sm">
 <RefreshCw className="size-4" />
 Sync now
 </Button>
 <SegmentedControl
 layoutId="account-insights-status-indicator"
 value={activeStatus}
 onChange={(v) => setActiveStatus(v as StatusFilter)}
 options={[
 { value: "open", label: "Open" },
 { value: "resolved", label: "Resolved" },
 ]}
 />
 <FilterPopover activeCount={catSet.size} onClear={() => setCatSet(new Set())}>
 <FilterGroup label="Category">
 {(Object.keys(CAT_META) as Category[]).map((c) => {
 const Icon = CAT_META[c].icon
 return (
 <FilterCheckRow
 key={c}
 checked={catSet.has(c)}
 onChange={(v) => setCatSet(toggleSet(catSet, c, v))}
 leading={<Icon className="size-3.5 text-muted-foreground" />}
 label={`${CAT_META[c].label} (${counts[c] ?? 0})`}
 />
 )
 })}
 </FilterGroup>
 </FilterPopover>
 </div>
 </div>

 </motion.div>

 {/* Insights list */}
 <motion.div
 className="mx-auto max-w-5xl px-4 py-6 sm:px-8"
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, ease: "easeOut", delay: 0.1 }}
 >
 <div>
 <div className="divide-y divide-separator border-t border-separator">
 {filtered.map((ins, i) => {
 const meta = CAT_META[ins.category]
 const Icon = meta.icon
 const isResolved = RESOLVED_IDS.has(ins.id)
 return (
 <motion.div
 key={ins.id}
 className={`flex items-center gap-4 px-2.5 py-3.5 ${isResolved ? "opacity-50" : ""}`}
 initial={{ opacity: 0, y: 4 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.25, ease: "easeOut", delay: Math.min(i, 12) * 0.04 }}
 >
 <div className="min-w-0 flex-1">
 <span className="text-sm">{ins.title}</span>
 <p className="mt-0.5 text-xs text-muted-foreground">{ins.detail}</p>
 </div>
 <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
 <Badge variant="outline" className="gap-1.5 text-xs">
 <Icon className="size-3" />
 {meta.label}
 </Badge>
 {isResolved ? (
 <Badge variant="outline" className="gap-1.5 text-xs">
 <CheckCircle2 className="size-4 text-foreground" />
 Resolved
 </Badge>
 ) : (
 <Button variant="secondary" size="xs">
 <Wrench className="size-3" />
 Fix
 </Button>
 )}
 </div>
 </motion.div>
 )
 })}
 {filtered.length === 0 && (
 <div className="flex flex-col items-center justify-center gap-1.5 py-12">
 <CheckCircle2 className="size-8 text-muted-foreground/50" />
 <p className="text-sm text-muted-foreground">No insights match the current filters</p>
 </div>
 )}
 </div>
 </div>
 </motion.div>
 </div>
 )
}
