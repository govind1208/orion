import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { Store } from '@ngrx/store';
import { map, take, timeout, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { selectIsAuthenticated, selectIsAdmin } from '../state/auth.reducer';
import { combineLatest } from 'rxjs';

export const adminGuard: CanActivateFn = (route, state) => {
  const store = inject(Store);
  const router = inject(Router);

  return combineLatest([
    store.select(selectIsAuthenticated),
    store.select(selectIsAdmin),
  ]).pipe(
    timeout(5000),
    take(1),
    map(([isAuthenticated, isAdmin]) => {
      if (!isAuthenticated) {
        console.log('❌ Admin guard: Not authenticated');
        return router.createUrlTree(['/login'], {
          queryParams: { returnUrl: state.url },
        });
      }

      if (!isAdmin) {
        console.log('❌ Admin guard: Not an admin user');
        return router.createUrlTree(['/login'], {
          queryParams: { error: 'forbidden' },
        });
      }

      console.log('✅ Admin guard: Access granted');
      return true;
    }),
    catchError((error) => {
      console.error('❌ Admin guard: Error:', error);
      return of(router.createUrlTree(['/login']));
    })
  );
};

// Guard for SUPER_ADMIN only routes
export const superAdminGuard: CanActivateFn = (route, state) => {
  const store = inject(Store);
  const router = inject(Router);

  return store.select((s: any) => s.auth?.user?.role === 'SUPER_ADMIN').pipe(
    timeout(5000),
    take(1),
    map((isSuperAdmin) => {
      if (!isSuperAdmin) {
        console.log('❌ Super Admin guard: Access denied');
        return router.createUrlTree(['/dashboard'], {
          queryParams: { error: 'super_admin_required' },
        });
      }
      return true;
    }),
    catchError(() => of(router.createUrlTree(['/dashboard'])))
  );
};
