import { inject, computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import {
  AdminApiService,
  AuditLog,
  AuditLogFilters,
} from 'src/app/core/services/admin-api.service';

interface AuditLogsState {
  logs: AuditLog[];
  filters: AuditLogFilters;
  total: number;
  page: number;
  limit: number;
  loading: boolean;
  error: string | null;
}

const initialState: AuditLogsState = {
  logs: [],
  filters: {},
  total: 0,
  page: 1,
  limit: 20,
  loading: false,
  error: null,
};

export const AuditLogsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    hasLogs: computed(() => store.logs().length > 0),
    totalPages: computed(() => Math.ceil(store.total() / store.limit())),
  })),
  withMethods((store, adminApi = inject(AdminApiService)) => ({
    loadLogs: rxMethod<AuditLogFilters>(
      pipe(
        tap((filters) =>
          patchState(store, { loading: true, error: null, filters })
        ),
        switchMap((filters) =>
          adminApi.getAuditLogs({ ...filters, page: store.page(), limit: store.limit() }).pipe(
            tapResponse({
              next: (response) => {
                patchState(store, {
                  logs: response.items,
                  total: response.total,
                  loading: false,
                });
              },
              error: (error: Error) => {
                patchState(store, {
                  loading: false,
                  error: error.message || 'Failed to load audit logs',
                });
              },
            })
          )
        )
      )
    ),

    loadEntityHistory: rxMethod<{ entityType: string; entityId: string }>(
      pipe(
        tap(() => patchState(store, { loading: true })),
        switchMap(({ entityType, entityId }) =>
          adminApi.getEntityAuditHistory(entityType, entityId).pipe(
            tapResponse({
              next: (logs) => {
                patchState(store, { logs, loading: false, total: logs.length });
              },
              error: (error: Error) => {
                patchState(store, { loading: false, error: error.message });
              },
            })
          )
        )
      )
    ),

    setPage(page: number): void {
      patchState(store, { page });
    },

    clearFilters(): void {
      patchState(store, { filters: {}, page: 1 });
    },
  }))
);
