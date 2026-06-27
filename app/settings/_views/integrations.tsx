"use client"

import { motion } from "framer-motion"
import { Plug } from "lucide-react"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Section } from "@/components/ui/section"
import { INTEGRATIONS, type Integration } from "@/lib/data/user-mock"

import { SettingsPageHeader, SettingsPageShell } from "./_page-header"

export function IntegrationsTab() {
  const [list, setList] = useState<Integration[]>(INTEGRATIONS)

  const toggle = (id: string) =>
    setList((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              status: i.status === "connected" ? "available" : "connected",
              connectedAt: i.status === "connected" ? undefined : "Just now",
              connectedBy: i.status === "connected" ? undefined : "priya.reddy@example.com",
            }
          : i,
      ),
    )

  const connectedCount = list.filter((i) => i.status === "connected").length

  return (
    <SettingsPageShell>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <SettingsPageHeader
          title="Integrations"
          description="Connect Mason to the rest of your stack"
        />

        <Section
          icon={Plug}
          title="Available integrations"
          description={`${connectedCount} of ${list.length} connected`}
        >
          <div className="-mx-4 -my-4 divide-y divide-separator">
            {list.map((integration) => {
              const isConnected = integration.status === "connected"
              return (
                <div
                  key={integration.id}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-4 p-3"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card bg-clip-padding text-xs uppercase tracking-wider text-muted-foreground">
                    {integration.name.slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm">{integration.name}</span>
                      {isConnected && (
                        <Badge variant="outline" className="gap-1.5 text-xs">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          Connected
                        </Badge>
                      )}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      {integration.description}
                    </p>
                  </div>
                  <Button
                    variant={isConnected ? "ghost" : "outline"}
                    size="xs"
                    onClick={() => toggle(integration.id)}
                  >
                    {isConnected ? "Disconnect" : "Connect"}
                  </Button>
                </div>
              )
            })}
          </div>
        </Section>
      </motion.div>
    </SettingsPageShell>
  )
}
