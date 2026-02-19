import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, throwError, shareReplay } from 'rxjs';
import { catchError, finalize, tap } from 'rxjs/operators';
import { ConfigService } from 'src/app/config/config.service';

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
  status: string;
  lastLoginAt?: Date;
}

export interface LoginResponse {
  user: AdminUser;
  accessToken: string;
  authMethod: 'password' | '2fa';
}

export interface TokenResponse {
  accessToken: string;
  user: AdminUser;
}

@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly http = inject(HttpClient);
  private configService = inject(ConfigService);
  private refreshInProgress: Observable<TokenResponse> | null = null;

  private get apiUrl(): string {
    return this.configService.get<string>('apiUrl') || '/api';
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(
        `${this.apiUrl}/auth/login`,
        { email, password },
        { withCredentials: true }
      )
      .pipe(
        tap((response) => {
          // Validate that user is admin
          if (
            response.user.role !== 'ADMIN' &&
            response.user.role !== 'SUPER_ADMIN'
          ) {
            throw new Error('Access denied. Admin privileges required.');
          }
        }),
        catchError((error) =>
          throwError(() => ({
            status: error.status || 500,
            message: error.error?.message || 'Login failed',
            code: error.error?.code,
          }))
        )
      );
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(`${this.apiUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(
        catchError((error) =>
          throwError(() => ({
            status: error.status || 500,
            message: error.error?.message || 'Logout failed',
          }))
        )
      );
  }

  refreshToken(): Observable<TokenResponse> {
    if (this.refreshInProgress) {
      return this.refreshInProgress;
    }

    this.refreshInProgress = this.http
      .post<TokenResponse>(
        `${this.apiUrl}/auth/refresh`,
        {},
        { withCredentials: true }
      )
      .pipe(
        tap((response) => {
          // Validate admin role on refresh
          if (
            response.user.role !== 'ADMIN' &&
            response.user.role !== 'SUPER_ADMIN'
          ) {
            throw new Error('Access denied. Admin privileges required.');
          }
        }),
        catchError((error) =>
          throwError(() => ({
            status: error.status || 500,
            message: error.error?.message || 'Token refresh failed',
          }))
        ),
        finalize(() => {
          this.refreshInProgress = null;
        }),
        shareReplay(1)
      );

    return this.refreshInProgress;
  }

  isAdmin(user: AdminUser | null): boolean {
    return user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  }

  isSuperAdmin(user: AdminUser | null): boolean {
    return user?.role === 'SUPER_ADMIN';
  }
}
