import { type DemoApp } from "./apps"

export type InsightSeverity = "critical" | "warning" | "info" | "optimization"

export type Insight = {
  id: string
  title: string
  description: string
  severity: InsightSeverity
  category: "security" | "cost" | "reliability" | "drift" | "performance"
  resourceId: string | null
  resourceName: string | null
  action: string
  status: "open" | "dismissed" | "resolved"
}

// Per-resource-type insights
const insightTemplates: Record<string, Insight[]> = {
  "RDS PostgreSQL": [
    {
      id: "rds-1", title: "Database deletion protection is disabled",
      description: "RDS instance has deletion protection turned off. Accidental deletion would cause data loss.",
      severity: "warning", category: "security", resourceId: "", resourceName: "",
      action: "Enable deletion protection", status: "open",
    },
    {
      id: "rds-2", title: "Single-AZ database deployment",
      description: "Database is running in a single availability zone. A zone failure would cause downtime.",
      severity: "warning", category: "reliability", resourceId: "", resourceName: "",
      action: "Enable Multi-AZ", status: "open",
    },
    {
      id: "rds-3", title: "No database read replicas configured",
      description: "Read-heavy workloads could benefit from a read replica to offload queries from the primary.",
      severity: "info", category: "performance", resourceId: "", resourceName: "",
      action: "Add read replica", status: "open",
    },
  ],
  "ECS Fargate": [
    {
      id: "ecs-1", title: "Compute can be right-sized to save $12/mo",
      description: "CPU utilization is averaging 27%. Consider downsizing to save costs.",
      severity: "optimization", category: "cost", resourceId: "", resourceName: "",
      action: "Review compute sizing", status: "open",
    },
  ],
  "Security Groups": [
    {
      id: "sg-1", title: "Security group allows broad egress",
      description: "Outbound rules allow traffic to 0.0.0.0/0 on all ports. Restrict to required destinations.",
      severity: "info", category: "security", resourceId: "", resourceName: "",
      action: "Restrict egress rules", status: "open",
    },
  ],
  "Application Load Balancer": [
    {
      id: "alb-1", title: "TLS certificate renews in 83 days",
      description: "The load balancer TLS certificate is valid but will need renewal. Auto-renewal is enabled.",
      severity: "info", category: "security", resourceId: "", resourceName: "",
      action: "No action needed", status: "resolved",
    },
  ],
}

// Always include this one
const driftInsight: Insight = {
  id: "drift-1", title: "Configuration drift detected",
  description: "Security group egress rules were modified outside of Mason. Expected 3 rules, found 5. Two additional outbound rules (0.0.0.0/0:443, 0.0.0.0/0:8080) were added manually.",
  severity: "warning", category: "drift", resourceId: null, resourceName: "Security Groups",
  action: "Reconcile drift", status: "open",
}

export function getInsights(app: DemoApp): Insight[] {
  const results: Insight[] = []
  let counter = 0
  for (const r of app.resources) {
    const templates = insightTemplates[r.type]
    if (!templates) continue
    for (const t of templates) {
      results.push({
        ...t,
        id: `ins-${counter++}`,
        resourceId: r.id,
        resourceName: r.name,
      })
    }
  }
  results.push(driftInsight)
  return results
}
