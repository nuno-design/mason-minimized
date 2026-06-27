"use client"

import { DotGridBg } from "@/components/dot-grid-bg"
import { SandboxNavbar } from "@/components/sandbox-navbar"
import { motion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { variantEase, demoCards } from "../data/fixtures"

export function VariantC() {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-background">
      <SandboxNavbar />
      <DotGridBg deadZone={{ width: 760, height: 460 }} />

      <main className="relative z-1 flex flex-1 flex-col items-center justify-center px-10">
        <div className="w-full max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: variantEase }}
            className="mb-8"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Sandbox · Demo apps
            </p>
            <h1 className="mt-2 text-3xl font-light tracking-tight">
              From quick to complex.
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Pick one. Mason will deploy it on the sandbox.
            </p>
          </motion.div>

          <ul className="border-t border-separator">
            {demoCards.map((app, i) => (
              <motion.li
                key={app.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  ease: variantEase,
                  delay: 0.1 + i * 0.07,
                }}
                className="border-b border-separator"
              >
                <button
                  type="button"
                  onClick={(e) => e.preventDefault()}
                  className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-5 py-5 text-left transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                >
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-baseline gap-3">
                      <h3 className="text-xl font-light tracking-tight">
                        {app.name}
                      </h3>
                      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        {app.complexity}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {app.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div
                      aria-hidden
                      className="hidden items-center gap-1 sm:flex"
                    >
                      {[1, 2, 3].map((rank) => (
                        <span
                          key={rank}
                          className={`block h-3 w-1 rounded-full transition-all ${
                            rank <= app.complexityRank
                              ? "bg-foreground/70"
                              : "bg-foreground/12"
                          }`}
                          style={{
                            transformOrigin: "bottom",
                            transform:
                              rank <= app.complexityRank
                                ? `scaleY(${0.5 + rank * 0.25})`
                                : "scaleY(0.5)",
                          }}
                        />
                      ))}
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-foreground" />
                  </div>
                </button>
              </motion.li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  )
}
