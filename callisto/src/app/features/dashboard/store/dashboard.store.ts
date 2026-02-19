import { inject, computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import {
  AdminApiService,
  DashboardStats,
  RecentActivity,
} from 'src/app/core/services/admin-api.service';

interface DashboardState {
  stats: DashboardStats | null;
  recentActivity: RecentActivity[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

const initialState: DashboardState = {
  stats: null,
  recentActivity: [],
  loading: false,
  error: null,
  lastUpdated: null,
};

export const DashboardStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    totalUsers: computed(() => store.stats()?.users.total ?? 0),
    totalProjects: computed(() => store.stats()?.projects.total ?? 0),
    openDisputes: computed(() => store.stats()?.disputes.open ?? 0),
    pendingApproval: computed(() => store.stats()?.projects.pendingApproval ?? 0),
    hasData: computed(() => store.stats() !== null),
  })),
  withMethods((store, adminApi = inject(AdminApiService)) => ({
    loadDashboard: rxMethod<void>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(() =>
          adminApi.getDashboardStats().pipe(
            tapResponse({
              next: (stats) => {
                patchState(store, {
                  stats,
                  loading: false,
                  lastUpdated: new Date(),
                });
              },
              error: (error: Error) => {
                patchState(store, {
                  loading: false,
                  error: error.message || 'Failed to load dashboard',
                });
              },
            })
          )
        )
      )
    ),

    loadRecentActivity: rxMethod<number>(
      pipe(
        switchMap((limit) =>
          adminApi.getRecentActivity(limit).pipe(
            tapResponse({
              next: (activity) => {
                patchState(store, { recentActivity: activity });
              },
              error: (error: Error) => {
                console.error('Failed to load recent activity:', error);
              },
            })
          )
        )
      )
    ),

    refresh(): void {
      patchState(store, { loading: true });
    },
  }))
);
