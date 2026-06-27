"use client"

import { DotGridBg } from "@/components/dot-grid-bg"
import { SandboxNavbar } from "@/components/sandbox-navbar"
import { motion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { variantEase, demoCards } from "../data/fixtures"

// Each card gets its own chrome treatment so complexity reads visually,
// not just textually.
const cardChrome = {
  simple:
    "bg-card border-border/60",
  medium:
    "bg-card border-border [box-shadow:inset_3px_0_0_var(--accent)]",
  complex:
    "bg-card/70 border-border backdrop-blur-md before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_top_right,var(--accent)_0%,transparent_60%)] before:opacity-25",
} as const

export function VariantB() {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-background">
      <SandboxNavbar />
      <DotGridBg />

      <main className="relative z-1 flex flex-1 flex-col items-center justify-center px-10 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: variantEase }}
          className="mb-9 text-center"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Sandbox
          </p>
          <h1 className="mt-2 text-3xl font-light tracking-tight">
            Pick a stack.
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Mason will provision and deploy it end-to-end.
          </p>
        </motion.div>

        <div className="grid w-full max-w-4xl grid-cols-3 gap-3">
          {demoCards.map((app, i) => (
            <motion.button
              key={app.id}
              type="button"
              onClick={(e) => e.preventDefault()}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                ease: variantEase,
                delay: 0.1 + i * 0.08,
              }}
              className={`group relative isolate flex h-[260px] flex-col justify-between overflow-hidden rounded-md border p-5 text-left transition-all hover:translate-y-[-2px] hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${cardChrome[app.complexity]}`}
            >
              {/* corner ticks for the complex card */}
              {app.complexity === "complex" && (
                <>
                  <span className="pointer-events-none absolute top-2 left-2 size-2 border-t border-l border-foreground/30" />
                  <span className="pointer-events-none absolute top-2 right-2 size-2 border-t border-r border-foreground/30" />
                  <span className="pointer-events-none absolute bottom-2 left-2 size-2 border-b border-l border-foreground/30" />
                  <span className="pointer-events-none absolute bottom-2 right-2 size-2 border-b border-r border-foreground/30" />
                </>
              )}

              <div className="relative">
                <div className="flex items-center justify-between">
                  <div className="flex size-9 items-center justify-center rounded-md border border-border bg-background">
                    <app.Icon className="size-4 text-foreground" strokeWidth={1.5} />
                  </div>
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {app.complexity}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-medium tracking-tight">
                  {app.name}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {app.description}
                </p>
              </div>

              <div className="relative flex items-center justify-between">
                <div className="flex gap-1" aria-hidden>
                  {[1, 2, 3].map((rank) => (
                    <span
                      key={rank}
                      className={`block h-0.5 w-5 rounded-full ${
                        rank <= app.complexityRank
                          ? "bg-foreground/70"
                          : "bg-foreground/15"
                      }`}
                    />
                  ))}
                </div>
                <span className="flex items-center gap-1 text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                  Deploy
                  <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </main>
    </div>
  )
}
