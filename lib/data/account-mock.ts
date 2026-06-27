import { type Finding } from "./connect-mock"

export type AccountMeta = {
  alias: string
  accountId: string
  region: string
  iamRoleArn: string
  externalId: string
  trustScope: "read-only" | "read-write"
  connectedAt: string
  connectedBy: string
  lastScanAt: string
  scanDurationMs: number
}

export const ACCOUNT_META: AccountMeta = {
  alias: "davi-prod",
  accountId: "847211390245",
  region: "us-east-1",
  iamRoleArn: "arn:aws:iam::847211390245:role/MasonReadWrite",
  externalId: "mason-davi-k7p2x4q9",
  trustScope: "read-write",
  connectedAt: "Mar 14, 2026",
  connectedBy: "priya.reddy@example.com",
  lastScanAt: "12 min ago",
  scanDurationMs: 47000,
}

export type ComplianceScore = {
  overall: number
  byPolicy: { id: string; label: string; passed: number; total: number }[]
}

export const COMPLIANCE_SCORE: ComplianceScore = {
  overall: 78,
  byPolicy: [
    { id: "tags", label: "Required tags (env, owner, app)", passed: 952, total: 1088 },
    { id: "regions", label: "Approved regions only", passed: 1082, total: 1088 },
    { id: "encryption", label: "Encryption at rest", passed: 871, total: 1088 },
    { id: "logging", label: "Logging enabled (CloudTrail, VPC flow, ALB)", passed: 1012, total: 1088 },
    { id: "waf", label: "Public resources fronted by WAF", passed: 12, total: 18 },
  ],
}

export type OrphanCategory = {
  id: string
  label: string
  count: number
  monthlyCost: number
  detail: string
}

export const ORPHANS: OrphanCategory[] = [
  { id: "eip", label: "Unattached Elastic IPs", count: 7, monthlyCost: 25, detail: "Allocated but not associated with any instance or NAT" },
  { id: "eni", label: "Orphaned network interfaces", count: 14, monthlyCost: 0, detail: "Unattached ENIs left behind by deleted resources" },
  { id: "elb-empty", label: "Empty load balancers", count: 3, monthlyCost: 56, detail: "ALB/NLB with zero registered targets" },
  { id: "sg-unused", label: "Unused security groups", count: 38, monthlyCost: 0, detail: "Not attached to any ENI, EC2, or RDS" },
  { id: "snapshots-stale", label: "Stale EBS snapshots", count: 92, monthlyCost: 184, detail: "Older than 90 days, not referenced by any AMI" },
  { id: "kms-unused", label: "Unused KMS keys", count: 4, monthlyCost: 4, detail: "No grants or recent encrypt/decrypt activity" },
  { id: "s3-empty", label: "Empty S3 buckets", count: 11, monthlyCost: 0, detail: "Zero objects for 60+ days" },
  { id: "nat-idle", label: "Idle NAT gateways", count: 1, monthlyCost: 32, detail: "< 1MB/day data processed in last 14 days" },
  { id: "lambda-old", label: "Old Lambda versions", count: 421, monthlyCost: 0, detail: "Non-active versions older than 90 days" },
  { id: "iam-unused", label: "Unused IAM roles", count: 23, monthlyCost: 0, detail: "Not assumed in 90+ days" },
]

export const ORPHANS_TOTAL_COUNT = ORPHANS.reduce((s, o) => s + o.count, 0)
export const ORPHANS_TOTAL_RECLAIMABLE = ORPHANS.reduce((s, o) => s + o.monthlyCost, 0)

export type DriftItem = {
  id: string
  appId: string
  resourceName: string
  resourceType: string
  driftType: "config" | "tag" | "replaced"
  severity: "high" | "medium" | "low"
  detectedAt: string
  summary: string
  before: string
  after: string
}

export const DRIFT_ITEMS: DriftItem[] = [
  {
    id: "drift-1",
    appId: "main-api",
    resourceName: "main-api-sg",
    resourceType: "Security Group",
    driftType: "config",
    severity: "high",
    detectedAt: "12 min ago",
    summary: "Egress rules modified outside Mason",
    before: "egress: 3 rules (443, 5432, 6379)",
    after: "egress: 5 rules (443, 5432, 6379, 8080, 0.0.0.0/0:443)",
  },
  {
    id: "drift-2",
    appId: "main-api",
    resourceName: "main-api-rds",
    resourceType: "RDS Instance",
    driftType: "config",
    severity: "medium",
    detectedAt: "2 hours ago",
    summary: "Backup retention reduced",
    before: "backup_retention_period: 14",
    after: "backup_retention_period: 3",
  },
  {
    id: "drift-3",
    appId: "data-pipeline",
    resourceName: "etl-batch-task",
    resourceType: "ECS Task Definition",
    driftType: "replaced",
    severity: "high",
    detectedAt: "yesterday",
    summary: "Image replaced with untracked tag",
    before: "image: 847211390245.dkr.ecr.us-east-1.amazonaws.com/etl:v3.2.1",
    after: "image: 847211390245.dkr.ecr.us-east-1.amazonaws.com/etl:hotfix-2026-04-28",
  },
  {
    id: "drift-4",
    appId: "shared-infra",
    resourceName: "shared-tgw",
    resourceType: "Transit Gateway",
    driftType: "config",
    severity: "medium",
    detectedAt: "3 days ago",
    summary: "Route table propagation changed",
    before: "default_route_table_propagation: enable",
    after: "default_route_table_propagation: disable",
  },
  {
    id: "drift-5",
    appId: "internal-tools",
    resourceName: "reporting-bucket",
    resourceType: "S3 Bucket",
    driftType: "tag",
    severity: "low",
    detectedAt: "4 days ago",
    summary: "Required tags removed",
    before: "tags: { env: prod, owner: data-team, app: internal-tools }",
    after: "tags: { env: prod }",
  },
  {
    id: "drift-6",
    appId: "marketing-site",
    resourceName: "marketing-cdn",
    resourceType: "CloudFront Distribution",
    driftType: "config",
    severity: "low",
    detectedAt: "5 days ago",
    summary: "Cache TTL extended manually",
    before: "default_ttl: 3600",
    after: "default_ttl: 86400",
  },
  {
    id: "drift-7",
    appId: "shared-infra",
    resourceName: "shared-aurora-cluster",
    resourceType: "RDS Aurora Cluster",
    driftType: "config",
    severity: "high",
    detectedAt: "6 days ago",
    summary: "Public accessibility enabled",
    before: "publicly_accessible: false",
    after: "publicly_accessible: true",
  },
]

export type ReliabilityFinding = Finding
export type PerformanceFinding = Finding
export type ComplianceFinding = Finding
export type OperationalFinding = Finding

export const RELIABILITY_FINDINGS: ReliabilityFinding[] = [
  { id: "rel-1", severity: "high", title: "main-api-rds is single-AZ", detail: "Multi-AZ disabled on a production-tier database — zone failure causes downtime" },
  { id: "rel-2", severity: "medium", title: "4 ALBs without HTTPS redirect", detail: "Listeners on :80 do not redirect to :443; mixed-content risk" },
  { id: "rel-3", severity: "medium", title: "12 Lambda functions without DLQ", detail: "Failed invocations are dropped — wire a dead-letter SQS or SNS topic" },
  { id: "rel-4", severity: "low", title: "TLS certificate expires in 21 days", detail: "marketing-site ALB certificate renewal not yet triggered" },
  { id: "rel-5", severity: "high", title: "etl-batch-task has desired_count=1", detail: "Single-instance critical service; no redundancy if task crashes" },
]

export const PERFORMANCE_FINDINGS: PerformanceFinding[] = [
  { id: "perf-1", severity: "medium", title: "main-api-rds CPU at 87% for 6h", detail: "Sustained high CPU; consider scaling up or adding a read replica" },
  { id: "perf-2", severity: "medium", title: "ALB 5xx error rate 1.4% on /api/checkout", detail: "Above 1% threshold over the last 24h" },
  { id: "perf-3", severity: "low", title: "DynamoDB sessions throttled (read)", detail: "118 throttled requests today; raise RCU or enable on-demand" },
  { id: "perf-4", severity: "low", title: "CloudFront cache hit ratio 71%", detail: "Below 80% target — review cache-control headers on /static" },
]

export const HYGIENE_FINDINGS: Finding[] = ORPHANS.slice(0, 6).map((o) => ({
  id: `hyg-${o.id}`,
  severity: o.monthlyCost > 50 ? "high" : o.monthlyCost > 0 ? "medium" : "low",
  title: `${o.count} ${o.label.toLowerCase()}`,
  detail: o.detail + (o.monthlyCost > 0 ? ` — $${o.monthlyCost}/mo reclaimable` : ""),
}))

export const COMPLIANCE_FINDINGS: ComplianceFinding[] = [
  { id: "comp-1", severity: "high", title: "136 resources missing required tags", detail: "Tags policy requires env, owner, app — see tagging policy in Settings" },
  { id: "comp-2", severity: "medium", title: "6 resources outside approved regions", detail: "Resources in eu-west-3 — workspace policy allows us-east-1, us-west-2 only" },
  { id: "comp-3", severity: "medium", title: "217 resources unencrypted at rest", detail: "EBS volumes and S3 buckets not using KMS — required for SOC 2" },
  { id: "comp-4", severity: "low", title: "VPC flow logs disabled in 2 VPCs", detail: "shared-vpc-staging and marketing-vpc — required for audit trail" },
]

export const OPERATIONAL_FINDINGS: OperationalFinding[] = [
  { id: "ops-1", severity: "high", title: "Service quota: Fargate vCPUs at 86%", detail: "On-Demand — 86 / 100 in use; request a limit increase" },
  { id: "ops-2", severity: "medium", title: "Lambda runtime nodejs16 EOL Oct 2026", detail: "18 functions on deprecated runtime; migrate to nodejs20" },
  { id: "ops-3", severity: "medium", title: "RDS engine 14.5 has security patches available", detail: "main-api-rds and reporting-rds eligible — schedule maintenance window" },
  { id: "ops-4", severity: "low", title: "VPC limit at 64% (32/50)", detail: "Approaching account default limit" },
  { id: "ops-5", severity: "low", title: "AWS Health: degraded ECS in us-east-1d", detail: "Active event affecting your region — no resources currently impacted" },
]

export type ServiceQuota = {
  id: string
  service: string
  label: string
  used: number
  limit: number
}

export const SERVICE_QUOTAS: ServiceQuota[] = [
  { id: "fargate-vcpu", service: "ECS", label: "Fargate on-demand vCPUs", used: 86, limit: 100 },
  { id: "ec2-vcpu", service: "EC2", label: "Running on-demand vCPUs (Standard)", used: 64, limit: 100 },
  { id: "vpc-count", service: "VPC", label: "VPCs per region", used: 32, limit: 50 },
  { id: "alb-listeners", service: "ELB", label: "Listeners per load balancer", used: 6, limit: 10 },
  { id: "lambda-conc", service: "Lambda", label: "Concurrent executions", used: 480, limit: 1000 },
  { id: "rds-instances", service: "RDS", label: "DB instances", used: 12, limit: 40 },
  { id: "iam-roles", service: "IAM", label: "Roles per account", used: 311, limit: 1000 },
]

export type AwsHealthEvent = {
  id: string
  region: string
  service: string
  status: "open" | "scheduled" | "closed"
  summary: string
  detectedAt: string
}

export const AWS_HEALTH_EVENTS: AwsHealthEvent[] = [
  { id: "h-1", region: "us-east-1", service: "ECS", status: "open", summary: "Increased task launch latency in us-east-1d", detectedAt: "37 min ago" },
  { id: "h-2", region: "us-east-1", service: "RDS", status: "scheduled", summary: "Maintenance window for Aurora MySQL 3.05.2 patch", detectedAt: "scheduled 2026-05-04 04:00 UTC" },
]

export type CostPoint = { date: string; spend: number }

function generateCostSeries(): CostPoint[] {
  const out: CostPoint[] = []
  let base = 540
  for (let i = 89; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const drift = Math.sin(i / 7) * 28 + ((i * 13) % 17) - 8
    base = Math.max(420, base + drift * 0.4)
    out.push({ date: d.toISOString().slice(0, 10), spend: Math.round(base) })
  }
  return out
}

export const COST_SERIES_90D: CostPoint[] = generateCostSeries()

export const COST_FORECAST_30D: CostPoint[] = (() => {
  const out: CostPoint[] = []
  const last = COST_SERIES_90D[COST_SERIES_90D.length - 1].spend
  let v = last
  for (let i = 1; i <= 30; i++) {
    const d = new Date()
    d.setDate(d.getDate() + i)
    v = Math.max(420, v + (Math.sin(i / 6) * 6) + 1)
    out.push({ date: d.toISOString().slice(0, 10), spend: Math.round(v) })
  }
  return out
})()

export const MONTHLY_BUDGET = 20000

export type RegionCost = {
  region: string
  spend: number
  resources: number
}

export const COST_BY_REGION: RegionCost[] = [
  { region: "us-east-1", spend: 11200, resources: 750 },
  { region: "us-west-2", spend: 4260, resources: 248 },
  { region: "eu-west-1", spend: 890, resources: 64 },
  { region: "eu-west-3", spend: 310, resources: 26 },
]

export type ServiceCost = {
  service: string
  icon: string
  spend: number
  share: number
}

export const COST_BY_SERVICE: ServiceCost[] = [
  { service: "Compute", icon: "Container", spend: 6850, share: 41 },
  { service: "Database", icon: "Database", spend: 3470, share: 21 },
  { service: "Networking", icon: "Network", spend: 3110, share: 19 },
  { service: "Application", icon: "Globe", spend: 2070, share: 12 },
  { service: "Storage", icon: "HardDrive", spend: 1160, share: 7 },
  { service: "IAM", icon: "Shield", spend: 0, share: 0 },
]

export const RI_COVERAGE = {
  ri: 42,
  savingsPlan: 18,
  onDemand: 40,
  potentialMonthlySavings: 1240,
}

export type ActivityEvent = {
  id: string
  type:
    | "account.connected"
    | "scan.completed"
    | "drift.detected"
    | "drift.reconciled"
    | "deploy.succeeded"
    | "deploy.failed"
    | "iam.user_invited"
    | "iam.access_granted"
    | "settings.changed"
  actor: string
  target: string
  detail: string
  timestamp: string
  appId?: string
}

export const ACTIVITY_EVENTS: ActivityEvent[] = [
  { id: "a-1", type: "drift.detected", actor: "Mason system", target: "main-api-sg", detail: "Egress rules modified outside Mason", timestamp: "12 min ago", appId: "main-api" },
  { id: "a-2", type: "scan.completed", actor: "Mason system", target: "Account 847211390245", detail: "1,088 resources, 4 regions, 47s", timestamp: "12 min ago" },
  { id: "a-3", type: "deploy.succeeded", actor: "marcus.chen@example.com", target: "main-api / staging", detail: "main-api@v3.4.18 → ECS service updated", timestamp: "48 min ago", appId: "main-api" },
  { id: "a-4", type: "drift.detected", actor: "Mason system", target: "main-api-rds", detail: "Backup retention reduced from 14 to 3 days", timestamp: "2 hours ago", appId: "main-api" },
  { id: "a-5", type: "settings.changed", actor: "priya.reddy@example.com", target: "Drift detection", detail: "Enabled auto-reconcile for non-prod", timestamp: "5 hours ago" },
  { id: "a-6", type: "deploy.failed", actor: "diego.alvarez@example.com", target: "data-pipeline / prod", detail: "Health check timeout after 90s", timestamp: "yesterday", appId: "data-pipeline" },
  { id: "a-7", type: "drift.detected", actor: "Mason system", target: "etl-batch-task", detail: "Image replaced with hotfix tag", timestamp: "yesterday", appId: "data-pipeline" },
  { id: "a-8", type: "drift.reconciled", actor: "priya.reddy@example.com", target: "shared-aurora-cluster", detail: "Public accessibility reverted to false", timestamp: "2 days ago", appId: "shared-infra" },
  { id: "a-9", type: "iam.user_invited", actor: "priya.reddy@example.com", target: "hannah.muller@example.com", detail: "Invited as Developer", timestamp: "3 days ago" },
  { id: "a-10", type: "deploy.succeeded", actor: "sara.okonkwo@example.com", target: "marketing-site / prod", detail: "marketing-site@v2.7.0 → CDN invalidation", timestamp: "3 days ago", appId: "marketing-site" },
  { id: "a-11", type: "iam.access_granted", actor: "priya.reddy@example.com", target: "marcus.chen@example.com", detail: "Promoted from Developer to Admin", timestamp: "4 days ago" },
  { id: "a-12", type: "scan.completed", actor: "Mason system", target: "Account 847211390245", detail: "1,074 resources, 4 regions, 42s", timestamp: "yesterday" },
  { id: "a-13", type: "settings.changed", actor: "priya.reddy@example.com", target: "Scan schedule", detail: "Cadence changed from weekly to daily", timestamp: "5 days ago" },
  { id: "a-14", type: "account.connected", actor: "priya.reddy@example.com", target: "Account 847211390245", detail: "Connected with read-write trust scope", timestamp: "Mar 14, 2026" },
]

export type LinkedAccount = {
  id: string
  alias: string
  accountId: string
  ouPath: string
  status: "connected" | "available"
  resources?: number
  monthlyCost?: number
}

export type AwsOrganization = {
  managementAccountId: string
  organizationId: string
  scpEnabled: boolean
  accounts: LinkedAccount[]
}

export const AWS_ORG: AwsOrganization = {
  managementAccountId: "590412847211",
  organizationId: "o-davi8a4kz2",
  scpEnabled: true,
  accounts: [
    { id: "acc-1", alias: "davi-prod", accountId: "847211390245", ouPath: "Root / Workloads / Production", status: "connected", resources: 1088, monthlyCost: 16660 },
    { id: "acc-2", alias: "davi-staging", accountId: "190245847211", ouPath: "Root / Workloads / Staging", status: "available", resources: 384, monthlyCost: 4180 },
    { id: "acc-3", alias: "davi-sandbox", accountId: "245847211390", ouPath: "Root / Workloads / Sandbox", status: "available", resources: 142, monthlyCost: 980 },
    { id: "acc-4", alias: "davi-data", accountId: "412847211390", ouPath: "Root / Workloads / Data", status: "available", resources: 268, monthlyCost: 5280 },
    { id: "acc-5", alias: "davi-audit", accountId: "847211390246", ouPath: "Root / Security / Audit", status: "available", resources: 38, monthlyCost: 220 },
  ],
}

export type AccountSettings = {
  scan: {
    cadence: "off" | "daily" | "weekly" | "on-deploy"
    regionsIncluded: string[]
    regionsAvailable: string[]
    servicesEnabled: string[]
  }
  drift: {
    enabled: boolean
    cadence: "hourly" | "daily" | "weekly"
    autoReconcile: "off" | "non-prod" | "always"
    notifyChannel: string
  }
  policy: {
    requiredTags: string[]
    enforcement: "warn" | "block"
    allowedRegions: string[]
    allowedInstanceFamilies: string[]
    requireEncryption: boolean
    requirePublicWaf: boolean
  }
  notifications: {
    slackChannel: string
    email: string
    perCategory: Record<"security" | "cost" | "reliability" | "drift" | "deploy_failed" | "scan_completed", boolean>
  }
  budgets: {
    monthly: number
    perApp: { appId: string; limit: number }[]
    alertThresholds: number[]
  }
}

export const ACCOUNT_SETTINGS: AccountSettings = {
  scan: {
    cadence: "daily",
    regionsIncluded: ["us-east-1", "us-west-2", "eu-west-1", "eu-west-3"],
    regionsAvailable: ["us-east-1", "us-east-2", "us-west-1", "us-west-2", "eu-west-1", "eu-west-2", "eu-west-3", "eu-central-1", "ap-northeast-1", "ap-southeast-1"],
    servicesEnabled: ["vpc", "ec2", "ecs", "rds", "s3", "iam", "cloudwatch", "lambda", "sqs-sns", "elb"],
  },
  drift: {
    enabled: true,
    cadence: "hourly",
    autoReconcile: "non-prod",
    notifyChannel: "#mason-alerts",
  },
  policy: {
    requiredTags: ["env", "owner", "app"],
    enforcement: "warn",
    allowedRegions: ["us-east-1", "us-west-2"],
    allowedInstanceFamilies: ["t3", "t4g", "m6i", "m7g", "c7g", "r6i"],
    requireEncryption: true,
    requirePublicWaf: false,
  },
  notifications: {
    slackChannel: "#mason-alerts",
    email: "ops-oncall@example.com",
    perCategory: {
      security: true,
      cost: false,
      reliability: true,
      drift: true,
      deploy_failed: true,
      scan_completed: false,
    },
  },
  budgets: {
    monthly: 42000,
    perApp: [
      { appId: "main-api", limit: 16000 },
      { appId: "data-pipeline", limit: 10000 },
      { appId: "marketing-site", limit: 3000 },
      { appId: "internal-tools", limit: 4000 },
      { appId: "shared-infra", limit: 11000 },
    ],
    alertThresholds: [0.8, 1.0, 1.1],
  },
}
