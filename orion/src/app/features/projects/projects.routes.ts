import { Routes } from '@angular/router';

export const projectsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/projects-list-page/projects-list-page.component').then(
        (m) => m.ProjectsListPageComponent
      ),
    title: 'Projects - Admin',
  },
];
