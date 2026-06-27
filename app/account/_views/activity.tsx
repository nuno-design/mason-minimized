"use client"

import { Badge } from "@/components/ui/badge"
import { ACTIVITY_EVENTS, type ActivityEvent } from "@/lib/data/account-mock"
import { useExtraActivity } from "@/lib/data/extra-activity"
import { FilterCheckRow, FilterGroup, FilterPopover, toggleSet } from "@/components/filter-popover"
import { PageHeader } from "./_page-header"
import { motion } from "framer-motion"
import {
  Cloud,
  GitCompareArrows,
  Rocket,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  UserPlus,
  Wrench,
} from "lucide-react"
import { useMemo, useState } from "react"

const EVENT_META: Record<
  ActivityEvent["type"],
  { label: string; icon: React.ComponentType<{ className?: string }>; dot?: string }
> = {
  "account.connected": { label: "Connected", icon: Cloud, dot: "bg-emerald-500" },
  "scan.completed": { label: "Scan", icon: Sparkles, dot: "bg-sky-500" },
  "drift.detected": { label: "Drift", icon: GitCompareArrows, dot: "bg-orange-500" },
  "drift.reconciled": { label: "Reconciled", icon: Wrench, dot: "bg-emerald-500" },
  "deploy.succeeded": { label: "Deploy", icon: Rocket, dot: "bg-emerald-500" },
  "deploy.failed": { label: "Deploy failed", icon: TriangleAlert, dot: "bg-rose-500" },
  "iam.user_invited": { label: "Invite", icon: UserPlus, dot: "bg-violet-500" },
  "iam.access_granted": { label: "Access", icon: ShieldCheck, dot: "bg-violet-500" },
  "settings.changed": { label: "Settings", icon: Wrench, dot: "bg-sky-500" },
}

type ActorKey = "user" | "system"

export function ActivityTab() {
  const [typeSet, setTypeSet] = useState<Set<ActivityEvent["type"]>>(new Set())
  const [actorSet, setActorSet] = useState<Set<ActorKey>>(new Set())
  const extras = useExtraActivity()
  const allEvents = useMemo(() => [...extras, ...ACTIVITY_EVENTS], [extras])

  const filtered = useMemo(() => {
    return allEvents.filter((e) => {
      if (typeSet.size > 0 && !typeSet.has(e.type)) return false
      if (actorSet.size > 0) {
        const isSystem = e.actor === "Mason system"
        const matches =
          (actorSet.has("system") && isSystem) || (actorSet.has("user") && !isSystem)
        if (!matches) return false
      }
      return true
    })
  }, [allEvents, typeSet, actorSet])

  const activeCount = typeSet.size + actorSet.size

  return (
    <div className="relative flex-1 overflow-y-auto">
      <motion.div
        className="mx-auto max-w-5xl px-4 pb-12 pt-10 sm:px-8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <PageHeader
          title="Activity"
          count={allEvents.length}
          right={
            <FilterPopover
              activeCount={activeCount}
              onClear={() => {
                setTypeSet(new Set())
                setActorSet(new Set())
              }}
            >
              <FilterGroup label="Event type">
                {(Object.keys(EVENT_META) as ActivityEvent["type"][]).map((t) => {
                  const Icon = EVENT_META[t].icon
                  return (
                    <FilterCheckRow
                      key={t}
                      checked={typeSet.has(t)}
                      onChange={(v) => setTypeSet(toggleSet(typeSet, t, v))}
                      leading={<Icon className="size-3.5 text-muted-foreground" />}
                      label={EVENT_META[t].label}
                    />
                  )
                })}
              </FilterGroup>
              <FilterGroup label="Actor">
                <FilterCheckRow
                  checked={actorSet.has("user")}
                  onChange={(v) => setActorSet(toggleSet(actorSet, "user", v))}
                  label="Users"
                />
                <FilterCheckRow
                  checked={actorSet.has("system")}
                  onChange={(v) => setActorSet(toggleSet(actorSet, "system", v))}
                  label="Mason system"
                />
              </FilterGroup>
            </FilterPopover>
          }
        />

        <div>
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No events match these filters.
            </div>
          ) : (
            <div className="divide-y divide-separator border-t border-separator">
              {filtered.map((e, i) => {
                const meta = EVENT_META[e.type]
                const Icon = meta.icon
                return (
                  <motion.div
                    key={e.id}
                    className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 px-3 py-4 text-sm"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut", delay: Math.min(i, 12) * 0.02 }}
                  >
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card bg-clip-padding">
                      <Icon className="size-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate">
                        <span className="text-muted-foreground">{e.actor}</span>
                        {" — "}
                        <span>{e.target}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{e.detail}</p>
                    </div>
                    <Badge variant="outline" className="gap-1.5 text-xs">
                      {meta.dot && <span className={`size-1.5 rounded-full ${meta.dot}`} />}
                      {meta.label}
                    </Badge>
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{e.timestamp}</span>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
