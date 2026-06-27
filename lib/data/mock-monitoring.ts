import { type DemoApp, type Resource } from "./apps"

export type MetricSnapshot = {
  label: string
  current: number
  max: number
  unit: string
  trend: "up" | "down" | "stable"
  trendPercent: number
}

export type ResourceHealth = {
  resourceId: string
  resourceName: string
  status: "healthy" | "degraded" | "down"
  uptime: string
  lastCheck: string
}

export type ActivityEvent = {
  id: string
  timestamp: string
  resourceName: string
  event: string
  severity: "info" | "warning" | "error"
}

const metricsMap: Record<string, MetricSnapshot[]> = {
  "Application Load Balancer": [
    { label: "Request rate", current: 142, max: 1000, unit: "req/min", trend: "up", trendPercent: 12 },
    { label: "Active connections", current: 23, max: 200, unit: "", trend: "stable", trendPercent: 0 },
    { label: "4xx rate", current: 0.3, max: 100, unit: "%", trend: "down", trendPercent: 5 },
    { label: "5xx rate", current: 0.0, max: 100, unit: "%", trend: "stable", trendPercent: 0 },
    { label: "Avg latency", current: 34, max: 500, unit: "ms", trend: "down", trendPercent: 8 },
  ],
  "ECS Fargate": [
    { label: "CPU utilization", current: 27, max: 100, unit: "%", trend: "stable", trendPercent: 2 },
    { label: "Memory utilization", current: 46, max: 100, unit: "%", trend: "up", trendPercent: 4 },
    { label: "Running tasks", current: 2, max: 6, unit: "tasks", trend: "stable", trendPercent: 0 },
    { label: "P95 latency", current: 58, max: 500, unit: "ms", trend: "down", trendPercent: 6 },
    { label: "Error rate", current: 0.1, max: 100, unit: "%", trend: "stable", trendPercent: 0 },
  ],
  "RDS PostgreSQL": [
    { label: "CPU utilization", current: 3, max: 100, unit: "%", trend: "stable", trendPercent: 1 },
    { label: "Freeable memory", current: 820, max: 1024, unit: "MiB", trend: "stable", trendPercent: 0 },
    { label: "Storage used", current: 142, max: 20480, unit: "MiB", trend: "up", trendPercent: 2 },
    { label: "Connections", current: 4, max: 87, unit: "", trend: "stable", trendPercent: 0 },
    { label: "Read IOPS", current: 12, max: 3000, unit: "", trend: "stable", trendPercent: 0 },
  ],
  "ElastiCache Redis": [
    { label: "CPU utilization", current: 8, max: 100, unit: "%", trend: "stable", trendPercent: 1 },
    { label: "Memory usage", current: 34, max: 100, unit: "%", trend: "up", trendPercent: 3 },
    { label: "Cache hits", current: 94, max: 100, unit: "%", trend: "stable", trendPercent: 0 },
    { label: "Evictions", current: 0, max: 1000, unit: "/hr", trend: "stable", trendPercent: 0 },
  ],
  "S3 Bucket": [
    { label: "Objects", current: 248, max: 100000, unit: "", trend: "up", trendPercent: 5 },
    { label: "Storage used", current: 1.2, max: 1000, unit: "GB", trend: "up", trendPercent: 3 },
    { label: "Requests", current: 340, max: 10000, unit: "/hr", trend: "stable", trendPercent: 0 },
  ],
  "AWS VPC": [
    { label: "Active ENIs", current: 8, max: 50, unit: "", trend: "stable", trendPercent: 0 },
    { label: "Packets in", current: 1240, max: 50000, unit: "/min", trend: "up", trendPercent: 5 },
  ],
  "Security Groups": [
    { label: "Rules evaluated", current: 3200, max: 100000, unit: "/hr", trend: "stable", trendPercent: 0 },
    { label: "Blocked requests", current: 14, max: 10000, unit: "/hr", trend: "down", trendPercent: 12 },
  ],
  "NAT Gateway": [
    { label: "Bytes processed", current: 2.4, max: 100, unit: "GB/hr", trend: "up", trendPercent: 4 },
    { label: "Active connections", current: 42, max: 1000, unit: "", trend: "stable", trendPercent: 0 },
  ],
}

export function getResourceMetrics(app: DemoApp): Record<string, MetricSnapshot[]> {
  const result: Record<string, MetricSnapshot[]> = {}
  for (const r of app.resources) {
    const metrics = metricsMap[r.type]
    if (metrics) result[r.id] = metrics
  }
  return result
}

function simpleHash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

export function getResourceHealth(app: DemoApp): ResourceHealth[] {
  return app.resources.map((r) => {
    const h = simpleHash(r.id)
    return {
      resourceId: r.id,
      resourceName: r.name,
      status: "healthy" as const,
      uptime: (99.9 + (h % 90) / 1000).toFixed(2) + "%",
      lastCheck: `${(h % 50) + 5}s ago`,
    }
  })
}

export function getActivityFeed(app: DemoApp): ActivityEvent[] {
  const events: ActivityEvent[] = []
  let i = 0
  for (const r of app.resources) {
    events.push({
      id: `ev-${i++}`,
      timestamp: `${i + 1} min ago`,
      resourceName: r.name,
      event: `${r.name} provisioned and healthy`,
      severity: "info",
    })
  }
  events.push({
    id: `ev-${i++}`,
    timestamp: `${i + 1} min ago`,
    resourceName: app.name,
    event: "Deployment completed successfully",
    severity: "info",
  })
  return events
}
