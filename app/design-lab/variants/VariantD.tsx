"use client"

import { DotGridBg } from "@/components/dot-grid-bg"
import { SandboxNavbar } from "@/components/sandbox-navbar"
import { motion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { variantEase, demoCards } from "../data/fixtures"

export function VariantD() {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-background">
      <SandboxNavbar />
      <DotGridBg />

      <main className="relative z-1 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: variantEase }}
        >
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
            Sandbox · 01
          </p>
          <h1 className="mt-3 text-[clamp(2.25rem,4.6vw,3.75rem)] font-light leading-[0.98] tracking-tight">
            Pick a stack.
            <br />
            <span className="italic text-muted-foreground">
              Mason will build it.
            </span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            Each demo provisions a real AWS architecture end-to-end on the
            sandbox — VPC, networking, compute, storage, the works. You watch.
          </p>
        </motion.div>

        <div className="space-y-1.5">
          {demoCards.map((app, i) => (
            <motion.button
              key={app.id}
              type="button"
              onClick={(e) => e.preventDefault()}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: 0.5,
                ease: variantEase,
                delay: 0.25 + i * 0.07,
              }}
              className="group flex w-full items-center gap-5 rounded-md border border-border/60 bg-card/40 px-5 py-4 text-left backdrop-blur-md transition-all hover:translate-x-0.5 hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                0{i + 1}
              </span>
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-background">
                <app.Icon className="size-4 text-foreground" strokeWidth={1.5} />
              </div>
              <div className="flex min-w-0 flex-1 items-baseline gap-3">
                <h3 className="text-base font-medium tracking-tight">
                  {app.name}
                </h3>
                <span className="hidden text-sm text-muted-foreground sm:inline">
                  {app.description}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {app.complexity}
                </span>
                <ArrowRight className="size-4 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-foreground" />
              </div>
            </motion.button>
          ))}
        </div>
      </main>
    </div>
  )
}
