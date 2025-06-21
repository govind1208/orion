# scripts/security-audit.sh - Automated security auditing
#!/bin/bash
set -euo pipefail

ENVIRONMENT="${1:-dev}"
AUDIT_TYPE="${2:-full}"

run_vulnerability_scan() {
    echo "🔍 Running vulnerability scan..."
    
    # Scan container images
    docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
        -v trivy_cache:/root/.cache/trivy \
        aquasec/trivy:latest image \
        --format json --output /tmp/trivy-results.json \
        "${COMPOSE_PROJECT_NAME:-titan}/titan:latest"
    
    # Scan filesystem
    docker run --rm -v "$(pwd):/src" \
        aquasec/trivy:latest fs \
        --security-checks vuln,secret,config \
        /src
}

run_secret_scan() {
    echo "🔐 Scanning for secrets..."
    
    docker run --rm -v "$(pwd):/src" \
        zricethezav/gitleaks:latest detect \
        --source /src \
        --no-git \
        --report-format json \
        --report-path /src/security/gitleaks-report.json
}

run_compliance_check() {
    echo "📋 Running compliance checks..."
    
    docker-compose --profile security up -d compliance-scanner
    docker-compose logs compliance-scanner
    docker-compose --profile security down
}

run_penetration_test() {
    echo "⚔️ Running penetration test..."
    
    # Start ZAP scanner
    docker-compose --profile security up -d zap-scanner
    
    # Wait for ZAP to start
    sleep 30
    
    # Run baseline scan
    docker exec "${COMPOSE_PROJECT_NAME:-titan}-zap" \
        zap-baseline.py -t "http://nginx-lb" \
        -J /zap/wrk/baseline-report.json
    
    docker-compose --profile security down
}

generate_security_report() {
    echo "📊 Generating security report..."
    
    cat > "./security/security-report-$(date +%Y%m%d).md" << EOF
# Security Audit Report

**Date:** $(date)
**Environment:** $ENVIRONMENT
**Audit Type:** $AUDIT_TYPE

## Vulnerability Scan Results
$(if [[ -f /tmp/trivy-results.json ]]; then
    jq -r '.Results[]?.Vulnerabilities[]? | select(.Severity == "CRITICAL" or .Severity == "HIGH") | "- \(.VulnerabilityID): \(.Title)"' /tmp/trivy-results.json | head -10
else
    echo "No critical vulnerabilities found"
fi)

## Secret Scan Results
$(if [[ -f ./security/gitleaks-report.json ]]; then
    jq -r '.[] | "- \(.Description) in \(.File):\(.StartLine)"' ./security/gitleaks-report.json
else
    echo "No secrets detected"
fi)

## Compliance Status
$(if [[ -f ./security/compliance/reports/compliance-report-*.json ]]; then
    latest_report=$(ls -t ./security/compliance/reports/compliance-report-*.json | head -n1)
    jq -r '"Compliance Score: " + (.compliance_score | tostring) + "%"' "$latest_report"
else
    echo "Compliance check not run"
fi)

## Recommendations
- Update vulnerable dependencies
- Rotate any exposed secrets
- Implement additional security controls
- Schedule regular security audits
EOF

    echo "✅ Security report generated"
}

main() {
    mkdir -p ./security/{reports,gitleaks,zap,compliance}
    
    case $AUDIT_TYPE in
        quick)
            run_secret_scan
            ;;
        full)
            run_vulnerability_scan
            run_secret_scan
            run_compliance_check
            generate_security_report
            ;;
        pentest)
            run_penetration_test
            ;;
        compliance)
            run_compliance_check
            ;;
        *)
            echo "Usage: $0 <environment> {quick|full|pentest|compliance}"
            exit 1
            ;;
    esac
    
    echo "✅ Security audit complete!"
}

main "$@"
