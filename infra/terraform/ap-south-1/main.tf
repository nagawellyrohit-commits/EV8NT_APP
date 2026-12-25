# EV8NT Production Infrastructure-as-Code — AWS Mumbai (ap-south-1)
# STATUS: STAGED SPECIFICATION ONLY — DO NOT RUN `terraform apply` WITHOUT EXPLICIT OWNER APPROVAL (§05)
#
# Cost-Optimized Architecture Highlights:
# - ARM64 Graviton2 ECS Fargate (~20% lower compute cost than x86) + Fargate Spot for async batch workers (~65% savings)
# - Right-sized RDS PG16 (`db.t4g.small` launch -> `db.r6g.large` Multi-AZ + optional RO replica via toggles)
# - Optional ElastiCache Redis toggle (free bounded in-memory LRU cache at <1k subs)
# - S3 VPC Gateway Endpoint ($0) to eliminate NAT Gateway charges on S3/ClamAV/KMS media traffic
# - S3 Quarantine -> Cleared buckets with Intelligent-Tiering & Glacier lifecycle transitions + 7d multipart abort
# - Least-privilege IAM task role for S3, KMS, Polly, Textract, Rekognition, SES, Bedrock & Secrets Manager

terraform {
  required_version = ">= 1.9.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.75"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

data "aws_availability_zones" "available" {
  state = "available"
}

# 1. KMS Customer Managed Key (Encryption at Rest: RDS, S3 KYC/Media, Secrets, CloudWatch)
resource "aws_kms_key" "ev8nt_master" {
  description             = "EV8NT platform encryption key (PostgreSQL, S3 KYC/Media, Secrets)"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  tags                    = var.common_tags
}

# 2. VPC & 2-AZ Network Isolation (Mumbai ap-south-1a, 1b)
resource "aws_vpc" "ev8nt" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true
  tags                 = merge(var.common_tags, { Name = "ev8nt-${var.env}-vpc" })
}

# FREE S3 VPC Gateway Endpoint — eliminates NAT Gateway processing fees ($0.056/GB) for S3 media!
resource "aws_vpc_endpoint" "s3_gateway" {
  vpc_id            = aws_vpc.ev8nt.id
  service_name      = "com.amazonaws.${var.aws_region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = [aws_route_table.private_a.id, aws_route_table.private_b.id]
  tags              = var.common_tags
}

# 3. Right-Sized RDS PostgreSQL 16 Primary + Toggleable Analytical Read Replica (136 Canonical Reports)
resource "aws_db_subnet_group" "ev8nt" {
  name       = "ev8nt-${var.env}-db-subnets"
  subnet_ids = [aws_subnet.private_a.id, aws_subnet.private_b.id]
  tags       = var.common_tags
}

resource "aws_db_instance" "postgres_primary" {
  identifier                  = "ev8nt-${var.env}-pg16-primary"
  engine                      = "postgres"
  engine_version              = "16.6"
  instance_class              = var.db_instance_class
  allocated_storage           = 50
  max_allocated_storage       = 1000
  storage_type                = "gp3"
  storage_encrypted           = true
  kms_key_id                  = aws_kms_key.ev8nt_master.arn
  db_name                     = "ev8nt_${var.env}"
  username                    = "ev8nt_admin"
  manage_master_user_password = true
  multi_az                    = var.db_multi_az
  db_subnet_group_name        = aws_db_subnet_group.ev8nt.name
  backup_retention_period     = var.env == "prod" ? 35 : 7
  deletion_protection         = var.env == "prod"
  publicly_accessible         = false
  skip_final_snapshot         = var.env != "prod"
  final_snapshot_identifier   = var.env == "prod" ? "ev8nt-${var.env}-final-snapshot" : null
  tags                        = var.common_tags
}

resource "aws_db_instance" "postgres_reports_replica" {
  count               = var.enable_read_replica ? 1 : 0
  identifier          = "ev8nt-${var.env}-pg16-reports-ro"
  replicate_source_db = aws_db_instance.postgres_primary.identifier
  instance_class      = var.db_replica_class
  storage_encrypted   = true
  kms_key_id          = aws_kms_key.ev8nt_master.arn
  publicly_accessible = false
  skip_final_snapshot = true
  tags                = var.common_tags
}

# 4. Toggleable ElastiCache Redis (Start disabled = $0 using in-memory LRU cache; enable at >=1k subs!)
resource "aws_elasticache_subnet_group" "ev8nt" {
  count      = var.enable_redis ? 1 : 0
  name       = "ev8nt-${var.env}-redis-subnets"
  subnet_ids = [aws_subnet.private_a.id, aws_subnet.private_b.id]
}

resource "aws_elasticache_cluster" "ev8nt_redis" {
  count                = var.enable_redis ? 1 : 0
  cluster_id           = "ev8nt-${var.env}-redis"
  engine               = "redis"
  engine_version       = "7.1"
  node_type            = var.redis_node_type
  num_cache_nodes      = 1
  port                 = 6379
  subnet_group_name    = aws_elasticache_subnet_group.ev8nt[0].name
  security_group_ids   = [aws_security_group.redis.id]
  tags                 = var.common_tags
}

# 5. Secrets Manager Placeholder Container (Populate values out-of-band — NEVER commit secrets!)
resource "aws_secretsmanager_secret" "ev8nt_runtime" {
  name                    = "ev8nt/${var.env}/runtime-credentials"
  description             = "JWT/QR secrets, MSG91, Razorpay, Meta WhatsApp, OAuth, Expo Push tokens"
  kms_key_id              = aws_kms_key.ev8nt_master.arn
  recovery_window_in_days = 30
  tags                    = var.common_tags
}

# 6. CloudWatch Structured Logging (Cost-bounded retention)
resource "aws_cloudwatch_log_group" "api" {
  name              = "/ev8nt/${var.env}/api"
  retention_in_days = var.log_retention_days
  kms_key_id        = aws_kms_key.ev8nt_master.arn
  tags              = var.common_tags
}

# 7. AWS WAFv2 Web ACL (Rate Limiting & OWASP Managed Protection)
resource "aws_wafv2_web_acl" "ev8nt_edge" {
  name        = "ev8nt-${var.env}-waf"
  scope       = "REGIONAL"
  description = "EV8NT OWASP & IP Rate-Limiting protection"

  default_action {
    allow {}
  }

  rule {
    name     = "ev8nt-rate-limit"
    priority = 1
    action {
      block {}
    }
    statement {
      rate_based_statement {
        limit              = 2000
        aggregate_key_type = "IP"
      }
    }
    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "ev8ntRateLimit"
      sampled_requests_enabled   = true
    }
  }

  rule {
    name     = "aws-managed-common-rules"
    priority = 2
    override_action {
      none {}
    }
    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesCommonRuleSet"
        vendor_name = "AWS"
      }
    }
    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "ev8ntCommonRules"
      sampled_requests_enabled   = true
    }
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "ev8ntWafAcl"
    sampled_requests_enabled   = true
  }
  tags = var.common_tags
}
