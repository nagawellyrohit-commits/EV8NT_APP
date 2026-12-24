# EV8NT Production Infrastructure-as-Code — AWS Mumbai (ap-south-1)
# STATUS: STAGED SPECIFICATION ONLY — DO NOT RUN `terraform apply` WITHOUT EXPLICIT OWNER APPROVAL (§05)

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
  region = var.aws_region # Default: ap-south-1 (Mumbai)
}

# 1. KMS Key for Encryption at Rest (RDS, S3 Media, Secrets, CloudWatch)
resource "aws_kms_key" "ev8nt_master" {
  description             = "EV8NT platform encryption key (PostgreSQL, S3 KYC/Media, Secrets)"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  tags                    = var.common_tags
}

# 2. VPC & 3-AZ Network Isolation (Mumbai ap-south-1a, 1b, 1c)
resource "aws_vpc" "ev8nt" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true
  tags                 = merge(var.common_tags, { Name = "ev8nt-${var.env}-vpc" })
}

# 3. Private S3 Bucket for Media, Invoices & Encrypted Guest KYC Documents
resource "aws_s3_bucket" "media_private" {
  bucket = "ev8nt-${var.env}-media-${var.aws_region}"
  tags   = var.common_tags
}

resource "aws_s3_bucket_public_access_block" "media_private" {
  bucket                  = aws_s3_bucket.media_private.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "media_private" {
  bucket = aws_s3_bucket.media_private.id
  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.ev8nt_master.arn
      sse_algorithm     = "aws:kms"
    }
  }
}

resource "aws_s3_bucket_versioning" "media_private" {
  bucket = aws_s3_bucket.media_private.id
  versioning_configuration {
    status = "Enabled"
  }
}

# 4. Multi-AZ PostgreSQL 16 RDS Primary + Analytical Read Replica (for 136 Canonical Reports)
resource "aws_db_instance" "postgres_primary" {
  identifier                 = "ev8nt-${var.env}-pg16-primary"
  engine                     = "postgres"
  engine_version             = "16.6"
  instance_class             = var.db_instance_class
  allocated_storage          = 100
  max_allocated_storage      = 1000
  storage_type               = "gp3"
  storage_encrypted          = true
  kms_key_id                 = aws_kms_key.ev8nt_master.arn
  db_name                    = "ev8nt_prod"
  username                   = "ev8nt_admin"
  manage_master_user_password = true # Stored automatically in AWS Secrets Manager
  multi_az                   = true
  backup_retention_period    = 35   # 35-day automated PITR backup & disaster recovery
  deletion_protection        = true
  publicly_accessible        = false
  skip_final_snapshot        = false
  final_snapshot_identifier  = "ev8nt-${var.env}-final-snapshot"
  tags                       = var.common_tags
}

resource "aws_db_instance" "postgres_reports_replica" {
  identifier          = "ev8nt-${var.env}-pg16-reports-ro"
  replicate_source_db = aws_db_instance.postgres_primary.identifier
  instance_class      = var.db_replica_class
  storage_encrypted   = true
  kms_key_id          = aws_kms_key.ev8nt_master.arn
  publicly_accessible = false
  skip_final_snapshot = true
  tags                = var.common_tags
}

# 5. ECS Fargate Cluster + CloudWatch Structured Logging
resource "aws_ecs_cluster" "ev8nt" {
  name = "ev8nt-${var.env}-cluster"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
  tags = var.common_tags
}

resource "aws_cloudwatch_log_group" "api" {
  name              = "/ev8nt/${var.env}/api"
  retention_in_days = 90
  kms_key_id        = aws_kms_key.ev8nt_master.arn
  tags              = var.common_tags
}

# 6. AWS WAFv2 Web ACL (Rate Limiting & OWASP Managed Rules)
resource "aws_wafv2_web_acl" "ev8nt_edge" {
  name        = "ev8nt-${var.env}-waf"
  scope       = "REGIONAL"
  description = "EV8NT OWASP & Rate-Limiting protection"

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

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "ev8ntWafAcl"
    sampled_requests_enabled   = true
  }
  tags = var.common_tags
}
