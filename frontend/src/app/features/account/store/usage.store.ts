import { inject } from '@angular/core';
import { AccountUsageService } from '@features/account/services/account-usage.service';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@shared/utils/rxjs';
import { pipe, switchMap, tap } from 'rxjs';
import { UsageState, initialUsageState } from './usage.state';

const getErrorMessage = (err: unknown): string | null =>
  (err as { error?: { detail?: string }; message?: string })?.error?.detail ??
  (err as { message?: string })?.message ??
  null;

export const UsageStore = signalStore(
  { providedIn: 'root' },
  withState(initialUsageState),
  withMethods((store, usageService = inject(AccountUsageService)) => ({
    loadStats: rxMethod<void>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(() =>
          usageService.getUsageStats().pipe(
            tapResponse({
              next: (stats) => {
                patchState(store, { stats, loading: false });
              },
              error: (err) => {
                patchState(store, { error: getErrorMessage(err), loading: false });
              },
            })
          )
        )
      )
    ),
  }))
);
