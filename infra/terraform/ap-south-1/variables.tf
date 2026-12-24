variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "env" {
  type    = string
  default = "staging"
}

variable "vpc_cidr" {
  type    = string
  default = "10.42.0.0/16"
}

variable "db_instance_class" {
  type    = string
  default = "db.r6g.large"
}

variable "db_replica_class" {
  type    = string
  default = "db.r6g.large"
}

variable "common_tags" {
  type = map(string)
  default = {
    Product = "EV8NT"
    Owner   = "Storytellers Branding and Advertising Pvt. Ltd."
    Managed = "Terraform"
  }
}
