"use client"

import { ConnectStepper } from "@/components/connect-stepper"
import { DotGridBg } from "@/components/dot-grid-bg"
import { MobileGate } from "@/components/mobile-gate"
import { SandboxNavbar } from "@/components/sandbox-navbar"
import { Button, buttonVariants } from "@/components/ui/button"
import {
 Collapsible,
 CollapsibleContent,
 CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Checkbox } from "@/components/ui/checkbox"
import {
 MANAGED_BY_LABEL,
 MOCK_COST_FINDINGS,
 MOCK_DISCOVERED_RESOURCES,
 MOCK_SCAN_REGIONS_FOUND,
 MOCK_SCAN_REGIONS_TOTAL,
 MOCK_SCAN_SAVINGS_POTENTIAL,
 MOCK_SCAN_SECURITY_FINDINGS,
 MOCK_SCAN_SERVICES,
 MOCK_SCAN_TOTAL,
 MOCK_SCAN_TOTAL_MONTHLY_COST,
 MOCK_SECURITY_FINDINGS,
 type DiscoveredResource,
 type Finding,
} from "@/lib/data/connect-mock"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import {
 Activity,
 ArrowRight,
 Box,
 Boxes,
 Check,
 ChevronDown,
 CircleDollarSign,
 Container,
 Database,
 Globe,
 HardDrive,
 Inbox,
 Layers,
 Mail,
 Network,
 Server,
 ShieldAlert,
 ShieldCheck,
 TrendingDown,
 Zap,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"

const TICK_MS = 100

const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
 Network,
 Server,
 Container,
 Database,
 HardDrive,
 ShieldCheck,
 Activity,
 Zap,
 Inbox,
 Globe,
 Boxes,
}

function easeOut(n: number) {
 return 1 - Math.pow(1 - n, 2)
}

export default function ConnectScanPage() {
 const router = useRouter()
 const [elapsed, setElapsed] = useState(0)
 const [awsAccount, setAwsAccount] = useState<string | undefined>(undefined)
 const [excluded, setExcluded] = useState<Set<string>>(new Set())
 const startedAt = useRef(Date.now())

 function toggleExclude(id: string) {
 setExcluded((prev) => {
 const next = new Set(prev)
 if (next.has(id)) next.delete(id)
 else next.add(id)
 return next
 })
 }


 useEffect(() => {
 try {
 const v = sessionStorage.getItem("mason_aws_account")
 if (v === "Davi") {
 sessionStorage.setItem("mason_aws_account", "davi-prod")
 setAwsAccount("davi-prod")
 } else if (v) {
 setAwsAccount(v)
 }
 } catch {}
 }, [])

 const totalDuration = useMemo(
 () => MOCK_SCAN_SERVICES.reduce((sum, s) => sum + s.durationMs, 0),
 [],
 )

 useEffect(() => {
 const interval = setInterval(() => {
 setElapsed(Date.now() - startedAt.current)
 }, TICK_MS)
 return () => clearInterval(interval)
 }, [])

 const isComplete = elapsed >= totalDuration

 const services = useMemo(() => {
 let cursor = 0
 return MOCK_SCAN_SERVICES.map((s) => {
 const startAt = cursor
 cursor += s.durationMs
 const localElapsed = Math.max(0, elapsed - startAt)
 const fraction = Math.min(1, localElapsed / s.durationMs)
 const count = Math.floor(easeOut(fraction) * s.finalCount)
 const cost = Math.floor(easeOut(fraction) * s.monthlyCost)
 const state: "pending" | "scanning" | "done" =
 fraction <= 0 ? "pending" : fraction < 1 ? "scanning" : "done"
 return { ...s, state, count, cost }
 })
 }, [elapsed])

 const totalFound = isComplete
 ? MOCK_SCAN_TOTAL
 : services.reduce((sum, s) => sum + s.count, 0)
 const totalSpend = isComplete
 ? MOCK_SCAN_TOTAL_MONTHLY_COST
 : services.reduce((sum, s) => sum + s.cost, 0)
 const savingsProgress = Math.min(
 1,
 Math.max(0, (elapsed - totalDuration * 0.4) / (totalDuration * 0.6)),
 )
 const savings = isComplete
 ? MOCK_SCAN_SAVINGS_POTENTIAL
 : Math.floor(easeOut(savingsProgress) * MOCK_SCAN_SAVINGS_POTENTIAL)
 const securityProgress = Math.min(
 1,
 Math.max(0, (elapsed - totalDuration * 0.5) / (totalDuration * 0.5)),
 )
 const findings = isComplete
 ? MOCK_SCAN_SECURITY_FINDINGS
 : Math.floor(easeOut(securityProgress) * MOCK_SCAN_SECURITY_FINDINGS)
 const regionsScanned = isComplete
 ? MOCK_SCAN_REGIONS_FOUND
 : Math.min(
 MOCK_SCAN_REGIONS_FOUND,
 Math.floor((elapsed / totalDuration) * (MOCK_SCAN_REGIONS_FOUND + 0.5)),
 )
 const servicesDone = services.filter((s) => s.state === "done").length
 const currentService = services.find((s) => s.state === "scanning")
 const scanProgress = Math.min(1, elapsed / totalDuration)

 function continueToInvite() {
 router.push("/connect/invite")
 }

 return (
 <MobileGate>
 <main className="relative flex h-svh flex-col overflow-hidden bg-background">
 <DotGridBg
 deadZone={{ width: 720, height: 800 }}
 progress={isComplete ? undefined : scanProgress}
 />
 <SandboxNavbar
 onCancel={() => router.push("/account")}
 awsAccount={awsAccount}
 />

 <div className="relative z-1 flex flex-1 justify-center overflow-y-auto px-6 pt-10">
 <motion.div
 className="flex w-full max-w-2xl flex-col gap-8"
 initial={{ opacity: 0, y: 12 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.35, ease: "easeOut" }}
 >
 <ConnectStepper current="scan" />

 <header>
 <div className="flex items-start justify-between gap-3">
 <h1 className="text-2xl font-normal tracking-tight">
 Infrastructure Scan
 </h1>
 <div className="flex shrink-0 items-center gap-2">
 {!isComplete ? (
 <StatusPill tone="progress" label="In progress" />
 ) : (
 <StatusPill tone="complete" label="Complete" />
 )}
 </div>
 </div>
 {isComplete && (
 <p className="mt-1 text-sm text-muted-foreground">
 Here&apos;s what Mason found. Don&apos;t think this is
 accurate?{" "}
 <button
 type="button"
 className="underline underline-offset-2 transition-colors hover:text-foreground"
 >
 Report an issue
 </button>
 .
 </p>
 )}
 </header>

 {/* Status strip — only while scanning */}
 {!isComplete && (
 <section className="flex flex-col gap-2.5 rounded-lg border border-border bg-card bg-clip-padding shadow-sm p-4 shadow-sm">
 <div className="flex items-center justify-between text-sm text-muted-foreground">
 <span>
 {currentService
 ? `Scanning ${currentService.label.toLowerCase()}…`
 : "Reaching out to AWS…"}
 </span>
 <span className="tabular-nums">
 {regionsScanned}/{MOCK_SCAN_REGIONS_TOTAL} regions ·{" "}
 {servicesDone}/{MOCK_SCAN_SERVICES.length} services
 </span>
 </div>
 <div className="relative h-1 overflow-hidden rounded-full bg-muted">
 <motion.div
 className="absolute inset-y-0 left-0 bg-primary"
 animate={{ width: `${scanProgress * 100}%` }}
 transition={{ duration: 0.2, ease: "linear" }}
 />
 </div>
 <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
 <Mail className="size-3.5" />
 We&apos;ll email davi@davi.io when the scan completes.
 </div>
 </section>
 )}

 {/* Hero tiles */}
 <section className="grid gap-3 sm:grid-cols-2">
 <HeroTile
 Icon={Box}
 label="Resources"
 value={totalFound.toLocaleString()}
 />
 <HeroTile
 Icon={CircleDollarSign}
 label="Monthly Spend"
 value={`$${totalSpend.toLocaleString()}`}
 />
 <HeroTile
 Icon={TrendingDown}
 label="Savings Potential"
 value={savings > 0 ? `$${savings.toLocaleString()}` : "—"}
 />
 <HeroTile
 Icon={ShieldAlert}
 label="Security Findings"
 value={findings > 0 ? findings.toString() : "—"}
 />
 </section>

 {/* Reveal full breakdown only on completion */}
 {isComplete && (
 <motion.div
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.4, ease: "easeOut" }}
 className="flex flex-col gap-3"
 >
 {/* Resources grouped by type — users can exclude individual resources */}
 <CollapsibleCard
 Icon={Layers}
 title="Resources"
 summary={`${MOCK_SCAN_SERVICES.length} types · ${MOCK_SCAN_TOTAL.toLocaleString()} resources · $${MOCK_SCAN_TOTAL_MONTHLY_COST.toLocaleString()}/mo`}
 defaultOpen
 >
 <p className="pb-2 text-xs text-muted-foreground">
 Uncheck anything Mason should leave alone — useful when another tool
 (Terraform, Pulumi, CDK…) already owns the resource.
 </p>
 <div className="flex flex-col">
 {MOCK_SCAN_SERVICES.map((service, i) => {
 const Icon = SERVICE_ICONS[service.icon] ?? Boxes
 const resources = MOCK_DISCOVERED_RESOURCES[service.id] ?? []
 const remaining = Math.max(0, service.finalCount - resources.length)
 const excludedInType = resources.reduce(
 (sum, r) => sum + (excluded.has(r.id) ? 1 : 0),
 0,
 )
 return (
 <Collapsible
 key={service.id}
 className={
 i !== MOCK_SCAN_SERVICES.length - 1
 ? "border-b border-separator"
 : ""
 }
 >
 <CollapsibleTrigger className="group flex w-full items-center gap-3 py-3 text-left text-sm">
 <Icon className="size-4 shrink-0 text-foreground" />
 <div className="flex min-w-0 flex-1 flex-col gap-0.5">
 <span className="truncate">{service.label}</span>
 {excludedInType > 0 && (
 <span className="text-xs text-muted-foreground">
 {excludedInType} excluded
 </span>
 )}
 </div>
 <span className="text-sm text-muted-foreground tabular-nums">
 {service.finalCount.toLocaleString()} resources
 </span>
 <span className="w-20 text-right text-sm tabular-nums text-foreground">
 {service.monthlyCost > 0
 ? `$${service.monthlyCost.toLocaleString()}/mo`
 : "—"}
 </span>
 <span
 className={cn(
 buttonVariants({ variant: "ghost", size: "icon-sm" }),
 "text-muted-foreground group-hover:bg-muted group-hover:text-foreground"
 )}
 >
 <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
 </span>
 </CollapsibleTrigger>
 <CollapsibleContent className="flex flex-col pb-3">
 {resources.map((resource) => (
 <ResourceRow
 key={resource.id}
 resource={resource}
 excluded={excluded.has(resource.id)}
 onToggle={() => toggleExclude(resource.id)}
 />
 ))}
 {remaining > 0 && (
 <p className="pt-2 pl-7 text-xs text-muted-foreground">
 + {remaining.toLocaleString()} more in this category
 </p>
 )}
 </CollapsibleContent>
 </Collapsible>
 )
 })}
 </div>
 </CollapsibleCard>

 {/* Cost-savings opportunities */}
 <CollapsibleCard
 Icon={TrendingDown}
 title="Cost-savings opportunities"
 summary={`~$${MOCK_SCAN_SAVINGS_POTENTIAL.toLocaleString()}/mo potential across ${MOCK_COST_FINDINGS.length} findings`}
 >
 <FindingsList findings={MOCK_COST_FINDINGS} />
 </CollapsibleCard>

 {/* Security findings */}
 <CollapsibleCard
 Icon={ShieldAlert}
 title="Security findings"
 summary={`${MOCK_SCAN_SECURITY_FINDINGS} issues across IAM, S3, and network`}
 >
 <FindingsList findings={MOCK_SECURITY_FINDINGS} />
 </CollapsibleCard>
 </motion.div>
 )}

 {/* Footer CTA — only when complete */}
 {isComplete && (
 <div className="flex items-center justify-end">
 <Button onClick={continueToInvite}>
 Continue to invite team
 <ArrowRight className="size-4" />
 </Button>
 </div>
 )}
 <div aria-hidden className="h-20 shrink-0" />
 </motion.div>
 </div>
 </main>
 </MobileGate>
 )
}

function StatusPill({
 tone,
 label,
}: {
 tone: "progress" | "complete" | "error"
 label: string
}) {
 return (
 <span className="inline-flex h-7 items-center gap-2 rounded-full border border-border bg-card bg-clip-padding px-2.5 text-sm text-muted-foreground">
 {tone === "complete" ? (
 <Check className="size-3.5 text-foreground" />
 ) : tone === "progress" ? (
 <motion.span
 className="size-[7px] rounded-full bg-emerald-500"
 animate={{ opacity: [0.5, 1, 0.5] }}
 transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
 />
 ) : (
 <span className="size-[7px] rounded-full bg-muted-foreground/40" />
 )}
 {label}
 </span>
 )
}

function HeroTile({
 Icon,
 label,
 value,
}: {
 Icon: React.ComponentType<{ className?: string }>
 label: string
 value: string
}) {
 return (
 <div className="rounded-lg border border-border bg-card bg-clip-padding shadow-sm p-5 shadow-sm">
 <div className="flex items-center gap-1.5">
 <Icon className="size-4 text-muted-foreground" />
 <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
 {label}
 </span>
 </div>
 <p className="mt-4 text-2xl font-normal tabular-nums">{value}</p>
 </div>
 )
}

function CollapsibleCard({
 Icon,
 title,
 summary,
 defaultOpen,
 children,
}: {
 Icon: React.ComponentType<{ className?: string }>
 title: string
 summary: string
 defaultOpen?: boolean
 children: React.ReactNode
}) {
 return (
 <Collapsible
 defaultOpen={defaultOpen}
 className="rounded-lg border border-border bg-card bg-clip-padding shadow-sm"
 >
 <CollapsibleTrigger className="group flex w-full items-center gap-3 p-4 text-left">
 <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card bg-clip-padding">
 <Icon className="size-4 text-foreground" />
 </div>
 <div className="min-w-0 flex-1">
 <div className="text-sm">{title}</div>
 <div className="mt-0.5 truncate text-xs text-muted-foreground">{summary}</div>
 </div>
 <span
 className={cn(
 buttonVariants({ variant: "ghost", size: "icon-sm" }),
 "text-muted-foreground group-hover:bg-muted group-hover:text-foreground"
 )}
 >
 <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
 </span>
 </CollapsibleTrigger>
 <CollapsibleContent className="border-t border-separator px-4 py-3">
 {children}
 </CollapsibleContent>
 </Collapsible>
 )
}

function FindingsList({ findings }: { findings: Finding[] }) {
 return (
 <div className="flex flex-col">
 {findings.map((f, i) => (
 <div
 key={f.id}
 className={`flex flex-col gap-0.5 py-3 ${
 i !== findings.length - 1 ? "border-b border-separator" : ""
 }`}
 >
 <span className="text-sm">{f.title}</span>
 <span className="text-xs text-muted-foreground">{f.detail}</span>
 </div>
 ))}
 </div>
 )
}

function ResourceRow({
 resource,
 excluded,
 onToggle,
}: {
 resource: DiscoveredResource
 excluded: boolean
 onToggle: () => void
}) {
 const checkboxId = `resource-${resource.id}`
 return (
 <label
 htmlFor={checkboxId}
 className={cn(
 "group flex items-center gap-3 py-1.5 text-sm transition-opacity",
 excluded ? "opacity-50" : "opacity-100",
 )}
 >
 <Checkbox
 id={checkboxId}
 checked={!excluded}
 onCheckedChange={onToggle}
 aria-label={excluded ? `Include ${resource.name}` : `Exclude ${resource.name}`}
 />
 <div className="flex min-w-0 flex-1 flex-col gap-0.5">
 <div className="flex min-w-0 items-center gap-2">
 <span
 className={cn(
 "truncate font-mono text-xs",
 excluded && "line-through",
 )}
 >
 {resource.name}
 </span>
 {resource.managedBy && (
 <span className="shrink-0 rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
 {MANAGED_BY_LABEL[resource.managedBy]}
 </span>
 )}
 </div>
 <span className="truncate text-xs text-muted-foreground">
 {[resource.detail, resource.region].filter(Boolean).join(" · ")}
 </span>
 </div>
 <span className="w-20 text-right text-xs tabular-nums text-muted-foreground">
 {resource.monthlyCost > 0
 ? `$${resource.monthlyCost.toLocaleString()}/mo`
 : "—"}
 </span>
 <span className="size-7 shrink-0" aria-hidden />
 </label>
 )
}
