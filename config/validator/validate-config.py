# config/validator/validate-config.py - Configuration validation
#!/usr/bin/env python3
"""
Configuration validator for all environment configurations
"""
import json
import yaml
import os
import sys
from jsonschema import validate, ValidationError
from pathlib import Path

class ConfigValidator:
    def __init__(self):
        self.config_dir = Path('/config')
        self.schema_dir = Path('./schema')
        self.errors = []
        self.warnings = []
    
    def validate_docker_compose(self):
        """Validate Docker Compose files"""
        compose_files = [
            'docker-compose.yml',
            'docker-compose.dev.yml', 
            'docker-compose.prod.yml',
            'docker-compose.staging.yml'
        ]
        
        for filename in compose_files:
            file_path = self.config_dir.parent / filename
            if file_path.exists():
                try:
                    with open(file_path) as f:
                        config = yaml.safe_load(f)
                    
                    # Check resource limits
                    self._check_resource_limits(config, filename)
                    
                    # Check health checks
                    self._check_health_checks(config, filename)
                    
                    # Check security settings
                    self._check_security_settings(config, filename)
                    
                except Exception as e:
                    self.errors.append(f"Error parsing {filename}: {e}")
    
    def _check_resource_limits(self, config, filename):
        """Check if services have resource limits"""
        services = config.get('services', {})
        
        for service_name, service_config in services.items():
            deploy = service_config.get('deploy', {})
            resources = deploy.get('resources', {})
            
            if not resources.get('limits'):
                if 'prod' in filename:
                    self.errors.append(f"{filename}: {service_name} missing resource limits in production")
                else:
                    self.warnings.append(f"{filename}: {service_name} missing resource limits")
    
    def _check_health_checks(self, config, filename):
        """Check if critical services have health checks"""
        critical_services = ['postgres', 'valkey', 'clickhouse', 'titan']
        services = config.get('services', {})
        
        for service_name in critical_services:
            if service_name in services:
                service_config = services[service_name]
                if not service_config.get('healthcheck'):
                    self.warnings.append(f"{filename}: {service_name} missing health check")
    
    def _check_security_settings(self, config, filename):
        """Check security configurations"""
        services = config.get('services', {})
        
        for service_name, service_config in services.items():
            # Check for privileged containers
            if service_config.get('privileged'):
                self.warnings.append(f"{filename}: {service_name} running in privileged mode")
            
            # Check for exposed ports in production
            if 'prod' in filename and service_config.get('ports'):
                self.warnings.append(f"{filename}: {service_name} has exposed ports in production")
    
    def validate_nginx_config(self):
        """Validate Nginx configurations"""
        nginx_configs = [
            'nginx-prod.conf',
            'nginx-staging.conf',
            'nginx-rate-limit.conf'
        ]
        
        for config_file in nginx_configs:
            file_path = self.config_dir / config_file
            if file_path.exists():
                try:
                    # Basic syntax check (would need nginx -t in real scenario)
                    with open(file_path) as f:
                        content = f.read()
                    
                    # Check for security headers
                    security_headers = [
                        'X-Frame-Options',
                        'X-Content-Type-Options', 
                        'X-XSS-Protection'
                    ]
                    
                    for header in security_headers:
                        if header not in content and 'prod' in config_file:
                            self.warnings.append(f"{config_file}: Missing {header} security header")
                    
                    # Check for rate limiting
                    if 'limit_req' not in content:
                        self.warnings.append(f"{config_file}: No rate limiting configured")
                        
                except Exception as e:
                    self.errors.append(f"Error validating {config_file}: {e}")
    
    def validate_environment_vars(self):
        """Validate required environment variables"""
        required_vars = {
            'development': ['POSTGRES_PASSWORD', 'NODE_ENV'],
            'production': [
                'POSTGRES_PASSWORD_FILE',
                'CLICKHOUSE_WRITER_PASSWORD', 
                'JWT_SECRET',
                'ALERT_WEBHOOK'
            ]
        }
        
        env = os.getenv('ENVIRONMENT', 'development')
        missing_vars = []
        
        for var in required_vars.get(env, []):
            if not os.getenv(var):
                missing_vars.append(var)
        
        if missing_vars:
            self.errors.append(f"Missing environment variables for {env}: {missing_vars}")
    
    def validate_secrets(self):
        """Validate secrets are properly configured"""
        secrets_dir = Path('/secrets')
        
        if not secrets_dir.exists():
            self.warnings.append("Secrets directory not found")
            return
        
        required_secrets = [
            'postgres_password.txt',
            'clickhouse_writer_hash.txt'
        ]
        
        for secret_file in required_secrets:
            secret_path = secrets_dir / secret_file
            if not secret_path.exists():
                self.errors.append(f"Missing secret file: {secret_file}")
            else:
                # Check file permissions
                stat = secret_path.stat()
                if oct(stat.st_mode)[-3:] != '600':
                    self.errors.append(f"Insecure permissions on {secret_file}")
    
    def validate_logging_config(self):
        """Validate logging configurations"""
        fluent_bit_config = self.config_dir / 'fluent-bit.conf'
        
        if fluent_bit_config.exists():
            with open(fluent_bit_config) as f:
                content = f.read()
            
            # Check for output destinations
            if '[OUTPUT]' not in content:
                self.errors.append("fluent-bit.conf: No output destinations configured")
            
            # Check for filters
            if '[FILTER]' not in content:
                self.warnings.append("fluent-bit.conf: No log filtering configured")
        else:
            self.errors.append("Missing fluent-bit.conf")
    
    def generate_report(self):
        """Generate validation report"""
        report = {
            'timestamp': __import__('datetime').datetime.now().isoformat(),
            'environment': os.getenv('ENVIRONMENT', 'development'),
            'validation_status': 'PASS' if not self.errors else 'FAIL',
            'errors': self.errors,
            'warnings': self.warnings,
            'summary': {
                'total_errors': len(self.errors),
                'total_warnings': len(self.warnings)
            }
        }
        
        # Write report
        report_path = '/config/validation-report.json'
        with open(report_path, 'w') as f:
            json.dump(report, f, indent=2)
        
        # Print summary
        print(json.dumps(report, indent=2))
        
        # Exit with error code if validation failed
        if self.errors:
            sys.exit(1)

if __name__ == "__main__":
    validator = ConfigValidator()
    
    # Run all validations
    validator.validate_docker_compose()
    validator.validate_nginx_config()
    validator.validate_environment_vars()
    validator.validate_secrets()
    validator.validate_logging_config()
    
    # Generate report
    validator.generate_report()

---
# config/feature-flags.json - Feature flag configuration
{
  "flags": {
    "enhanced_logging": {
      "enabled": true,
      "environments": ["development", "staging"],
      "description": "Enable detailed debug logging"
    },
    "circuit_breaker": {
      "enabled": true,
      "environments": ["production", "staging"],
      "config": {
        "failure_threshold": 5,
        "recovery_timeout": 60,
        "request_timeout": 30
      }
    },
    "rate_limiting": {
      "enabled": true,
      "environments": ["production", "staging"],
      "config": {
        "requests_per_minute": 100,
        "burst_limit": 20
      }
    },
    "advanced_monitoring": {
      "enabled": false,
      "environments": ["production"],
      "description": "Additional monitoring metrics collection"
    },
    "backup_encryption": {
      "enabled": true,
      "environments": ["production"],
      "description": "Encrypt backups with GPG"
    },
    "compliance_mode": {
      "enabled": false,
      "environments": ["production"],
      "description": "GDPR compliance features (log anonymization, data retention)"
    }
  },
  "experiments": {
    "new_caching_strategy": {
      "enabled": false,
      "rollout_percentage": 0,
      "target_users": [],
      "description": "Test new Redis caching implementation"
    }
  }
}
