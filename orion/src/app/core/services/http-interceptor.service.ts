import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse,
} from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, filter, finalize, switchMap, take } from 'rxjs/operators';
import { ConfigService } from '../../config/config.service';
import { Router } from '@angular/router';
import { AdminAuthService } from './admin-auth.service';

@Injectable()
export class AuthHttpInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  private refreshTokenSubject: BehaviorSubject<string | null> =
    new BehaviorSubject<string | null>(null);

  constructor(
    private configService: ConfigService,
    private router: Router,
    private authService: AdminAuthService
  ) {}

  intercept(
    request: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    // Don't modify OPTIONS requests
    if (request.method === 'OPTIONS') {
      return next.handle(request);
    }

    // Don't modify public endpoint requests
    if (this.isPublicEndpoint(request.url)) {
      return next.handle(request);
    }

    // Add Authorization header for API requests
    if (this.isApiRequest(request.url)) {
      const authRequest = request.clone({
        withCredentials: true,
      });

      return next.handle(authRequest).pipe(
        catchError((error: HttpErrorResponse) => {
          if (
            error.status === 401 &&
            !request.url.includes('/auth/refresh') &&
            !request.url.includes('/auth/login')
          ) {
            if (!this.isRefreshing) {
              this.isRefreshing = true;
              this.refreshTokenSubject.next(null);

              return this.authService.refreshToken().pipe(
                switchMap((response) => {
                  this.refreshTokenSubject.next(response.accessToken);
                  const retryRequest = request.clone({ withCredentials: true });
                  return next.handle(retryRequest);
                }),
                catchError((refreshError) => {
                  this.refreshTokenSubject.next(null);
                  this.router.navigate(['/login']);
                  return throwError(() => refreshError);
                }),
                finalize(() => {
                  this.isRefreshing = false;
                })
              );
            } else {
              return this.refreshTokenSubject.pipe(
                filter((token) => token !== null),
                take(1),
                switchMap(() => {
                  const retryRequest = request.clone({ withCredentials: true });
                  return next.handle(retryRequest);
                })
              );
            }
          }

          // Handle 403 Forbidden - not an admin
          if (error.status === 403) {
            console.error('❌ Access forbidden - insufficient permissions');
            this.router.navigate(['/login'], {
              queryParams: { error: 'forbidden' },
            });
          }

          const sanitizedError = this.sanitizeError(error);
          return throwError(() => sanitizedError);
        })
      );
    }

    return next.handle(request);
  }

  private isPublicEndpoint(url: string): boolean {
    const publicEndpoints = [
      '/auth/login',
      '/auth/refresh',
      '/assets/',
      '/config/',
    ];
    return publicEndpoints.some((endpoint) => url.includes(endpoint));
  }

  private isApiRequest(url: string): boolean {
    const apiUrl = this.configService.get<string>('apiUrl') || '/api';
    if (url.startsWith('/api')) {
      return true;
    }
    return url.startsWith(apiUrl);
  }

  private sanitizeError(error: HttpErrorResponse): {
    status: number;
    message: string[];
  } {
    const message =
      error.error?.message || this.getDefaultMessage(error.status);
    return {
      status: error.status,
      message: Array.isArray(message) ? message : [message],
    };
  }

  private getDefaultMessage(status: number): string {
    const messages: Record<number, string> = {
      400: 'Invalid request. Please check your input.',
      401: 'Please log in to continue.',
      403: 'You do not have permission for this action.',
      404: 'The requested resource was not found.',
      500: 'An error occurred. Please try again later.',
    };
    return messages[status] || 'An error occurred. Please try again.';
  }
}
