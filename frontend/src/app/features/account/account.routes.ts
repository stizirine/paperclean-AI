import { Routes } from '@angular/router';

export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'profile',
    pathMatch: 'full',
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./pages/settings/settings.component').then((m) => m.SettingsComponent),
  },
  {
    path: 'billing',
    loadComponent: () =>
      import('./pages/billing/billing.component').then((m) => m.BillingComponent),
  },
  {
    path: 'usage',
    loadComponent: () =>
      import('./pages/usage/usage.component').then((m) => m.UsageComponent),
  },
  {
    path: 'dictionary',
    loadComponent: () =>
      import('./pages/dictionary/dictionary.component').then((m) => m.DictionaryComponent),
  },
];
