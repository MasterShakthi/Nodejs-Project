# Runbook — DevOps Platform

Operational procedures for the DevOps Platform. Keep this updated as the system evolves.

---

## 1. Scale EKS Node Group

```bash
# Scale up — e.g. before expected traffic spike
aws eks update-nodegroup-config \
  --cluster-name staging-eks-cluster \
  --nodegroup-name staging-node-group \
  --scaling-config minSize=2,maxSize=8,desiredSize=4 \
  --region ap-south-1
```

## 2. Emergency Rollback

```bash
export CLUSTER_NAME=staging-eks-cluster
export NAMESPACE=default
chmod +x scripts/rollback.sh
./scripts/rollback.sh
```

The script:
1. Updates kubeconfig
2. Shows rollout history
3. Rolls back to previous revision
4. Waits for rollback to stabilise

## 3. Rotate Database Credentials

```bash
# 1. Generate a new password
NEW_PASS=$(openssl rand -base64 24)

# 2. Update RDS master password
aws rds modify-db-instance \
  --db-instance-identifier staging-postgres \
  --master-user-password "${NEW_PASS}" \
  --apply-immediately

# 3. Update Secrets Manager
aws secretsmanager put-secret-value \
  --secret-id "staging/devops-platform/db-credentials" \
  --secret-string "{\"username\":\"dbadmin\",\"password\":\"${NEW_PASS}\"}"

# 4. Restart pods to pick up new secret
kubectl rollout restart deployment/devops-platform-app
```

## 4. View Application Logs

```bash
# Stream logs from all app pods
kubectl logs -f -l app=devops-platform-app --all-containers=true

# Last 100 lines from a specific pod
kubectl logs <pod-name> --tail=100

# CloudWatch logs
aws logs tail /aws/eks/staging-eks-cluster/application --follow
```

## 5. Check Cluster Health

```bash
kubectl get nodes
kubectl get pods --all-namespaces
kubectl top nodes
kubectl top pods -n default
kubectl describe node <node-name>   # for detailed resource usage
```

## 6. Access Grafana

```bash
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
# Default login: admin / admin (change on first login)
```

Dashboards:
- **Infrastructure Health**: node CPU, memory, disk
- **Application Performance**: request rate, error rate, latency

## 7. Disaster Recovery

RDS automated backups are retained for 7 days.

```bash
# List available snapshots
aws rds describe-db-snapshots \
  --db-instance-identifier staging-postgres \
  --query 'DBSnapshots[*].[DBSnapshotIdentifier,SnapshotCreateTime,Status]' \
  --output table

# Restore from snapshot (creates a new RDS instance)
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier staging-postgres-restored \
  --db-snapshot-identifier <snapshot-id> \
  --db-instance-class db.t3.micro
```
