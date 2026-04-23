# 🚀 Cloud-Native DevOps Platform on AWS EKS

A production-grade DevOps infrastructure project demonstrating end-to-end automation — from infrastructure provisioning with Terraform to CI/CD pipelines with GitHub Actions, deployed on AWS EKS with full observability via Prometheus and Grafana.

![CI/CD](https://img.shields.io/github/actions/workflow/status/yourusername/devops-platform/ci-cd.yml?label=CI%2FCD&style=flat-square)
![Terraform](https://img.shields.io/badge/Terraform-1.7+-7B42BC?style=flat-square&logo=terraform)
![Kubernetes](https://img.shields.io/badge/Kubernetes-1.29-326CE5?style=flat-square&logo=kubernetes)
![AWS](https://img.shields.io/badge/AWS-EKS%20%7C%20RDS%20%7C%20ALB-FF9900?style=flat-square&logo=amazon-aws)

---

## 📐 Architecture Overview

```
Internet
    │
    ▼
┌─────────────────────────────────────────────────────────┐
│                    AWS VPC (10.0.0.0/16)                │
│                                                         │
│  ┌──────────────────┐    ┌──────────────────────────┐  │
│  │   Public Subnets  │    │     Private Subnets       │  │
│  │                  │    │                          │  │
│  │  ┌────────────┐  │    │  ┌──────────────────┐   │  │
│  │  │    ALB     │──┼────┼─▶│   EKS Node Group  │   │  │
│  │  │  (HTTPS)   │  │    │  │  (t3.medium x3)  │   │  │
│  │  └────────────┘  │    │  └────────┬─────────┘   │  │
│  │                  │    │           │              │  │
│  │  ┌────────────┐  │    │  ┌────────▼─────────┐   │  │
│  │  │ NAT Gateway│  │    │  │  RDS PostgreSQL   │   │  │
│  │  └────────────┘  │    │  │  (Multi-AZ)      │   │  │
│  └──────────────────┘    │  └──────────────────┘   │  │
│                          └──────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
         │
         ▼
    ECR (Docker Registry)
    S3  (Terraform State)
    Secrets Manager (Credentials)
    CloudWatch (Logs)
```

## 🗂️ Project Structure

```
.
├── app/                        # Sample Node.js application
│   ├── src/
│   │   ├── index.js            # Express app with /health & /metrics
│   │   └── routes/
│   ├── Dockerfile
│   ├── package.json
│   └── tests/
│       ├── unit.test.js
│       └── integration.test.js
│
├── terraform/                  # Infrastructure as Code
│   ├── modules/
│   │   ├── vpc/                # VPC, subnets, IGW, NAT
│   │   ├── eks/                # EKS cluster + node groups
│   │   ├── rds/                # PostgreSQL RDS
│   │   └── alb/                # Application Load Balancer
│   ├── envs/
│   │   └── staging/            # Staging environment config
│   ├── main.tf
│   ├── variables.tf
│   ├── outputs.tf
│   └── provider.tf
│
├── k8s/                        # Kubernetes manifests
│   ├── base/
│   │   ├── deployment.yaml
│   │   ├── service.yaml
│   │   ├── hpa.yaml
│   │   └── ingress.yaml
│   └── monitoring/
│       ├── prometheus/
│       └── grafana/
│
├── .github/
│   └── workflows/
│       ├── ci-cd.yml           # Main pipeline
│       ├── terraform-plan.yml  # Infra preview on PR
│       └── security-scan.yml   # Trivy + Snyk
│
├── scripts/
│   ├── bootstrap.sh            # Initial AWS setup
│   ├── deploy.sh               # Manual deploy helper
│   └── rollback.sh             # Emergency rollback
│
└── docs/
    ├── architecture.md
    ├── runbook.md
    └── cost-optimization.md
```

---

## ⚡ Quick Start

### Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Terraform | >= 1.7 | [terraform.io](https://terraform.io) |
| AWS CLI | >= 2.0 | [aws.amazon.com/cli](https://aws.amazon.com/cli) |
| kubectl | >= 1.29 | [kubernetes.io](https://kubernetes.io/docs/tasks/tools/) |
| Helm | >= 3.14 | [helm.sh](https://helm.sh) |
| Docker | >= 24 | [docker.com](https://docker.com) |

### 1. Clone & Configure

```bash
git clone https://github.com/yourusername/devops-platform.git
cd devops-platform

# Configure AWS credentials
aws configure
# AWS Access Key ID: ****
# AWS Secret Access Key: ****
# Default region: ap-south-1
```

### 2. Bootstrap AWS State Backend

```bash
chmod +x scripts/bootstrap.sh
./scripts/bootstrap.sh
# Creates: S3 bucket for TF state + DynamoDB lock table
```

### 3. Provision Infrastructure

```bash
cd terraform
terraform init
terraform plan -var-file="envs/staging/terraform.tfvars"
terraform apply -var-file="envs/staging/terraform.tfvars"
```

### 4. Configure kubectl

```bash
aws eks update-kubeconfig \
  --name staging-eks-cluster \
  --region ap-south-1

kubectl get nodes  # Verify connection
```

### 5. Deploy Application

```bash
# Deploy all Kubernetes manifests
kubectl apply -k k8s/base/

# Deploy monitoring stack
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install monitoring prometheus-community/kube-prometheus-stack \
  -f k8s/monitoring/values.yaml \
  --namespace monitoring --create-namespace

kubectl get pods -n monitoring
```

### 6. Access Services

```bash
# Get ALB DNS name
kubectl get ingress -n default

# Port-forward Grafana locally
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
# Open: http://localhost:3000 (admin/admin)
```

---

## 🔁 CI/CD Pipeline

The GitHub Actions pipeline runs automatically on every push and PR.

```
PR Created
    │
    ├── ✅ Unit Tests (Jest)
    ├── ✅ Integration Tests
    ├── ✅ Dependency Audit (npm audit)
    ├── ✅ SAST Scan (Snyk)
    └── ✅ Terraform Plan (preview infra changes)

Merge to main
    │
    ├── 🐳 Build Docker Image
    ├── 🔍 Container Scan (Trivy) — blocks on CRITICAL/HIGH
    ├── 📦 Push to Amazon ECR
    ├── 🚀 Deploy to Staging (EKS rolling update)
    ├── 🧪 Smoke Tests
    └── ⏸️  Manual Approval Gate
            │
            └── 🚀 Deploy to Production
```

### Pipeline Secrets Required

Set these in GitHub → Settings → Secrets:

| Secret | Description |
|--------|-------------|
| `AWS_ACCESS_KEY_ID` | IAM user with EKS/ECR/deploy permissions |
| `AWS_SECRET_ACCESS_KEY` | Corresponding secret key |
| `ECR_REGISTRY` | e.g. `123456789.dkr.ecr.ap-south-1.amazonaws.com` |
| `STAGING_CLUSTER_NAME` | EKS cluster name for staging |
| `PROD_CLUSTER_NAME` | EKS cluster name for production |
| `SLACK_WEBHOOK_URL` | Slack incoming webhook for alerts |
| `SNYK_TOKEN` | Snyk API token for vulnerability scanning |

---

## 📊 Monitoring & Observability

### Dashboards

**Dashboard 1 — Infrastructure Health**
- Node CPU / Memory / Disk usage
- Pod restart counts
- Network I/O per node

**Dashboard 2 — Application Performance**
- HTTP request rate (req/s)
- Error rate (4xx / 5xx %)
- P50 / P95 / P99 response latency
- Active DB connections

### Alerting Rules

| Alert | Condition | Severity |
|-------|-----------|----------|
| `HighCPU` | Node CPU > 80% for 5m | Warning |
| `PodCrashLooping` | Restart count > 5 in 15m | Critical |
| `HighErrorRate` | HTTP 5xx > 5% for 2m | Critical |
| `DatabaseConnections` | Connections > 80% of max | Warning |
| `DiskSpacelow` | Disk usage > 85% | Warning |

### Accessing Metrics

```bash
# Prometheus UI
kubectl port-forward svc/monitoring-kube-prometheus-prometheus 9090:9090 -n monitoring

# Grafana
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
```

---

## 🔐 Security

### Secrets Management

All credentials are stored in **AWS Secrets Manager**, never in code or environment files.

```bash
# Store a secret
aws secretsmanager create-secret \
  --name "staging/app/db-password" \
  --secret-string '{"username":"dbadmin","password":"<password>"}'

# Retrieve in application
aws secretsmanager get-secret-value \
  --secret-id "staging/app/db-password" \
  --query SecretString --output text
```

### Security Controls

- **IAM**: Least-privilege roles per service; EC2 instance profiles (no access keys on nodes)
- **Network**: App and DB in private subnets; no public IPs on EC2/RDS
- **Encryption**: RDS encryption at rest enabled; TLS in-transit via ALB
- **Scanning**: Trivy scans every container image; Snyk checks every dependency
- **Secrets**: No hardcoded credentials anywhere; `.env` files in `.gitignore`

---

## 💰 Cost Optimization

| Measure | Monthly Saving |
|---------|---------------|
| t3.medium nodes (vs m5.large) | ~$40 |
| Single NAT Gateway for staging | ~$32 |
| RDS t3.micro for non-prod | ~$25 |
| Spot instances for dev workloads | ~35% node cost |
| S3 Intelligent-Tiering for logs | ~$10 |

Estimated staging environment cost: **~$120–150/month** on AWS ap-south-1.

---

## 🛠️ Runbook

See [docs/runbook.md](docs/runbook.md) for:
- Scaling the EKS node group
- Emergency rollback procedure
- Rotating database credentials
- Disaster recovery steps

---

## 🧰 Key Technologies

| Category | Tools |
|----------|-------|
| Cloud | AWS (EKS, RDS, ALB, ECR, S3, Secrets Manager, CloudWatch) |
| IaC | Terraform 1.7+ with S3 backend + DynamoDB state lock |
| Containers | Docker, Kubernetes 1.29, Helm |
| CI/CD | GitHub Actions with manual approval gates |
| Monitoring | Prometheus, Grafana, kube-state-metrics, node-exporter |
| Security | Trivy, Snyk, AWS IAM, Secrets Manager |
| App | Node.js (Express), Jest for unit + integration tests |

---

## 📄 License

MIT — free to use, modify, and distribute.
