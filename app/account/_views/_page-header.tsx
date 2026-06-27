"use client"

import { Button } from "@/components/ui/button"
import { ACCOUNT_META } from "@/lib/data/account-mock"
import { RefreshCw } from "lucide-react"

export function PageHeader({
  title,
  count,
  tight,
  right,
}: {
  title: string
  count?: number
  tight?: boolean
  right?: React.ReactNode
}) {
  return (
    <div className={`${tight ? "mb-4" : "mb-6"} flex flex-wrap items-center justify-between gap-2`}>
      <h1 className="text-xl font-normal tracking-tight">
        {title}
        {typeof count === "number" && (
          <span className="ml-2 tabular-nums text-muted-foreground">({count})</span>
        )}
      </h1>
      <div className="flex items-center gap-2">
        <span className="hidden text-sm text-muted-foreground sm:inline">Last sync {ACCOUNT_META.lastScanAt}</span>
        <Button variant="secondary" size="sm">
          <RefreshCw className="size-4" />
          <span className="hidden sm:inline">Sync now</span>
        </Button>
        {right}
      </div>
    </div>
  )
}
