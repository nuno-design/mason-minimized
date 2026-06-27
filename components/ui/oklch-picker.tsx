"use client"

import * as React from "react"
import { Pipette } from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { type Oklch, formatLchLabel, formatOklch } from "@/lib/preferences"
import { cn } from "@/lib/utils"

const SQUARE_SIZE = 220
const HUE_SIZE = 220

type Props = {
  value: Oklch
  onChange: (next: Oklch) => void
  className?: string
}

export function OklchPicker({ value, onChange, className }: Props) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-7 w-full items-center justify-between gap-2 rounded-md border border-border bg-background px-2 text-xs tabular-nums hover:bg-foreground/4",
            className,
          )}
        >
          <span className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-4 shrink-0 rounded-sm border border-border"
              style={{ background: formatOklch(value) }}
            />
            <Pipette className="size-3.5 text-muted-foreground" />
            <span>{formatLchLabel(value)}</span>
          </span>
          <span className="text-muted-foreground">⇅</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto gap-3 p-3">
        <div className="flex gap-3">
          <ChromaHueSquare value={value} onChange={onChange} />
          <LightnessSlider value={value} onChange={onChange} />
        </div>
        <div className="flex gap-2 text-[11px] tabular-nums text-muted-foreground">
          <NumericField label="L" value={value.l} max={100} step={0.1} onChange={(l) => onChange({ ...value, l })} />
          <NumericField label="C" value={value.c} max={40} step={0.1} onChange={(c) => onChange({ ...value, c })} />
          <NumericField label="H" value={value.h} max={360} step={1} onChange={(h) => onChange({ ...value, h })} />
        </div>
      </PopoverContent>
    </Popover>
  )
}

function ChromaHueSquare({ value, onChange }: { value: Oklch; onChange: (v: Oklch) => void }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = React.useState(false)

  const update = React.useCallback(
    (clientX: number, clientY: number) => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
      onChange({ ...value, h: x * 360, c: (1 - y) * 40 })
    },
    [onChange, value],
  )

  React.useEffect(() => {
    if (!dragging) return
    const move = (e: MouseEvent) => update(e.clientX, e.clientY)
    const up = () => setDragging(false)
    window.addEventListener("mousemove", move)
    window.addEventListener("mouseup", up)
    return () => {
      window.removeEventListener("mousemove", move)
      window.removeEventListener("mouseup", up)
    }
  }, [dragging, update])

  const cursorX = (value.h / 360) * SQUARE_SIZE
  const cursorY = (1 - value.c / 40) * SQUARE_SIZE

  // Background: hue across X, chroma up the Y at fixed lightness
  const bg = `linear-gradient(to top, oklch(${value.l / 100} 0 ${value.h}), oklch(${value.l / 100} 0.4 ${value.h})),
    linear-gradient(to right, oklch(${value.l / 100} 0.4 0), oklch(${value.l / 100} 0.4 60), oklch(${value.l / 100} 0.4 120), oklch(${value.l / 100} 0.4 180), oklch(${value.l / 100} 0.4 240), oklch(${value.l / 100} 0.4 300), oklch(${value.l / 100} 0.4 360))`

  return (
    <div
      ref={ref}
      className="relative shrink-0 cursor-crosshair rounded-md border border-border"
      style={{
        width: SQUARE_SIZE,
        height: SQUARE_SIZE,
        background: `linear-gradient(to bottom, transparent, oklch(${value.l / 100} 0 ${value.h})),
          linear-gradient(to right, oklch(${value.l / 100} 0.4 0), oklch(${value.l / 100} 0.4 60), oklch(${value.l / 100} 0.4 120), oklch(${value.l / 100} 0.4 180), oklch(${value.l / 100} 0.4 240), oklch(${value.l / 100} 0.4 300), oklch(${value.l / 100} 0.4 360))`,
      }}
      onMouseDown={(e) => {
        setDragging(true)
        update(e.clientX, e.clientY)
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
        style={{ left: cursorX, top: cursorY }}
      />
    </div>
  )
}

function LightnessSlider({ value, onChange }: { value: Oklch; onChange: (v: Oklch) => void }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = React.useState(false)

  const update = React.useCallback(
    (clientY: number) => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
      onChange({ ...value, l: (1 - y) * 100 })
    },
    [onChange, value],
  )

  React.useEffect(() => {
    if (!dragging) return
    const move = (e: MouseEvent) => update(e.clientY)
    const up = () => setDragging(false)
    window.addEventListener("mousemove", move)
    window.addEventListener("mouseup", up)
    return () => {
      window.removeEventListener("mousemove", move)
      window.removeEventListener("mouseup", up)
    }
  }, [dragging, update])

  const cursorY = (1 - value.l / 100) * HUE_SIZE

  return (
    <div
      ref={ref}
      className="relative w-5 shrink-0 cursor-ns-resize rounded-md border border-border"
      style={{
        height: HUE_SIZE,
        background: `linear-gradient(to top, oklch(0 ${value.c / 100} ${value.h}), oklch(0.5 ${value.c / 100} ${value.h}), oklch(1 ${value.c / 100} ${value.h}))`,
      }}
      onMouseDown={(e) => {
        setDragging(true)
        update(e.clientY)
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-x-1 h-1.5 -translate-y-1/2 rounded-sm border-2 border-white shadow"
        style={{ top: cursorY }}
      />
    </div>
  )
}

function NumericField({
  label,
  value,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  return (
    <label className="flex flex-1 items-center gap-1 rounded-md border border-border bg-background px-1.5">
      <span className="text-muted-foreground">{label}</span>
      <input
        type="number"
        className="h-6 w-full bg-transparent text-right text-foreground tabular-nums outline-none"
        value={Number(value.toFixed(2))}
        min={0}
        max={max}
        step={step}
        onChange={(e) => {
          const raw = Number(e.target.value)
          if (Number.isNaN(raw)) return
          onChange(Math.max(0, Math.min(max, raw)))
        }}
      />
    </label>
  )
}
