"use client"

import { motion } from "framer-motion"
import { Check, Palette, Type, Volume2 } from "lucide-react"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

import { OklchPicker } from "@/components/ui/oklch-picker"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Switch } from "@/components/ui/switch"
import { Field, Section } from "@/components/ui/section"
import { THEMES } from "@/components/theme-provider"
import { themeLabel } from "@/lib/data/user-mock"
import {
  FONT_SIZE_OPTIONS,
  RADIUS_OPTIONS,
  formatOklch,
  usePreferences,
  type Radius,
} from "@/lib/preferences"

import { SettingsPageHeader, SettingsPageShell } from "./_page-header"


export function CustomizationTab() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const {
    density,
    setDensity,
    fontSize,
    setFontSize,
    clickSound,
    setClickSound,
    customTheme,
    setCustomTheme,
    radius,
    setRadius,
  } = usePreferences()
  const [monoTabular, setMonoTabular] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const isCustom = mounted && theme === "custom"

  return (
    <SettingsPageShell>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <SettingsPageHeader
          title="Customization"
          description="Tune how Mason looks and feels"
        />

        <div className="space-y-6">
          <Section
            icon={Palette}
            title="Interface theme"
            description="Select or customize your interface color scheme"
          >
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((name) => {
                const isActive = mounted && theme === name
                const isCustomCard = name === "custom"
                // Scope each swatch to the theme's own class so it pulls the
                // real --background / --foreground / --primary tokens from
                // globals.css instead of relying on hardcoded hex previews.
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setTheme(name)}
                    className={`group relative flex flex-col gap-2 rounded-md border p-2 text-left transition-colors ${
                      isActive
                        ? "border-foreground/30 bg-muted"
                        : "border-border hover:border-foreground/20"
                    }`}
                  >
                    <div
                      className={isCustomCard ? "" : name}
                      style={isCustomCard ? undefined : { isolation: "isolate" }}
                    >
                      <div
                        className="relative h-14 w-full overflow-hidden rounded-sm border border-border"
                        style={
                          isCustomCard
                            ? { background: formatOklch(customTheme.background) }
                            : { background: "var(--background)" }
                        }
                      >
                        <div
                          className="absolute left-2 top-2 h-1.5 w-12 rounded-full"
                          style={{
                            background: isCustomCard
                              ? formatOklch({ l: customTheme.background.l + (customTheme.background.l < 50 ? 60 : -60), c: 0, h: customTheme.background.h })
                              : "var(--foreground)",
                          }}
                        />
                        <div
                          className="absolute left-2 top-5 h-1 w-8 rounded-full opacity-60"
                          style={{
                            background: isCustomCard
                              ? formatOklch({ l: customTheme.background.l + (customTheme.background.l < 50 ? 60 : -60), c: 0, h: customTheme.background.h })
                              : "var(--foreground)",
                          }}
                        />
                        <div
                          className="absolute bottom-2 right-2 size-3 rounded-full"
                          style={{
                            background: isCustomCard
                              ? formatOklch(customTheme.accent)
                              : "var(--primary)",
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">{themeLabel(name)}</span>
                      {isActive && <Check className="size-3.5 text-foreground" />}
                    </div>
                  </button>
                )
              })}
            </div>
          </Section>

          {isCustom && (
            <Section
              icon={Palette}
              title="Custom theme"
              description="Live OKLCH editor — applied across the app"
            >
              <Field label="Accent">
                <OklchPicker
                  value={customTheme.accent}
                  onChange={(accent) => setCustomTheme((prev) => ({ ...prev, accent }))}
                />
              </Field>
              <Field label="Background">
                <OklchPicker
                  value={customTheme.background}
                  onChange={(background) => setCustomTheme((prev) => ({ ...prev, background }))}
                />
              </Field>
              <Field label="Contrast">
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={customTheme.contrast}
                    onChange={(e) =>
                      setCustomTheme((prev) => ({ ...prev, contrast: Number(e.target.value) }))
                    }
                    className="h-1 flex-1 appearance-none rounded-full bg-muted accent-primary"
                  />
                  <span className="w-10 text-right text-sm tabular-nums text-muted-foreground">
                    {customTheme.contrast}
                  </span>
                </div>
              </Field>
            </Section>
          )}

          <Section
            icon={Type}
            title="Display"
            description="Density, font size, motion, and number rendering"
          >
            <Field label="Density">
              <SegmentedControl
                value={density}
                onChange={(v) => setDensity(v as typeof density)}
                options={[
                  { value: "compact", label: "Compact" },
                  { value: "comfortable", label: "Comfortable" },
                  { value: "roomy", label: "Roomy" },
                ]}
              />
            </Field>
            <Field label="Font size">
              <SegmentedControl
                value={fontSize}
                onChange={(v) => setFontSize(v as typeof fontSize)}
                options={FONT_SIZE_OPTIONS}
              />
            </Field>
            <Field label="Corner radius">
              <SegmentedControl
                value={radius}
                onChange={(v) => setRadius(v as Radius)}
                options={RADIUS_OPTIONS}
              />
            </Field>
            <Field label="Tabular numerals">
              <Switch checked={monoTabular} onCheckedChange={setMonoTabular} />
            </Field>
            <Field label="Reduced motion">
              <Switch checked={reducedMotion} onCheckedChange={setReducedMotion} />
            </Field>
          </Section>

          <Section
            icon={Volume2}
            title="Sound"
            description="Audio feedback for interactions"
          >
            <Field label="Mouse click sound">
              <Switch checked={clickSound} onCheckedChange={setClickSound} />
            </Field>
          </Section>
        </div>
      </motion.div>
    </SettingsPageShell>
  )
}
