import type { ConfigField } from "@/lib/data/resource-configs"
import type { Resource } from "@/lib/data/apps"

/**
 * Mock cost estimation for the plan / Review-and-deploy screen.
 *
 * Real pricing would come from the AWS Pricing API; for the demo we keep a
 * per-resource-type ruleset that's accurate enough to be illustrative. Numbers
 * are rough monthly USD estimates assuming us-east-1 and typical workloads.
 *
 * The two functions exported are:
 *   fieldCostDelta(resource, field, from, to)  → $/mo change for this edit
 *   fieldRisk(resource, field, from, to)        → optional warning flag
 *
 * Everything else (newResourceCost, currentMonthlyCost) sums baselines.
 *
 * The resolver falls back to pattern-matching when the (type, key) pair isn't
 * explicitly listed, so newly-added resource types still produce reasonable
 * deltas without an immediate code change.
 */

// ───────────────────────────────────────────────────────────── pricing tables

const EC2_HOURLY_USD: Record<string, number> = {
  "t3.micro": 0.0104,
  "t3.small": 0.0208,
  "t3.medium": 0.0416,
  "t3.large": 0.0832,
  "m5.large": 0.096,
  "c5.xlarge": 0.17,
}

const RDS_INSTANCE_USD: Record<string, number> = {
  "db.t4g.micro": 13,
  "db.t4g.small": 25,
  "db.t4g.medium": 50,
  "db.t4g.large": 100,
  "db.m6g.large": 145,
  "db.r6g.large": 195,
}

const ELASTICACHE_NODE_USD: Record<string, number> = {
  "cache.t4g.micro": 13,
  "cache.t4g.small": 25,
  "cache.t4g.medium": 50,
  "cache.r6g.large": 110,
}

const FARGATE_VCPU_USD = 32 // per vCPU-month
const FARGATE_GB_USD = 3.5 // per GB-month

const STORAGE_GB_USD: Record<string, number> = {
  gp2: 0.1,
  gp3: 0.08,
  io1: 0.125,
  io2: 0.125,
  st1: 0.045,
  sc1: 0.025,
}

// ───────────────────────────────────────────────────────────── helpers

function num(v: string | boolean): number {
  if (typeof v === "boolean") return v ? 1 : 0
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : NaN
}

function vcpu(v: string): number {
  // "0.25 vCPU" → 0.25
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

function gb(v: string): number {
  // "1 GB" / "100" → 1 / 100
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

function months(value: string | boolean, perDayCost: number): number {
  // "7 days" → 7 * perDayCost
  if (typeof value === "boolean") return 0
  const n = parseFloat(value)
  return Number.isFinite(n) ? n * perDayCost : 0
}

function ec2Hourly(instanceType: string): number {
  return EC2_HOURLY_USD[instanceType] ?? 0
}
function ec2Monthly(instanceType: string): number {
  return ec2Hourly(instanceType) * 730
}

function round(n: number): number {
  return Math.round(n * 100) / 100
}

// ───────────────────────────────────────────────────────────── per-type rules

type RuleCtx = {
  resource: Resource
  field: ConfigField
  from: string | boolean
  to: string | boolean
  base: number
}
type Rule = (ctx: RuleCtx) => number

const RULES: Record<string, Record<string, Rule>> = {
  "EC2 Instance": {
    instance_type: ({ from, to }) =>
      typeof from === "string" && typeof to === "string"
        ? ec2Monthly(to) - ec2Monthly(from)
        : 0,
    root_volume_type: ({ from, to, resource }) => {
      if (typeof from !== "string" || typeof to !== "string") return 0
      const size = num(String(resource.configValues?.root_volume_size ?? 30))
      const fr = STORAGE_GB_USD[from] ?? 0.08
      const tr = STORAGE_GB_USD[to] ?? 0.08
      return (tr - fr) * size
    },
    root_volume_size: ({ from, to, resource }) => {
      const f = num(from)
      const t = num(to)
      const type = String(resource.configValues?.root_volume_type ?? "gp3")
      const rate = STORAGE_GB_USD[type] ?? 0.08
      return Number.isFinite(f) && Number.isFinite(t) ? (t - f) * rate : 0
    },
    monitoring: ({ from, to }) =>
      from === false && to === true ? 2.1 : from === true && to === false ? -2.1 : 0,
    public_ip: () => 0,
    encryption: () => 0,
    ebs_optimized: () => 0,
    termination_protection: () => 0,
    os: ({ to }) =>
      typeof to === "string" && /windows/i.test(to) ? 8 : 0, // rough Windows uplift
  },

  "EKS Cluster": {
    // Control plane is the $73 base; node group changes layer on EC2 cost
    k8s_version: () => 0,
    node_type: ({ from, to, resource }) => {
      if (typeof from !== "string" || typeof to !== "string") return 0
      const minNodes = num(String(resource.configValues?.min_nodes ?? 2))
      return (ec2Monthly(to) - ec2Monthly(from)) * (Number.isFinite(minNodes) ? minNodes : 1)
    },
    min_nodes: ({ from, to, resource }) => {
      const type = String(resource.configValues?.node_type ?? "t3.medium")
      const f = num(from)
      const t = num(to)
      return Number.isFinite(f) && Number.isFinite(t) ? (t - f) * ec2Monthly(type) : 0
    },
    max_nodes: () => 0,
    disk_size: ({ from, to, resource }) => {
      const minNodes = num(String(resource.configValues?.min_nodes ?? 2))
      const f = num(from)
      const t = num(to)
      const nodes = Number.isFinite(minNodes) ? minNodes : 2
      return Number.isFinite(f) && Number.isFinite(t) ? (t - f) * 0.08 * nodes : 0
    },
    api_server_logs: ({ from, to }) => (from === false && to === true ? 0.5 : from === true && to === false ? -0.5 : 0),
    audit_logs: ({ from, to }) => (from === false && to === true ? 0.5 : from === true && to === false ? -0.5 : 0),
    authenticator_logs: ({ from, to }) =>
      from === false && to === true ? 0.5 : from === true && to === false ? -0.5 : 0,
    controller_logs: ({ from, to }) =>
      from === false && to === true ? 0.5 : from === true && to === false ? -0.5 : 0,
  },

  "ECS Fargate": {
    cpu: ({ from, to, resource }) => {
      if (typeof from !== "string" || typeof to !== "string") return 0
      const tasks = num(String(resource.configValues?.desired_tasks ?? 2)) || 1
      return (vcpu(to) - vcpu(from)) * FARGATE_VCPU_USD * tasks
    },
    memory: ({ from, to, resource }) => {
      if (typeof from !== "string" || typeof to !== "string") return 0
      const tasks = num(String(resource.configValues?.desired_tasks ?? 2)) || 1
      return (gb(to) - gb(from)) * FARGATE_GB_USD * tasks
    },
    desired_tasks: ({ from, to, resource }) => {
      const f = num(from)
      const t = num(to)
      const cpu = vcpu(String(resource.configValues?.cpu ?? "0.5 vCPU"))
      const mem = gb(String(resource.configValues?.memory ?? "1 GB"))
      const perTask = cpu * FARGATE_VCPU_USD + mem * FARGATE_GB_USD
      return Number.isFinite(f) && Number.isFinite(t) ? (t - f) * perTask : 0
    },
    deploy_mode: () => 0,
    container_port: () => 0,
    healthcheck: () => 0,
    public_ip: () => 0,
    min_tasks: () => 0,
    max_tasks: () => 0,
    cpu_autoscale: () => 0,
    memory_autoscale: () => 0,
    logs: ({ from, to }) => (from === false && to === true ? 1 : from === true && to === false ? -1 : 0),
    xray: ({ from, to }) => (from === false && to === true ? 5 : from === true && to === false ? -5 : 0),
  },

  "RDS PostgreSQL": rdsRules(),
  "RDS MySQL": rdsRules(),

  "ElastiCache Redis": {
    node_type: ({ from, to, resource }) => {
      if (typeof from !== "string" || typeof to !== "string") return 0
      const fNode = ELASTICACHE_NODE_USD[from] ?? 0
      const tNode = ELASTICACHE_NODE_USD[to] ?? 0
      const replicas = num(String(resource.configValues?.replicas_per_shard ?? 0))
      const shards = num(String(resource.configValues?.num_shards ?? 1)) || 1
      const total = (1 + (Number.isFinite(replicas) ? replicas : 0)) * shards
      return (tNode - fNode) * total
    },
    replicas_per_shard: ({ from, to, resource }) => {
      const type = String(resource.configValues?.node_type ?? "cache.t4g.micro")
      const node = ELASTICACHE_NODE_USD[type] ?? 13
      const shards = num(String(resource.configValues?.num_shards ?? 1)) || 1
      const f = num(from)
      const t = num(to)
      return Number.isFinite(f) && Number.isFinite(t) ? (t - f) * node * shards : 0
    },
    num_shards: ({ from, to, resource }) => {
      const type = String(resource.configValues?.node_type ?? "cache.t4g.micro")
      const node = ELASTICACHE_NODE_USD[type] ?? 13
      const replicas = num(String(resource.configValues?.replicas_per_shard ?? 0)) || 0
      const f = num(from)
      const t = num(to)
      return Number.isFinite(f) && Number.isFinite(t) ? (t - f) * node * (1 + replicas) : 0
    },
    engine_version: () => 0,
    multi_az: () => 0, // already covered by replicas
    auto_failover: () => 0,
    maintenance_window: () => 0,
    backup_retention: ({ from, to }) => {
      const f = num(from)
      const t = num(to)
      // ~$0.085/GB-month over 1 day; assume 5GB cluster
      return Number.isFinite(f) && Number.isFinite(t)
        ? Math.max(0, t - 1) * 0.085 * 5 - Math.max(0, f - 1) * 0.085 * 5
        : 0
    },
    snapshot_window: () => 0,
    maxmemory_policy: () => 0,
    notify_keyspace: () => 0,
  },

  "Application Load Balancer": {
    scheme: () => 0,
    ip_type: () => 0,
    protocol: () => 0,
    port: () => 0,
    ssl_policy: () => 0,
    ssl_cert: () => 0,
    target_type: () => 0,
    target_port: () => 0,
    health_path: () => 0,
    health_interval: () => 0,
    healthy_threshold: () => 0,
    waf: ({ from, to }) => (from === false && to === true ? 5 : from === true && to === false ? -5 : 0),
    shield: ({ from, to }) =>
      // Shield Advanced is org-wide $3000/mo; demo shows the per-resource hint
      from === false && to === true ? 250 : from === true && to === false ? -250 : 0,
    desync_mitigation: () => 0,
    access_logs: ({ from, to }) => (from === false && to === true ? 1.5 : from === true && to === false ? -1.5 : 0),
    connection_logs: ({ from, to }) =>
      from === false && to === true ? 1.5 : from === true && to === false ? -1.5 : 0,
  },

  "AWS VPC": {
    cidr: () => 0,
    tenancy: () => 0,
    dns_resolution: () => 0,
    dns_hostnames: () => 0,
    flow_logs: ({ from, to, resource }) => {
      if (from === false && to === true) {
        const dest = String(resource.configValues?.flow_log_destination ?? "CloudWatch Logs")
        return /s3/i.test(dest) ? 3 : 5
      }
      if (from === true && to === false) {
        const dest = String(resource.configValues?.flow_log_destination ?? "CloudWatch Logs")
        return /s3/i.test(dest) ? -3 : -5
      }
      return 0
    },
    flow_log_destination: ({ from, to }) =>
      // Switching CloudWatch ↔ S3 changes ingestion vs. storage costs
      typeof from === "string" && typeof to === "string" && from !== to
        ? /s3/i.test(to)
          ? -2
          : 2
        : 0,
    flow_log_filter: () => 0,
  },

  "Security Groups": {
    description: () => 0,
    inbound_https: () => 0,
    inbound_http: () => 0,
    inbound_ssh: () => 0,
    inbound_custom: () => 0,
    outbound_all: () => 0,
    outbound_https_only: () => 0,
  },

  "S3 Bucket": {
    versioning: ({ from, to }) =>
      // Versioning roughly doubles storage; assume $1 marginal in demo
      from === false && to === true ? 1 : from === true && to === false ? -1 : 0,
    object_lock: () => 0,
    block_public_acls: () => 0,
    block_public_policy: () => 0,
    ignore_public_acls: () => 0,
    restrict_public_buckets: () => 0,
    encryption_type: ({ from, to }) => {
      if (typeof from !== "string" || typeof to !== "string") return 0
      // SSE-S3 is free; KMS variants add ~$1/mo for key + small per-request cost
      const fKms = /kms/i.test(from)
      const tKms = /kms/i.test(to)
      if (fKms === tKms) return 0
      return tKms ? 1 : -1
    },
    bucket_key: () => 0,
    lifecycle_enabled: ({ from, to }) =>
      from === false && to === true ? -1 : from === true && to === false ? 1 : 0,
    intelligent_tiering: ({ from, to }) =>
      from === false && to === true ? 0.5 : from === true && to === false ? -0.5 : 0,
    expiration_days: () => 0,
  },

  "NAT Gateway": {
    connectivity: () => 0, // base same for public/private
    eip_allocation: () => 0,
  },
}

function rdsRules(): Record<string, Rule> {
  return {
    engine: () => 0,
    engine_version: () => 0,
    instance_class: ({ from, to, resource }) => {
      if (typeof from !== "string" || typeof to !== "string") return 0
      const fr = RDS_INSTANCE_USD[from] ?? 0
      const tr = RDS_INSTANCE_USD[to] ?? 0
      const multi = resource.configValues?.multi_az === true ? 2 : 1
      return (tr - fr) * multi
    },
    storage_type: ({ from, to, resource }) => {
      if (typeof from !== "string" || typeof to !== "string") return 0
      const size = num(String(resource.configValues?.allocated_storage ?? 20))
      const fr = STORAGE_GB_USD[from] ?? 0.115
      const tr = STORAGE_GB_USD[to] ?? 0.115
      const multi = resource.configValues?.multi_az === true ? 2 : 1
      return (tr - fr) * size * multi
    },
    allocated_storage: ({ from, to, resource }) => {
      const f = num(from)
      const t = num(to)
      const type = String(resource.configValues?.storage_type ?? "gp3")
      const rate = STORAGE_GB_USD[type] ?? 0.115
      const multi = resource.configValues?.multi_az === true ? 2 : 1
      return Number.isFinite(f) && Number.isFinite(t) ? (t - f) * rate * multi : 0
    },
    storage_autoscaling: () => 0,
    max_storage: () => 0,
    port: () => 0,
    public_access: () => 0,
    ca_cert: () => 0,
    master_username: () => 0,
    password_in_secrets: ({ from, to }) =>
      // Secrets Manager: $0.40/secret/mo
      from === false && to === true ? 0.4 : from === true && to === false ? -0.4 : 0,
    iam_auth: () => 0,
    backup_retention: ({ from, to, resource }) => {
      const f = num(from)
      const t = num(to)
      const size = num(String(resource.configValues?.allocated_storage ?? 20))
      // Free up to allocated; beyond that ~$0.095/GB-month (simplified per-day)
      return Number.isFinite(f) && Number.isFinite(t) ? Math.max(0, t - f) * 0.05 * size * 0.05 : 0
    },
    backup_window: () => 0,
    copy_tags_to_snapshots: () => 0,
    encryption: () => 0,
    kms_key: ({ from, to }) =>
      typeof from === "string" && typeof to === "string" && /custom/i.test(to) && !/custom/i.test(from)
        ? 1
        : typeof from === "string" && typeof to === "string" && /custom/i.test(from) && !/custom/i.test(to)
        ? -1
        : 0,
    tls_required: () => 0,
    multi_az: ({ from, to, resource }) => {
      if (from === to) return 0
      const klass = String(resource.configValues?.instance_class ?? "db.t4g.micro")
      const inst = RDS_INSTANCE_USD[klass] ?? 13
      const size = num(String(resource.configValues?.allocated_storage ?? 20))
      const type = String(resource.configValues?.storage_type ?? "gp3")
      const rate = STORAGE_GB_USD[type] ?? 0.115
      const single = inst + size * rate
      return to === true ? single : -single
    },
    read_replicas: ({ from, to, resource }) => {
      const f = num(from)
      const t = num(to)
      const klass = String(resource.configValues?.instance_class ?? "db.t4g.micro")
      const inst = RDS_INSTANCE_USD[klass] ?? 13
      return Number.isFinite(f) && Number.isFinite(t) ? (t - f) * inst : 0
    },
    auto_minor_upgrade: () => 0,
    perf_insights: ({ from, to }) =>
      // 7-day retention is free; assume the demo toggles to long-term retention
      from === false && to === true ? 0 : from === true && to === false ? 0 : 0,
    enhanced_monitoring: ({ from, to }) =>
      from === false && to === true ? 0.5 : from === true && to === false ? -0.5 : 0,
    slow_query_logs: () => 0,
  }
}

// ───────────────────────────────────────────────────── pattern-based fallback

function fallbackDelta(resource: Resource, field: ConfigField, from: string | boolean, to: string | boolean): number {
  const key = field.key.toLowerCase()
  const base = baseCost(resource)

  if (/(replica|nodes|tasks|shards)/.test(key) && !/min|max/.test(key)) {
    const f = num(from)
    const t = num(to)
    if (Number.isFinite(f) && Number.isFinite(t)) return base * (t - f)
  }

  if (/(volume|storage|allocated).?size|disk.?size|size_gb/.test(key)) {
    const f = num(from)
    const t = num(to)
    if (Number.isFinite(f) && Number.isFinite(t)) return 0.1 * (t - f)
  }

  if (/multi.?az/.test(key) && typeof from === "boolean" && typeof to === "boolean") {
    if (to && !from) return base
    if (!to && from) return -base
  }

  if (/backup.?retention/.test(key)) {
    return months(to, 0.5) - months(from, 0.5)
  }

  return 0
}

// ───────────────────────────────────────────────────────────── public API

const BASE_COST_FALLBACK_BY_TYPE: Record<string, number> = {
  "AWS VPC": 0,
  "VPC Subnets": 0,
  "Internet Gateway": 0,
  "NAT Gateway": 32,
  "VPC Endpoint": 7,
  "Route Table": 0,
  "Security Groups": 0,
  "EC2 Instance": 8,
  "EBS Volume": 8,
  "EC2 Key Pair": 0,
  "IAM Instance Profile": 0,
  "IAM Role": 0,
  "IAM Policy": 0,
  "IAM User": 0,
  "ECS Fargate": 24,
  "EKS Cluster": 73,
  "RDS PostgreSQL": 28,
  "RDS MySQL": 28,
  "ElastiCache Redis": 25,
  "Application Load Balancer": 22,
  "S3 Bucket": 3,
  "Secrets Manager": 1,
  "CloudWatch Alarm": 0,
  "CloudFront": 5,
  "Route 53 Zone": 0.5,
}

function baseCost(resource: Resource): number {
  if (typeof resource.monthlyCost === "number" && resource.monthlyCost > 0) return resource.monthlyCost
  return BASE_COST_FALLBACK_BY_TYPE[resource.type] ?? 0
}

export function fieldCostDelta(
  resource: Resource,
  field: ConfigField,
  from: string | boolean,
  to: string | boolean,
): number {
  if (from === to) return 0
  const typeRules = RULES[resource.type]
  if (typeRules && typeRules[field.key]) {
    return round(typeRules[field.key]({ resource, field, from, to, base: baseCost(resource) }))
  }
  return round(fallbackDelta(resource, field, from, to))
}

// ─────────────────────────────────────────────────────────── risk detection

export type RiskFlag = {
  severity: "info" | "warn" | "critical"
  label: string
  detail: string
  resourceId?: string
  fieldKey?: string
}

const RISKS: Record<string, Record<string, (ctx: RuleCtx) => RiskFlag | null>> = {
  "S3 Bucket": {
    block_public_acls: ({ resource, field, from, to }) =>
      from === true && to === false
        ? crit("Public ACL guard removed", `${resource.name}: ${field.label} disabled. Buckets can become world-readable via ACLs.`)
        : null,
    block_public_policy: ({ resource, field, from, to }) =>
      from === true && to === false
        ? crit("Public policy guard removed", `${resource.name}: ${field.label} disabled. Bucket policies may grant public access.`)
        : null,
    ignore_public_acls: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Public ACLs no longer ignored", `${resource.name}: existing public ACLs will start applying.`)
        : null,
    restrict_public_buckets: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Public-bucket restriction removed", `${resource.name}: cross-account public access becomes possible.`)
        : null,
    encryption_type: ({ resource, field, from, to }) =>
      to === "None" || /none/i.test(String(to))
        ? crit("Encryption disabled", `${resource.name}: server-side encryption set to None.`)
        : null,
    versioning: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Versioning disabled", `${resource.name}: previous object versions will no longer be retained.`)
        : null,
  },

  "RDS PostgreSQL": rdsRisks(),
  "RDS MySQL": rdsRisks(),

  "ElastiCache Redis": {
    replicas_per_shard: ({ resource, field, from, to }) => {
      const f = num(from)
      const t = num(to)
      return Number.isFinite(f) && Number.isFinite(t) && t < f
        ? warn("Replicas reduced", `${resource.name}: ${field.label} ${f} → ${t}. Failover capacity drops.`)
        : null
    },
    multi_az: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Multi-AZ disabled", `${resource.name}: cluster will run in a single AZ. Outage risk increases.`)
        : null,
    auto_failover: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Auto-failover off", `${resource.name}: replicas won't promote automatically on primary failure.`)
        : null,
    engine_version: ({ resource, field, from, to }) =>
      typeof from === "string" && typeof to === "string" && versionLessThan(to, from)
        ? warn("Engine version downgrade", `${resource.name}: ${field.label} ${from} → ${to}. May not be supported by AWS.`)
        : null,
  },

  "Application Load Balancer": {
    protocol: ({ resource, field, from, to }) =>
      from === "HTTPS" && to === "HTTP"
        ? crit("HTTPS removed", `${resource.name}: traffic will travel unencrypted.`)
        : null,
    scheme: ({ resource, field, from, to }) =>
      from === "Internal" && to === "Internet-facing"
        ? warn("Now internet-facing", `${resource.name}: ALB will be reachable from the public internet.`)
        : null,
    waf: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("WAF disabled", `${resource.name}: layer-7 attack protection will be removed.`)
        : null,
    desync_mitigation: ({ resource, field, from, to }) =>
      typeof to === "string" && /monitor/i.test(to)
        ? warn("Desync mode 'Monitor'", `${resource.name}: HTTP desync attacks will be logged but not blocked.`)
        : null,
  },

  "AWS VPC": {
    flow_logs: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Flow logs disabled", `${resource.name}: network telemetry will stop. Incident response will be limited.`)
        : null,
    dns_hostnames: ({ resource, field, from, to }) =>
      from === true && to === false
        ? info("DNS hostnames off", `${resource.name}: instances won't get DNS names. May break service discovery.`)
        : null,
  },

  "EC2 Instance": {
    encryption: ({ resource, field, from, to }) =>
      from === true && to === false
        ? crit("Volume encryption off", `${resource.name}: root volume will store data unencrypted.`)
        : null,
    public_ip: ({ resource, field, from, to }) =>
      from === false && to === true
        ? warn("Public IP enabled", `${resource.name}: instance will get a public IPv4 and be reachable from the internet.`)
        : null,
    termination_protection: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Termination protection off", `${resource.name}: instance can now be terminated by a stray API call.`)
        : null,
  },

  "EKS Cluster": {
    endpoint_access: ({ resource, field, from, to }) =>
      typeof to === "string" && /public/i.test(to) && typeof from === "string" && !/public/i.test(from)
        ? warn("Endpoint now public", `${resource.name}: API server is reachable from the internet.`)
        : null,
    audit_logs: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Audit logs disabled", `${resource.name}: who-did-what records will stop being captured.`)
        : null,
    api_server_logs: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("API server logs off", `${resource.name}: control-plane debugging signal will be lost.`)
        : null,
  },

  "Security Groups": {
    inbound_ssh: ({ resource, field, from, to }) =>
      from === false && to === true
        ? warn("SSH (22) opened", `${resource.name}: port 22 will accept traffic. Restrict the source CIDR if possible.`)
        : null,
    inbound_http: ({ resource, field, from, to }) =>
      from === false && to === true
        ? info("HTTP (80) opened", `${resource.name}: port 80 will be open. Prefer HTTPS termination at the LB.`)
        : null,
    outbound_all: ({ resource, field, from, to }) =>
      from === false && to === true
        ? info("Outbound opened to all", `${resource.name}: workloads can call any external destination.`)
        : null,
  },

  "ECS Fargate": {
    public_ip: ({ resource, field, from, to }) =>
      from === false && to === true
        ? warn("Tasks get public IPs", `${resource.name}: tasks reachable from internet. Prefer private subnets + NAT.`)
        : null,
    logs: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("CloudWatch logs disabled", `${resource.name}: stdout/stderr will be lost.`)
        : null,
  },
}

function rdsRisks(): Record<string, (ctx: RuleCtx) => RiskFlag | null> {
  return {
    encryption: ({ resource, field, from, to }) =>
      from === true && to === false
        ? crit("Storage encryption off", `${resource.name}: ${field.label} disabled. Data at rest will not be encrypted.`)
        : null,
    public_access: ({ resource, field, from, to }) =>
      from === false && to === true
        ? crit("Public access enabled", `${resource.name}: database will be reachable from the internet.`)
        : null,
    multi_az: ({ resource, field, from, to }) =>
      from === true && to === false
        ? warn("Multi-AZ disabled", `${resource.name}: standby replica removed. Single-AZ outage will take the DB offline.`)
        : null,
    read_replicas: ({ resource, field, from, to }) => {
      const f = num(from)
      const t = num(to)
      return Number.isFinite(f) && Number.isFinite(t) && t < f
        ? warn("Read replicas reduced", `${resource.name}: ${field.label} ${f} → ${t}. Read throughput drops.`)
        : null
    },
    backup_retention: ({ resource, field, from, to }) => {
      const f = num(from)
      const t = num(to)
      return Number.isFinite(f) && Number.isFinite(t) && t < f
        ? warn("Backup retention reduced", `${resource.name}: ${field.label} ${from} → ${to}. Recovery window shrinks.`)
        : null
    },
    engine_version: ({ resource, field, from, to }) =>
      typeof from === "string" && typeof to === "string" && versionLessThan(to, from)
        ? warn("Engine version downgrade", `${resource.name}: ${field.label} ${from} → ${to}. Requires snapshot restore.`)
        : null,
    tls_required: ({ resource, field, from, to }) =>
      from === true && to === false
        ? crit("TLS no longer required", `${resource.name}: clients may connect over plaintext.`)
        : null,
    iam_auth: ({ resource, field, from, to }) =>
      from === true && to === false
        ? info("IAM auth off", `${resource.name}: rotating-credential auth path is being removed.`)
        : null,
  }
}

// ───────────────────────────────────────────────────────── flag constructors

function crit(label: string, detail: string): RiskFlag {
  return { severity: "critical", label, detail }
}
function warn(label: string, detail: string): RiskFlag {
  return { severity: "warn", label, detail }
}
function info(label: string, detail: string): RiskFlag {
  return { severity: "info", label, detail }
}

function versionLessThan(a: string, b: string): boolean {
  const pa = a.split(".").map((x) => parseInt(x, 10))
  const pb = b.split(".").map((x) => parseInt(x, 10))
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const av = pa[i] ?? 0
    const bv = pb[i] ?? 0
    if (av !== bv) return av < bv
  }
  return false
}

// ─────────────────────────────── pattern-based risk fallback (catches misses)

function fallbackRisk(resource: Resource, field: ConfigField, from: string | boolean, to: string | boolean): RiskFlag | null {
  const key = field.key.toLowerCase()
  if (/encrypt/.test(key) && from === true && to === false) {
    return crit("Encryption disabled", `${resource.name}: ${field.label} turned off.`)
  }
  if (/(public).?(access|read|acl|ip)/.test(key) && (from === false || from === "false") && (to === true || to === "true")) {
    return warn("Public access enabled", `${resource.name}: ${field.label} now open to the public.`)
  }
  if (/replica|nodes/.test(key) && !/min|max/.test(key)) {
    const f = num(from)
    const t = num(to)
    if (Number.isFinite(f) && Number.isFinite(t) && t < f) {
      return warn("Capacity reduced", `${resource.name}: ${field.label} ${f} → ${t}.`)
    }
  }
  if (/(version)/.test(key) && typeof from === "string" && typeof to === "string" && versionLessThan(to, from)) {
    return warn("Version downgrade", `${resource.name}: ${field.label} ${from} → ${to}.`)
  }
  return null
}

export function fieldRisk(
  resource: Resource,
  field: ConfigField,
  from: string | boolean,
  to: string | boolean,
): RiskFlag | null {
  if (from === to) return null
  const ctx: RuleCtx = { resource, field, from, to, base: baseCost(resource) }
  const typeRisks = RISKS[resource.type]
  const specific = typeRisks?.[field.key]?.(ctx) ?? null
  if (specific) return { ...specific, resourceId: resource.id, fieldKey: field.key }
  const generic = fallbackRisk(resource, field, from, to)
  return generic ? { ...generic, resourceId: resource.id, fieldKey: field.key } : null
}

// ──────────────────────────────────────────────────────────── totals helpers

export function newResourceCost(resource: Resource): number {
  return baseCost(resource)
}

export function currentMonthlyCost(resources: Resource[]): number {
  return resources.reduce((sum, r) => sum + baseCost(r), 0)
}
