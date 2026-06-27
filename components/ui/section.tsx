import * as React from "react"

export function Section({
  icon: Icon,
  title,
  description,
  action,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card bg-clip-padding shadow-sm">
      <div className="flex items-center justify-between gap-4 border-b border-separator p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card bg-clip-padding">
            <Icon className="size-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground [[data-density=compact]_&]:mt-0">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="space-y-3 p-4">{children}</div>
    </div>
  )
}

export function Field({
  label,
  children,
  stacked,
}: {
  label: string
  children: React.ReactNode
  stacked?: boolean
}) {
  if (stacked) {
    return (
      <div>
        <p className="mb-2 text-sm text-muted-foreground">{label}</p>
        {children}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-[180px_1fr] items-center gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div>{children}</div>
    </div>
  )
}
