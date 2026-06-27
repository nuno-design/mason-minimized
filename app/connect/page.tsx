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
import {
 Tooltip,
 TooltipContent,
 TooltipTrigger,
} from "@/components/ui/tooltip"
import {
 MOCK_MASON_AWS_ACCOUNT,
 makeExternalId,
} from "@/lib/data/connect-mock"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import {
 ArrowUpRight,
 Check,
 ChevronDown,
 Eye,
 HelpCircle,
 KeyRound,
 Lock,
 Settings2,
 ShieldCheck,
} from "lucide-react"
import { useRouter } from "next/navigation"

const READ_HIGHLIGHTS = [
 "View VPCs, EC2, ECS, RDS, S3, IAM, Lambda, CloudWatch",
 "Used continuously to keep Mason in sync with your infra",
]

const WRITE_HIGHLIGHTS = [
 "Create / modify / delete only the same services",
 "Restricted to resources tagged managed-by: mason",
]

const TRUST_BADGES = [
 { Icon: ShieldCheck, label: "SOC 2 Type II" },
 { Icon: ShieldCheck, label: "ISO 27001" },
 { Icon: Lock, label: "GDPR & CCPA" },
 { Icon: KeyRound, label: "TLS 1.3 in transit" },
]

export default function ConnectPage() {
 const router = useRouter()
 const externalId = makeExternalId()

 function openAws() {
 router.push("/connect/aws-console")
 }

 return (
 <MobileGate>
 <main className="relative flex h-svh flex-col overflow-hidden bg-background">
 <DotGridBg deadZone={{ width: 560, height: 700 }} />
 <SandboxNavbar onCancel={() => router.back()} />

 <div className="relative z-1 flex flex-1 justify-center overflow-y-auto px-6 py-10">
 <motion.div
 className="flex w-full max-w-lg flex-col gap-8"
 initial={{ opacity: 0, y: 12 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.35, ease: "easeOut" }}
 >
 <ConnectStepper current="authorize" />

 <header>
 <h1 className="text-2xl font-normal tracking-tight">
 Authorize Mason on AWS
 </h1>
 <p className="mt-1 text-sm text-muted-foreground">
 Click below to open AWS and authorize the MasonInfraRole. Mason
 starts scanning right away — and you can revoke access from IAM
 anytime.
 </p>
 </header>

 {/* FAQ-style disclosures */}
 <section>
 <FaqRow question="What can Mason do in my AWS account?">
 <div className="grid gap-3">
 <CapabilityBlock
 Icon={Eye}
 title="Read access"
 subtitle="Always on"
 items={READ_HIGHLIGHTS}
 />
 <CapabilityBlock
 Icon={Settings2}
 title="Provisioning"
 subtitle="Used on your action"
 items={WRITE_HIGHLIGHTS}
 />
 </div>
 </FaqRow>
 <FaqRow question="Is my data secure?">
 <div className="rounded-md border border-border bg-card bg-clip-padding shadow-sm p-4">
 <p className="text-sm text-muted-foreground">
 Mason is independently audited and certified. Your AWS
 credentials never leave AWS — Mason connects via a scoped
 IAM role you control.
 </p>
 <div className="mt-3 grid gap-x-4 gap-y-2 text-sm text-muted-foreground sm:grid-cols-2">
 {TRUST_BADGES.map(({ Icon, label }) => (
 <span
 key={label}
 className="inline-flex items-center gap-1.5"
 >
 <Icon className="size-4 text-foreground/70" />
 {label}
 </span>
 ))}
 </div>
 </div>
 </FaqRow>
 <FaqRow question="How do I revoke access?" last>
 <div className="rounded-md border border-border bg-card bg-clip-padding p-4 text-sm text-muted-foreground">
 Delete{" "}
 <span className="font-mono text-foreground">
 MasonInfraRole
 </span>{" "}
 from your AWS IAM console at any time. Mason detects the
 revocation within seconds and stops all reads and writes. You
 can also pause Mason from Settings without revoking the role.
 </div>
 </FaqRow>
 </section>

 {/* Role identity card */}
 <section className="rounded-lg border border-border bg-card bg-clip-padding shadow-sm p-4">
 <div className="flex items-center justify-between gap-3">
 <div className="font-mono text-xs">
 MasonInfraRole
 </div>
 <span className="rounded-sm bg-muted p-1 font-mono text-xs">
 IAM Role
 </span>
 </div>
 <div className="mt-3 flex flex-col gap-1.5 text-sm text-muted-foreground">
 <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
 <span>Trust:</span>
 <span className="text-foreground">AssumeRole</span>
 <span>from</span>
 <span className="font-mono text-foreground">
 {MOCK_MASON_AWS_ACCOUNT}
 </span>
 <span>(Mason)</span>
 <Tooltip>
 <TooltipTrigger asChild>
 <button
 type="button"
 className="inline-flex items-center text-muted-foreground hover:text-foreground"
 aria-label="What is ExternalId?"
 >
 <HelpCircle className="size-3.5" />
 </button>
 </TooltipTrigger>
 <TooltipContent className="max-w-[280px]">
 ExternalId prevents the &quot;confused deputy&quot;
 problem — another AWS customer can&apos;t trick Mason into
 accessing your account because they don&apos;t know your
 unique ExternalId.
 </TooltipContent>
 </Tooltip>
 </div>
 <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
 <span>ExternalId:</span>
 <span className="font-mono text-foreground">
 {externalId}
 </span>
 </div>
 </div>
 </section>

 {/* Primary CTA */}
 <motion.div
 whileTap={{ scale: 0.97 }}
 transition={{ type: "spring", stiffness: 500, damping: 30 }}
 >
 <Button className="w-full" onClick={openAws}>
 Open AWS to authorize
 <ArrowUpRight className="size-4" />
 </Button>
 </motion.div>
 </motion.div>
 </div>
 </main>
 </MobileGate>
 )
}

function FaqRow({
 question,
 hint,
 children,
 last,
}: {
 question: string
 hint?: string
 children: React.ReactNode
 last?: boolean
}) {
 return (
 <Collapsible className={last ? "" : "border-b border-separator"}>
 <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 py-3 text-left text-sm text-muted-foreground transition-colors hover:text-foreground">
 <span className="flex items-center gap-2 text-foreground">
 <span className="">{question}</span>
 {hint && (
 <span className="text-sm text-muted-foreground">{hint}</span>
 )}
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
 <CollapsibleContent className="pb-4">
 {children}
 </CollapsibleContent>
 </Collapsible>
 )
}

function CapabilityBlock({
 Icon,
 title,
 subtitle,
 items,
}: {
 Icon: React.ComponentType<{ className?: string }>
 title: string
 subtitle: string
 items: string[]
}) {
 return (
 <div className="flex flex-col gap-2 rounded-md border border-border bg-card bg-clip-padding shadow-sm p-3">
 <div className="flex items-start gap-2">
 <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
 <div className="flex flex-col gap-0.5">
 <span className="text-sm">{title}</span>
 <span className="text-xs text-muted-foreground">{subtitle}</span>
 </div>
 </div>
 <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
 {items.map((item, i) => (
 <li key={i} className="flex items-start gap-1.5">
 <Check className="mt-0.5 size-3 shrink-0 text-primary" />
 <span>{item}</span>
 </li>
 ))}
 </ul>
 </div>
 )
}
