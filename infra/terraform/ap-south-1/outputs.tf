output "vpc_id" {
  value = aws_vpc.ev8nt.id
}

output "alb_dns_name" {
  value = aws_lb.api.dns_name
}

output "cloudfront_domain" {
  value = aws_cloudfront_distribution.media_cdn.domain_name
}

output "rds_primary_endpoint" {
  value     = aws_db_instance.postgres_primary.endpoint
  sensitive = true
}

output "rds_replica_endpoint" {
  value     = var.enable_read_replica ? aws_db_instance.postgres_reports_replica[0].endpoint : "disabled_at_launch"
  sensitive = true
}

output "redis_endpoint" {
  value = var.enable_redis ? aws_elasticache_cluster.ev8nt_redis[0].cache_nodes[0].address : "disabled_using_in_memory_lru"
}

output "s3_quarantine_bucket" {
  value = aws_s3_bucket.media_quarantine.bucket
}

output "s3_cleared_bucket" {
  value = aws_s3_bucket.media_cleared.bucket
}
