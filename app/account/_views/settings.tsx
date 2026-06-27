"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { SegmentedControl } from "@/components/ui/segmented-control"
import {
 ACCOUNT_META,
 ACCOUNT_SETTINGS,
} from "@/lib/data/account-mock"
import {
 MOCK_IAM_USERS,
 MOCK_SCAN_SERVICES,
 ROLE_DEFS,
 type IamUser,
 type Role,
} from "@/lib/data/connect-mock"
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuItem,
 DropdownMenuLabel,
 DropdownMenuRadioGroup,
 DropdownMenuRadioItem,
 DropdownMenuSeparator,
 DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, Section } from "@/components/ui/section"
import { PageHeader } from "./_page-header"
import { motion } from "framer-motion"
import {
 Bell,
 ChevronDown,
 CircleDollarSign,
 Cloud,
 GitCompareArrows,
 MoreHorizontal,
 Plus,
 RefreshCw,
 ScanLine,
 ShieldCheck,
 TriangleAlert,
 UserPlus,
 Users,
} from "lucide-react"
import * as React from "react"
import { useState } from "react"

export function SettingsTab() {
 const [scanCadence, setScanCadence] = useState(ACCOUNT_SETTINGS.scan.cadence)
 const [driftEnabled, setDriftEnabled] = useState(ACCOUNT_SETTINGS.drift.enabled)
 const [driftCadence, setDriftCadence] = useState(ACCOUNT_SETTINGS.drift.cadence)
 const [autoReconcile, setAutoReconcile] = useState(ACCOUNT_SETTINGS.drift.autoReconcile)
 const [enforcement, setEnforcement] = useState(ACCOUNT_SETTINGS.policy.enforcement)
 const [requireEnc, setRequireEnc] = useState(ACCOUNT_SETTINGS.policy.requireEncryption)
 const [requireWaf, setRequireWaf] = useState(ACCOUNT_SETTINGS.policy.requirePublicWaf)
 const [trustScope, setTrustScope] = useState(ACCOUNT_META.trustScope)
 const [budget, setBudget] = useState(ACCOUNT_SETTINGS.budgets.monthly)

 return (
 <div className="relative flex-1 overflow-y-auto">
 <motion.div
 className="mx-auto max-w-5xl px-4 pb-12 pt-10 sm:px-8"
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, ease: "easeOut" }}
 >
 <PageHeader title="Settings" />

 <div className="space-y-6">
 {/* Connection */}
 <Section
 icon={Cloud}
 title="Connection"
 description="How Mason talks to AWS"
 action={
 <Button variant="secondary" size="sm">
 <RefreshCw className="size-4" />
 Re-authorize
 </Button>
 }
 >
 <Field label="IAM role">
 <span className="font-mono text-xs">{ACCOUNT_META.iamRoleArn}</span>
 </Field>
 <Field label="External ID">
 <span className="font-mono text-xs">{ACCOUNT_META.externalId}</span>
 </Field>
 <Field label="Trust scope">
 <SegmentedControl
 layoutId="trust-scope-toggle"
 value={trustScope}
 onChange={(v) => setTrustScope(v as typeof trustScope)}
 options={[
 { value: "read-only", label: "Read only" },
 { value: "read-write", label: "Read write" },
 ]}
 />
 </Field>
 <Field label="Connected">
 <span className="text-sm text-muted-foreground">
 {ACCOUNT_META.connectedAt} by {ACCOUNT_META.connectedBy}
 </span>
 </Field>
 </Section>

 {/* Scans */}
 <Section
 icon={ScanLine}
 title="Scans"
 description={`Last scan ${ACCOUNT_META.lastScanAt} · ${ACCOUNT_SETTINGS.scan.regionsIncluded.length} regions`}
 action={
 <Button variant="secondary" size="sm">
 <RefreshCw className="size-4" />
 Sync now
 </Button>
 }
 >
 <Field label="Cadence">
 <SegmentedControl
 value={scanCadence}
 onChange={(v) => setScanCadence(v as typeof scanCadence)}
 options={[
 { value: "off", label: "Off" },
 { value: "daily", label: "Daily" },
 { value: "weekly", label: "Weekly" },
 { value: "on-deploy", label: "On deploy" },
 ]}
 />
 </Field>
 <Field label="Regions" stacked>
 <div className="flex flex-wrap gap-1.5">
 {ACCOUNT_SETTINGS.scan.regionsAvailable.map((r) => {
 const included = ACCOUNT_SETTINGS.scan.regionsIncluded.includes(r)
 return (
 <button
 key={r}
 type="button"
 className={`rounded-md border px-2 py-0.5 font-mono text-xs transition-colors ${
 included
 ? "border-foreground/30 bg-muted text-foreground"
 : "border-border text-muted-foreground hover:text-foreground"
 }`}
 >
 {r}
 </button>
 )
 })}
 </div>
 </Field>
 <Field label="Services scanned" stacked>
 <div className="flex flex-wrap gap-1.5">
 {MOCK_SCAN_SERVICES.map((s) => {
 const included = ACCOUNT_SETTINGS.scan.servicesEnabled.includes(s.id)
 return (
 <button
 key={s.id}
 type="button"
 className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
 included
 ? "border-foreground/30 bg-muted text-foreground"
 : "border-border text-muted-foreground hover:text-foreground"
 }`}
 >
 {s.label}
 </button>
 )
 })}
 </div>
 </Field>
 </Section>

 {/* Drift detection */}
 <Section
 icon={GitCompareArrows}
 title="Drift detection"
 description="Watch for resources that drift from declared infrastructure"
 >
 <Field label="Enabled">
 <Switch checked={driftEnabled} onCheckedChange={setDriftEnabled} />
 </Field>
 <Field label="Cadence">
 <SegmentedControl
 value={driftCadence}
 onChange={(v) => setDriftCadence(v as typeof driftCadence)}
 options={[
 { value: "hourly", label: "Hourly" },
 { value: "daily", label: "Daily" },
 { value: "weekly", label: "Weekly" },
 ]}
 />
 </Field>
 <Field label="Auto-reconcile">
 <SegmentedControl
 value={autoReconcile}
 onChange={(v) => setAutoReconcile(v as typeof autoReconcile)}
 options={[
 { value: "off", label: "Off" },
 { value: "non-prod", label: "Non-prod only" },
 { value: "always", label: "Always" },
 ]}
 />
 </Field>
 <Field label="Notify channel">
 <Input
 defaultValue={ACCOUNT_SETTINGS.drift.notifyChannel}
 className="h-7 w-48 text-sm"
 />
 </Field>
 </Section>

 {/* Compliance & policy */}
 <Section
 icon={ShieldCheck}
 title="Compliance & policy"
 description="Tags, regions, and instance families allowed in this account"
 >
 <Field label="Required tags" stacked>
 <div className="flex flex-wrap items-center gap-1.5">
 {ACCOUNT_SETTINGS.policy.requiredTags.map((t) => (
 <Badge key={t} variant="outline" className="font-mono text-xs">{t}</Badge>
 ))}
 <Button variant="ghost" size="sm">
 <Plus className="size-3.5" />
 Add tag
 </Button>
 </div>
 </Field>
 <Field label="Enforcement">
 <SegmentedControl
 value={enforcement}
 onChange={(v) => setEnforcement(v as typeof enforcement)}
 options={[
 { value: "warn", label: "Warn" },
 { value: "block", label: "Block" },
 ]}
 />
 </Field>
 <Field label="Allowed regions" stacked>
 <div className="flex flex-wrap gap-1.5">
 {ACCOUNT_SETTINGS.policy.allowedRegions.map((r) => (
 <Badge key={r} variant="outline" className="font-mono text-xs">{r}</Badge>
 ))}
 <Button variant="ghost" size="sm">
 <Plus className="size-3.5" />
 Add region
 </Button>
 </div>
 </Field>
 <Field label="Allowed instance families" stacked>
 <div className="flex flex-wrap gap-1.5">
 {ACCOUNT_SETTINGS.policy.allowedInstanceFamilies.map((f) => (
 <Badge key={f} variant="outline" className="font-mono text-xs">{f}</Badge>
 ))}
 </div>
 </Field>
 <Field label="Require encryption at rest">
 <Switch checked={requireEnc} onCheckedChange={setRequireEnc} />
 </Field>
 <Field label="Require WAF on public resources">
 <Switch checked={requireWaf} onCheckedChange={setRequireWaf} />
 </Field>
 </Section>

 {/* Team & access */}
 <TeamAccessSection />

 {/* Notifications */}
 <Section
 icon={Bell}
 title="Notifications"
 description="Where alerts get delivered"
 >
 <Field label="Slack channel">
 <Input
 defaultValue={ACCOUNT_SETTINGS.notifications.slackChannel}
 className="h-7 w-48 text-sm"
 />
 </Field>
 <Field label="Email">
 <Input
 defaultValue={ACCOUNT_SETTINGS.notifications.email}
 className="h-7 w-64 text-sm"
 />
 </Field>
 <Field label="Categories" stacked>
 <div className="grid grid-cols-2 gap-3">
 {(Object.entries(ACCOUNT_SETTINGS.notifications.perCategory) as [string, boolean][]).map(([key, val]) => (
 <div key={key} className="flex items-center justify-between rounded-md border border-border bg-card bg-clip-padding p-2">
 <span className="text-sm capitalize">{key.replace("_", " ")}</span>
 <Switch defaultChecked={val} />
 </div>
 ))}
 </div>
 </Field>
 </Section>

 {/* Budgets & alerts */}
 <Section
 icon={CircleDollarSign}
 title="Budgets & alerts"
 description={`Monthly account budget: $${budget.toLocaleString()}`}
 >
 <Field label="Account-wide monthly budget">
 <div className="flex items-center gap-2">
 <span className="text-sm text-muted-foreground">$</span>
 <Input
 type="number"
 value={budget}
 onChange={(e) => setBudget(Number(e.target.value) || 0)}
 className="h-7 w-32 text-sm tabular-nums"
 />
 </div>
 </Field>
 <Field label="Alert thresholds" stacked>
 <div className="flex flex-wrap gap-1.5">
 {ACCOUNT_SETTINGS.budgets.alertThresholds.map((t) => (
 <Badge key={t} variant="outline" className="text-xs">
 {Math.round(t * 100)}%
 </Badge>
 ))}
 </div>
 </Field>
 </Section>

 <Section
 icon={TriangleAlert}
 title="Disconnect this AWS account"
 description="Mason stops scanning, drift detection, and deploys. Resources stay in AWS untouched."
 action={<Button variant="destructive" size="sm">Disconnect</Button>}
 >
 <p className="text-sm text-muted-foreground">
 Re-authorize anytime by reconnecting the IAM role from the workspace.
 </p>
 </Section>
 </div>
 </motion.div>
 </div>
 )
}

function TeamAccessSection() {
 const [members, setMembers] = useState<IamUser[]>(MOCK_IAM_USERS)

 const setRole = (id: string, role: Role) =>
 setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)))

 const removeMember = (id: string) =>
 setMembers((prev) => prev.filter((m) => m.id !== id))

 const writeCount = members.filter((m) => m.role === "write").length

 return (
 <Section
 icon={Users}
 title="Team & access"
 description={`${members.length} people · roles control what each can change in this account`}
 action={
 <Button variant="secondary" size="sm">
 <UserPlus className="size-4" />
 Invite
 </Button>
 }
 >
 <div className="-mx-4 -my-4 divide-y divide-separator">
 {members.map((u) => {
 const role = ROLE_DEFS.find((r) => r.id === u.role)!
 const isLastWriter = u.role === "write" && writeCount === 1
 return (
 <div
 key={u.id}
 className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 p-3 text-sm"
 >
 <div className="min-w-0">
 <span className="block truncate">{u.name}</span>
 <p className="mt-0.5 truncate text-xs text-muted-foreground">{u.email}</p>
 </div>
 <span className="text-sm text-muted-foreground">Active {u.lastActive}</span>
 <DropdownMenu>
 <DropdownMenuTrigger asChild>
 <Button
 variant="secondary"
 size="sm"
 className="h-7 gap-1.5 px-2 text-xs font-medium"
 >
 {role.label}
 <ChevronDown className="size-3 text-muted-foreground" />
 </Button>
 </DropdownMenuTrigger>
 <DropdownMenuContent align="end" className="w-64">
 <DropdownMenuLabel className="text-xs text-muted-foreground">
 Change role
 </DropdownMenuLabel>
 <DropdownMenuRadioGroup
 value={u.role}
 onValueChange={(v) => {
 if (isLastWriter && v !== "write") return
 setRole(u.id, v as Role)
 }}
 >
 {ROLE_DEFS.map((r) => {
 const disabled = isLastWriter && r.id !== "write"
 return (
 <DropdownMenuRadioItem
 key={r.id}
 value={r.id}
 disabled={disabled}
 className="items-start gap-2 py-2"
 >
 <div className="flex flex-col gap-0.5">
 <span className="text-sm">{r.label}</span>
 <span className="text-xs text-muted-foreground">{r.summary}</span>
 </div>
 </DropdownMenuRadioItem>
 )
 })}
 </DropdownMenuRadioGroup>
 {isLastWriter && (
 <p className="px-2 pb-2 pt-1 text-xs text-muted-foreground">
 An account must have at least one Write user.
 </p>
 )}
 </DropdownMenuContent>
 </DropdownMenu>
 <DropdownMenu>
 <DropdownMenuTrigger asChild>
 <Button
 variant="ghost"
 size="icon"
 className="size-7 text-muted-foreground"
 aria-label={`Member actions for ${u.name}`}
 >
 <MoreHorizontal className="size-4" />
 </Button>
 </DropdownMenuTrigger>
 <DropdownMenuContent align="end" className="w-44">
 <DropdownMenuItem>Resend invite</DropdownMenuItem>
 <DropdownMenuItem>View activity</DropdownMenuItem>
 <DropdownMenuSeparator />
 <DropdownMenuItem
 variant="destructive"
 disabled={isLastWriter}
 onSelect={() => removeMember(u.id)}
 >
 Remove from account
 </DropdownMenuItem>
 </DropdownMenuContent>
 </DropdownMenu>
 </div>
 )
 })}
 </div>

 </Section>
 )
}

