environment         = "staging"
aws_region          = "ap-south-1"
vpc_cidr            = "10.0.0.0/16"
eks_cluster_version = "1.29"
node_instance_type  = "t3.medium"
node_desired_size   = 2
node_min_size       = 1
node_max_size       = 4
db_instance_class   = "db.t3.micro"
# db_password is passed via TF_VAR_db_password env var in CI — never commit passwords
