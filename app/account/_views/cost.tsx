"use client"

import { Button } from "@/components/ui/button"
import { useCountUp } from "@/hooks/use-count-up"
import {
 COST_BY_REGION,
 COST_BY_SERVICE,
 COST_FORECAST_30D,
 COST_SERIES_90D,
 MONTHLY_BUDGET,
 ORPHANS,
 ORPHANS_TOTAL_RECLAIMABLE,
 RI_COVERAGE,
} from "@/lib/data/account-mock"
import { MOCK_COST_FINDINGS, MOCK_SCAN_SAVINGS_POTENTIAL } from "@/lib/data/connect-mock"
import { PageHeader } from "./_page-header"
import { motion } from "framer-motion"
import {
 Activity,
 Boxes,
 CircleDollarSign,
 Container,
 Database,
 Globe,
 HardDrive,
 Network,
 Server,
 Shield,
 Sparkles,
 Target,
 TrendingDown,
 TrendingUp,
 Wrench,
 Zap,
} from "lucide-react"

const serviceIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
 Server,
 Container,
 Database,
 HardDrive,
 Globe,
 Network,
 Activity,
 Zap,
 Boxes,
 Shield,
}

export function CostTab() {
 const totalSpend = COST_BY_SERVICE.reduce((s, x) => s + x.spend, 0)
 const orphanCost = ORPHANS_TOTAL_RECLAIMABLE
 const totalRegionSpend = COST_BY_REGION.reduce((s, r) => s + r.spend, 0)

 return (
 <div className="relative flex-1 overflow-y-auto">
 <motion.div
 className="mx-auto max-w-5xl px-4 pb-12 pt-10 sm:px-8"
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, ease: "easeOut" }}
 >
 <PageHeader title="Cost" />

 {/* Hero metric tiles */}
 <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">
 <StatTile
 icon={CircleDollarSign}
 value={totalSpend}
 prefix="$"
 label="Current spend"
 sub="This month, estimated"
 />
 <StatTile
 icon={Target}
 value={MONTHLY_BUDGET}
 prefix="$"
 label="Monthly budget"
 sub={`${Math.round((totalSpend / MONTHLY_BUDGET) * 100)}% used`}
 />
 <StatTile
 icon={TrendingUp}
 value={COST_FORECAST_30D[COST_FORECAST_30D.length - 1].spend}
 prefix="$"
 label="30-day forecast"
 sub="Projected daily run-rate"
 />
 <StatTile
 icon={TrendingDown}
 value={MOCK_SCAN_SAVINGS_POTENTIAL}
 prefix="$"
 label="Potential savings"
 sub={`+ $${orphanCost.toLocaleString()} from orphans`}
 />
 </div>

 {/* Spend chart */}
 <div className="mb-3 rounded-lg border border-border bg-card bg-clip-padding shadow-sm">
 <div className="flex items-center justify-between border-b border-separator py-3">
 <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
 Spend over time · last 90 days + 30d forecast
 </span>
 <div className="flex items-center gap-3 text-sm">
 <span className="flex items-center gap-1.5 text-muted-foreground">
 <span className="h-px w-3 bg-foreground/60" />
 Actual
 </span>
 <span className="flex items-center gap-1.5 text-muted-foreground">
 <span className="h-px w-4 border-t border-dashed border-foreground/50" />
 Forecast
 </span>
 <span className="flex items-center gap-1.5 text-muted-foreground">
 <span className="h-px w-3 border-t border-dashed border-foreground/40" />
 Budget
 </span>
 </div>
 </div>
 <div className="px-5 pb-4 pt-5">
 <SpendChart
 actual={COST_SERIES_90D}
 forecast={COST_FORECAST_30D}
 budgetMonthly={MONTHLY_BUDGET}
 />
 </div>
 </div>

 {/* By service */}
 <Card title="By category" subtitle={`${COST_BY_SERVICE.length} categories`}>
 <div className="divide-y divide-separator">
 {COST_BY_SERVICE.map((s) => {
 const Icon = serviceIconMap[s.icon] ?? Boxes
 return (
 <div key={s.service} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 px-1.5 py-2.5 text-sm">
 <Icon className="size-4 text-muted-foreground" />
 <span>{s.service}</span>
 <span className="text-sm tabular-nums text-muted-foreground">{s.share}%</span>
 <span className="text-sm tabular-nums">${s.spend.toLocaleString()}</span>
 </div>
 )
 })}
 </div>
 </Card>

 {/* By region */}
 <div className="mt-3">
 <Card title="By region" subtitle={`${COST_BY_REGION.length} regions`}>
 <div className="divide-y divide-separator">
 {COST_BY_REGION.map((r) => {
 const pct = (r.spend / totalRegionSpend) * 100
 return (
 <div key={r.region} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 px-2 py-3 text-sm sm:grid-cols-[1fr_2fr_auto_auto] sm:gap-4">
 <span className="font-mono text-xs">{r.region}</span>
 <div className="hidden h-1.5 overflow-hidden rounded-full bg-muted sm:block">
 <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
 </div>
 <span className="text-sm tabular-nums text-muted-foreground">{r.resources} res.</span>
 <span className="text-right text-sm tabular-nums">${r.spend.toLocaleString()}</span>
 </div>
 )
 })}
 </div>
 </Card>
 </div>

 {/* Reclaimable from orphans */}
 <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
 <Card
 title="Reclaimable from orphans"
 subtitle={`$${orphanCost.toLocaleString()}/mo`}
 right={
 <Button variant="secondary" size="xs">
 <Wrench className="size-3" />
 Clean up
 </Button>
 }
 >
 <div className="divide-y divide-separator">
 {ORPHANS.filter((o) => o.monthlyCost > 0).map((o) => (
 <div key={o.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 px-1.5 py-2.5 text-sm">
 <span>{o.label}</span>
 <span className="text-sm tabular-nums text-muted-foreground">{o.count}</span>
 <span className="text-sm tabular-nums">${o.monthlyCost}/mo</span>
 </div>
 ))}
 </div>
 </Card>

 {/* Reservation coverage */}
 <Card title="Reservation coverage" subtitle="Compute spend">
 <div className="px-5 pb-4 pt-3 space-y-3">
 <div>
 <div className="mb-1.5 flex items-center justify-between text-sm">
 <span className="text-muted-foreground">Reserved Instances</span>
 <span className="tabular-nums">{RI_COVERAGE.ri}%</span>
 </div>
 <CoverageBar value={RI_COVERAGE.ri} />
 </div>
 <div>
 <div className="mb-1.5 flex items-center justify-between text-sm">
 <span className="text-muted-foreground">Savings Plans</span>
 <span className="tabular-nums">{RI_COVERAGE.savingsPlan}%</span>
 </div>
 <CoverageBar value={RI_COVERAGE.savingsPlan} />
 </div>
 <div>
 <div className="mb-1.5 flex items-center justify-between text-sm">
 <span className="text-muted-foreground">On-demand</span>
 <span className="tabular-nums">{RI_COVERAGE.onDemand}%</span>
 </div>
 <CoverageBar value={RI_COVERAGE.onDemand} />
 </div>
 <div className="rounded-md border border-border bg-muted bg-clip-padding/30 p-2.5 text-sm">
 <div className="flex items-center gap-1.5">
 <TrendingDown className="size-3.5 text-muted-foreground" />
 <span className="">Up to ${RI_COVERAGE.potentialMonthlySavings.toLocaleString()}/mo</span>
 </div>
 <p className="text-muted-foreground">
 Buying RIs / Savings Plans on stable workloads.
 </p>
 </div>
 </div>
 </Card>
 </div>

 {/* Savings recommendations */}
 <div className="mt-3">
 <Card title="Savings recommendations" subtitle={`${MOCK_COST_FINDINGS.length} open`}>
 <div className="divide-y divide-separator">
 {MOCK_COST_FINDINGS.map((f) => (
 <div key={f.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-2 py-3 text-sm">
 <Sparkles className="size-4 text-muted-foreground" />
 <div className="min-w-0">
 <p className="truncate text-sm">{f.title}</p>
 <p className="mt-0.5 truncate text-xs text-muted-foreground">{f.detail}</p>
 </div>
 <div className="flex items-center gap-1.5">
 <Button variant="secondary" size="xs">Apply</Button>
 <Button variant="ghost" size="xs">Dismiss</Button>
 </div>
 </div>
 ))}
 </div>
 </Card>
 </div>
 </motion.div>
 </div>
 )
}

function StatTile({
 icon: Icon,
 label,
 value,
 prefix,
 suffix,
 sub,
}: {
 icon: React.ComponentType<{ className?: string }>
 label: string
 value: number
 prefix?: string
 suffix?: string
 sub?: string
}) {
 const animated = useCountUp(value)
 const display = Number(animated).toLocaleString()
 return (
 <div className="rounded-lg border border-border bg-card bg-clip-padding shadow-sm p-5">
 <div className="flex items-center gap-1.5">
 <Icon className="size-4 text-muted-foreground" />
 <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
 </div>
 <p className="mt-6 text-2xl font-normal tabular-nums">
 {prefix}{display}{suffix}
 </p>
 {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
 </div>
 )
}

function Card({
 title,
 subtitle,
 right,
 children,
}: {
 title: string
 subtitle?: string
 right?: React.ReactNode
 children: React.ReactNode
}) {
 return (
 <div>
 <div className="flex items-center justify-between border-b border-separator py-3">
 <div className="flex items-center gap-2">
 <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{title}</span>
 {subtitle && <span className="text-sm text-muted-foreground">· {subtitle}</span>}
 </div>
 {right}
 </div>
 {children}
 </div>
 )
}

function CoverageBar({ value }: { value: number }) {
 return (
 <div className="h-1.5 overflow-hidden rounded-full bg-muted">
 <div className="h-full bg-primary" style={{ width: `${value}%` }} />
 </div>
 )
}

function SpendChart({
 actual,
 forecast,
 budgetMonthly,
}: {
 actual: { date: string; spend: number }[]
 forecast: { date: string; spend: number }[]
 budgetMonthly: number
}) {
 const W = 920
 const H = 200
 const padX = 8
 const padTop = 16
 const padBottom = 22

 const all = [...actual, ...forecast]
 const dailyBudget = budgetMonthly / 30
 const maxV = Math.max(...all.map((p) => p.spend), dailyBudget) * 1.1
 const total = all.length

 const xFor = (i: number) => padX + (i / (total - 1)) * (W - padX * 2)
 const yFor = (v: number) => H - padBottom - (v / maxV) * (H - padTop - padBottom)

 const actualPath = actual
 .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i)} ${yFor(p.spend)}`)
 .join(" ")
 const actualArea = `${actualPath} L ${xFor(actual.length - 1)} ${H - padBottom} L ${xFor(0)} ${H - padBottom} Z`

 const forecastPath = forecast
 .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(actual.length - 1 + i)} ${yFor(p.spend)}`)
 .join(" ")

 const budgetY = yFor(dailyBudget)

 // x ticks: -90d, -60d, -30d, today, +30d
 const ticks = [
 { i: 0, label: "-90d" },
 { i: 30, label: "-60d" },
 { i: 60, label: "-30d" },
 { i: actual.length - 1, label: "today" },
 { i: total - 1, label: "+30d" },
 ]

 return (
 <svg
 viewBox={`0 0 ${W} ${H}`}
 className="block w-full overflow-visible"
 preserveAspectRatio="none"
 >
 <defs>
 <linearGradient id="cost-grad" x1="0" x2="0" y1="0" y2="1">
 <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
 <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
 </linearGradient>
 </defs>
 {/* budget line */}
 <line
 x1={padX}
 x2={W - padX}
 y1={budgetY}
 y2={budgetY}
 className="stroke-foreground/40"
 strokeWidth={1}
 strokeDasharray="3 3"
 />
 <path d={actualArea} fill="url(#cost-grad)" className="text-foreground" />
 <path d={actualPath} className="stroke-foreground/70" strokeWidth={1.25} fill="none" />
 <path
 d={forecastPath}
 className="stroke-foreground/50"
 strokeWidth={1.25}
 strokeDasharray="8 4"
 fill="none"
 />
 {/* "today" marker */}
 <line
 x1={xFor(actual.length - 1)}
 x2={xFor(actual.length - 1)}
 y1={padTop}
 y2={H - padBottom}
 className="stroke-border"
 strokeWidth={1}
 />
 {ticks.map((t) => (
 <text
 key={t.label}
 x={xFor(t.i)}
 y={H - 6}
 textAnchor="middle"
 className="fill-muted-foreground text-sm"
 >
 {t.label}
 </text>
 ))}
 </svg>
 )
}
