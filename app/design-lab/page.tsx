"use client"

import { useEffect, useState } from "react"
import { FeedbackOverlay } from "./FeedbackOverlay"
import { VariantA } from "./variants/VariantA"
import { VariantB } from "./variants/VariantB"
import { VariantC } from "./variants/VariantC"
import { VariantD } from "./variants/VariantD"
import { VariantE } from "./variants/VariantE"
import { variantMeta } from "./data/fixtures"

const VARIANTS = [
  { id: "A" as const, Component: VariantA },
  { id: "B" as const, Component: VariantB },
  { id: "C" as const, Component: VariantC },
  { id: "D" as const, Component: VariantD },
  { id: "E" as const, Component: VariantE },
]

type VariantId = (typeof VARIANTS)[number]["id"]

export default function DesignLabPage() {
  const [active, setActive] = useState<VariantId>("A")

  useEffect(() => {
    function onScroll() {
      const sections = VARIANTS.map((v) => ({
        id: v.id,
        el: document.getElementById(`variant-${v.id}`),
      })).filter((s): s is { id: VariantId; el: HTMLElement } => !!s.el)

      const viewportMid = window.scrollY + window.innerHeight * 0.4
      let current: VariantId = sections[0]?.id ?? "A"
      for (const s of sections) {
        if (s.el.offsetTop <= viewportMid) current = s.id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-separator bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <span className="rounded-sm border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Design Lab
            </span>
            <span className="text-sm">
              <span className="text-muted-foreground">Target:</span>{" "}
              <code className="font-mono text-xs">app/demo/page.tsx</code>
            </span>
          </div>

          <nav className="flex items-center gap-1">
            {VARIANTS.map((v) => (
              <a
                key={v.id}
                href={`#variant-${v.id}`}
                className={`rounded-sm px-2.5 py-1 font-mono text-xs transition ${
                  active === v.id
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {v.id}
              </a>
            ))}
          </nav>

        </div>
      </header>

      <section className="mx-auto max-w-[1400px] px-6 pt-12 pb-8">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          DemoPage redesign · 5 variants
        </p>
        <h1 className="mt-2 text-3xl font-light tracking-tight">
          Five takes on the demo picker.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Each variant is a different bet on hierarchy, narrative, and personality
          — same primitives, theme tokens, DotGridBg, and SandboxNavbar at the
          top. Click <strong className="font-medium text-foreground">Add Feedback</strong> in
          the bottom-right to leave pinned comments. Variants render at native
          fidelity below, ~720&nbsp;px tall.
        </p>
      </section>

      <main className="mx-auto max-w-[1400px] space-y-16 px-6 pb-24">
        {VARIANTS.map(({ id, Component }) => {
          const meta = variantMeta[id]
          return (
            <section key={id} id={`variant-${id}`} className="scroll-mt-20">
              <div className="mb-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-2xl font-light text-muted-foreground">
                    {id}
                  </span>
                  <h2 className="text-xl font-medium tracking-tight">
                    {meta.title}
                  </h2>
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {meta.subtitle}
                  </span>
                </div>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  {meta.rationale}
                </p>
              </div>

              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                {meta.diff.split(" · ").map((d) => (
                  <span
                    key={d}
                    className="rounded-sm border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                  >
                    {d}
                  </span>
                ))}
              </div>

              <div
                data-variant={id}
                className="relative h-[720px] w-full overflow-hidden rounded-md border border-border shadow-[0_1px_0_rgba(255,255,255,0.04)_inset]"
              >
                <Component />
              </div>
            </section>
          )
        })}
      </main>

      <footer className="border-t border-separator">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-6 text-sm text-muted-foreground">
          <span className="font-mono">design-lab · demo · v1</span>
          <span>Click Add Feedback (↘) to leave pinned comments.</span>
        </div>
      </footer>

      <FeedbackOverlay targetName="DemoPage" />
    </div>
  )
}
