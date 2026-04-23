#!/usr/bin/env bash
# bootstrap.sh — Creates AWS backend resources for Terraform state management
# Run once before the first terraform init
set -euo pipefail

AWS_REGION="${AWS_REGION:-ap-south-1}"
STATE_BUCKET="devops-platform-tf-state-$(aws sts get-caller-identity --query Account --output text)"
LOCK_TABLE="devops-platform-tf-lock"

echo "==> Bootstrapping Terraform backend in region: ${AWS_REGION}"
echo "    Bucket:    ${STATE_BUCKET}"
echo "    DynamoDB:  ${LOCK_TABLE}"

# S3 bucket for state
if aws s3api head-bucket --bucket "${STATE_BUCKET}" 2>/dev/null; then
  echo "    [skip] S3 bucket already exists"
else
  aws s3api create-bucket \
    --bucket "${STATE_BUCKET}" \
    --region "${AWS_REGION}" \
    --create-bucket-configuration LocationConstraint="${AWS_REGION}"

  aws s3api put-bucket-versioning \
    --bucket "${STATE_BUCKET}" \
    --versioning-configuration Status=Enabled

  aws s3api put-bucket-encryption \
    --bucket "${STATE_BUCKET}" \
    --server-side-encryption-configuration '{
      "Rules": [{
        "ApplyServerSideEncryptionByDefault": {
          "SSEAlgorithm": "aws:kms"
        }
      }]
    }'

  aws s3api put-public-access-block \
    --bucket "${STATE_BUCKET}" \
    --public-access-block-configuration \
      "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

  echo "    [ok]   S3 bucket created and hardened"
fi

# DynamoDB table for state locking
if aws dynamodb describe-table --table-name "${LOCK_TABLE}" --region "${AWS_REGION}" 2>/dev/null; then
  echo "    [skip] DynamoDB table already exists"
else
  aws dynamodb create-table \
    --table-name "${LOCK_TABLE}" \
    --attribute-definitions AttributeName=LockID,AttributeType=S \
    --key-schema AttributeName=LockID,KeyType=HASH \
    --billing-mode PAY_PER_REQUEST \
    --region "${AWS_REGION}"
  echo "    [ok]   DynamoDB lock table created"
fi

# Patch backend config with actual bucket name
sed -i.bak "s/devops-platform-tf-state/${STATE_BUCKET}/g" terraform/main.tf
echo "    [ok]   Updated terraform/main.tf with bucket name: ${STATE_BUCKET}"

echo ""
echo "Bootstrap complete! Next steps:"
echo "  cd terraform"
echo "  terraform init"
echo "  terraform plan -var-file=envs/staging/terraform.tfvars"
