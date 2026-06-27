import { type DemoApp } from "./apps"

export type LogLevel = "info" | "warn" | "error" | "debug"

export type LogEntry = {
  id: string
  timestamp: string
  level: LogLevel
  source: string
  resourceId: string
  message: string
}

const logTemplates: Record<string, { source: string; messages: { level: LogLevel; message: string }[] }> = {
  "ECS Fargate": {
    source: "ecs/app-service",
    messages: [
      { level: "info", message: "Server listening on port 3000" },
      { level: "info", message: "Task started successfully" },
      { level: "info", message: "Pulling container image from registry" },
      { level: "debug", message: "Task definition registered" },
    ],
  },
  "RDS PostgreSQL": {
    source: "rds/database",
    messages: [
      { level: "info", message: "Accepting connections on port 5432" },
      { level: "info", message: "Instance status changed to available" },
      { level: "debug", message: "Parameter group applied: default.postgres16" },
    ],
  },
  "Application Load Balancer": {
    source: "alb/load-balancer",
    messages: [
      { level: "info", message: "Health check returned 200 for all targets" },
      { level: "info", message: "Registered targets in target group" },
    ],
  },
  "AWS VPC": {
    source: "vpc/network",
    messages: [
      { level: "info", message: "Route tables configured" },
      { level: "info", message: "VPC created with CIDR block" },
    ],
  },
  "Security Groups": {
    source: "sg/security",
    messages: [
      { level: "info", message: "Inbound rules applied" },
      { level: "info", message: "Security group created with least-privilege rules" },
    ],
  },
  "S3 Bucket": {
    source: "s3/storage",
    messages: [
      { level: "info", message: "Bucket created with versioning enabled" },
      { level: "info", message: "Bucket policy applied" },
    ],
  },
  "ElastiCache Redis": {
    source: "cache/redis",
    messages: [
      { level: "info", message: "Cache cluster available on port 6379" },
      { level: "info", message: "Replication group configured" },
    ],
  },
  "NAT Gateway": {
    source: "nat/gateway",
    messages: [
      { level: "info", message: "NAT gateway created and available" },
      { level: "info", message: "Elastic IP associated" },
    ],
  },
}

export function getLogEntries(app: DemoApp): LogEntry[] {
  const entries: LogEntry[] = []
  let counter = 0
  let minute = 32
  let second = 18

  // Add deployment init log
  entries.push({
    id: `log-${counter++}`,
    timestamp: `14:${minute}:${String(second--).padStart(2, "0")}`,
    level: "info",
    source: "mason/deploy",
    resourceId: app.resources[0]?.id ?? "",
    message: `Deployment initiated for ${app.name}`,
  })

  // Generate logs per resource
  for (const r of app.resources) {
    const template = logTemplates[r.type]
    if (!template) continue
    for (const msg of template.messages) {
      if (second < 0) { second = 59; minute-- }
      entries.push({
        id: `log-${counter++}`,
        timestamp: `14:${minute}:${String(second--).padStart(2, "0")}`,
        level: msg.level,
        source: template.source,
        resourceId: r.id,
        message: msg.message,
      })
    }
  }

  return entries
}
