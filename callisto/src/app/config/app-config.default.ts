import { AppConfig } from './app-config.interface';

export const defaultConfig: AppConfig = {
  production: false,
  apiUrl: '/api',
  tokenExpiryDays: 7,
  version: '1.0.0',
};
