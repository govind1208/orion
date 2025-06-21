#!/usr/bin/env node
// scripts/config-setup.js - Environment configuration setup
const fs = require('fs');
const path = require('path');

const environment = process.argv[2] || 'development';

const configs = {
  development: {
    production: false,
    apiUrl: 'http://localhost:3000/api',
    tokenExpiryDays: 7,
    useRealApi: true,
    version: '1.0.0',
    buildTimestamp: new Date().toISOString()
  },
  staging: {
    production: false,
    apiUrl: 'http://titan:3000/api',
    tokenExpiryDays: 1,
    useRealApi: true,
    version: '1.0.0',
    buildTimestamp: new Date().toISOString()
  },
  production: {
    production: true,
    apiUrl: '/api',
    tokenExpiryDays: 30,
    useRealApi: true,
    version: '1.0.0',
    buildTimestamp: new Date().toISOString()
  }
};

const config = configs[environment] || configs.development;

// Create config directory if it doesn't exist
const configDir = path.join(__dirname, '..', 'src', 'app', 'config');
if (!fs.existsSync(configDir)) {
  fs.mkdirSync(configDir, { recursive: true });
}

// Write environment-specific config
const configPath = path.join(configDir, 'app-config.ts');
const configContent = `// Auto-generated configuration for ${environment}
import { AppConfig } from './app-config.interface';

export const environment: AppConfig = ${JSON.stringify(config, null, 2)};
`;

fs.writeFileSync(configPath, configContent);
console.log(`Created configuration for ${environment} environment`);
