export interface AppConfig {
  production: boolean;
  apiUrl: string;
  tokenExpiryDays: number;
  version?: string;
  buildTimestamp?: string;
  environment?: string;
  cookieDomain?: string;
}
