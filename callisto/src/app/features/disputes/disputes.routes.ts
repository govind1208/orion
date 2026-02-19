import { Routes } from '@angular/router';

export const disputesRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/disputes-list-page/disputes-list-page.component').then(
        (m) => m.DisputesListPageComponent
      ),
    title: 'Disputes - Admin',
  },
];
