import { inject } from '@angular/core';
import { PlanType, toPlanType } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import { AccountService } from '@features/account/services/account.service';
import { AuthService, LoginRequest, RegisterRequest, UserResponse } from '@features/auth/services/auth.service';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@shared/utils/rxjs';
import { EMPTY, catchError, pipe, switchMap, tap, throwError } from 'rxjs';
import { AuthState, initialAuthState } from './auth.state';

type SubscriptionResponse = {
  plan_type: string;
  monthly_word_quota: number;
  words_used_current_month: number;
  current_period_end: string | null;
};

const defaultSubscription = {
  planType: PlanType.Free,
  monthlyWordQuota: 10000,
  wordsUsedCurrentMonth: 0,
  currentPeriodEnd: null,
};

const getErrorMessage = (err: unknown): string | null =>
  (err as { error?: { detail?: string }; message?: string })?.error?.detail ??
  (err as { message?: string })?.message ??
  null;

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialAuthState),
  withMethods(
    (
      store,
      authService = inject(AuthService),
      accountService = inject(AccountService),
      appStore = inject(AppStore)
    ) => {
      const setTokens = (tokens: { access_token: string; refresh_token: string }) => {
        localStorage.setItem('access_token', tokens.access_token);
        localStorage.setItem('refresh_token', tokens.refresh_token);
      };

      const setUser = (user: UserResponse, subscription?: SubscriptionResponse) => {
        const sub = subscription
          ? {
              planType: toPlanType(subscription.plan_type),
              monthlyWordQuota: subscription.monthly_word_quota,
              wordsUsedCurrentMonth: subscription.words_used_current_month,
              currentPeriodEnd: subscription.current_period_end,
            }
          : defaultSubscription;

        appStore.setUser({
          id: user.id,
          email: user.email,
          name: user.name,
          subscription: sub,
        });
      };

      const loadUserProfile = () =>
        accountService.getProfile().pipe(
          switchMap((user) =>
            accountService.getSubscription().pipe(
              tap((subscription) => setUser(user, subscription)),
              catchError(() => {
                setUser(user);
                return EMPTY;
              })
            )
          ),
          catchError((err) => {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            appStore.reset();
            return throwError(() => err);
          })
        );

      return {
        clearStatus() {
          patchState(store, { error: null, loginSuccess: false, registerSuccess: false });
        },
        logout() {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          appStore.reset();
          patchState(store, initialAuthState);
        },
        login: rxMethod<LoginRequest>(
          pipe(
            tap(() =>
              patchState(store, { loginLoading: true, error: null, loginSuccess: false })
            ),
            switchMap((credentials) =>
              authService.login(credentials).pipe(
                tap((tokens) => setTokens(tokens)),
                switchMap(() => loadUserProfile()),
                tapResponse({
                  next: () => {
                    patchState(store, { loginSuccess: true });
                  },
                  error: (err) => {
                    patchState(store, { error: getErrorMessage(err) });
                  },
                  finalize: () => {
                    patchState(store, { loginLoading: false });
                  },
                })
              )
            )
          )
        ),
        register: rxMethod<RegisterRequest>(
          pipe(
            tap(() =>
              patchState(store, { registerLoading: true, error: null, registerSuccess: false })
            ),
            switchMap((payload) =>
              authService.register(payload).pipe(
                switchMap(() =>
                  authService.login({
                    email: payload.email,
                    password: payload.password,
                  })
                ),
                tap((tokens) => setTokens(tokens)),
                switchMap(() => loadUserProfile()),
                tapResponse({
                  next: () => {
                    patchState(store, { registerSuccess: true });
                  },
                  error: (err) => {
                    patchState(store, { error: getErrorMessage(err) });
                  },
                  finalize: () => {
                    patchState(store, { registerLoading: false });
                  },
                })
              )
            )
          )
        ),
        requestPasswordReset: rxMethod<string>(
          pipe(
            tap(() =>
              patchState(store, { forgotLoading: true, error: null, forgotSuccess: false })
            ),
            switchMap((email) =>
              authService.requestPasswordReset(email).pipe(
                tapResponse({
                  next: () => {
                    patchState(store, { forgotSuccess: true });
                  },
                  error: (err) => {
                    patchState(store, { error: getErrorMessage(err) });
                  },
                  finalize: () => {
                    patchState(store, { forgotLoading: false });
                  },
                })
              )
            )
          )
        ),
        loadUser: rxMethod<void>(
          pipe(
            switchMap(() =>
              loadUserProfile().pipe(
                tapResponse({
                  error: (err) => {
                    patchState(store, { error: getErrorMessage(err) });
                  },
                })
              )
            )
          )
        ),
      };
    }
  )
);
