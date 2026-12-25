# Subnets, NAT Gateway(s), Security Groups, ALB, ACM TLS, Route 53 & ECS Fargate ARM64 + ClamAV Sidecar
# STATUS: STAGED SPECIFICATION ONLY — DO NOT RUN `terraform apply` WITHOUT EXPLICIT OWNER APPROVAL

resource "aws_internet_gateway" "ev8nt" {
  vpc_id = aws_vpc.ev8nt.id
  tags   = var.common_tags
}

resource "aws_subnet" "public_a" {
  vpc_id                  = aws_vpc.ev8nt.id
  cidr_block              = cidrsubnet(var.vpc_cidr, 4, 0)
  availability_zone       = data.aws_availability_zones.available.names[0]
  map_public_ip_on_launch = true
  tags                    = merge(var.common_tags, { Name = "ev8nt-${var.env}-pub-a" })
}

resource "aws_subnet" "public_b" {
  vpc_id                  = aws_vpc.ev8nt.id
  cidr_block              = cidrsubnet(var.vpc_cidr, 4, 1)
  availability_zone       = data.aws_availability_zones.available.names[1]
  map_public_ip_on_launch = true
  tags                    = merge(var.common_tags, { Name = "ev8nt-${var.env}-pub-b" })
}

resource "aws_subnet" "private_a" {
  vpc_id            = aws_vpc.ev8nt.id
  cidr_block        = cidrsubnet(var.vpc_cidr, 4, 2)
  availability_zone = data.aws_availability_zones.available.names[0]
  tags              = merge(var.common_tags, { Name = "ev8nt-${var.env}-priv-a" })
}

resource "aws_subnet" "private_b" {
  vpc_id            = aws_vpc.ev8nt.id
  cidr_block        = cidrsubnet(var.vpc_cidr, 4, 3)
  availability_zone = data.aws_availability_zones.available.names[1]
  tags              = merge(var.common_tags, { Name = "ev8nt-${var.env}-priv-b" })
}

resource "aws_eip" "nat_a" {
  domain = "vpc"
  tags   = var.common_tags
}

resource "aws_nat_gateway" "nat_a" {
  allocation_id = aws_eip.nat_a.id
  subnet_id     = aws_subnet.public_a.id
  tags          = var.common_tags
}

resource "aws_eip" "nat_b" {
  count  = var.enable_ha_nat ? 1 : 0
  domain = "vpc"
  tags   = var.common_tags
}

resource "aws_nat_gateway" "nat_b" {
  count         = var.enable_ha_nat ? 1 : 0
  allocation_id = aws_eip.nat_b[0].id
  subnet_id     = aws_subnet.public_b.id
  tags          = var.common_tags
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.ev8nt.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.ev8nt.id
  }
  tags = var.common_tags
}

resource "aws_route_table" "private_a" {
  vpc_id = aws_vpc.ev8nt.id
  route {
    cidr_block     = "0.0.0.0/0"
    nat_gateway_id = aws_nat_gateway.nat_a.id
  }
  tags = var.common_tags
}

resource "aws_route_table" "private_b" {
  vpc_id = aws_vpc.ev8nt.id
  route {
    cidr_block     = "0.0.0.0/0"
    nat_gateway_id = var.enable_ha_nat ? aws_nat_gateway.nat_b[0].id : aws_nat_gateway.nat_a.id
  }
  tags = var.common_tags
}

resource "aws_route_table_association" "pub_a" {
  subnet_id      = aws_subnet.public_a.id
  route_table_id = aws_route_table.public.id
}
resource "aws_route_table_association" "pub_b" {
  subnet_id      = aws_subnet.public_b.id
  route_table_id = aws_route_table.public.id
}
resource "aws_route_table_association" "priv_a" {
  subnet_id      = aws_subnet.private_a.id
  route_table_id = aws_route_table.private_a.id
}
resource "aws_route_table_association" "priv_b" {
  subnet_id      = aws_subnet.private_b.id
  route_table_id = aws_route_table.private_b.id
}

# Security Groups
resource "aws_security_group" "alb" {
  name   = "ev8nt-${var.env}-alb-sg"
  vpc_id = aws_vpc.ev8nt.id
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = var.common_tags
}

resource "aws_security_group" "ecs_tasks" {
  name   = "ev8nt-${var.env}-ecs-sg"
  vpc_id = aws_vpc.ev8nt.id
  ingress {
    from_port       = 4000
    to_port         = 4000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = var.common_tags
}

resource "aws_security_group" "redis" {
  name   = "ev8nt-${var.env}-redis-sg"
  vpc_id = aws_vpc.ev8nt.id
  ingress {
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs_tasks.id]
  }
  tags = var.common_tags
}

# Application Load Balancer + Target Group + WAF Association
resource "aws_lb" "api" {
  name               = "ev8nt-${var.env}-alb"
  load_balancer_type = "application"
  subnets            = [aws_subnet.public_a.id, aws_subnet.public_b.id]
  security_groups    = [aws_security_group.alb.id]
  tags               = var.common_tags
}

resource "aws_lb_target_group" "api" {
  name        = "ev8nt-${var.env}-api-tg"
  port        = 4000
  protocol    = "HTTP"
  vpc_id      = aws_vpc.ev8nt.id
  target_type = "ip"
  health_check {
    path                = "/v1/health"
    interval            = 30
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
  tags = var.common_tags
}

resource "aws_wafv2_web_acl_association" "alb" {
  resource_arn = aws_lb.api.arn
  web_acl_arn  = aws_wafv2_web_acl.ev8nt_edge.arn
}

# Route 53 Hosted Zone + Free ACM TLS Certificate
resource "aws_route53_zone" "primary" {
  name = var.primary_domain
  tags = var.common_tags
}

resource "aws_acm_certificate" "api_tls" {
  domain_name       = "api.${var.primary_domain}"
  validation_method = "DNS"
  subject_alternative_names = [
    "*.${var.primary_domain}",
  ]
  tags = var.common_tags
}

# ECS Fargate Cluster with Capacity Providers (Fargate + Fargate Spot for ~65% worker savings)
resource "aws_ecs_cluster" "ev8nt" {
  name = "ev8nt-${var.env}-cluster"
  setting {
    name  = "containerInsights"
    value = var.env == "prod" ? "enabled" : "disabled"
  }
  tags = var.common_tags
}

resource "aws_ecs_cluster_capacity_providers" "ev8nt" {
  cluster_name       = aws_ecs_cluster.ev8nt.name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]
  default_capacity_provider_strategy {
    capacity_provider = var.enable_fargate_spot_workers ? "FARGATE_SPOT" : "FARGATE"
    weight            = 1
  }
}

# Least-Privilege IAM Task Role (S3, KMS, Polly, Textract, Rekognition, SES, Bedrock, Secrets)
resource "aws_iam_role" "ecs_task_role" {
  name = "ev8nt-${var.env}-ecs-task-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
  tags = var.common_tags
}

resource "aws_iam_role_policy" "ecs_task_policy" {
  name = "ev8nt-${var.env}-least-privilege"
  role = aws_iam_role.ecs_task_role.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"]
        Resource = [
          aws_s3_bucket.media_quarantine.arn,
          "${aws_s3_bucket.media_quarantine.arn}/*",
          aws_s3_bucket.media_cleared.arn,
          "${aws_s3_bucket.media_cleared.arn}/*",
        ]
      },
      {
        Effect   = "Allow"
        Action   = ["kms:Decrypt", "kms:GenerateDataKey"]
        Resource = [aws_kms_key.ev8nt_master.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["polly:SynthesizeSpeech", "textract:DetectDocumentText", "rekognition:DetectModerationLabels", "rekognition:DetectLabels", "ses:SendEmail", "ses:SendRawEmail", "bedrock:InvokeModel"]
        Resource = "*"
      },
      {
        Effect   = "Allow"
        Action   = ["secretsmanager:GetSecretValue"]
        Resource = [aws_secretsmanager_secret.ev8nt_runtime.arn]
      }
    ]
  })
}

# ECS ARM64 Task Definition: NestJS API + ClamAV Malware Scanner Sidecar
resource "aws_ecs_task_definition" "api" {
  family                   = "ev8nt-${var.env}-api"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.api_cpu
  memory                   = var.api_memory
  task_role_arn            = aws_iam_role.ecs_task_role.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "ARM64"
  }
  container_definitions = jsonencode([
    {
      name      = "ev8nt-api"
      image     = "ACCOUNT_ID.dkr.ecr.${var.aws_region}.amazonaws.com/ev8nt-api:latest"
      essential = true
      portMappings = [{ containerPort = 4000, protocol = "tcp" }]
      environment = [
        { name = "NODE_ENV", value = var.env == "prod" ? "production" : "staging" },
        { name = "EV8NT_DEV_TESTING_MODE", value = "false" },
        { name = "EV8NT_STRICT_AUTH", value = "true" },
        { name = "AWS_REGION", value = var.aws_region },
        { name = "CLAMAV_HOST", value = "127.0.0.1" },
        { name = "CLAMAV_PORT", value = "3310" },
        { name = "S3_QUARANTINE_BUCKET", value = aws_s3_bucket.media_quarantine.bucket },
        { name = "S3_CLEARED_BUCKET", value = aws_s3_bucket.media_cleared.bucket }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.api.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "api"
        }
      }
    },
    {
      name      = "clamav-sidecar"
      image     = "clamav/clamav:stable"
      essential = false
      portMappings = [{ containerPort = 3310, protocol = "tcp" }]
    }
  ])
  tags = var.common_tags
}

# Auto-Scaling Policy (Scales smoothly from 1 task at launch -> 6+ tasks on peak event days!)
resource "aws_ecs_service" "api" {
  name            = "ev8nt-${var.env}-api"
  cluster         = aws_ecs_cluster.ev8nt.id
  task_definition = aws_ecs_task_definition.api.arn
  desired_count   = var.api_desired_count
  launch_type     = "FARGATE"
  network_configuration {
    subnets         = [aws_subnet.private_a.id, aws_subnet.private_b.id]
    security_groups = [aws_security_group.ecs_tasks.id]
  }
  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "ev8nt-api"
    container_port   = 4000
  }
  tags = var.common_tags
}

resource "aws_appautoscaling_target" "api" {
  max_capacity       = var.api_max_count
  min_capacity       = var.api_desired_count
  resource_id        = "service/${aws_ecs_cluster.ev8nt.name}/${aws_ecs_service.api.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}
