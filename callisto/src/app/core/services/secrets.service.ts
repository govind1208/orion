import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, map, tap } from 'rxjs';

interface SecretsResponse {
  apiUrl?: string;
  production?: string;
  environment?: string;
  [key: string]: string | undefined;
}

@Injectable({
  providedIn: 'root',
})
export class SecretsService {
  private secrets: Record<string, string> = {};
  private loaded = false;

  constructor(private http: HttpClient) {}

  loadSecrets(): Observable<Record<string, string>> {
    if (this.loaded) {
      return of(this.secrets);
    }

    return this.http.get<SecretsResponse>('/api/secrets/frontend').pipe(
      tap((response) => {
        console.log('🔐 Secrets loaded from backend');
        this.secrets = this.processSecrets(response);
        this.loaded = true;
      }),
      map(() => this.secrets),
      catchError((error) => {
        console.warn('⚠️ Failed to load secrets, using defaults:', error.message);
        this.loaded = true;
        return of({});
      })
    );
  }

  private processSecrets(response: SecretsResponse): Record<string, string> {
    const processed: Record<string, string> = {};

    Object.entries(response).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        processed[key] = String(value);
      }
    });

    return processed;
  }

  get<T = string>(key: string): T | null {
    return (this.secrets[key] as T) ?? null;
  }

  has(key: string): boolean {
    return key in this.secrets;
  }
}
