#!/usr/bin/env bash
# rollback.sh — Emergency rollback to the previous deployment revision
set -euo pipefail

NAMESPACE="${NAMESPACE:-default}"
DEPLOYMENT="${DEPLOYMENT:-devops-platform-app}"
CLUSTER_NAME="${CLUSTER_NAME:-staging-eks-cluster}"
AWS_REGION="${AWS_REGION:-ap-south-1}"

echo "==> Emergency Rollback"
echo "    Cluster:    ${CLUSTER_NAME}"
echo "    Deployment: ${DEPLOYMENT}"
echo "    Namespace:  ${NAMESPACE}"
echo ""

aws eks update-kubeconfig --name "${CLUSTER_NAME}" --region "${AWS_REGION}"

echo "==> Current rollout history:"
kubectl rollout history "deployment/${DEPLOYMENT}" -n "${NAMESPACE}"

echo ""
echo "==> Rolling back to previous revision..."
kubectl rollout undo "deployment/${DEPLOYMENT}" -n "${NAMESPACE}"

echo "==> Waiting for rollback to complete..."
kubectl rollout status "deployment/${DEPLOYMENT}" -n "${NAMESPACE}" --timeout=5m

echo ""
echo "==> Current pods:"
kubectl get pods -n "${NAMESPACE}" -l "app=${DEPLOYMENT}"

echo ""
echo "Rollback complete."
