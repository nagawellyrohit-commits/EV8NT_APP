variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "env" {
  type        = string
  default     = "staging"
  description = "staging | prod"
}

variable "vpc_cidr" {
  type    = string
  default = "10.42.0.0/16"
}

variable "primary_domain" {
  type    = string
  default = "ev8nt.com"
}

# Cost-Optimization Toggles (Scale Up Only When Subscriber Volume Justifies!)
variable "db_instance_class" {
  type        = string
  default     = "db.t4g.small"
  description = "Launch: db.t4g.small (~$31/mo Single-AZ) -> 5k+: db.r6g.large Multi-AZ (~$374/mo)"
}

variable "db_multi_az" {
  type    = bool
  default = false
}

variable "enable_read_replica" {
  type        = bool
  default     = false
  description = "Enable RDS PostgreSQL read replica for 136 canonical reports at >=1,000 paid subscribers"
}

variable "db_replica_class" {
  type    = string
  default = "db.t4g.medium"
}

variable "enable_ha_nat" {
  type        = bool
  default     = false
  description = "false = 1 NAT Gateway (~$41/mo savings at launch); true = 2-AZ HA NAT at >=5,000 subs"
}

variable "enable_redis" {
  type        = bool
  default     = false
  description = "false = zero-cost bounded in-memory LRU cache at launch; true = ElastiCache cache.t4g.micro/small at >=1,000 subs"
}

variable "redis_node_type" {
  type    = string
  default = "cache.t4g.micro"
}

variable "api_cpu" {
  type    = number
  default = 512 # 0.5 vCPU ARM64 Graviton2 (~20% cheaper than x86)
}

variable "api_memory" {
  type    = number
  default = 1024 # 1 GB
}

variable "api_desired_count" {
  type    = number
  default = 1
}

variable "api_max_count" {
  type    = number
  default = 6
}

variable "enable_fargate_spot_workers" {
  type        = bool
  default     = true
  description = "Run non-critical async batch workers on Fargate Spot (~60-70% savings)"
}

variable "log_retention_days" {
  type    = number
  default = 30 # 30d staging / 90d prod
}

variable "common_tags" {
  type = map(string)
  default = {
    Product = "EV8NT"
    Owner   = "Storytellers Branding and Advertising Pvt. Ltd."
    Managed = "Terraform"
    CostOpt = "Arm64-Lean-Launch"
  }
}
