"use client"

import { motion } from "framer-motion"
import { Bell, Mail } from "lucide-react"
import { useState } from "react"

import { SegmentedControl } from "@/components/ui/segmented-control"
import { Switch } from "@/components/ui/switch"
import { Field, Section } from "@/components/ui/section"
import { NOTIFICATION_PREFS } from "@/lib/data/user-mock"

import { SettingsPageHeader, SettingsPageShell } from "./_page-header"

const CATEGORIES: { id: keyof typeof NOTIFICATION_PREFS.categories; label: string; description: string }[] = [
  { id: "deploys", label: "Deploys", description: "Pending changes, deploy outcomes, rollback events" },
  { id: "drift", label: "Drift", description: "Resource drift detected outside Mason" },
  { id: "insights", label: "Insights", description: "New cost, security, and performance findings" },
  { id: "security", label: "Security", description: "New sign-ins, role changes, suspicious activity" },
  { id: "productUpdates", label: "Product updates", description: "New features and changelog highlights" },
]

export function NotificationsTab() {
  const [frequency, setFrequency] = useState(NOTIFICATION_PREFS.emailFrequency)
  const [categories, setCategories] = useState(NOTIFICATION_PREFS.categories)

  const toggle = (id: keyof typeof categories) =>
    setCategories((prev) => ({ ...prev, [id]: !prev[id] }))

  return (
    <SettingsPageShell>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <SettingsPageHeader
          title="Notifications"
          description="When and how Mason sends you updates"
        />

        <div className="space-y-6">
          <Section
            icon={Mail}
            title="Email"
            description="Where account-level emails are delivered"
          >
            <Field label="Frequency">
              <SegmentedControl
                value={frequency}
                onChange={(v) => setFrequency(v as typeof frequency)}
                options={[
                  { value: "instant", label: "Instant" },
                  { value: "digest", label: "Daily digest" },
                  { value: "off", label: "Off" },
                ]}
              />
            </Field>
          </Section>

          <Section
            icon={Bell}
            title="Categories"
            description="Pick the events that should reach you"
          >
            {CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="flex items-start justify-between gap-6 rounded-md border border-border bg-secondary bg-clip-padding/40 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm">{cat.label}</p>
                  <p className="text-sm text-muted-foreground">{cat.description}</p>
                </div>
                <Switch
                  checked={categories[cat.id]}
                  onCheckedChange={() => toggle(cat.id)}
                />
              </div>
            ))}
          </Section>
        </div>
      </motion.div>
    </SettingsPageShell>
  )
}
