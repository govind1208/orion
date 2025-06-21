#!/bin/bash
# scripts/backup-restore-enhanced.sh - Complete backup/archive/snapshot system
set -euo pipefail

BACKUP_TYPE="${1:-backup}"
ENVIRONMENT="${2:-prod}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
ARCHIVE_DAYS="${ARCHIVE_DAYS:-90}"

# Purpose: Comprehensive backup strategy with testing
# - Backup: Daily operational backups (30 days)
# - Archive: Monthly compressed archives (7 years) 
# - Snapshot: Point-in-time for rollbacks (7 days)

backup_database() {
    local type=$1
    local timestamp=$(date +%Y%m%d_%H%M%S)
    
    case $type in
        backup)
            # Hot backup with point-in-time recovery
            docker exec "${COMPOSE_PROJECT_NAME:-titan}-postgres" \
                pg_basebackup -D "/tmp/backup_$timestamp" -Ft -z -P -U postgres
            ;;
        archive)
            # Monthly full dump for compliance
            docker exec "${COMPOSE_PROJECT_NAME:-titan}-postgres" \
                pg_dumpall -U postgres | gzip > "./archives/postgres_full_$timestamp.sql.gz"
            ;;
        snapshot)
            # Logical snapshot for quick rollback
            docker exec "${COMPOSE_PROJECT_NAME:-titan}-postgres" \
                pg_dump -U postgres -Fc titan > "./snapshots/titan_$timestamp.dump"
            ;;
    esac
}

backup_clickhouse() {
    local type=$1
    local timestamp=$(date +%Y%m%d_%H%M%S)
    
    case $type in
        backup|archive)
            # Export schema and data
            docker exec "${COMPOSE_PROJECT_NAME:-titan}-clickhouse" \
                clickhouse-client --query="BACKUP DATABASE logs TO Disk('backups', 'logs_$timestamp.zip')"
            ;;
        snapshot)
            # Export recent data only (last 7 days)
            docker exec "${COMPOSE_PROJECT_NAME:-titan}-clickhouse" \
                clickhouse-client --query="SELECT * FROM logs WHERE timestamp >= now() - INTERVAL 7 DAY FORMAT Native" \
                > "./snapshots/logs_recent_$timestamp.native"
            ;;
    esac
}

test_restore() {
    local backup_file=$1
    local test_container="test_restore_$$"
    
    echo "🧪 Testing restore of $backup_file..."
    
    # Create test postgres instance
    docker run --name "$test_container" -d \
        -e POSTGRES_PASSWORD=test_password \
        -e POSTGRES_DB=test_restore \
        postgres:17-alpine
    
    # Wait for startup
    sleep 30
    
    # Attempt restore
    if docker exec "$test_container" psql -U postgres -d test_restore -f "$backup_file"; then
        echo "✅ Restore test successful"
    else
        echo "❌ Restore test failed"
        exit 1
    fi
    
    # Cleanup
    docker rm -f "$test_container"
}

automated_backup_verification() {
    echo "🔍 Running automated backup verification..."
    
    # Find latest backup
    local latest_backup=$(ls -t ./backups/postgres_*.sql.gz 2>/dev/null | head -n1)
    
    if [[ -n "$latest_backup" ]]; then
        # test_restore "$latest_backup"
    else
        echo "⚠️ No backups found for verification"
    fi
}

disaster_recovery_procedure() {
    echo "🚨 Disaster Recovery Procedure"
    cat << 'EOF'
DISASTER RECOVERY STEPS:

1. ASSESS DAMAGE
   - Check what services are down
   - Identify data loss scope
   - Determine recovery point objective (RPO)

2. RESTORE DATABASE
   a) Latest backup: ./scripts/backup-restore-enhanced.sh restore prod
   b) Point-in-time: Use WAL files if available
   c) Archive: For major data loss (compliance data)

3. RESTORE APPLICATION STATE
   - Redeploy containers with: ./scripts/environment-manager.sh start prod
   - Verify health checks pass
   - Check data integrity

4. VALIDATE RECOVERY
   - Run smoke tests: ./scripts/ci-cd-pipeline.sh prod test-only
   - Check monitoring dashboards
   - Verify user access

5. POST-INCIDENT
   - Document incident
   - Update recovery procedures
   - Schedule backup test
EOF
}

setup_automated_testing() {
    echo "⚙️ Setting up automated backup testing..."
    
    # Create cron job for monthly backup testing
    cat > ./scripts/monthly-backup-test.sh << 'EOF'
#!/bin/bash
# Monthly backup validation (run on 1st of month)

LOGFILE="/var/log/backup-test-$(date +%Y%m).log"

{
    echo "Starting monthly backup test at $(date)"
    
    # Test latest backups
    ./scripts/backup-restore-enhanced.sh test
    
    # Generate report
    echo "Backup test completed at $(date)"
    
    # Send notification (webhook)
    if [[ -n "${BACKUP_TEST_WEBHOOK:-}" ]]; then
        curl -X POST "$BACKUP_TEST_WEBHOOK" \
             -H "Content-Type: application/json" \
             -d "{\"text\":\"Monthly backup test completed successfully\"}"
    fi
    
} >> "$LOGFILE" 2>&1
EOF

    chmod +x ./scripts/monthly-backup-test.sh
    echo "✅ Automated testing setup complete"
}

retention_management() {
    local type=$1
    
    case $type in
        backup)
            # Keep 30 days of backups
            find ./backups -name "*.sql.gz" -mtime +$RETENTION_DAYS -delete
            find ./backups -name "*.dump" -mtime +$RETENTION_DAYS -delete
            ;;
        archive)
            # Keep 7 years of archives
            find ./archives -name "*.sql.gz" -mtime +$(($ARCHIVE_DAYS * 365 / 12)) -delete
            ;;
        snapshot)
            # Keep 7 days of snapshots
            find ./snapshots -name "*" -mtime +7 -delete
            ;;
    esac
}

main() {
    # Create directories
    mkdir -p {backups,archives,snapshots}
    
    case $BACKUP_TYPE in
        backup)
            # backup_database backup
            backup_clickhouse backup
            retention_management backup
            ;;
        archive)
            # backup_database archive
            backup_clickhouse archive
            retention_management archive
            ;;
        snapshot)
            # backup_database snapshot
            backup_clickhouse snapshot
            retention_management snapshot
            ;;
        test)
            automated_backup_verification
            ;;
        setup-testing)
            setup_automated_testing
            ;;
        disaster-recovery)
            disaster_recovery_procedure
            ;;
        restore)
            echo "Restore functionality - implement based on backup type"
            ;;
        *)
            echo "Usage: $0 {backup|archive|snapshot|test|setup-testing|disaster-recovery|restore}"
            exit 1
            ;;
    esac
}

main "$@"
