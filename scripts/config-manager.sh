# scripts/config-manager.sh - Configuration management helper
#!/bin/bash
set -euo pipefail

COMMAND="${1:-help}"
ENVIRONMENT="${2:-dev}"

update_feature_flag() {
    local flag_name=$1
    local enabled=$2
    local env=$3
    
    echo "🚩 Updating feature flag: $flag_name = $enabled for $env"
    
    # Update in Consul KV store if available
    if docker ps | grep -q consul; then
        docker exec "${COMPOSE_PROJECT_NAME:-titan}-consul" \
            consul kv put "titan/config/$env/flags/$flag_name" "$enabled"
    fi
    
    # Update local config file
    jq ".flags.$flag_name.enabled = $enabled" ./config/feature-flags.json > tmp.json
    mv tmp.json ./config/feature-flags.json
    
    echo "✅ Feature flag updated"
}

validate_config() {
    echo "🔍 Validating configuration for $ENVIRONMENT..."
    
    # Run config validator
    docker-compose --profile validation up --build config-validator
    docker-compose --profile validation down
    
    # Check validation results
    if [[ -f ./config/validation-report.json ]]; then
        local status=$(jq -r '.validation_status' ./config/validation-report.json)
        local errors=$(jq -r '.summary.total_errors' ./config/validation-report.json)
        
        if [[ "$status" == "PASS" ]]; then
            echo "✅ Configuration validation passed"
        else
            echo "❌ Configuration validation failed with $errors errors"
            jq -r '.errors[]' ./config/validation-report.json
            exit 1
        fi
    fi
}

backup_config() {
    echo "💾 Backing up configuration..."
    
    local backup_dir="./config-backups/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$backup_dir"
    
    # Backup all config files
    cp -r ./config/* "$backup_dir/"
    
    # Backup Docker Compose files
    cp docker-compose*.yml "$backup_dir/"
    
    echo "✅ Configuration backed up to $backup_dir"
}

sync_to_consul() {
    echo "🔄 Syncing configuration to Consul..."
    
    if ! docker ps | grep -q consul; then
        echo "❌ Consul not running"
        exit 1
    fi
    
    # Sync feature flags
    jq -r '.flags | to_entries[] | "\(.key) \(.value.enabled)"' ./config/feature-flags.json | \
    while read -r flag_name enabled; do
        docker exec "${COMPOSE_PROJECT_NAME:-titan}-consul" \
            consul kv put "titan/config/$ENVIRONMENT/flags/$flag_name" "$enabled"
    done
    
    echo "✅ Configuration synced to Consul"
}

main() {
    case $COMMAND in
        validate)
            validate_config
            ;;
        backup)
            backup_config
            ;;
        flag)
            if [[ $# -lt 4 ]]; then
                echo "Usage: $0 flag <flag_name> <enabled> <environment>"
                exit 1
            fi
            update_feature_flag "$3" "$4" "$ENVIRONMENT"
            ;;
        sync)
            sync_to_consul
            ;;
        help|*)
            cat << EOF
Configuration Manager

Usage: $0 <command> [environment]

Commands:
    validate    - Validate all configuration files
    backup      - Backup current configuration
    flag        - Update feature flag
    sync        - Sync configuration to Consul
    help        - Show this help

Examples:
    $0 validate prod
    $0 flag circuit_breaker true prod
    $0 backup
    $0 sync
EOF
            ;;
    esac
}

main "$@"
