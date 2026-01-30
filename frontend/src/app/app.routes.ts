import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { AppStore } from './core/store/app.store';

// Guards
const authGuard = () => {
  const store = inject(AppStore);
  const router = inject(Router);
  if (!store.isAuthenticated()) {
    router.navigate(['/auth/login']);
    return false;
  }
  return true;
};

const guestGuard = () => {
  const store = inject(AppStore);
  const router = inject(Router);
  if (store.isAuthenticated()) {
    router.navigate(['/dashboard']);
    return false;
  }
  return true;
};

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
    canActivate: [guestGuard],
  },
  {
    path: 'onboarding',
    loadComponent: () =>
      import('./features/onboarding/onboarding.component').then((m) => m.OnboardingComponent),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    canActivate: [authGuard],
  },
  {
    path: 'documents',
    loadChildren: () =>
      import('./features/documents/documents.routes').then((m) => m.DOCUMENTS_ROUTES),
    canActivate: [authGuard],
  },
  {
    path: 'account',
    loadChildren: () =>
      import('./features/account/account.routes').then((m) => m.ACCOUNT_ROUTES),
    canActivate: [authGuard],
  },
  {
    path: 'rewrite',
    loadComponent: () =>
      import('./features/humanizations/pages/rewrite/rewrite.component').then((m) => m.RewriteComponent),
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '/dashboard',
  },
];
