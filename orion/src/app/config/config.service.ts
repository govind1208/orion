import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppConfig } from './app-config.interface';
import { defaultConfig } from './app-config.default';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { SecretsService } from '../core/services/secrets.service';

@Injectable({
  providedIn: 'root',
})
export class ConfigService {
  private config: AppConfig = { ...defaultConfig };
  private runtimeSecrets: Record<string, string> = {};
  private initialized = false;

  constructor(
    private http: HttpClient,
    private secretsService: SecretsService
  ) {}

  loadConfig(): Observable<void> {
    console.log('🔧 ConfigService: Starting configuration load');

    return forkJoin({
      secrets: this.secretsService.loadSecrets(),
    }).pipe(
      map(({ secrets }) => {
        this.config = { ...defaultConfig };
        this.runtimeSecrets = secrets;
        this.initialized = true;
        this.validateConfig();
        console.log('✅ ConfigService: Configuration loaded');
      }),
      catchError((error) => {
        console.error('❌ ConfigService: Failed to load configuration', error);
        this.config = { ...defaultConfig };
        this.runtimeSecrets = {};
        this.initialized = true;
        return of(undefined);
      })
    );
  }

  private validateConfig(): void {
    if (!this.config.apiUrl) {
      console.error('API URL is not configured');
    }
    if (this.config.apiUrl?.includes('localhost') && this.config.production) {
      console.warn('Production build is using localhost API URL');
    }
    console.log('Final API URL being used:', this.config.apiUrl);
  }

  get<T>(key: keyof AppConfig | string): T | null {
    if (!this.initialized) {
      console.warn('Configuration accessed before initialization');
    }

    if (key in this.runtimeSecrets) {
      return this.runtimeSecrets[key] as T;
    }

    if (key in this.config) {
      return this.config[key as keyof AppConfig] as T;
    }

    return null;
  }

  getConfig(): AppConfig {
    return { ...this.config };
  }

  has(key: string): boolean {
    return key in this.config || key in this.runtimeSecrets;
  }
}
