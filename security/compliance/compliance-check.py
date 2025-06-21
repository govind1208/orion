# security/compliance/compliance-check.py - Automated compliance checking
#!/usr/bin/env python3
"""
Compliance scanner for CIS Docker Benchmark and GDPR requirements
"""
import docker
import json
import subprocess
import os
from datetime import datetime

class ComplianceScanner:
    def __init__(self):
        self.client = docker.from_env()
        self.results = {
            'scan_time': datetime.now().isoformat(),
            'environment': os.getenv('ENVIRONMENT', 'unknown'),
            'cis_docker': {},
            'gdpr_compliance': {},
            'security_baseline': {}
        }
    
    def check_cis_docker_benchmark(self):
        """Check CIS Docker Benchmark controls"""
        checks = {
            '2.1': self.check_docker_daemon_config(),
            '2.2': self.check_logging_configured(),
            '4.1': self.check_user_namespaces(),
            '4.5': self.check_secrets_not_in_env(),
            '5.1': self.check_apparmor_selinux(),
            '5.7': self.check_privileged_containers(),
            '5.12': self.check_memory_limits(),
            '5.15': self.check_restart_policies()
        }
        self.results['cis_docker'] = checks
    
    def check_docker_daemon_config(self):
        """CIS 2.1 - Restrict network traffic between containers"""
        try:
            networks = self.client.networks.list()
            default_bridge = next(n for n in networks if n.name == 'bridge')
            return {
                'status': 'PASS' if default_bridge.attrs.get('Options', {}).get('com.docker.network.bridge.enable_icc') == 'false' else 'WARN',
                'description': 'Inter-container communication restriction'
            }
        except Exception as e:
            return {'status': 'ERROR', 'error': str(e)}
    
    def check_secrets_not_in_env(self):
        """CIS 4.5 - Do not use Docker secrets as environment variables"""
        containers = self.client.containers.list(all=True)
        violations = []
        
        for container in containers:
            env_vars = container.attrs.get('Config', {}).get('Env', [])
            for env in env_vars:
                if any(keyword in env.lower() for keyword in ['password', 'secret', 'key', 'token']):
                    violations.append(f"{container.name}: {env.split('=')[0]}")
        
        return {
            'status': 'FAIL' if violations else 'PASS',
            'violations': violations,
            'description': 'Secrets in environment variables'
        }
    
    def check_memory_limits(self):
        """CIS 5.12 - Verify that containers have memory limits"""
        containers = self.client.containers.list(all=True)
        no_limits = []
        
        for container in containers:
            memory_limit = container.attrs.get('HostConfig', {}).get('Memory', 0)
            if memory_limit == 0:
                no_limits.append(container.name)
        
        return {
            'status': 'FAIL' if no_limits else 'PASS',
            'containers_without_limits': no_limits,
            'description': 'Memory limits configuration'
        }
    
    def check_gdpr_compliance(self):
        """Check GDPR data protection requirements"""
        checks = {
            'data_encryption': self.check_encryption_at_rest(),
            'backup_encryption': self.check_backup_encryption(),
            'log_anonymization': self.check_log_anonymization(),
            'data_retention': self.check_data_retention_policies()
        }
        self.results['gdpr_compliance'] = checks
    
    def check_encryption_at_rest(self):
        """Verify database encryption"""
        # Check PostgreSQL encryption
        postgres_containers = [c for c in self.client.containers.list() if 'postgres' in c.name]
        encrypted = False
        
        for container in postgres_containers:
            # Check for TDE or filesystem encryption
            mounts = container.attrs.get('Mounts', [])
            for mount in mounts:
                if 'encrypt' in mount.get('Options', []):
                    encrypted = True
                    break
        
        return {
            'status': 'PASS' if encrypted else 'WARN',
            'description': 'Database encryption at rest'
        }
    
    def check_log_anonymization(self):
        """Check if logs contain PII"""
        # This would integrate with log analysis
        return {
            'status': 'WARN',
            'description': 'Manual PII review required in logs',
            'recommendation': 'Implement log scrubbing for email, phone, SSN patterns'
        }
    
    def generate_report(self):
        """Generate compliance report"""
        report_path = f"/reports/compliance-report-{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        
        with open(report_path, 'w') as f:
            json.dump(self.results, f, indent=2)
        
        # Generate summary
        total_checks = sum(len(category) for category in [
            self.results['cis_docker'],
            self.results['gdpr_compliance'],
            self.results['security_baseline']
        ])
        
        failed_checks = sum(
            1 for category in [self.results['cis_docker'], self.results['gdpr_compliance']]
            for check in category.values()
            if check.get('status') == 'FAIL'
        )
        
        summary = {
            'compliance_score': ((total_checks - failed_checks) / total_checks * 100) if total_checks > 0 else 0,
            'total_checks': total_checks,
            'failed_checks': failed_checks,
            'report_path': report_path
        }
        
        print(json.dumps(summary, indent=2))
        return summary

if __name__ == "__main__":
    scanner = ComplianceScanner()
    scanner.check_cis_docker_benchmark()
    scanner.check_gdpr_compliance()
    scanner.generate_report()
