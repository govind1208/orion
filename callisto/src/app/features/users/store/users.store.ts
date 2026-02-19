import { inject, computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import {
  AdminApiService,
  AdminUserListItem,
  UserFilters,
} from 'src/app/core/services/admin-api.service';
import { NotificationService } from 'src/app/core/services/notification.service';
import { UserRole, UserStatus } from 'src/app/core/enums/user.enum';

interface UsersState {
  users: AdminUserListItem[];
  selectedUser: AdminUserListItem | null;
  filters: UserFilters;
  total: number;
  page: number;
  limit: number;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: UsersState = {
  users: [],
  selectedUser: null,
  filters: {},
  total: 0,
  page: 1,
  limit: 20,
  loading: false,
  actionLoading: false,
  error: null,
};

export const UsersStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    hasUsers: computed(() => store.users().length > 0),
    totalPages: computed(() => Math.ceil(store.total() / store.limit())),
    canGoNext: computed(() => store.page() * store.limit() < store.total()),
    canGoPrev: computed(() => store.page() > 1),
  })),
  withMethods(
    (
      store,
      adminApi = inject(AdminApiService),
      notificationService = inject(NotificationService)
    ) => ({
      loadUsers: rxMethod<UserFilters>(
        pipe(
          tap((filters) =>
            patchState(store, { loading: true, error: null, filters })
          ),
          switchMap((filters) =>
            adminApi.getUsers({ ...filters, page: store.page(), limit: store.limit() }).pipe(
              tapResponse({
                next: (response) => {
                  patchState(store, {
                    users: response.items,
                    total: response.total,
                    page: response.page,
                    loading: false,
                  });
                },
                error: (error: Error) => {
                  patchState(store, {
                    loading: false,
                    error: error.message || 'Failed to load users',
                  });
                },
              })
            )
          )
        )
      ),

      loadUserDetails: rxMethod<string>(
        pipe(
          tap(() => patchState(store, { loading: true })),
          switchMap((userId) =>
            adminApi.getUserDetails(userId).pipe(
              tapResponse({
                next: (user) => {
                  patchState(store, { selectedUser: user, loading: false });
                },
                error: (error: Error) => {
                  patchState(store, { loading: false, error: error.message });
                },
              })
            )
          )
        )
      ),

      suspendUser: rxMethod<{ userId: string; reason: string }>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap(({ userId, reason }) =>
            adminApi.suspendUser(userId, reason).pipe(
              tapResponse({
                next: () => {
                  patchState(store, {
                    actionLoading: false,
                    users: store.users().map((u) =>
                      u.id === userId ? { ...u, status: UserStatus.SUSPENDED } : u
                    ),
                  });
                  notificationService.success('User suspended');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to suspend user');
                },
              })
            )
          )
        )
      ),

      unsuspendUser: rxMethod<string>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap((userId) =>
            adminApi.unsuspendUser(userId).pipe(
              tapResponse({
                next: () => {
                  patchState(store, {
                    actionLoading: false,
                    users: store.users().map((u) =>
                      u.id === userId ? { ...u, status: UserStatus.ACTIVE } : u
                    ),
                  });
                  notificationService.success('User unsuspended');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to unsuspend user');
                },
              })
            )
          )
        )
      ),

      lockUser: rxMethod<{ userId: string; reason: string }>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap(({ userId, reason }) =>
            adminApi.lockUser(userId, reason).pipe(
              tapResponse({
                next: () => {
                  patchState(store, {
                    actionLoading: false,
                    users: store.users().map((u) =>
                      u.id === userId ? { ...u, status: UserStatus.LOCKED } : u
                    ),
                  });
                  notificationService.success('User account locked');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to lock user');
                },
              })
            )
          )
        )
      ),

      unlockUser: rxMethod<string>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap((userId) =>
            adminApi.unlockUser(userId).pipe(
              tapResponse({
                next: () => {
                  patchState(store, {
                    actionLoading: false,
                    users: store.users().map((u) =>
                      u.id === userId ? { ...u, status: UserStatus.ACTIVE } : u
                    ),
                  });
                  notificationService.success('User account unlocked');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to unlock user');
                },
              })
            )
          )
        )
      ),

      setPage(page: number): void {
        patchState(store, { page });
      },

      clearSelectedUser(): void {
        patchState(store, { selectedUser: null });
      },
    })
  )
);
