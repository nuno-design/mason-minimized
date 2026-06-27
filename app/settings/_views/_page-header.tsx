export function SettingsPageHeader({
  title,
  description,
  right,
}: {
  title: string
  description?: string
  right?: React.ReactNode
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-normal tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {right && <div className="flex items-center gap-3">{right}</div>}
    </div>
  )
}

export function SettingsPageShell({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl px-8 pb-12 pt-10">{children}</div>
    </div>
  )
}
