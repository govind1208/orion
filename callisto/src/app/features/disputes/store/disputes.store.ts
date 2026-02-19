import { inject, computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import {
  AdminApiService,
  Dispute,
  DisputeFilters,
  DisputeStatus,
  DisputeResolution,
} from 'src/app/core/services/admin-api.service';
import { NotificationService } from 'src/app/core/services/notification.service';

interface DisputesState {
  disputes: Dispute[];
  selectedDispute: Dispute | null;
  stats: Record<DisputeStatus, number> | null;
  filters: DisputeFilters;
  total: number;
  page: number;
  limit: number;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: DisputesState = {
  disputes: [],
  selectedDispute: null,
  stats: null,
  filters: {},
  total: 0,
  page: 1,
  limit: 20,
  loading: false,
  actionLoading: false,
  error: null,
};

export const DisputesStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    hasDisputes: computed(() => store.disputes().length > 0),
    openCount: computed(() => store.stats()?.[DisputeStatus.OPEN] ?? 0),
    escalatedCount: computed(() => store.stats()?.[DisputeStatus.ESCALATED] ?? 0),
  })),
  withMethods(
    (
      store,
      adminApi = inject(AdminApiService),
      notificationService = inject(NotificationService)
    ) => ({
      loadDisputes: rxMethod<DisputeFilters>(
        pipe(
          tap((filters) =>
            patchState(store, { loading: true, error: null, filters })
          ),
          switchMap((filters) =>
            adminApi.getDisputes({ ...filters, page: store.page(), limit: store.limit() }).pipe(
              tapResponse({
                next: (response) => {
                  patchState(store, {
                    disputes: response.items,
                    total: response.total,
                    loading: false,
                  });
                },
                error: (error: Error) => {
                  patchState(store, {
                    loading: false,
                    error: error.message || 'Failed to load disputes',
                  });
                },
              })
            )
          )
        )
      ),

      loadDisputeStats: rxMethod<void>(
        pipe(
          switchMap(() =>
            adminApi.getDisputeStats().pipe(
              tapResponse({
                next: (stats) => {
                  patchState(store, { stats });
                },
                error: (error: Error) => {
                  console.error('Failed to load dispute stats:', error);
                },
              })
            )
          )
        )
      ),

      loadDisputeDetails: rxMethod<string>(
        pipe(
          tap(() => patchState(store, { loading: true })),
          switchMap((disputeId) =>
            adminApi.getDisputeDetails(disputeId).pipe(
              tapResponse({
                next: (dispute) => {
                  patchState(store, { selectedDispute: dispute, loading: false });
                },
                error: (error: Error) => {
                  patchState(store, { loading: false, error: error.message });
                },
              })
            )
          )
        )
      ),

      assignDispute: rxMethod<{ disputeId: string; adminId: string }>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap(({ disputeId, adminId }) =>
            adminApi.assignDispute(disputeId, adminId).pipe(
              tapResponse({
                next: (updatedDispute) => {
                  patchState(store, {
                    actionLoading: false,
                    disputes: store.disputes().map((d) =>
                      d.id === disputeId ? updatedDispute : d
                    ),
                    selectedDispute:
                      store.selectedDispute()?.id === disputeId
                        ? updatedDispute
                        : store.selectedDispute(),
                  });
                  notificationService.success('Dispute assigned');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to assign dispute');
                },
              })
            )
          )
        )
      ),

      resolveDispute: rxMethod<{
        disputeId: string;
        resolution: DisputeResolution;
        notes: string;
      }>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap(({ disputeId, resolution, notes }) =>
            adminApi.resolveDispute(disputeId, resolution, notes).pipe(
              tapResponse({
                next: (updatedDispute) => {
                  patchState(store, {
                    actionLoading: false,
                    disputes: store.disputes().map((d) =>
                      d.id === disputeId ? updatedDispute : d
                    ),
                  });
                  notificationService.success('Dispute resolved');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to resolve dispute');
                },
              })
            )
          )
        )
      ),

      escalateDispute: rxMethod<{ disputeId: string; reason: string }>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap(({ disputeId, reason }) =>
            adminApi.escalateDispute(disputeId, reason).pipe(
              tapResponse({
                next: (updatedDispute) => {
                  patchState(store, {
                    actionLoading: false,
                    disputes: store.disputes().map((d) =>
                      d.id === disputeId ? updatedDispute : d
                    ),
                  });
                  notificationService.success('Dispute escalated');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to escalate dispute');
                },
              })
            )
          )
        )
      ),

      setPage(page: number): void {
        patchState(store, { page });
      },

      clearSelectedDispute(): void {
        patchState(store, { selectedDispute: null });
      },
    })
  )
);
