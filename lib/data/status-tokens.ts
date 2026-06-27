/**
 * Centralized status semantics. Use these instead of re-declaring
 * `bg-emerald-400/70` / `bg-red-400/70` / `bg-amber-300/70` etc. in every
 * component.
 *
 *   import { statusDotClass, statusLabel } from "@/lib/data/status-tokens"
 */

export type StatusKey =
  | "healthy"
  | "succeeded"
  | "in_progress"
  | "degraded"
  | "rolled_back"
  | "failed"
  | "down"
  | "unknown"

const dotClass: Record<StatusKey, string> = {
  healthy: "bg-emerald-500",
  succeeded: "bg-emerald-500",
  in_progress: "bg-sky-500",
  degraded: "bg-amber-400",
  rolled_back: "bg-amber-400",
  failed: "bg-red-500",
  down: "bg-red-500",
  unknown: "bg-muted-foreground/40",
}

const labels: Record<StatusKey, string> = {
  healthy: "Healthy",
  succeeded: "Succeeded",
  in_progress: "In progress",
  degraded: "Degraded",
  rolled_back: "Rolled back",
  failed: "Failed",
  down: "Down",
  unknown: "Unknown",
}

export function statusDotClass(status: string): string {
  return dotClass[status as StatusKey] ?? dotClass.unknown
}

export function statusLabel(status: string): string {
  return labels[status as StatusKey] ?? status
}
