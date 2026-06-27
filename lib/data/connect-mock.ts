export type ScanService = {
  id: string
  label: string
  icon: string
  durationMs: number
  finalCount: number
  monthlyCost: number
}

export const MOCK_SCAN_SERVICES: ScanService[] = [
  { id: "vpc", label: "VPC & networking", icon: "Network", durationMs: 1100, finalCount: 165, monthlyCost: 2610 },
  { id: "ec2", label: "EC2 instances", icon: "Server", durationMs: 1300, finalCount: 13, monthlyCost: 2140 },
  { id: "ecs", label: "ECS clusters & services", icon: "Container", durationMs: 900, finalCount: 25, monthlyCost: 4320 },
  { id: "rds", label: "RDS databases", icon: "Database", durationMs: 700, finalCount: 12, monthlyCost: 3470 },
  { id: "s3", label: "S3 buckets", icon: "HardDrive", durationMs: 800, finalCount: 72, monthlyCost: 1160 },
  { id: "iam", label: "IAM roles & policies", icon: "ShieldCheck", durationMs: 1000, finalCount: 311, monthlyCost: 0 },
  { id: "cloudwatch", label: "CloudWatch metrics & logs", icon: "Activity", durationMs: 900, finalCount: 347, monthlyCost: 1810 },
  { id: "lambda", label: "Lambda functions", icon: "Zap", durationMs: 600, finalCount: 83, monthlyCost: 390 },
  { id: "sqs-sns", label: "SQS & SNS", icon: "Inbox", durationMs: 500, finalCount: 34, monthlyCost: 160 },
  { id: "elb", label: "Load balancers", icon: "Globe", durationMs: 600, finalCount: 8, monthlyCost: 500 },
  { id: "other", label: "Other", icon: "Boxes", durationMs: 400, finalCount: 18, monthlyCost: 100 },
]

export const MOCK_SCAN_TOTAL = MOCK_SCAN_SERVICES.reduce(
  (sum, s) => sum + s.finalCount,
  0,
)

export const MOCK_SCAN_TOTAL_MONTHLY_COST = MOCK_SCAN_SERVICES.reduce(
  (sum, s) => sum + s.monthlyCost,
  0,
)

export const MOCK_SCAN_SAVINGS_POTENTIAL = Math.round(
  MOCK_SCAN_TOTAL_MONTHLY_COST * 0.12,
)

export const MOCK_SCAN_SECURITY_FINDINGS = 14

export const MOCK_SCAN_REGIONS_TOTAL = 17
export const MOCK_SCAN_REGIONS_FOUND = 4

export type Finding = {
  id: string
  severity: "high" | "medium" | "low"
  title: string
  detail: string
}

export const MOCK_SECURITY_FINDINGS: Finding[] = [
  { id: "sec-1", severity: "high", title: "12 security groups open to 0.0.0.0/0", detail: "Inbound rules allow public access on ports 22, 3306, and 5432" },
  { id: "sec-2", severity: "high", title: "3 S3 buckets are publicly readable", detail: "Bucket policies grant s3:GetObject to AWS principal *" },
  { id: "sec-3", severity: "medium", title: "8 IAM users without MFA", detail: "Console-enabled users missing virtual or hardware MFA" },
  { id: "sec-4", severity: "medium", title: "5 RDS instances unencrypted at rest", detail: "Storage encryption is disabled — KMS key required for compliance" },
  { id: "sec-5", severity: "low", title: "Root account has active access keys", detail: "AWS recommends never using access keys for the root user" },
]

export type ManagedBy = "terraform" | "pulumi" | "cdk" | "cloudformation" | "serverless"

export const MANAGED_BY_LABEL: Record<ManagedBy, string> = {
  terraform: "Terraform",
  pulumi: "Pulumi",
  cdk: "AWS CDK",
  cloudformation: "CloudFormation",
  serverless: "Serverless Framework",
}

export type DiscoveredResource = {
  id: string
  name: string
  region: string
  monthlyCost: number
  detail?: string
  managedBy?: ManagedBy
}

// Representative samples per service type. Each list shows the user a
// realistic subset they can choose to import or exclude; the per-service
// totals in MOCK_SCAN_SERVICES still reflect the full discovered count.
export const MOCK_DISCOVERED_RESOURCES: Record<string, DiscoveredResource[]> = {
  vpc: [
    { id: "vpc-main-prod", name: "vpc-main-prod", region: "us-east-1", monthlyCost: 120, detail: "10.0.0.0/16" },
    { id: "vpc-data-prod", name: "vpc-data-prod", region: "us-east-1", monthlyCost: 90, detail: "10.1.0.0/16", managedBy: "terraform" },
    { id: "vpc-shared", name: "vpc-shared-services", region: "us-east-1", monthlyCost: 80, detail: "10.10.0.0/16", managedBy: "terraform" },
    { id: "vpc-marketing", name: "vpc-marketing", region: "us-west-2", monthlyCost: 40, detail: "10.20.0.0/16" },
    { id: "tgw-shared", name: "tgw-shared", region: "us-east-1", monthlyCost: 380, detail: "Transit Gateway", managedBy: "terraform" },
    { id: "natgw-prod-a", name: "natgw-prod-az1", region: "us-east-1", monthlyCost: 120, detail: "NAT Gateway" },
    { id: "natgw-prod-b", name: "natgw-prod-az2", region: "us-east-1", monthlyCost: 120, detail: "NAT Gateway" },
    { id: "vpce-s3", name: "vpce-s3", region: "us-east-1", monthlyCost: 30, detail: "Gateway endpoint" },
  ],
  ec2: [
    { id: "i-0a7c2bb9f4e1", name: "main-api-bastion", region: "us-east-1", monthlyCost: 24, detail: "t3.small" },
    { id: "i-0bd31a48c2a1", name: "data-pipeline-worker-1", region: "us-east-1", monthlyCost: 290, detail: "m5.xlarge" },
    { id: "i-0bd31a48c2a2", name: "data-pipeline-worker-2", region: "us-east-1", monthlyCost: 290, detail: "m5.xlarge" },
    { id: "i-0bd31a48c2a3", name: "data-pipeline-worker-3", region: "us-east-1", monthlyCost: 290, detail: "m5.xlarge" },
    { id: "i-0c83fe50d1a1", name: "data-pipeline-batch-1", region: "us-east-1", monthlyCost: 320, detail: "c5.2xlarge" },
    { id: "i-0c83fe50d1a2", name: "data-pipeline-batch-2", region: "us-east-1", monthlyCost: 320, detail: "c5.2xlarge" },
    { id: "i-0d5e8aa1bc91", name: "internal-tools-jump", region: "us-east-1", monthlyCost: 48, detail: "t3.medium" },
    { id: "i-0d5e8aa1bc92", name: "shared-monitoring-1", region: "us-east-1", monthlyCost: 50, detail: "t3.medium", managedBy: "terraform" },
    { id: "i-0d5e8aa1bc93", name: "shared-monitoring-2", region: "us-east-1", monthlyCost: 50, detail: "t3.medium", managedBy: "terraform" },
    { id: "i-0d5e8aa1bc94", name: "shared-vpn-endpoint", region: "us-east-1", monthlyCost: 44, detail: "t3.medium", managedBy: "terraform" },
    { id: "i-0e9f10ab2c11", name: "legacy-cron-host", region: "us-east-1", monthlyCost: 44, detail: "t3.medium" },
    { id: "i-0e9f10ab2c12", name: "legacy-reports", region: "us-east-1", monthlyCost: 90, detail: "m5.large" },
    { id: "i-0e9f10ab2c13", name: "audit-collector", region: "us-east-1", monthlyCost: 90, detail: "m5.large", managedBy: "cdk" },
  ],
  ecs: [
    { id: "ecs-main-api-prod", name: "main-api/web", region: "us-east-1", monthlyCost: 1280, detail: "Fargate · 12 tasks" },
    { id: "ecs-main-api-worker", name: "main-api/worker", region: "us-east-1", monthlyCost: 940, detail: "Fargate · 8 tasks" },
    { id: "ecs-main-api-cron", name: "main-api/scheduled", region: "us-east-1", monthlyCost: 460, detail: "Fargate · 4 tasks" },
    { id: "ecs-pipeline-ingest", name: "data-pipeline/ingest", region: "us-east-1", monthlyCost: 620, detail: "Fargate · 6 tasks" },
    { id: "ecs-pipeline-transform", name: "data-pipeline/transform", region: "us-east-1", monthlyCost: 380, detail: "Fargate · 4 tasks" },
    { id: "ecs-internal-admin", name: "internal-tools/admin", region: "us-east-1", monthlyCost: 320, detail: "Fargate · 3 tasks" },
    { id: "ecs-internal-reports", name: "internal-tools/reports", region: "us-east-1", monthlyCost: 320, detail: "Fargate · 3 tasks", managedBy: "terraform" },
    { id: "ecs-shared-otel", name: "shared/otel-collector", region: "us-east-1", monthlyCost: 0, detail: "Fargate · 2 tasks", managedBy: "terraform" },
  ],
  rds: [
    { id: "rds-main-api-primary", name: "main-api-primary", region: "us-east-1", monthlyCost: 720, detail: "Aurora PostgreSQL · db.r6g.xlarge" },
    { id: "rds-main-api-replica", name: "main-api-replica", region: "us-east-1", monthlyCost: 360, detail: "Aurora PostgreSQL · db.r6g.large" },
    { id: "rds-main-api-analytics", name: "main-api-analytics", region: "us-east-1", monthlyCost: 240, detail: "Aurora PostgreSQL · db.r6g.large" },
    { id: "rds-main-api-cache", name: "main-api-redis", region: "us-east-1", monthlyCost: 180, detail: "ElastiCache Redis · cache.r6g.large" },
    { id: "rds-main-api-search", name: "main-api-search", region: "us-east-1", monthlyCost: 60, detail: "Aurora PostgreSQL · db.t4g.large" },
    { id: "rds-pipeline-warehouse", name: "pipeline-warehouse", region: "us-east-1", monthlyCost: 250, detail: "Aurora PostgreSQL · db.r6g.large" },
    { id: "rds-internal-admin", name: "internal-admin", region: "us-east-1", monthlyCost: 210, detail: "Aurora MySQL · db.r6g.large" },
    { id: "rds-internal-metrics", name: "internal-metrics", region: "us-east-1", monthlyCost: 210, detail: "Aurora PostgreSQL · db.r6g.large", managedBy: "terraform" },
    { id: "rds-shared-billing", name: "shared-billing", region: "us-east-1", monthlyCost: 320, detail: "Aurora PostgreSQL · db.r6g.xlarge", managedBy: "terraform" },
    { id: "rds-shared-billing-replica", name: "shared-billing-replica", region: "us-east-1", monthlyCost: 360, detail: "Aurora PostgreSQL · db.r6g.xlarge", managedBy: "terraform" },
    { id: "rds-shared-audit", name: "shared-audit", region: "us-east-1", monthlyCost: 280, detail: "Aurora PostgreSQL · db.r6g.large", managedBy: "terraform" },
    { id: "rds-shared-archive", name: "shared-archive", region: "us-east-1", monthlyCost: 280, detail: "Aurora PostgreSQL · db.r6g.large", managedBy: "terraform" },
  ],
  s3: [
    { id: "s3-main-api-uploads", name: "acme-main-api-uploads", region: "us-east-1", monthlyCost: 80, detail: "Standard · 4.1 TB" },
    { id: "s3-main-api-thumbs", name: "acme-main-api-thumbs", region: "us-east-1", monthlyCost: 40, detail: "Standard · 1.2 TB" },
    { id: "s3-pipeline-raw", name: "acme-pipeline-raw", region: "us-east-1", monthlyCost: 320, detail: "Standard · 18 TB", managedBy: "terraform" },
    { id: "s3-pipeline-curated", name: "acme-pipeline-curated", region: "us-east-1", monthlyCost: 180, detail: "Standard · 9 TB", managedBy: "terraform" },
    { id: "s3-marketing-assets", name: "acme-marketing-assets", region: "us-west-2", monthlyCost: 30, detail: "Standard · 800 GB" },
    { id: "s3-internal-exports", name: "acme-internal-exports", region: "us-east-1", monthlyCost: 25, detail: "Standard-IA · 1.4 TB" },
    { id: "s3-shared-logs", name: "acme-shared-logs", region: "us-east-1", monthlyCost: 110, detail: "Standard-IA · 6 TB", managedBy: "terraform" },
    { id: "s3-shared-backups", name: "acme-shared-backups", region: "us-east-1", monthlyCost: 60, detail: "Glacier · 22 TB", managedBy: "terraform" },
  ],
  iam: [
    { id: "iam-main-api-task", name: "main-api-task-role", region: "global", monthlyCost: 0, detail: "Task role · 14 policies" },
    { id: "iam-main-api-deploy", name: "main-api-deploy", region: "global", monthlyCost: 0, detail: "CI role", managedBy: "terraform" },
    { id: "iam-pipeline-batch", name: "pipeline-batch-role", region: "global", monthlyCost: 0, detail: "Batch execution role", managedBy: "terraform" },
    { id: "iam-pipeline-airflow", name: "pipeline-airflow-role", region: "global", monthlyCost: 0, detail: "MWAA execution role", managedBy: "terraform" },
    { id: "iam-marketing-publish", name: "marketing-publish-role", region: "global", monthlyCost: 0, detail: "CodeBuild role" },
    { id: "iam-internal-readonly", name: "internal-readonly", region: "global", monthlyCost: 0, detail: "Read-only access" },
    { id: "iam-shared-sso", name: "shared-sso-admin", region: "global", monthlyCost: 0, detail: "AWS SSO permission set", managedBy: "terraform" },
    { id: "iam-shared-audit", name: "shared-audit-readonly", region: "global", monthlyCost: 0, detail: "Audit/compliance role", managedBy: "terraform" },
  ],
  cloudwatch: [
    { id: "cw-main-api-app", name: "/aws/main-api/app", region: "us-east-1", monthlyCost: 280, detail: "Log group · 14 day retention" },
    { id: "cw-main-api-access", name: "/aws/main-api/access", region: "us-east-1", monthlyCost: 180, detail: "Log group · 30 day retention" },
    { id: "cw-pipeline-airflow", name: "/aws/pipeline/airflow", region: "us-east-1", monthlyCost: 140, detail: "Log group · 30 day retention", managedBy: "terraform" },
    { id: "cw-pipeline-jobs", name: "/aws/pipeline/jobs", region: "us-east-1", monthlyCost: 220, detail: "Log group · 14 day retention", managedBy: "terraform" },
    { id: "cw-internal-admin", name: "/aws/internal/admin", region: "us-east-1", monthlyCost: 90, detail: "Log group · 30 day retention" },
    { id: "cw-shared-flowlogs", name: "/aws/vpc/flowlogs", region: "us-east-1", monthlyCost: 420, detail: "Log group · 7 day retention", managedBy: "terraform" },
    { id: "cw-shared-cloudtrail", name: "/aws/cloudtrail/org", region: "us-east-1", monthlyCost: 280, detail: "Log group · 365 day retention", managedBy: "terraform" },
    { id: "cw-shared-dashboards", name: "shared-dashboards", region: "us-east-1", monthlyCost: 200, detail: "9 custom dashboards" },
  ],
  lambda: [
    { id: "fn-main-api-resize", name: "main-api-image-resize", region: "us-east-1", monthlyCost: 40, detail: "Node 20 · 1024 MB" },
    { id: "fn-main-api-webhook", name: "main-api-webhook-handler", region: "us-east-1", monthlyCost: 50, detail: "Node 20 · 512 MB" },
    { id: "fn-pipeline-ingest", name: "pipeline-ingest-trigger", region: "us-east-1", monthlyCost: 90, detail: "Python 3.12 · 1024 MB", managedBy: "serverless" },
    { id: "fn-pipeline-clean", name: "pipeline-clean-rows", region: "us-east-1", monthlyCost: 60, detail: "Python 3.12 · 1024 MB", managedBy: "serverless" },
    { id: "fn-marketing-form", name: "marketing-form-relay", region: "us-east-1", monthlyCost: 20, detail: "Node 20 · 256 MB" },
    { id: "fn-internal-export", name: "internal-export-csv", region: "us-east-1", monthlyCost: 30, detail: "Python 3.12 · 1024 MB" },
    { id: "fn-shared-rotate-keys", name: "shared-rotate-keys", region: "us-east-1", monthlyCost: 20, detail: "Python 3.12 · 256 MB", managedBy: "terraform" },
    { id: "fn-shared-cost-alarm", name: "shared-cost-alarm", region: "us-east-1", monthlyCost: 10, detail: "Python 3.12 · 256 MB", managedBy: "terraform" },
  ],
  "sqs-sns": [
    { id: "sqs-main-api-events", name: "main-api-events", region: "us-east-1", monthlyCost: 20, detail: "Standard queue" },
    { id: "sqs-main-api-dlq", name: "main-api-events-dlq", region: "us-east-1", monthlyCost: 5, detail: "Dead-letter queue" },
    { id: "sqs-pipeline-jobs", name: "pipeline-jobs", region: "us-east-1", monthlyCost: 40, detail: "FIFO queue", managedBy: "terraform" },
    { id: "sqs-pipeline-retries", name: "pipeline-retries", region: "us-east-1", monthlyCost: 15, detail: "Standard queue", managedBy: "terraform" },
    { id: "sns-main-api-notifications", name: "main-api-notifications", region: "us-east-1", monthlyCost: 25, detail: "SNS topic" },
    { id: "sns-internal-alerts", name: "internal-alerts", region: "us-east-1", monthlyCost: 10, detail: "SNS topic" },
    { id: "sns-shared-billing", name: "shared-billing-alerts", region: "us-east-1", monthlyCost: 5, detail: "SNS topic", managedBy: "terraform" },
    { id: "sns-shared-security", name: "shared-security-alerts", region: "us-east-1", monthlyCost: 10, detail: "SNS topic", managedBy: "terraform" },
  ],
  elb: [
    { id: "alb-main-api-public", name: "main-api-public", region: "us-east-1", monthlyCost: 80, detail: "Application LB" },
    { id: "alb-main-api-internal", name: "main-api-internal", region: "us-east-1", monthlyCost: 40, detail: "Application LB · internal" },
    { id: "alb-internal-admin", name: "internal-admin", region: "us-east-1", monthlyCost: 40, detail: "Application LB · internal" },
    { id: "alb-marketing-edge", name: "marketing-edge", region: "us-west-2", monthlyCost: 80, detail: "Application LB" },
    { id: "alb-marketing-preview", name: "marketing-preview", region: "us-west-2", monthlyCost: 80, detail: "Application LB" },
    { id: "alb-marketing-jp", name: "marketing-jp", region: "ap-northeast-1", monthlyCost: 80, detail: "Application LB" },
    { id: "nlb-shared-vpn", name: "shared-vpn", region: "us-east-1", monthlyCost: 50, detail: "Network LB", managedBy: "terraform" },
    { id: "nlb-shared-otel", name: "shared-otel", region: "us-east-1", monthlyCost: 50, detail: "Network LB", managedBy: "terraform" },
  ],
  other: [
    { id: "kms-main-api", name: "main-api-data-key", region: "us-east-1", monthlyCost: 5, detail: "KMS customer key" },
    { id: "kms-pipeline", name: "pipeline-data-key", region: "us-east-1", monthlyCost: 5, detail: "KMS customer key", managedBy: "terraform" },
    { id: "secrets-main-api", name: "main-api/secrets/prod", region: "us-east-1", monthlyCost: 8, detail: "Secrets Manager · 16 secrets" },
    { id: "secrets-shared", name: "shared/secrets/billing", region: "us-east-1", monthlyCost: 6, detail: "Secrets Manager · 9 secrets", managedBy: "terraform" },
    { id: "ecr-main-api", name: "main-api", region: "us-east-1", monthlyCost: 12, detail: "ECR repository · 480 images" },
    { id: "ecr-pipeline", name: "pipeline", region: "us-east-1", monthlyCost: 8, detail: "ECR repository · 220 images", managedBy: "terraform" },
  ],
}

export const MOCK_COST_FINDINGS: Finding[] = [
  { id: "cost-1", severity: "high", title: "3 idle EC2 instances ($420/mo)", detail: "Avg CPU < 2% over the last 30 days — candidates for stop or rightsize" },
  { id: "cost-2", severity: "high", title: "8 unattached EBS volumes ($210/mo)", detail: "Volumes have not been attached to any instance for 30+ days" },
  { id: "cost-3", severity: "medium", title: "RDS instances oversized ($640/mo)", detail: "2 databases at < 15% CPU and < 30% memory utilization" },
  { id: "cost-4", severity: "medium", title: "S3 buckets without lifecycle rules ($310/mo)", detail: "Old objects in 9 buckets could move to Glacier tiering" },
  { id: "cost-5", severity: "low", title: "Fargate Savings Plan coverage at 38%", detail: "Switch stable ECS workloads to Compute Savings Plans" },
]

export type Role = "read" | "write"

export type RoleDef = {
  id: Role
  label: string
  summary: string
}

export const ROLE_DEFS: RoleDef[] = [
  { id: "write", label: "Write", summary: "Full access — view, deploy, and change settings" },
  { id: "read", label: "Read", summary: "View-only access to dashboards, resources, and activity" },
]

export type Capability =
  | "view_resources"
  | "deploy"
  | "edit_settings"
  | "manage_members"
  | "manage_billing"

export const CAPABILITIES: { id: Capability; label: string }[] = [
  { id: "view_resources", label: "View resources & costs" },
  { id: "deploy", label: "Deploy changes" },
  { id: "edit_settings", label: "Change account settings" },
  { id: "manage_members", label: "Invite & manage members" },
  { id: "manage_billing", label: "Billing & disconnect" },
]

export const ROLE_CAPABILITIES: Record<Role, Capability[]> = {
  write: ["view_resources", "deploy", "edit_settings", "manage_members", "manage_billing"],
  read: ["view_resources"],
}

export type IamUser = {
  id: string
  name: string
  username: string
  lastActive: string
  email: string
  role: Role
}

export const MOCK_IAM_USERS: IamUser[] = [
  {
    id: "u1",
    name: "Priya Reddy",
    username: "priya.r",
    lastActive: "2 hours ago",
    email: "priya.reddy@example.com",
    role: "write",
  },
  {
    id: "u2",
    name: "Marcus Chen",
    username: "mchen",
    lastActive: "yesterday",
    email: "marcus.chen@example.com",
    role: "write",
  },
  {
    id: "u3",
    name: "Sara Okonkwo",
    username: "sara.o",
    lastActive: "3 days ago",
    email: "sara.okonkwo@example.com",
    role: "write",
  },
  {
    id: "u4",
    name: "Diego Alvarez",
    username: "diego.a",
    lastActive: "last week",
    email: "diego.alvarez@example.com",
    role: "write",
  },
  {
    id: "u5",
    name: "Hannah Müller",
    username: "hmuller",
    lastActive: "2 weeks ago",
    email: "hannah.muller@example.com",
    role: "read",
  },
]

export const MOCK_MASON_AWS_ACCOUNT = "123456789012"

export function makeExternalId(workspace = "acme", random = "k7p2x4q9") {
  return `mason-${workspace}-${random}`
}
