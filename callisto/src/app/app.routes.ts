import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';

export const appRoutes: Routes = [
  {
    path: 'login',
    loadChildren: () =>
      import('./features/auth/auth.routes').then((m) => m.authRoutes),
  },
  {
    path: '',
    loadComponent: () =>
      import('./core/layout/admin-shell/admin-shell.component').then(
        (m) => m.AdminShellComponent
      ),
    canActivate: [adminGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./features/dashboard/dashboard.routes').then(
            (m) => m.dashboardRoutes
          ),
      },
      {
        path: 'users',
        loadChildren: () =>
          import('./features/users/users.routes').then((m) => m.usersRoutes),
      },
      {
        path: 'projects',
        loadChildren: () =>
          import('./features/projects/projects.routes').then(
            (m) => m.projectsRoutes
          ),
      },
      {
        path: 'disputes',
        loadChildren: () =>
          import('./features/disputes/disputes.routes').then(
            (m) => m.disputesRoutes
          ),
      },
      {
        path: 'audit-logs',
        loadChildren: () =>
          import('./features/audit-logs/audit-logs.routes').then(
            (m) => m.auditLogsRoutes
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
