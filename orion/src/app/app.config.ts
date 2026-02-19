import { APP_INITIALIZER, inject } from '@angular/core';
import { ConfigService } from './config/config.service';
import {
  ApplicationConfig,
  importProvidersFrom,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideStore, Store, StoreModule } from '@ngrx/store';
import { EffectsModule, provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { appRoutes } from './app.routes';
import { AuthEffects } from './core/state/auth.effects';
import { authFeature } from './core/state/auth.reducer';
import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { AuthHttpInterceptor } from './core/services/http-interceptor.service';
import { CONFIG_PROVIDER } from './config/config.provider';
import { defaultConfig } from './config/app-config.default';
import { catchError, firstValueFrom, of, tap } from 'rxjs';
import { AdminAuthService } from './core/services/admin-auth.service';
import { AuthActions } from './core/state/auth.actions';

export const appConfig: ApplicationConfig = {
  providers: [
    {
      provide: APP_INITIALIZER,
      useFactory: (
        configService: ConfigService,
        authService: AdminAuthService,
        store: Store
      ) => {
        return async (): Promise<void> => {
          console.log('🚀 APP_INITIALIZER: Starting admin dashboard initialization');

          try {
            // Step 1: Load configuration
            console.log('📋 Loading configuration...');
            await firstValueFrom(configService.loadConfig());
            console.log('✅ Configuration loaded');

            // Step 2: Attempt session restoration
            console.log('🔍 Attempting session restoration...');

            // Skip session restoration if on login page
            const currentPath = window.location.pathname;
            if (currentPath.includes('/login')) {
              console.log('⏭️ Skipping session restoration - on login page');
              return;
            }

            const refreshWithTimeout = new Promise<boolean>((resolve) => {
              const timeout = setTimeout(() => {
                console.log('⏱️ Session restoration timeout (5s)');
                resolve(false);
              }, 5000);

              authService
                .refreshToken()
                .pipe(
                  tap((response) => {
                    clearTimeout(timeout);

                    // Verify admin role
                    if (!authService.isAdmin(response.user)) {
                      console.log('❌ User is not an admin');
                      resolve(false);
                      return;
                    }

                    console.log('✅ Admin session restored');
                    store.dispatch(
                      AuthActions.authRestorationSuccess({
                        user: response.user,
                        authMethod: 'password',
                      })
                    );
                    resolve(true);
                  }),
                  catchError((error) => {
                    clearTimeout(timeout);
                    console.log('ℹ️ No valid session, admin needs to login');
                    resolve(false);
                    return of(null);
                  })
                )
                .subscribe();
            });

            await refreshWithTimeout;
            console.log('✅ APP_INITIALIZER: Initialization complete');
          } catch (error) {
            console.error('❌ APP_INITIALIZER: Initialization error:', error);
          }
        };
      },
      deps: [ConfigService, AdminAuthService, Store],
      multi: true,
    },
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    importProvidersFrom(
      StoreModule.forRoot({ [authFeature.name]: authFeature.reducer }),
      EffectsModule.forRoot([AuthEffects])
    ),
    provideStoreDevtools({
      maxAge: 25,
      logOnly: defaultConfig.production,
      autoPause: true,
      trace: false,
      traceLimit: 75,
      connectInZone: true,
    }),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: AuthHttpInterceptor, multi: true },
    CONFIG_PROVIDER,
  ],
};
