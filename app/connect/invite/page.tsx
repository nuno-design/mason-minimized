"use client"

import { ConnectStepper } from "@/components/connect-stepper"
import { DotGridBg } from "@/components/dot-grid-bg"
import { MobileGate } from "@/components/mobile-gate"
import { SandboxNavbar } from "@/components/sandbox-navbar"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MOCK_IAM_USERS } from "@/lib/data/connect-mock"
import { motion } from "framer-motion"
import { ArrowRight, Plus, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

function getInitials(name: string) {
 return name
 .split(" ")
 .map((p) => p[0])
 .join("")
 .toUpperCase()
 .slice(0, 2)
}

export default function ConnectInvitePage() {
 const router = useRouter()

 const [invitees, setInvitees] = useState<string[]>(
 MOCK_IAM_USERS.map((u) => u.id),
 )
 const [emailInput, setEmailInput] = useState("")
 const [extraInvites, setExtraInvites] = useState<{ email: string }[]>([])
 const [awsAccount, setAwsAccount] = useState<string | undefined>(undefined)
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

 function removeInvitee(id: string) {
 setInvitees((prev) => prev.filter((x) => x !== id))
 }

 function removeExtra(email: string) {
 setExtraInvites((prev) => prev.filter((x) => x.email !== email))
 }

 const emailError = (() => {
 const v = emailInput.trim()
 if (!v) return undefined
 if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(v)) {
 return "Enter a valid email address"
 }
 if (extraInvites.some((x) => x.email === v)) return "Already added"
 return undefined
 })()

 function addEmail() {
 const v = emailInput.trim()
 if (!v || emailError) return
 setExtraInvites((prev) => [...prev, { email: v }])
 setEmailInput("")
 }

 const visibleIamUsers = MOCK_IAM_USERS.filter((u) => invitees.includes(u.id))
 const totalRows = visibleIamUsers.length + extraInvites.length

 function openProject() {
 try {
 sessionStorage.setItem("mason_aws_account", "davi-prod")
 } catch {}
 router.push("/account")
 }

 return (
 <MobileGate>
 <main className="relative flex h-svh flex-col overflow-hidden bg-background">
 <DotGridBg deadZone={{ width: 600, height: 760 }} />
 <SandboxNavbar
 onCancel={() => router.push("/account")}
 awsAccount={awsAccount}
 />

 <div className="relative z-1 flex flex-1 justify-center overflow-y-auto px-6 py-10">
 <motion.div
 className="flex w-full max-w-lg flex-col gap-8"
 initial={{ opacity: 0, y: 12 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.35, ease: "easeOut" }}
 >
 <ConnectStepper current="invite" />

 <header>
 <h1 className="text-2xl font-normal tracking-tight">
 Invite your team to Mason
 </h1>
 <p className="mt-1 text-sm text-muted-foreground">
 These IAM users have been active in this account in the last 30
 days. Mason invites are separate from AWS IAM — invitees
 won&apos;t get any AWS permissions from this.
 </p>
 </header>

 <div className="flex flex-col gap-1.5">
 <div className="flex items-center gap-2">
 <Input
 type="email"
 inputMode="email"
 placeholder="Invite by email"
 value={emailInput}
 onChange={(e) => setEmailInput(e.target.value)}
 onKeyDown={(e) => {
 if (e.key === "Enter") {
 e.preventDefault()
 addEmail()
 }
 }}
 aria-invalid={emailError ? true : undefined}
 aria-describedby={emailError ? "invite-email-error" : undefined}
 />
 <Button
 variant="secondary"
 size="sm"
 onClick={addEmail}
 disabled={!emailInput.trim() || Boolean(emailError)}
 >
 <Plus className="size-4" />
 Add
 </Button>
 </div>
 {emailError && (
 <p id="invite-email-error" className="text-xs text-destructive">
 {emailError}
 </p>
 )}
 </div>

 <section className="-mt-4 flex flex-col">
 {extraInvites.map((entry, i) => (
 <InviteRow
 key={entry.email}
 initial={entry.email[0]?.toUpperCase() ?? "?"}
 primary={entry.email}
 secondary="Added manually"
 divider={
 i !== extraInvites.length - 1 ||
 visibleIamUsers.length > 0
 }
 onRemove={() => removeExtra(entry.email)}
 />
 ))}
 {visibleIamUsers.map((u, i) => (
 <InviteRow
 key={u.id}
 initial={getInitials(u.name)}
 primary={u.name}
 secondary={u.email}
 divider={i !== visibleIamUsers.length - 1}
 onRemove={() => removeInvitee(u.id)}
 />
 ))}
 </section>

 {/* Footer CTAs */}
 <div className="flex items-center justify-between gap-3">
 <Button variant="secondary" onClick={openProject}>
 Skip
 </Button>
 <Button onClick={openProject} disabled={totalRows === 0}>
 {totalRows > 0
 ? `Send ${totalRows} invite${totalRows === 1 ? "" : "s"}`
 : "Send invites"}
 <ArrowRight className="size-4" />
 </Button>
 </div>
 </motion.div>
 </div>
 </main>
 </MobileGate>
 )
}

function InviteRow({
 initial,
 primary,
 secondary,
 divider,
 onRemove,
}: {
 initial: string
 primary: string
 secondary: string
 divider: boolean
 onRemove: () => void
}) {
 return (
 <div
 className={`group flex items-center gap-3 py-3 ${
 divider ? "border-b border-separator" : ""
 }`}
 >
 <Avatar size="lg">{initial}</Avatar>
 <div className="flex min-w-0 flex-1 flex-col">
 <span className="truncate text-sm">{primary}</span>
 <span className="truncate text-xs text-muted-foreground">
 {secondary}
 </span>
 </div>
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={onRemove}
 aria-label={`Remove ${primary}`}
 className="text-muted-foreground"
 >
 <X />
 </Button>
 </div>
 )
}
