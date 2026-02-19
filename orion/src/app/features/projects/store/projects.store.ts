import { inject, computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import {
  AdminApiService,
  AdminProject,
  ProjectFilters,
} from 'src/app/core/services/admin-api.service';
import { NotificationService } from 'src/app/core/services/notification.service';

interface ProjectsState {
  projects: AdminProject[];
  pendingProjects: AdminProject[];
  filters: ProjectFilters;
  total: number;
  page: number;
  limit: number;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: ProjectsState = {
  projects: [],
  pendingProjects: [],
  filters: {},
  total: 0,
  page: 1,
  limit: 20,
  loading: false,
  actionLoading: false,
  error: null,
};

export const ProjectsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    hasProjects: computed(() => store.projects().length > 0),
    pendingCount: computed(() => store.pendingProjects().length),
  })),
  withMethods(
    (
      store,
      adminApi = inject(AdminApiService),
      notificationService = inject(NotificationService)
    ) => ({
      loadProjects: rxMethod<ProjectFilters>(
        pipe(
          tap((filters) =>
            patchState(store, { loading: true, error: null, filters })
          ),
          switchMap((filters) =>
            adminApi.getProjects({ ...filters, page: store.page(), limit: store.limit() }).pipe(
              tapResponse({
                next: (response) => {
                  patchState(store, {
                    projects: response.items,
                    total: response.total,
                    loading: false,
                  });
                },
                error: (error: Error) => {
                  patchState(store, {
                    loading: false,
                    error: error.message || 'Failed to load projects',
                  });
                },
              })
            )
          )
        )
      ),

      loadPendingProjects: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true })),
          switchMap(() =>
            adminApi.getPendingProjects().pipe(
              tapResponse({
                next: (projects) => {
                  patchState(store, { pendingProjects: projects, loading: false });
                },
                error: (error: Error) => {
                  patchState(store, { loading: false, error: error.message });
                },
              })
            )
          )
        )
      ),

      approveProject: rxMethod<string>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap((projectId) =>
            adminApi.approveProject(projectId).pipe(
              tapResponse({
                next: () => {
                  patchState(store, {
                    actionLoading: false,
                    pendingProjects: store.pendingProjects().filter((p) => p.id !== projectId),
                  });
                  notificationService.success('Project approved');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to approve project');
                },
              })
            )
          )
        )
      ),

      rejectProject: rxMethod<{ projectId: string; reason: string }>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap(({ projectId, reason }) =>
            adminApi.rejectProject(projectId, reason).pipe(
              tapResponse({
                next: () => {
                  patchState(store, {
                    actionLoading: false,
                    pendingProjects: store.pendingProjects().filter((p) => p.id !== projectId),
                  });
                  notificationService.success('Project rejected');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to reject project');
                },
              })
            )
          )
        )
      ),

      suspendProject: rxMethod<{ projectId: string; reason: string }>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap(({ projectId, reason }) =>
            adminApi.suspendProject(projectId, reason).pipe(
              tapResponse({
                next: () => {
                  patchState(store, { actionLoading: false });
                  notificationService.success('Project suspended');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to suspend project');
                },
              })
            )
          )
        )
      ),

      forceCloseProject: rxMethod<{ projectId: string; reason: string }>(
        pipe(
          tap(() => patchState(store, { actionLoading: true })),
          switchMap(({ projectId, reason }) =>
            adminApi.forceCloseProject(projectId, reason).pipe(
              tapResponse({
                next: () => {
                  patchState(store, { actionLoading: false });
                  notificationService.success('Project force closed');
                },
                error: (error: Error) => {
                  patchState(store, { actionLoading: false });
                  notificationService.error(error.message || 'Failed to close project');
                },
              })
            )
          )
        )
      ),

      setPage(page: number): void {
        patchState(store, { page });
      },
    })
  )
);
