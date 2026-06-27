"use client"

import { DotGridBg } from "@/components/dot-grid-bg"
import { SandboxNavbar } from "@/components/sandbox-navbar"
import { motion } from "framer-motion"
import { variantEase, demoCards } from "../data/fixtures"

// Asymmetric placement (col-start, col-span, row-start) so the cards
// feel like distinct objects on a canvas rather than a uniform list.
const cardPlacement = [
  "col-start-1 col-span-5 row-start-1",
  "col-start-7 col-span-6 row-start-1 mt-10",
  "col-start-3 col-span-7 row-start-2 mt-4",
] as const

export function VariantE() {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-background">
      <SandboxNavbar />
      <DotGridBg />

      <main className="relative z-1 flex flex-1 flex-col px-12 py-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: variantEase }}
          className="mb-2 flex items-baseline justify-between"
        >
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
              Sandbox · Demo apps
            </p>
            <h1 className="mt-2 text-2xl font-light tracking-tight">
              Three architectures.
            </h1>
          </div>
          <span className="hidden font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:inline">
            click one to deploy →
          </span>
        </motion.div>

        {/* faint connecting lines hinting at infrastructure */}
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-x-12 top-32 -z-0 h-[300px] w-[calc(100%-6rem)] opacity-30"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M 60 80 Q 240 40 420 100 T 800 80"
            stroke="currentColor"
            strokeWidth="0.5"
            strokeDasharray="2 4"
          />
          <path
            d="M 100 220 Q 320 280 540 180 T 900 240"
            stroke="currentColor"
            strokeWidth="0.5"
            strokeDasharray="2 4"
          />
        </svg>

        <div className="relative grid flex-1 grid-cols-12 grid-rows-2 content-start gap-4">
          {demoCards.map((app, i) => (
            <motion.button
              key={app.id}
              type="button"
              onClick={(e) => e.preventDefault()}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                ease: variantEase,
                delay: 0.15 + i * 0.1,
              }}
              className={`group relative flex flex-col gap-4 rounded-md border border-border bg-card/60 p-5 text-left backdrop-blur-md transition-all hover:translate-y-[-2px] hover:border-foreground/40 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${cardPlacement[i]}`}
            >
              {/* corner ticks */}
              <span className="pointer-events-none absolute -top-1 -left-1 size-3 border-t border-l border-foreground/30" />
              <span className="pointer-events-none absolute -top-1 -right-1 size-3 border-t border-r border-foreground/30" />
              <span className="pointer-events-none absolute -bottom-1 -left-1 size-3 border-b border-l border-foreground/30" />
              <span className="pointer-events-none absolute -bottom-1 -right-1 size-3 border-b border-r border-foreground/30" />

              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
                  0{i + 1} / 03
                </span>
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {app.complexity}
                </span>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-background">
                  <app.Icon className="size-5 text-foreground" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-medium tracking-tight">
                    {app.name}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {app.description}
                  </p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </main>
    </div>
  )
}
