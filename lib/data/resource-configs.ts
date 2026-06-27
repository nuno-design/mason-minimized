// AWS-realistic config fields per resource type, organized into tabs
// Used by the plan page config panel

import type { FieldValidator } from "@/lib/utils/field-validation"

export type ConfigField = {
  key: string
  label: string
  control: "text" | "select" | "toggle" | "checkbox"
  defaultValue: string | boolean
  options?: string[]
  // Set on fields that AWS treats as immutable post-creation. Changing them
  // requires destroy + recreate, which should be a separate "Replace resource"
  // flow rather than an inline edit.
  immutable?: boolean
  immutableReason?: string
  // Optional client-side validation for free-text fields.
  validator?: FieldValidator
  min?: number
  max?: number
  pattern?: string
  patternMessage?: string
  inputMode?: "numeric" | "decimal" | "text" | "email" | "url"
}

export type ConfigTab = {
  label: string
  fields: ConfigField[]
}

export type ResourceTypeConfig = {
  typeOptions?: { label: string; types: string[] } // selector to switch resource type
  tabs: ConfigTab[]
}

// Map from resource.type → full config
const configs: Record<string, ResourceTypeConfig> = {
  "ECS Fargate": {
    typeOptions: { label: "Compute type", types: ["ECS Fargate", "EKS Cluster", "EC2 Instance"] },
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "cpu", label: "CPU", control: "select", defaultValue: "0.5 vCPU", options: ["0.25 vCPU", "0.5 vCPU", "1 vCPU", "2 vCPU", "4 vCPU"] },
          { key: "memory", label: "Memory", control: "select", defaultValue: "1 GB", options: ["0.5 GB", "1 GB", "2 GB", "4 GB", "8 GB"] },
          { key: "desired_tasks", label: "Desired tasks", control: "select", defaultValue: "2", options: ["1", "2", "3", "4", "6"] },
          { key: "deploy_mode", label: "Deployment mode", control: "select", defaultValue: "Rolling update", options: ["Rolling update", "Blue/green"] },
        ],
      },
      {
        label: "Networking",
        fields: [
          { key: "container_port", label: "Container port", control: "text", defaultValue: "3000", validator: "port", inputMode: "numeric" },
          { key: "healthcheck", label: "Health check path", control: "text", defaultValue: "/healthz", validator: "path" },
          { key: "public_ip", label: "Assign public IP", control: "toggle", defaultValue: false },
        ],
      },
      {
        label: "Scaling",
        fields: [
          { key: "min_tasks", label: "Minimum tasks", control: "select", defaultValue: "2", options: ["1", "2", "3"] },
          { key: "max_tasks", label: "Maximum tasks", control: "select", defaultValue: "6", options: ["4", "6", "8", "10"] },
          { key: "cpu_autoscale", label: "CPU autoscaling", control: "toggle", defaultValue: true },
          { key: "memory_autoscale", label: "Memory autoscaling", control: "toggle", defaultValue: false },
        ],
      },
      {
        label: "Environment",
        fields: [
          { key: "node_env", label: "NODE_ENV", control: "text", defaultValue: "production" },
          { key: "secrets_inject", label: "Inject secrets at runtime", control: "toggle", defaultValue: true },
          { key: "startup_cmd", label: "Startup command", control: "text", defaultValue: "pnpm start", validator: "command" },
        ],
      },
      {
        label: "Monitoring",
        fields: [
          { key: "logs", label: "Ship logs to CloudWatch", control: "toggle", defaultValue: true },
          { key: "xray", label: "Distributed tracing (X-Ray)", control: "toggle", defaultValue: false },
          { key: "alarms", label: "CPU and memory alarms", control: "checkbox", defaultValue: true },
        ],
      },
    ],
  },

  "EKS Cluster": {
    typeOptions: { label: "Compute type", types: ["ECS Fargate", "EKS Cluster", "EC2 Instance"] },
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "k8s_version", label: "Kubernetes version", control: "select", defaultValue: "1.29", options: ["1.29", "1.28", "1.27"] },
          { key: "node_type", label: "Node instance type", control: "select", defaultValue: "t3.medium", options: ["t3.medium", "t3.large", "m5.large", "c5.xlarge"] },
          { key: "endpoint_access", label: "Endpoint access", control: "select", defaultValue: "Public + private", options: ["Public", "Private", "Public + private"] },
        ],
      },
      {
        label: "Node Groups",
        fields: [
          { key: "min_nodes", label: "Minimum nodes", control: "select", defaultValue: "2", options: ["1", "2", "3"] },
          { key: "max_nodes", label: "Maximum nodes", control: "select", defaultValue: "4", options: ["3", "4", "6", "10"] },
          { key: "disk_size", label: "Node disk size (GB)", control: "select", defaultValue: "20", options: ["20", "50", "100"] },
          { key: "ami_type", label: "AMI type", control: "select", defaultValue: "AL2_x86_64", options: ["AL2_x86_64", "AL2_ARM_64", "BOTTLEROCKET_x86_64"] },
        ],
      },
      {
        label: "Networking",
        fields: [
          { key: "service_cidr", label: "Service CIDR", control: "text", defaultValue: "172.20.0.0/16", immutable: true, immutableReason: "Set at cluster creation. Replace the cluster to change.", validator: "cidr" },
          { key: "dns_cluster_ip", label: "DNS cluster IP", control: "text", defaultValue: "172.20.0.10", immutable: true, immutableReason: "Derived from service CIDR at cluster creation.", validator: "ipv4" },
          { key: "public_access_cidrs", label: "Public access CIDRs", control: "text", defaultValue: "0.0.0.0/0", validator: "cidr" },
        ],
      },
      {
        label: "Logging",
        fields: [
          { key: "api_server_logs", label: "API server logs", control: "toggle", defaultValue: true },
          { key: "audit_logs", label: "Audit logs", control: "toggle", defaultValue: true },
          { key: "authenticator_logs", label: "Authenticator logs", control: "toggle", defaultValue: false },
          { key: "controller_logs", label: "Controller manager logs", control: "toggle", defaultValue: false },
        ],
      },
    ],
  },

  "EC2 Instance": {
    typeOptions: { label: "Compute type", types: ["ECS Fargate", "EKS Cluster", "EC2 Instance"] },
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "instance_type", label: "Instance type", control: "select", defaultValue: "t3.micro", options: ["t3.micro", "t3.small", "t3.medium", "m5.large", "c5.xlarge"] },
          { key: "os", label: "Operating system", control: "select", defaultValue: "Amazon Linux 2023", options: ["Amazon Linux 2023", "Ubuntu 22.04", "Windows Server 2022", "Debian 12"] },
          { key: "tenancy", label: "Tenancy", control: "select", defaultValue: "Default", options: ["Default", "Dedicated", "Dedicated host"], immutable: true, immutableReason: "Tenancy is fixed at instance launch." },
        ],
      },
      {
        label: "Storage",
        fields: [
          { key: "root_volume_type", label: "Volume type", control: "select", defaultValue: "gp3", options: ["gp3", "gp2", "io2"] },
          { key: "root_volume_size", label: "Volume size (GB)", control: "select", defaultValue: "30", options: ["8", "20", "30", "50", "100"] },
          { key: "ebs_optimized", label: "EBS optimized", control: "toggle", defaultValue: true },
          { key: "encryption", label: "Encrypt volume", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Networking",
        fields: [
          { key: "public_ip", label: "Auto-assign public IP", control: "toggle", defaultValue: true },
          { key: "source_dest_check", label: "Source/destination check", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Security",
        fields: [
          { key: "key_pair", label: "Key pair", control: "text", defaultValue: "my-key-pair" },
          { key: "iam_role", label: "IAM instance profile", control: "text", defaultValue: "ec2-instance-role" },
          { key: "monitoring", label: "Detailed monitoring", control: "toggle", defaultValue: false },
          { key: "termination_protection", label: "Termination protection", control: "toggle", defaultValue: false },
        ],
      },
    ],
  },

  "RDS PostgreSQL": {
    typeOptions: { label: "Database engine", types: ["RDS PostgreSQL", "RDS MySQL", "ElastiCache Redis"] },
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "engine", label: "Engine", control: "select", defaultValue: "PostgreSQL", options: ["PostgreSQL", "MySQL", "MariaDB"], immutable: true, immutableReason: "Engine swap requires destroy + recreate. Use Replace resource." },
          { key: "engine_version", label: "Version", control: "select", defaultValue: "16.4", options: ["16.4", "15.6", "14.11"] },
          { key: "instance_class", label: "Instance class", control: "select", defaultValue: "db.t4g.micro", options: ["db.t4g.micro", "db.t4g.small", "db.t4g.medium", "db.m6g.large"] },
        ],
      },
      {
        label: "Storage",
        fields: [
          { key: "storage_type", label: "Storage type", control: "select", defaultValue: "gp3", options: ["gp3", "io1", "io2"] },
          { key: "allocated_storage", label: "Allocated storage (GB)", control: "select", defaultValue: "20", options: ["20", "50", "100", "200", "500"] },
          { key: "storage_autoscaling", label: "Storage autoscaling", control: "toggle", defaultValue: true },
          { key: "max_storage", label: "Maximum storage (GB)", control: "select", defaultValue: "100", options: ["50", "100", "200", "500", "1000"] },
        ],
      },
      {
        label: "Connectivity",
        fields: [
          { key: "port", label: "Port", control: "text", defaultValue: "5432", validator: "port", inputMode: "numeric" },
          { key: "public_access", label: "Public access", control: "toggle", defaultValue: false },
          { key: "ca_cert", label: "Certificate authority", control: "select", defaultValue: "rds-ca-rsa2048-g1", options: ["rds-ca-rsa2048-g1", "rds-ca-ecc384-g1"] },
        ],
      },
      {
        label: "Authentication",
        fields: [
          { key: "master_username", label: "Master username", control: "text", defaultValue: "mason_admin", immutable: true, immutableReason: "Master username is set at database creation and cannot be changed." },
          { key: "password_in_secrets", label: "Store password in Secrets Manager", control: "checkbox", defaultValue: true },
          { key: "iam_auth", label: "IAM database authentication", control: "toggle", defaultValue: false },
        ],
      },
      {
        label: "Backup",
        fields: [
          { key: "backup_retention", label: "Backup retention", control: "select", defaultValue: "7 days", options: ["1 day", "3 days", "7 days", "14 days", "30 days"] },
          { key: "backup_window", label: "Backup window", control: "select", defaultValue: "03:00–04:00 UTC", options: ["03:00–04:00 UTC", "04:00–05:00 UTC", "No preference"] },
          { key: "copy_tags_to_snapshots", label: "Copy tags to snapshots", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Encryption",
        fields: [
          { key: "encryption", label: "Storage encryption", control: "toggle", defaultValue: true },
          { key: "kms_key", label: "KMS key", control: "select", defaultValue: "aws/rds", options: ["aws/rds", "Custom KMS key"] },
          { key: "tls_required", label: "Require TLS", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Scaling",
        fields: [
          { key: "multi_az", label: "Multi-AZ deployment", control: "toggle", defaultValue: false },
          { key: "read_replicas", label: "Read replicas", control: "select", defaultValue: "0", options: ["0", "1", "2", "3"] },
          { key: "auto_minor_upgrade", label: "Auto minor version upgrade", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Monitoring",
        fields: [
          { key: "perf_insights", label: "Performance Insights", control: "toggle", defaultValue: true },
          { key: "enhanced_monitoring", label: "Enhanced monitoring", control: "toggle", defaultValue: false },
          { key: "slow_query_logs", label: "Slow query logs", control: "checkbox", defaultValue: true },
        ],
      },
    ],
  },

  "RDS MySQL": {
    typeOptions: { label: "Database engine", types: ["RDS PostgreSQL", "RDS MySQL", "ElastiCache Redis"] },
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "engine_version", label: "Version", control: "select", defaultValue: "8.0.36", options: ["8.0.36", "8.0.35", "5.7.44"] },
          { key: "instance_class", label: "Instance class", control: "select", defaultValue: "db.t4g.micro", options: ["db.t4g.micro", "db.t4g.small", "db.t4g.medium", "db.m6g.large"] },
        ],
      },
      {
        label: "Storage",
        fields: [
          { key: "storage_type", label: "Storage type", control: "select", defaultValue: "gp3", options: ["gp3", "io1"] },
          { key: "allocated_storage", label: "Allocated storage (GB)", control: "select", defaultValue: "20", options: ["20", "50", "100", "200"] },
          { key: "storage_autoscaling", label: "Storage autoscaling", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Connectivity",
        fields: [
          { key: "port", label: "Port", control: "text", defaultValue: "3306", validator: "port", inputMode: "numeric" },
          { key: "public_access", label: "Public access", control: "toggle", defaultValue: false },
        ],
      },
      {
        label: "Backup",
        fields: [
          { key: "backup_retention", label: "Backup retention", control: "select", defaultValue: "7 days", options: ["1 day", "7 days", "14 days", "30 days"] },
          { key: "binary_logging", label: "Binary logging", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Monitoring",
        fields: [
          { key: "perf_insights", label: "Performance Insights", control: "toggle", defaultValue: true },
          { key: "slow_query_logs", label: "Slow query logs", control: "checkbox", defaultValue: true },
          { key: "general_logs", label: "General logs", control: "checkbox", defaultValue: false },
        ],
      },
    ],
  },

  "ElastiCache Redis": {
    typeOptions: { label: "Database engine", types: ["RDS PostgreSQL", "RDS MySQL", "ElastiCache Redis"] },
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "node_type", label: "Node type", control: "select", defaultValue: "cache.t4g.micro", options: ["cache.t4g.micro", "cache.t4g.small", "cache.t4g.medium", "cache.r6g.large"] },
          { key: "engine_version", label: "Engine version", control: "select", defaultValue: "7.1", options: ["7.1", "7.0", "6.2"] },
          { key: "num_shards", label: "Number of shards", control: "select", defaultValue: "1", options: ["1", "2", "3"], immutable: true, immutableReason: "Shard count is set at cluster creation. Resharding requires a new cluster." },
          { key: "replicas_per_shard", label: "Replicas per shard", control: "select", defaultValue: "0", options: ["0", "1", "2"] },
        ],
      },
      {
        label: "Connectivity",
        fields: [
          { key: "port", label: "Port", control: "text", defaultValue: "6379", immutable: true, immutableReason: "Port is fixed at cluster creation for ElastiCache.", validator: "port", inputMode: "numeric" },
          { key: "encryption_transit", label: "Encryption in transit", control: "toggle", defaultValue: true, immutable: true, immutableReason: "Encryption in transit is set at cluster creation." },
          { key: "encryption_rest", label: "Encryption at rest", control: "toggle", defaultValue: true, immutable: true, immutableReason: "Encryption at rest is set at cluster creation." },
        ],
      },
      {
        label: "Availability",
        fields: [
          { key: "multi_az", label: "Multi-AZ", control: "toggle", defaultValue: false },
          { key: "auto_failover", label: "Automatic failover", control: "toggle", defaultValue: false },
          { key: "maintenance_window", label: "Maintenance window", control: "select", defaultValue: "Sun 05:00–06:00 UTC", options: ["Sun 05:00–06:00 UTC", "Sat 03:00–04:00 UTC", "No preference"] },
        ],
      },
      {
        label: "Backup",
        fields: [
          { key: "backup_retention", label: "Backup retention (days)", control: "select", defaultValue: "1", options: ["0", "1", "7", "14"] },
          { key: "snapshot_window", label: "Snapshot window", control: "select", defaultValue: "05:00–06:00 UTC", options: ["05:00–06:00 UTC", "06:00–07:00 UTC", "No preference"] },
        ],
      },
      {
        label: "Parameters",
        fields: [
          { key: "maxmemory_policy", label: "Eviction policy", control: "select", defaultValue: "volatile-lru", options: ["volatile-lru", "allkeys-lru", "volatile-ttl", "noeviction"] },
          { key: "notify_keyspace", label: "Keyspace notifications", control: "toggle", defaultValue: false },
        ],
      },
    ],
  },

  "Application Load Balancer": {
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "scheme", label: "Scheme", control: "select", defaultValue: "Internet-facing", options: ["Internet-facing", "Internal"] },
          { key: "ip_type", label: "IP address type", control: "select", defaultValue: "IPv4", options: ["IPv4", "Dual-stack"] },
        ],
      },
      {
        label: "Listeners",
        fields: [
          { key: "protocol", label: "Protocol", control: "select", defaultValue: "HTTPS", options: ["HTTPS", "HTTP"] },
          { key: "port", label: "Port", control: "text", defaultValue: "443", validator: "port", inputMode: "numeric" },
          { key: "ssl_policy", label: "SSL policy", control: "select", defaultValue: "ELBSecurityPolicy-TLS13-1-2-2021-06", options: ["ELBSecurityPolicy-TLS13-1-2-2021-06", "ELBSecurityPolicy-2016-08", "ELBSecurityPolicy-FS-1-2-Res-2020-10"] },
          { key: "ssl_cert", label: "SSL certificate", control: "text", defaultValue: "ACM auto-managed" },
        ],
      },
      {
        label: "Target Group",
        fields: [
          { key: "target_type", label: "Target type", control: "select", defaultValue: "IP", options: ["IP", "Instance", "Lambda"] },
          { key: "target_port", label: "Target port", control: "text", defaultValue: "3000", validator: "port", inputMode: "numeric" },
          { key: "health_path", label: "Health check path", control: "text", defaultValue: "/healthz", validator: "path" },
          { key: "health_interval", label: "Health check interval (s)", control: "select", defaultValue: "30", options: ["15", "30", "60"] },
          { key: "healthy_threshold", label: "Healthy threshold", control: "select", defaultValue: "3", options: ["2", "3", "5"] },
        ],
      },
      {
        label: "Security",
        fields: [
          { key: "waf", label: "AWS WAF", control: "toggle", defaultValue: false },
          { key: "shield", label: "AWS Shield Advanced", control: "toggle", defaultValue: false },
          { key: "desync_mitigation", label: "Desync mitigation mode", control: "select", defaultValue: "Defensive", options: ["Defensive", "Strictest", "Monitor"] },
        ],
      },
      {
        label: "Monitoring",
        fields: [
          { key: "access_logs", label: "Access logs", control: "toggle", defaultValue: false },
          { key: "connection_logs", label: "Connection logs", control: "toggle", defaultValue: false },
        ],
      },
    ],
  },

  "AWS VPC": {
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "cidr", label: "IPv4 CIDR block", control: "select", defaultValue: "10.0.0.0/16", options: ["10.0.0.0/16", "10.1.0.0/16", "172.16.0.0/16", "192.168.0.0/16"], immutable: true, immutableReason: "Primary VPC CIDR cannot be changed. Add secondary CIDRs or replace the VPC." },
          { key: "tenancy", label: "Tenancy", control: "select", defaultValue: "Default", options: ["Default", "Dedicated"], immutable: true, immutableReason: "VPC tenancy is fixed at creation." },
        ],
      },
      {
        label: "DNS",
        fields: [
          { key: "dns_resolution", label: "DNS resolution", control: "toggle", defaultValue: true },
          { key: "dns_hostnames", label: "DNS hostnames", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Monitoring",
        fields: [
          { key: "flow_logs", label: "VPC flow logs", control: "toggle", defaultValue: false },
          { key: "flow_log_destination", label: "Flow log destination", control: "select", defaultValue: "CloudWatch Logs", options: ["CloudWatch Logs", "S3"] },
          { key: "flow_log_filter", label: "Filter", control: "select", defaultValue: "All", options: ["All", "Accept", "Reject"] },
        ],
      },
    ],
  },

  "Security Groups": {
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "description", label: "Description", control: "text", defaultValue: "Managed by Mason" },
        ],
      },
      {
        label: "Inbound Rules",
        fields: [
          { key: "inbound_https", label: "Allow HTTPS (443)", control: "toggle", defaultValue: true },
          { key: "inbound_http", label: "Allow HTTP (80)", control: "toggle", defaultValue: false },
          { key: "inbound_ssh", label: "Allow SSH (22)", control: "toggle", defaultValue: false },
          { key: "inbound_custom", label: "Custom port", control: "text", defaultValue: "", validator: "port", inputMode: "numeric" },
        ],
      },
      {
        label: "Outbound Rules",
        fields: [
          { key: "outbound_all", label: "Allow all outbound", control: "toggle", defaultValue: true },
          { key: "outbound_https_only", label: "Restrict to HTTPS only", control: "toggle", defaultValue: false },
        ],
      },
    ],
  },

  "S3 Bucket": {
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "versioning", label: "Versioning", control: "toggle", defaultValue: true },
          { key: "object_lock", label: "Object lock", control: "toggle", defaultValue: false, immutable: true, immutableReason: "Object Lock must be enabled at bucket creation. Cannot be turned on later." },
        ],
      },
      {
        label: "Permissions",
        fields: [
          { key: "block_public_acls", label: "Block public ACLs", control: "toggle", defaultValue: true },
          { key: "block_public_policy", label: "Block public bucket policies", control: "toggle", defaultValue: true },
          { key: "ignore_public_acls", label: "Ignore public ACLs", control: "toggle", defaultValue: true },
          { key: "restrict_public_buckets", label: "Restrict public buckets", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Encryption",
        fields: [
          { key: "encryption_type", label: "Encryption type", control: "select", defaultValue: "SSE-S3", options: ["SSE-S3", "SSE-KMS", "DSSE-KMS"] },
          { key: "bucket_key", label: "Bucket key", control: "toggle", defaultValue: true },
        ],
      },
      {
        label: "Lifecycle",
        fields: [
          { key: "lifecycle_enabled", label: "Lifecycle rules", control: "toggle", defaultValue: false },
          { key: "intelligent_tiering", label: "Intelligent tiering", control: "toggle", defaultValue: false },
          { key: "expiration_days", label: "Object expiration (days)", control: "select", defaultValue: "None", options: ["None", "30", "90", "365"] },
        ],
      },
    ],
  },

  "NAT Gateway": {
    tabs: [
      {
        label: "Overview",
        fields: [
          { key: "connectivity", label: "Connectivity type", control: "select", defaultValue: "Public", options: ["Public", "Private"], immutable: true, immutableReason: "Connectivity type is set at gateway creation." },
          { key: "eip_allocation", label: "Elastic IP allocation", control: "select", defaultValue: "Auto-allocate", options: ["Auto-allocate", "Use existing"], immutable: true, immutableReason: "EIP allocation is bound at gateway creation." },
        ],
      },
    ],
  },
}

// Fallback for types not in the map
const fallbackConfig: ResourceTypeConfig = {
  tabs: [
    {
      label: "Overview",
      fields: [
        { key: "scope", label: "Scope", control: "text", defaultValue: "Sandbox environment" },
        { key: "managed_by", label: "Managed by", control: "text", defaultValue: "Mason auto-configuration" },
      ],
    },
  ],
}

export function getResourceTypeConfig(resourceType: string): ResourceTypeConfig {
  return configs[resourceType] ?? fallbackConfig
}
