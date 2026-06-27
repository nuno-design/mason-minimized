"use client"

import { MobileGate } from "@/components/mobile-gate"
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  Bell,
  Cloud,
  Menu,
  Palette,
  Plug,
  User,
} from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"

import { ProfileTab } from "./_views/profile"
import { NotificationsTab } from "./_views/notifications"
import { CloudTab } from "./_views/cloud"
import { IntegrationsTab } from "./_views/integrations"
import { CustomizationTab } from "./_views/customization"

type TabKey =
  | "profile"
  | "notifications"
  | "cloud"
  | "integrations"
  | "customization"

const TAB_KEYS: TabKey[] = [
  "profile",
  "notifications",
  "cloud",
  "integrations",
  "customization",
]

type TabItem = {
  key: TabKey
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const tabs: TabItem[] = [
  { key: "profile", label: "Profile", icon: User },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "cloud", label: "Cloud connections", icon: Cloud },
  { key: "integrations", label: "Integrations", icon: Plug },
  { key: "customization", label: "Customization", icon: Palette },
]

function isTabKey(value: string | null): value is TabKey {
  return value !== null && (TAB_KEYS as string[]).includes(value)
}

const FALLBACK_RETURN = "/account"

function SettingsNav({
  activeTab,
  onSelect,
  onBack,
}: {
  activeTab: TabKey
  onSelect: (key: TabKey) => void
  onBack: () => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 rounded-md p-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to app
      </button>
      <div className="-mx-2 mt-1 h-px bg-border" />
      <nav className="mt-3 flex flex-col gap-0.5">
        {tabs.map((item) => {
          const isActive = activeTab === item.key
          const Icon = item.icon
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className={`relative flex items-center gap-2 rounded-md p-1 text-sm transition-colors ${
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="settings-sidebar-active-indicator"
                  className="absolute -left-0.5 top-1/2 h-4 w-px -translate-y-1/2 rounded-full bg-primary"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
              <span className="relative flex items-center gap-2">
                <Icon className="size-4" />
                {item.label}
              </span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

function SettingsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initial = searchParams.get("tab")
  const [activeTab, setActiveTab] = useState<TabKey>(
    isTabKey(initial) ? initial : "profile",
  )
  const [returnPath, setReturnPath] = useState<string>(FALLBACK_RETURN)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("mason_settings_return")
      if (stored && !stored.startsWith("/settings")) {
        setReturnPath(stored)
      }
    } catch {}
  }, [])

  useEffect(() => {
    const next = searchParams.get("tab")
    if (isTabKey(next) && next !== activeTab) {
      setActiveTab(next)
    }
  }, [searchParams, activeTab])

  const handleSelect = (key: TabKey) => {
    setActiveTab(key)
    setSidebarOpen(false)
    const params = new URLSearchParams(searchParams.toString())
    if (key === "profile") {
      params.delete("tab")
    } else {
      params.set("tab", key)
    }
    const qs = params.toString()
    router.replace(qs ? `/settings?${qs}` : "/settings", { scroll: false })
  }

  const handleBack = () => {
    router.push(returnPath)
  }

  return (
    <MobileGate>
      <main className="flex h-svh overflow-hidden">
        {/* Mobile header */}
        <div className="fixed inset-x-0 top-0 z-30 flex h-12 items-center gap-3 border-b border-separator bg-background px-4 md:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className="flex items-center rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <Menu className="size-5" />
          </button>
          <span className="text-sm capitalize">{activeTab}</span>
        </div>

        {/* Mobile sidebar drawer */}
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent side="left" className="w-64 p-4">
            <SheetTitle className="sr-only">Settings navigation</SheetTitle>
            <SettingsNav
              activeTab={activeTab}
              onSelect={handleSelect}
              onBack={handleBack}
            />
          </SheetContent>
        </Sheet>

        <motion.div
          data-slot="settings-shell"
          className="flex flex-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          {/* Desktop sidebar */}
          <aside className="hidden w-56 shrink-0 flex-col gap-1 border-r border-separator p-2 md:flex">
            <SettingsNav
              activeTab={activeTab}
              onSelect={handleSelect}
              onBack={handleBack}
            />
          </aside>

          <div
            data-slot="settings-main"
            className="flex min-h-0 min-w-0 flex-1 flex-col pt-12 md:pt-0"
          >
            {activeTab === "profile" && <ProfileTab />}
            {activeTab === "notifications" && <NotificationsTab />}
            {activeTab === "cloud" && <CloudTab />}
            {activeTab === "integrations" && <IntegrationsTab />}
            {activeTab === "customization" && <CustomizationTab />}
          </div>
        </motion.div>
      </main>
    </MobileGate>
  )
}

export default function SettingsPage() {
  return (
    <Suspense>
      <SettingsContent />
    </Suspense>
  )
}
