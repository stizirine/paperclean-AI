import { inject } from '@angular/core';
import { AppStore } from '@core/store/app.store';
import { AccountService } from '@features/account/services/account.service';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@shared/utils/rxjs';
import { pipe, switchMap, tap, timer } from 'rxjs';
import { AccountState, initialAccountState } from './account.state';

const getErrorMessage = (err: unknown): string =>
  (err as { error?: { detail?: string } })?.error?.detail ??
  'account.errors.profileUpdateFailed';

export const AccountStore = signalStore(
  { providedIn: 'root' },
  withState(initialAccountState),
  withMethods((store, accountService = inject(AccountService), appStore = inject(AppStore)) => ({
    clearStatus() {
      patchState(store, { updateError: null, updateSuccess: false });
    },
    updateProfile: rxMethod<{ name?: string | null }>(
      pipe(
        tap(() =>
          patchState(store, {
            updateLoading: true,
            updateError: null,
            updateSuccess: false,
          })
        ),
        switchMap((payload) =>
          accountService.updateProfile(payload).pipe(
            tapResponse({
              next: (user) => {
                const current = appStore.user();
                if (current) {
                  appStore.setUser({
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    subscription: current.subscription,
                  });
                }
                patchState(store, { updateSuccess: true });
                timer(3000).subscribe(() => patchState(store, { updateSuccess: false }));
              },
              error: (err) => {
                patchState(store, { updateError: getErrorMessage(err) });
              },
              finalize: () => {
                patchState(store, { updateLoading: false });
              },
            })
          )
        )
      )
    ),
  }))
);
