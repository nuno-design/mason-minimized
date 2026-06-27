export type ConfigFieldDef = {
  key: string
  label: string
  control: "text" | "select" | "toggle"
  defaultValue: string | boolean
  options?: string[]
  advanced?: boolean
}

export type ResourceTemplate = {
  id: string
  name: string
  type: string
  icon: string
  category: "primary" | "secondary"
  defaultSpec: string
  defaultCost: number
  configFields: ConfigFieldDef[]
}

export type ResourceCatalogGroup = {
  label: string
  icon: string
  items: ResourceTemplate[]
}

export const resourceCatalog: ResourceCatalogGroup[] = [
  {
    label: "Compute",
    icon: "Container",
    items: [
      {
        id: "ec2", name: "EC2 Instance", type: "EC2 Instance", icon: "Container", category: "primary",
        defaultSpec: "t3.micro", defaultCost: 8,
        configFields: [
          { key: "instanceType", label: "Instance type", control: "select", defaultValue: "t3.micro", options: ["t3.micro", "t3.small", "t3.medium", "m5.large", "c5.xlarge"] },
          { key: "os", label: "Operating system", control: "select", defaultValue: "Amazon Linux 2023", options: ["Amazon Linux 2023", "Ubuntu 22.04", "Windows Server 2022", "Debian 12"] },
          { key: "keyPair", label: "Key pair", control: "text", defaultValue: "my-key-pair", advanced: true },
          { key: "rootVolumeGb", label: "Root volume (GB)", control: "select", defaultValue: "30", options: ["8", "20", "30", "50", "100"], advanced: true },
          { key: "ebsOptimized", label: "EBS optimized", control: "toggle", defaultValue: true, advanced: true },
        ],
      },
      {
        id: "ebs", name: "EBS Volume", type: "EBS Volume", icon: "HardDrive", category: "secondary",
        defaultSpec: "gp3, 100 GB", defaultCost: 8,
        configFields: [
          { key: "volumeType", label: "Volume type", control: "select", defaultValue: "gp3", options: ["gp3", "gp2", "io2", "st1", "sc1"] },
          { key: "sizeGb", label: "Size (GB)", control: "select", defaultValue: "100", options: ["20", "50", "100", "200", "500", "1000"] },
          { key: "iops", label: "IOPS", control: "select", defaultValue: "3000", options: ["3000", "6000", "10000", "16000"], advanced: true },
          { key: "encryption", label: "Encryption", control: "toggle", defaultValue: true, advanced: true },
        ],
      },
      {
        id: "instance-profile", name: "Instance Profile", type: "IAM Instance Profile", icon: "Shield", category: "secondary",
        defaultSpec: "Linked to EC2 role", defaultCost: 0,
        configFields: [
          { key: "linkedRole", label: "Linked IAM role", control: "text", defaultValue: "ec2-instance-role" },
        ],
      },
      {
        id: "key-pair", name: "Key Pair", type: "EC2 Key Pair", icon: "Shield", category: "secondary",
        defaultSpec: "RSA 2048-bit", defaultCost: 0,
        configFields: [
          { key: "keyType", label: "Key type", control: "select", defaultValue: "RSA", options: ["RSA", "ED25519"] },
        ],
      },
      {
        id: "ecs", name: "ECS", type: "ECS Fargate", icon: "Container", category: "primary",
        defaultSpec: "0.5 vCPU / 1 GB", defaultCost: 30,
        configFields: [
          { key: "cpu", label: "CPU", control: "select", defaultValue: "0.5 vCPU", options: ["0.25 vCPU", "0.5 vCPU", "1 vCPU", "2 vCPU", "4 vCPU"] },
          { key: "memory", label: "Memory", control: "select", defaultValue: "1 GB", options: ["0.5 GB", "1 GB", "2 GB", "4 GB", "8 GB"] },
          { key: "desiredTasks", label: "Desired tasks", control: "select", defaultValue: "2", options: ["1", "2", "3", "4", "6"] },
          { key: "deployMode", label: "Deployment", control: "select", defaultValue: "Rolling update", options: ["Rolling update", "Blue/green"], advanced: true },
          { key: "healthCheckPath", label: "Health check path", control: "text", defaultValue: "/healthz", advanced: true },
        ],
      },
      {
        id: "eks", name: "EKS", type: "EKS Cluster", icon: "Container", category: "primary",
        defaultSpec: "Managed control plane", defaultCost: 73,
        configFields: [
          { key: "k8sVersion", label: "Kubernetes version", control: "select", defaultValue: "1.29", options: ["1.29", "1.28", "1.27"] },
          { key: "nodeInstanceType", label: "Node instance type", control: "select", defaultValue: "t3.medium", options: ["t3.medium", "t3.large", "m5.large", "c5.xlarge"] },
          { key: "minNodes", label: "Minimum nodes", control: "select", defaultValue: "2", options: ["1", "2", "3"], advanced: true },
          { key: "maxNodes", label: "Maximum nodes", control: "select", defaultValue: "4", options: ["3", "4", "6", "10"], advanced: true },
          { key: "endpointAccess", label: "Endpoint access", control: "select", defaultValue: "Public + private", options: ["Public", "Private", "Public + private"], advanced: true },
        ],
      },
    ],
  },
  {
    label: "IAM",
    icon: "Shield",
    items: [
      {
        id: "iam-role", name: "IAM Role", type: "IAM Role", icon: "Shield", category: "secondary",
        defaultSpec: "Service role", defaultCost: 0,
        configFields: [
          { key: "trustedService", label: "Trusted service", control: "select", defaultValue: "ECS", options: ["EC2", "ECS", "EKS", "Lambda", "S3", "CloudFormation"] },
          { key: "permissionsBoundary", label: "Permissions boundary", control: "toggle", defaultValue: false, advanced: true },
        ],
      },
      {
        id: "iam-policy", name: "IAM Policy", type: "IAM Policy", icon: "Shield", category: "secondary",
        defaultSpec: "Custom policy", defaultCost: 0,
        configFields: [
          { key: "policyType", label: "Policy type", control: "select", defaultValue: "Custom", options: ["Custom", "AWS managed"] },
        ],
      },
      {
        id: "iam-user", name: "IAM User", type: "IAM User", icon: "Shield", category: "secondary",
        defaultSpec: "Console + CLI access", defaultCost: 0,
        configFields: [
          { key: "accessType", label: "Access type", control: "select", defaultValue: "Console + CLI", options: ["Console only", "CLI only", "Console + CLI"] },
          { key: "mfa", label: "Require MFA", control: "toggle", defaultValue: true, advanced: true },
        ],
      },
    ],
  },
  {
    label: "Networking",
    icon: "Network",
    items: [
      {
        id: "vpc", name: "VPC", type: "AWS VPC", icon: "Network", category: "secondary",
        defaultSpec: "10.0.0.0/16", defaultCost: 0,
        configFields: [
          { key: "cidr", label: "CIDR block", control: "select", defaultValue: "10.0.0.0/16", options: ["10.0.0.0/16", "10.1.0.0/16", "172.16.0.0/16", "192.168.0.0/16"] },
          { key: "dnsHostnames", label: "DNS hostnames", control: "toggle", defaultValue: true, advanced: true },
          { key: "flowLogs", label: "VPC flow logs", control: "toggle", defaultValue: false, advanced: true },
        ],
      },
      {
        id: "subnet", name: "Subnets", type: "VPC Subnets", icon: "Network", category: "secondary",
        defaultSpec: "Public + private", defaultCost: 0,
        configFields: [
          { key: "subnetType", label: "Subnet type", control: "select", defaultValue: "Public + private", options: ["Public + private", "Public only", "Private only"] },
          { key: "azCount", label: "Availability zones", control: "select", defaultValue: "2", options: ["2", "3"] },
          { key: "autoAssignPublicIp", label: "Auto-assign public IP", control: "toggle", defaultValue: true, advanced: true },
        ],
      },
      {
        id: "igw", name: "Internet Gateway", type: "Internet Gateway", icon: "Globe", category: "secondary",
        defaultSpec: "Attached to VPC", defaultCost: 0,
        configFields: [],
      },
      {
        id: "nat", name: "NAT Gateway", type: "NAT Gateway", icon: "ArrowUpRight", category: "secondary",
        defaultSpec: "Single AZ", defaultCost: 32,
        configFields: [
          { key: "natType", label: "Deployment", control: "select", defaultValue: "Single AZ", options: ["Single AZ", "Multi AZ"] },
        ],
      },
      {
        id: "route-table", name: "Route Table", type: "Route Table", icon: "Network", category: "secondary",
        defaultSpec: "Public + private routes", defaultCost: 0,
        configFields: [
          { key: "routeType", label: "Route type", control: "select", defaultValue: "Public", options: ["Public", "Private"] },
        ],
      },
      {
        id: "sg", name: "Security Groups", type: "Security Groups", icon: "Shield", category: "secondary",
        defaultSpec: "Least-privilege rules", defaultCost: 0,
        configFields: [
          { key: "description", label: "Description", control: "text", defaultValue: "Managed by Mason" },
        ],
      },
      {
        id: "vpc-endpoint", name: "VPC Endpoint", type: "VPC Endpoint", icon: "Network", category: "secondary",
        defaultSpec: "Gateway endpoint", defaultCost: 0,
        configFields: [
          { key: "service", label: "Service", control: "select", defaultValue: "S3", options: ["S3", "DynamoDB", "ECR", "CloudWatch Logs", "SQS"] },
          { key: "endpointType", label: "Endpoint type", control: "select", defaultValue: "Gateway", options: ["Gateway", "Interface"] },
        ],
      },
    ],
  },
  {
    label: "Storage",
    icon: "HardDrive",
    items: [
      {
        id: "s3", name: "S3 Bucket", type: "S3 Bucket", icon: "HardDrive", category: "primary",
        defaultSpec: "Standard, versioned", defaultCost: 3,
        configFields: [
          { key: "versioning", label: "Versioning", control: "toggle", defaultValue: true },
          { key: "encryption", label: "Server-side encryption", control: "select", defaultValue: "SSE-S3", options: ["SSE-S3", "SSE-KMS", "None"], advanced: true },
          { key: "blockPublicAccess", label: "Block public access", control: "toggle", defaultValue: true, advanced: true },
          { key: "lifecycle", label: "Lifecycle rules", control: "toggle", defaultValue: false, advanced: true },
        ],
      },
    ],
  },
  {
    label: "Database",
    icon: "Database",
    items: [
      {
        id: "rds", name: "RDS", type: "RDS PostgreSQL", icon: "Database", category: "primary",
        defaultSpec: "db.t4g.micro, 20 GB", defaultCost: 15,
        configFields: [
          { key: "engine", label: "Engine", control: "select", defaultValue: "PostgreSQL", options: ["PostgreSQL", "MySQL", "MariaDB"] },
          { key: "engineVersion", label: "Engine version", control: "select", defaultValue: "16.4", options: ["16.4", "15.6", "14.11"] },
          { key: "instanceClass", label: "Instance class", control: "select", defaultValue: "db.t4g.micro", options: ["db.t4g.micro", "db.t4g.small", "db.t4g.medium", "db.m6g.large"] },
          { key: "storageGb", label: "Storage (GB)", control: "select", defaultValue: "20", options: ["20", "50", "100", "200", "500"] },
          { key: "multiAz", label: "Multi-AZ deployment", control: "toggle", defaultValue: false, advanced: true },
          { key: "backupRetention", label: "Backup retention", control: "select", defaultValue: "7 days", options: ["1 day", "7 days", "14 days", "30 days"], advanced: true },
          { key: "autoMinorUpgrade", label: "Auto minor version upgrade", control: "toggle", defaultValue: true, advanced: true },
          { key: "encryption", label: "Storage encryption", control: "toggle", defaultValue: true, advanced: true },
        ],
      },
      {
        id: "elasticache", name: "ElastiCache", type: "ElastiCache Redis", icon: "MemoryStick", category: "primary",
        defaultSpec: "cache.t4g.micro", defaultCost: 25,
        configFields: [
          { key: "nodeType", label: "Node type", control: "select", defaultValue: "cache.t4g.micro", options: ["cache.t4g.micro", "cache.t4g.small", "cache.t4g.medium", "cache.r6g.large"] },
          { key: "engineVersion", label: "Engine version", control: "select", defaultValue: "7.x", options: ["7.x", "6.x"] },
          { key: "replicas", label: "Read replicas", control: "select", defaultValue: "0", options: ["0", "1", "2"], advanced: true },
          { key: "multiAz", label: "Multi-AZ", control: "toggle", defaultValue: false, advanced: true },
          { key: "autoFailover", label: "Automatic failover", control: "toggle", defaultValue: false, advanced: true },
        ],
      },
    ],
  },
  {
    label: "Application",
    icon: "Globe",
    items: [
      {
        id: "alb", name: "Load Balancer", type: "Application Load Balancer", icon: "Globe", category: "primary",
        defaultSpec: "Internet-facing, HTTPS", defaultCost: 22,
        configFields: [
          { key: "scheme", label: "Scheme", control: "select", defaultValue: "Internet-facing", options: ["Internet-facing", "Internal"] },
          { key: "protocol", label: "Protocol", control: "select", defaultValue: "HTTPS", options: ["HTTPS", "HTTP"] },
          { key: "targetPort", label: "Target port", control: "text", defaultValue: "3000" },
          { key: "sslCert", label: "SSL certificate", control: "text", defaultValue: "ACM auto-managed", advanced: true },
          { key: "waf", label: "WAF enabled", control: "toggle", defaultValue: false, advanced: true },
          { key: "accessLogs", label: "Access logs", control: "toggle", defaultValue: false, advanced: true },
        ],
      },
      {
        id: "secrets", name: "Secrets Manager", type: "Secrets Manager", icon: "Shield", category: "secondary",
        defaultSpec: "Encrypted secrets store", defaultCost: 1,
        configFields: [
          { key: "secretName", label: "Secret name", control: "text", defaultValue: "app/secrets" },
          { key: "autoRotation", label: "Auto-rotation", control: "toggle", defaultValue: false, advanced: true },
          { key: "rotationInterval", label: "Rotation interval", control: "select", defaultValue: "30 days", options: ["30 days", "60 days", "90 days"], advanced: true },
        ],
      },
    ],
  },
]
