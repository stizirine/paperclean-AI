import { Routes } from '@angular/router';

export const DOCUMENTS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'upload',
    pathMatch: 'full',
  },
  {
    path: 'upload',
    loadComponent: () =>
      import('./pages/upload/upload.component').then((m) => m.UploadComponent),
  },
  {
    path: ':id/analysis',
    loadComponent: () =>
      import('./pages/analysis/analysis.component').then((m) => m.AnalysisComponent),
  },
  {
    path: ':id/report',
    loadComponent: () =>
      import('./pages/report/report.component').then((m) => m.ReportComponent),
  },
  {
    path: ':id/compare',
    loadComponent: () =>
      import('./pages/compare/compare.component').then((m) => m.CompareComponent),
  },
];
