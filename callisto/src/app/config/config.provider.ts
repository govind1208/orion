import { InjectionToken, Provider } from '@angular/core';
import { AppConfig } from './app-config.interface';
import { defaultConfig } from './app-config.default';

export const APP_CONFIG = new InjectionToken<AppConfig>('app.config');

export const CONFIG_PROVIDER: Provider = {
  provide: APP_CONFIG,
  useValue: defaultConfig,
};
