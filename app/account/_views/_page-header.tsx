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
    <div className={`${tight ? "mb-4" : "mb-6"} flex items-center justify-between`}>
      <h1 className="text-xl font-normal tracking-tight">
        {title}
        {typeof count === "number" && (
          <span className="ml-2 tabular-nums text-muted-foreground">({count})</span>
        )}
      </h1>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Last sync {ACCOUNT_META.lastScanAt}</span>
        <Button variant="secondary" size="sm">
          <RefreshCw className="size-4" />
          Sync now
        </Button>
        {right}
      </div>
    </div>
  )
}
