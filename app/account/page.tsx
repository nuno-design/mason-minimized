"use client"

import { MobileGate } from "@/components/mobile-gate"
import { SandboxNavbar } from "@/components/sandbox-navbar"
import { SidebarNav, type SidebarNavItem } from "@/components/sidebar-nav"
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet"
import { getAppById } from "@/lib/data/apps"
import type { Deployment } from "@/lib/data/mock-deployments"
import { motion } from "framer-motion"
import {
  Activity,
  Boxes,
  CircleDollarSign,
  GitCompareArrows,
  LayoutDashboard,
  Lightbulb,
  Settings,
} from "lucide-react"
import { Suspense, useEffect, useMemo, useState } from "react"
import { OverviewTab } from "./_views/overview"
import { ResourcesTab } from "./_views/resources"
import { DriftTab } from "./_views/drift"
import { CostTab } from "./_views/cost"
import { InsightsTab } from "./_views/insights"
import { ActivityTab } from "./_views/activity"
import { SettingsTab } from "./_views/settings"

type TabKey =
  | "overview"
  | "resources"
  | "drift"
  | "cost"
  | "insights"
  | "activity"
  | "settings"

const tabs: SidebarNavItem<TabKey>[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "resources", label: "Resources", icon: Boxes },
  { key: "drift", label: "Drift", icon: GitCompareArrows },
  { key: "cost", label: "Cost", icon: CircleDollarSign },
  { key: "insights", label: "Insights", icon: Lightbulb },
  { key: "activity", label: "Activity", icon: Activity },
  { key: "settings", label: "Settings", icon: Settings },
]

const ACCOUNT_APP_ID = "main-api"

function AccountContent() {
  const [awsAccount, setAwsAccount] = useState<string | undefined>(undefined)
  const [activeTab, setActiveTab] = useState<TabKey>("overview")
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("mason_aws_account")
      if (stored === "Davi") {
        sessionStorage.setItem("mason_aws_account", "davi-prod")
        setAwsAccount("davi-prod")
      } else if (stored) {
        setAwsAccount(stored)
      } else {
        setAwsAccount("davi-prod")
      }
    } catch {
      setAwsAccount("davi-prod")
    }
  }, [])

  const app = useMemo(() => getAppById(ACCOUNT_APP_ID), [])

  const [stagedChanges, setStagedChanges] = useState<Record<string, Record<string, string | boolean>>>({})
  const [stagedAt, setStagedAt] = useState<Record<string, Record<string, number>>>({})
  const [stagedAdditions, setStagedAdditions] = useState<string[]>([])
  const [reviewOpen, setReviewOpen] = useState(false)
  const [, setExtraDeployments] = useState<Deployment[]>([])

  const appendDeployment = (d: Deployment) => setExtraDeployments((prev) => [d, ...prev])

  const stagedFieldCount = useMemo(
    () =>
      Object.values(stagedChanges).reduce((sum, edits) => sum + Object.keys(edits).length, 0) +
      stagedAdditions.length,
    [stagedChanges, stagedAdditions],
  )

  function selectTab(key: TabKey) {
    setActiveTab(key)
    setSidebarOpen(false)
  }

  return (
    <MobileGate>
      <main className="flex h-svh flex-col overflow-hidden">
        <SandboxNavbar
          awsAccount={awsAccount ?? "davi-prod"}
          pendingChanges={stagedFieldCount}
          onReviewChanges={() => {
            if (activeTab !== "resources") setActiveTab("resources")
            setReviewOpen(true)
          }}
          onMenuOpen={() => setSidebarOpen(true)}
        />

        {/* Mobile sidebar drawer */}
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent side="left" className="w-60 p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            {awsAccount && (
              <div className="border-b border-separator px-3 py-3">
                <p className="text-xs text-muted-foreground">{awsAccount}</p>
              </div>
            )}
            <SidebarNav
              className="w-full border-r-0 pt-2"
              items={tabs}
              activeKey={activeTab}
              onSelect={selectTab}
              layoutId="account-sidebar-active-indicator-mobile"
            />
          </SheetContent>
        </Sheet>

        <div className="flex min-h-0 flex-1">
          <motion.div
            data-slot="dashboard"
            className="flex flex-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {/* Desktop sidebar — hidden on mobile */}
            <div className="hidden md:block">
              <SidebarNav
                items={tabs}
                activeKey={activeTab}
                onSelect={setActiveTab}
                layoutId="account-sidebar-active-indicator"
              />
            </div>

            <div data-slot="main-content" className="flex min-h-0 min-w-0 flex-1 flex-col">
              {activeTab === "overview" && (
                <OverviewTab onNavigate={(t) => setActiveTab(t as TabKey)} />
              )}
              {activeTab === "drift" && <DriftTab />}
              {activeTab === "cost" && <CostTab />}
              {activeTab === "insights" && <InsightsTab />}
              {activeTab === "activity" && <ActivityTab />}
              {activeTab === "settings" && <SettingsTab />}
              {app && (
                <ResourcesTab
                  app={app}
                  appId={ACCOUNT_APP_ID}
                  isActive={activeTab === "resources"}
                  stagedChanges={stagedChanges}
                  setStagedChanges={setStagedChanges}
                  stagedAt={stagedAt}
                  setStagedAt={setStagedAt}
                  stagedAdditions={stagedAdditions}
                  setStagedAdditions={setStagedAdditions}
                  reviewOpen={reviewOpen}
                  setReviewOpen={setReviewOpen}
                  awsAccount={awsAccount}
                  onDeploymentApplied={appendDeployment}
                />
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </MobileGate>
  )
}

export default function AccountPage() {
  return (
    <Suspense>
      <AccountContent />
    </Suspense>
  )
}
