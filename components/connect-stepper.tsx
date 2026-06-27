"use client"

import { Check } from "lucide-react"

const STEPS = [
 { id: "authorize", label: "Authorize" },
 { id: "scan", label: "Scan" },
 { id: "invite", label: "Invite Team" },
] as const

export type ConnectStepId = (typeof STEPS)[number]["id"]

export function ConnectStepper({ current }: { current: ConnectStepId }) {
 const currentIdx = STEPS.findIndex((s) => s.id === current)
 return (
 <div className="flex w-full items-center gap-2 py-3 text-sm">
 {STEPS.map((s, i) => {
 const isCurrent = i === currentIdx
 const isComplete = i < currentIdx
 return (
 <div key={s.id} className="flex items-center gap-2">
 <span
 className={`flex size-5 shrink-0 items-center justify-center rounded-full text-sm tabular-nums ${
 isCurrent
 ? "bg-primary text-primary-foreground"
 : isComplete
 ? "bg-primary text-primary-foreground"
 : "border border-border bg-muted bg-clip-padding text-muted-foreground"
 }`}
 >
 {isComplete ? <Check className="size-3" /> : i + 1}
 </span>
 <span
 className={`whitespace-nowrap ${
 isCurrent
 ? "text-foreground"
 : isComplete
 ? "text-foreground"
 : "text-muted-foreground"
 }`}
 >
 {s.label}
 </span>
 {i < STEPS.length - 1 && (
 <span
 className={`h-px w-8 ${
 isComplete ? "bg-primary" : "bg-border"
 }`}
 />
 )}
 </div>
 )
 })}
 </div>
 )
}
