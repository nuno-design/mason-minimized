"use client"

import * as React from "react"
import { useTheme } from "next-themes"

import { playClick } from "@/lib/sounds"

export type Density = "compact" | "comfortable" | "roomy"
export type FontSize = "smaller" | "small" | "default" | "large" | "larger"

export type Oklch = { l: number; c: number; h: number }
export type CustomTheme = {
  accent: Oklch
  background: Oklch
  contrast: number
}

// Defaults mirror the Storm theme so users start from a familiar baseline
// and any tweaks they make are layered on top of it.
export const DEFAULT_CUSTOM_THEME: CustomTheme = {
  accent: { l: 93, c: 2, h: 264 },
  background: { l: 34.7, c: 5.8, h: 264 },
  contrast: 50,
}

const FONT_SIZE_PX: Record<FontSize, number> = {
  smaller: 13,
  small: 14,
  default: 16,
  large: 17,
  larger: 18,
}

const DENSITY_SPACING: Record<Density, string> = {
  compact: "0.22rem",
  comfortable: "0.28rem",
  roomy: "0.34rem",
}

// Corner-radius preference. Quantized presets — each maps to a curated --radius
// value so small interactive elements (buttons, switches, segmented control)
// clamp to a full pill at "circular" while cards stay reasonably rectangular.
export type Radius = "boxy" | "default" | "rounded" | "circular"
export const RADIUS_VALUES: Record<Radius, string> = {
  boxy: "0rem",
  default: "0.24rem",
  rounded: "0.5rem",
  circular: "1.25rem",
}
export const RADIUS_OPTIONS: { value: Radius; label: string }[] = [
  { value: "boxy", label: "Boxy" },
  { value: "default", label: "Default" },
  { value: "rounded", label: "Rounded" },
  { value: "circular", label: "Circular" },
]
export const RADIUS_DEFAULT: Radius = "default"

// Density-scale multiplies arbitrary pixel sizes that aren't routed
// through Tailwind's --spacing token (e.g. canvas card widths).
const DENSITY_SCALE: Record<Density, string> = {
  compact: "0.88",
  comfortable: "1.12",
  roomy: "1.32",
}

const STORAGE_KEYS = {
  density: "mason-density-v1",
  fontSize: "mason-font-size-v1",
  clickSound: "mason-click-sound-v1",
  customTheme: "mason-theme-custom-v1",
  avatarImage: "mason-avatar-v1",
  radius: "mason-radius-v1",
}

type PreferencesContextValue = {
  density: Density
  setDensity: (v: Density) => void
  fontSize: FontSize
  setFontSize: (v: FontSize) => void
  clickSound: boolean
  setClickSound: (v: boolean) => void
  customTheme: CustomTheme
  setCustomTheme: (v: CustomTheme | ((prev: CustomTheme) => CustomTheme)) => void
  avatarImage: string | null
  setAvatarImage: (v: string | null) => void
  /** Corner radius preset — drives --radius globally. */
  radius: Radius
  setRadius: (v: Radius) => void
}

const PreferencesContext = React.createContext<PreferencesContextValue | null>(null)

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [density, setDensityState] = React.useState<Density>("comfortable")
  const [fontSize, setFontSizeState] = React.useState<FontSize>("default")
  const [clickSound, setClickSoundState] = React.useState(true)
  const [customTheme, setCustomThemeState] = React.useState<CustomTheme>(DEFAULT_CUSTOM_THEME)
  const [avatarImage, setAvatarImageState] = React.useState<string | null>(null)
  const [radius, setRadiusState] = React.useState<Radius>(RADIUS_DEFAULT)
  const [hydrated, setHydrated] = React.useState(false)

  // Hydrate from localStorage on mount
  React.useEffect(() => {
    try {
      const d = localStorage.getItem(STORAGE_KEYS.density)
      if (d === "compact" || d === "comfortable" || d === "roomy") setDensityState(d)
      const f = localStorage.getItem(STORAGE_KEYS.fontSize)
      if (f && f in FONT_SIZE_PX) setFontSizeState(f as FontSize)
      const c = localStorage.getItem(STORAGE_KEYS.clickSound)
      if (c === "true") setClickSoundState(true)
      else if (c === "false") setClickSoundState(false)
      const t = localStorage.getItem(STORAGE_KEYS.customTheme)
      if (t) {
        const parsed = JSON.parse(t) as CustomTheme
        if (parsed?.accent && parsed?.background && typeof parsed.contrast === "number") {
          setCustomThemeState(parsed)
        }
      }
      const av = localStorage.getItem(STORAGE_KEYS.avatarImage)
      if (av) setAvatarImageState(av)
      const r = localStorage.getItem(STORAGE_KEYS.radius)
      if (r && r in RADIUS_VALUES) setRadiusState(r as Radius)
    } catch {
      // ignore parse errors
    }
    setHydrated(true)
  }, [])

  const setDensity = React.useCallback((v: Density) => {
    setDensityState(v)
    try { localStorage.setItem(STORAGE_KEYS.density, v) } catch {}
  }, [])

  const setFontSize = React.useCallback((v: FontSize) => {
    setFontSizeState(v)
    try { localStorage.setItem(STORAGE_KEYS.fontSize, v) } catch {}
  }, [])

  const setClickSound = React.useCallback((v: boolean) => {
    setClickSoundState(v)
    try { localStorage.setItem(STORAGE_KEYS.clickSound, String(v)) } catch {}
  }, [])

  const setCustomTheme = React.useCallback(
    (v: CustomTheme | ((prev: CustomTheme) => CustomTheme)) => {
      setCustomThemeState((prev) => {
        const next = typeof v === "function" ? v(prev) : v
        try { localStorage.setItem(STORAGE_KEYS.customTheme, JSON.stringify(next)) } catch {}
        return next
      })
    },
    [],
  )

  const setAvatarImage = React.useCallback((v: string | null) => {
    setAvatarImageState(v)
    try {
      if (v) localStorage.setItem(STORAGE_KEYS.avatarImage, v)
      else localStorage.removeItem(STORAGE_KEYS.avatarImage)
    } catch {}
  }, [])

  const setRadius = React.useCallback((v: Radius) => {
    setRadiusState(v)
    try { localStorage.setItem(STORAGE_KEYS.radius, v) } catch {}
  }, [])

  // Apply density attribute + spacing override on <html>
  React.useEffect(() => {
    if (!hydrated) return
    const html = document.documentElement
    html.setAttribute("data-density", density)
    html.style.setProperty("--spacing", DENSITY_SPACING[density])
    html.style.setProperty("--density-scale", DENSITY_SCALE[density])
  }, [density, hydrated])

  // Apply font size on <html>
  React.useEffect(() => {
    if (!hydrated) return
    const html = document.documentElement
    html.setAttribute("data-font-size", fontSize)
    html.style.fontSize = `${FONT_SIZE_PX[fontSize]}px`
  }, [fontSize, hydrated])

  // Apply corner radius on <html>: --radius scales every Tailwind rounded-* utility
  React.useEffect(() => {
    if (!hydrated) return
    document.documentElement.style.setProperty("--radius", RADIUS_VALUES[radius])
    document.documentElement.setAttribute("data-radius", radius)
  }, [radius, hydrated])

  // Click sound: delegated pointerdown on document
  React.useEffect(() => {
    if (!clickSound) return
    function handler(e: PointerEvent) {
      const target = e.target as HTMLElement | null
      if (!target) return
      const interactive = target.closest(
        'button, a[href], [role="button"], [role="menuitem"], [role="tab"], [data-sound]',
      ) as HTMLElement | null
      if (!interactive) return
      if (interactive.hasAttribute("disabled") || interactive.getAttribute("aria-disabled") === "true") {
        return
      }
      playClick()
    }
    document.addEventListener("pointerdown", handler, { passive: true })
    return () => document.removeEventListener("pointerdown", handler)
  }, [clickSound])

  const value: PreferencesContextValue = {
    density,
    setDensity,
    fontSize,
    setFontSize,
    clickSound,
    setClickSound,
    customTheme,
    setCustomTheme,
    avatarImage,
    setAvatarImage,
    radius,
    setRadius,
  }

  return (
    <PreferencesContext.Provider value={value}>
      <CustomThemeApplier customTheme={customTheme} hydrated={hydrated} />
      {children}
    </PreferencesContext.Provider>
  )
}

function CustomThemeApplier({
  customTheme,
  hydrated,
}: {
  customTheme: CustomTheme
  hydrated: boolean
}) {
  const { resolvedTheme } = useTheme()
  React.useEffect(() => {
    if (!hydrated) return
    applyCustomTheme((resolvedTheme as never) ?? "aqua", customTheme)
  }, [resolvedTheme, customTheme, hydrated])
  return null
}

export function usePreferences() {
  const ctx = React.useContext(PreferencesContext)
  if (!ctx) throw new Error("usePreferences must be used within a PreferencesProvider")
  return ctx
}

export const FONT_SIZE_OPTIONS: { value: FontSize; label: string }[] = [
  { value: "smaller", label: "Smaller" },
  { value: "small", label: "Small" },
  { value: "default", label: "Default" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
]

const CUSTOM_VARS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--border",
  "--input",
  "--ring",
  "--sidebar",
  "--sidebar-foreground",
  "--sidebar-primary",
  "--sidebar-primary-foreground",
  "--sidebar-accent",
  "--sidebar-accent-foreground",
  "--sidebar-border",
  "--sidebar-ring",
] as const

export function formatOklch(v: Oklch) {
  return `oklch(${(v.l / 100).toFixed(4)} ${(v.c / 100).toFixed(4)} ${v.h.toFixed(2)})`
}

export function formatLchLabel(v: Oklch) {
  return `LCH(${v.l.toFixed(3)}% ${v.c.toFixed(3)} ${v.h.toFixed(3)})`
}

function clampL(l: number) {
  return Math.max(0, Math.min(100, l))
}

function applyCustomTheme(theme: string | undefined, custom: CustomTheme) {
  const html = document.documentElement
  if (theme !== "custom") {
    for (const v of CUSTOM_VARS) html.style.removeProperty(v)
    return
  }
  const { accent, background, contrast } = custom
  const bgL = background.l
  const bgIsDark = bgL < 50
  const offset = (delta: number) => (bgIsDark ? delta : -delta)
  // contrast 0..100 expands the lightness deltas of every derivative token
  const k = 0.4 + (contrast / 100) * 1.6 // 0.4× at 0, 2× at 100
  const fgDelta = 30 + (contrast / 100) * 50
  const fgL = clampL(bgL + offset(fgDelta))
  const muted: Oklch = { l: clampL(bgL + offset(6 * k)), c: background.c, h: background.h }
  const mutedFg: Oklch = { l: clampL(bgL + offset(fgDelta * 0.6)), c: background.c, h: background.h }
  const card: Oklch = { l: clampL(bgL + offset(2 * k)), c: background.c, h: background.h }
  const popover: Oklch = { l: clampL(bgL + offset(3 * k)), c: background.c, h: background.h }
  const secondary: Oklch = { l: clampL(bgL + offset(5 * k)), c: background.c, h: background.h }
  const border: Oklch = { l: clampL(bgL + offset(9 * k)), c: background.c, h: background.h }
  const accentFg: Oklch = bgIsDark ? { l: 15, c: 0, h: accent.h } : { l: 95, c: 0, h: accent.h }
  const fg: Oklch = { l: fgL, c: background.c * 0.5, h: background.h }

  const set = (name: string, v: Oklch) => html.style.setProperty(name, formatOklch(v))
  set("--background", background)
  set("--foreground", fg)
  set("--card", card)
  set("--card-foreground", fg)
  set("--popover", popover)
  set("--popover-foreground", fg)
  set("--primary", accent)
  set("--primary-foreground", accentFg)
  set("--secondary", secondary)
  set("--secondary-foreground", fg)
  set("--muted", muted)
  set("--muted-foreground", mutedFg)
  set("--accent", accent)
  set("--accent-foreground", accentFg)
  set("--border", border)
  set("--input", border)
  set("--ring", accent)
  // Sidebar tokens — derived to keep contrast consistent with the rest of the theme
  set("--sidebar", { l: clampL(bgL + offset(-2 * k)), c: background.c, h: background.h })
  set("--sidebar-foreground", mutedFg)
  set("--sidebar-primary", secondary)
  set("--sidebar-primary-foreground", fg)
  set("--sidebar-accent", { l: clampL(bgL + offset(7 * k)), c: background.c, h: background.h })
  set("--sidebar-accent-foreground", fg)
  set("--sidebar-border", border)
  set("--sidebar-ring", accent)
}
