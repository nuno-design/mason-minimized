"use client"

import { motion } from "framer-motion"
import { Cloud, Plus } from "lucide-react"
import { useRouter } from "next/navigation"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Section } from "@/components/ui/section"
import { AWS_ORG } from "@/lib/data/account-mock"

import { SettingsPageHeader, SettingsPageShell } from "./_page-header"

export function CloudTab() {
  const router = useRouter()

  return (
    <SettingsPageShell>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <SettingsPageHeader
          title="Cloud connections"
          description="AWS accounts and organizations linked to this workspace"
        />

        <Section
          icon={Cloud}
          title="AWS accounts"
          description={`1 account under ${AWS_ORG.organizationId}`}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push("/connect")}
            >
              <Plus className="size-4" />
              Connect another
            </Button>
          }
        >
          <div className="-mx-4 -my-4 divide-y divide-separator">
            {AWS_ORG.accounts.filter((a) => a.status === "connected").map((acc) => {
              const isConnected = acc.status === "connected"
              return (
                <div
                  key={acc.id}
                  className="grid grid-cols-[1fr_140px_120px] items-center gap-4 p-3 text-sm"
                >
                  <div className="min-w-0">
                    <span className="block truncate">{acc.alias}</span>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {acc.accountId} · {acc.ouPath}
                    </p>
                  </div>
                  <span className="text-right text-xs tabular-nums text-muted-foreground">
                    {acc.resources?.toLocaleString() ?? "—"} resources
                  </span>
                  <div className="flex justify-end">
                    {isConnected ? (
                      <Badge variant="outline" className="gap-1.5 text-xs">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        Connected
                      </Badge>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => router.push("/connect")}
                      >
                        Connect
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </Section>
      </motion.div>
    </SettingsPageShell>
  )
}
