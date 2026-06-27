"use client"

import { DotGridBg } from "@/components/dot-grid-bg"
import { SandboxNavbar } from "@/components/sandbox-navbar"
import { motion } from "framer-motion"
import { ArrowRight, Sparkles } from "lucide-react"
import { variantEase, demoCards } from "../data/fixtures"

const featured = demoCards[0]
const alternates = demoCards.slice(1)

function complexityDots(rank: 1 | 2 | 3) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`complexity ${rank} of 3`}>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`block h-1 w-1 rounded-full ${
            i <= rank ? "bg-foreground/70" : "bg-foreground/15"
          }`}
        />
      ))}
    </span>
  )
}

export function VariantA() {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-background">
      <SandboxNavbar />
      <DotGridBg deadZone={{ width: 720, height: 520 }} />

      <main className="relative z-1 flex flex-1 flex-col items-center justify-center px-10 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: variantEase }}
          className="mb-8 text-center"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Sandbox · Pick a demo
          </p>
          <h1 className="mt-2 text-3xl font-light tracking-tight">
            Watch Mason deploy a real stack.
          </h1>
        </motion.div>

        <motion.button
          type="button"
          onClick={(e) => e.preventDefault()}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: variantEase, delay: 0.1 }}
          className="group relative mx-auto flex w-full max-w-2xl items-stretch gap-5 overflow-hidden rounded-md border border-border bg-card/70 p-6 text-left backdrop-blur-md transition-colors hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <div className="flex size-14 shrink-0 items-center justify-center rounded-md border border-border bg-background">
            <featured.Icon className="size-6 text-foreground" strokeWidth={1.5} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  <Sparkles className="size-2.5" /> Recommended
                </span>
                {complexityDots(featured.complexityRank)}
              </div>
              <h2 className="mt-2.5 text-xl font-medium tracking-tight">
                {featured.name}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {featured.description}
              </p>
            </div>
          </div>
          <ArrowRight className="my-auto size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
        </motion.button>

        <div className="mx-auto mt-3 grid w-full max-w-2xl grid-cols-2 gap-3">
          {alternates.map((app, i) => (
            <motion.button
              key={app.id}
              type="button"
              onClick={(e) => e.preventDefault()}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                ease: variantEase,
                delay: 0.2 + i * 0.07,
              }}
              className="group flex items-center gap-3 rounded-md border border-border/70 bg-card/40 p-4 text-left backdrop-blur-md transition-colors hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                <app.Icon className="size-4 text-foreground" strokeWidth={1.5} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{app.name}</span>
                  {complexityDots(app.complexityRank)}
                </div>
                <span className="truncate text-sm text-muted-foreground">
                  {app.description}
                </span>
              </div>
              <ArrowRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </motion.button>
          ))}
        </div>
      </main>
    </div>
  )
}
