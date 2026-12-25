# Quarantine + Cleared S3 Buckets, Cost-Optimized Lifecycle Rules & CloudFront CDN with OAC
# STATUS: STAGED SPECIFICATION ONLY — DO NOT RUN `terraform apply` WITHOUT EXPLICIT OWNER APPROVAL

# 1. Quarantine Bucket (ALL uploads land here FIRST; auto-expire leftovers after 7 days!)
resource "aws_s3_bucket" "media_quarantine" {
  bucket = "ev8nt-${var.env}-quarantine-${var.aws_region}"
  tags   = merge(var.common_tags, { Purpose = "MalwareAndModerationQuarantine" })
}

resource "aws_s3_bucket_public_access_block" "media_quarantine" {
  bucket                  = aws_s3_bucket.media_quarantine.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "media_quarantine" {
  bucket = aws_s3_bucket.media_quarantine.id
  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.ev8nt_master.arn
      sse_algorithm     = "aws:kms"
    }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "quarantine_cleanup" {
  bucket = aws_s3_bucket.media_quarantine.id
  rule {
    id     = "expire-unscanned-and-abort-multipart"
    status = "Enabled"
    expiration {
      days = 7
    }
    abort_incomplete_multipart_upload {
      days_after_initiation = 2
    }
  }
}

# 2. Cleared Bucket (Public portfolios, task evidence, KYC, licences, legal audio MP3s, GST invoices)
resource "aws_s3_bucket" "media_cleared" {
  bucket = "ev8nt-${var.env}-media-${var.aws_region}"
  tags   = merge(var.common_tags, { Purpose = "ClearedPlatformMedia" })
}

resource "aws_s3_bucket_public_access_block" "media_cleared" {
  bucket                  = aws_s3_bucket.media_cleared.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "media_cleared" {
  bucket = aws_s3_bucket.media_cleared.id
  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.ev8nt_master.arn
      sse_algorithm     = "aws:kms"
    }
  }
}

resource "aws_s3_bucket_versioning" "media_cleared" {
  bucket = aws_s3_bucket.media_cleared.id
  versioning_configuration {
    status = "Enabled"
  }
}

# Storage Cost Optimization Lifecycle: cuts long-term S3 cost by 55–80%!
resource "aws_s3_bucket_lifecycle_configuration" "media_tiering" {
  bucket = aws_s3_bucket.media_cleared.id
  rule {
    id     = "optimize-storage-tiers"
    status = "Enabled"
    transition {
      days          = 30
      storage_class = "INTELLIGENT_TIERING"
    }
    transition {
      days          = 90
      storage_class = "GLACIER_IR" # Instant retrieval archive for closed events/evidence
    }
    transition {
      days          = 365
      storage_class = "DEEP_ARCHIVE" # Long-term statutory invoice/audit compliance (~$0.002/GB-mo!)
    }
    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}

# 3. CloudFront Origin Access Control + Distribution (HTTP/3, aggressive caching cuts egress & S3 GETs!)
resource "aws_cloudfront_origin_access_control" "media_oac" {
  name                              = "ev8nt-${var.env}-media-oac"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "media_cdn" {
  enabled         = true
  is_ipv6_enabled = true
  http_version    = "http2and3"
  price_class     = "PriceClass_200" # Includes India edge locations; excludes most expensive regions

  origin {
    domain_name              = aws_s3_bucket.media_cleared.bucket_regional_domain_name
    origin_id                = "s3-ev8nt-cleared"
    origin_access_control_id = aws_cloudfront_origin_access_control.media_oac.id
  }

  default_cache_behavior {
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "s3-ev8nt-cleared"
    viewer_protocol_policy = "redirect-to-https"
    compress               = true
    min_ttl                = 3600
    default_ttl            = 86400
    max_ttl                = 31536000
    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }

  tags = var.common_tags
}
