import { computed, inject } from '@angular/core';
import { PlanType } from '@core/models/enums';
import { BillingActionsService } from '@features/account/services/billing-actions.service';
import { BillingService } from '@features/account/services/billing.service';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@shared/utils/rxjs';
import { pipe, switchMap, tap } from 'rxjs';
import { BillingState, initialBillingState } from './billing.state';

const getErrorMessage = (err: unknown, fallbackKey: string): string =>
  (err as { error?: { detail?: string } })?.error?.detail ?? fallbackKey;

export const BillingStore = signalStore(
  { providedIn: 'root' },
  withState(initialBillingState),
  withComputed((store, billingService = inject(BillingService)) => ({
    plans: computed(() => billingService.getPlans()),
  })),
  withMethods((store, billingActions = inject(BillingActionsService)) => ({
    clearMessages() {
      patchState(store, { error: null, success: null });
    },
    clearRedirect() {
      patchState(store, { redirectUrl: null });
    },
    applyReturnStatus(status: string | null) {
      if (status === 'success') {
        patchState(store, { success: 'account.billing.messages.portalSuccess', error: null });
      } else if (status === 'cancel') {
        patchState(store, { error: 'account.billing.errors.portalCancelled', success: null });
      }
    },
    getPlanLabelKey(planType: PlanType): string {
      switch (planType) {
        case PlanType.Free:
          return 'account.billing.plans.free.name';
        case PlanType.Pro:
          return 'account.billing.plans.pro.name';
        case PlanType.Premium:
          return 'account.billing.plans.premium.name';
        default:
          return 'account.billing.plans.free.name';
      }
    },
    openPortal: rxMethod<void>(
      pipe(
        tap(() => patchState(store, { error: null, success: null })),
        switchMap(() =>
          billingActions.openPortal().pipe(
            tapResponse({
              next: (response) => {
                if (response?.url) {
                  patchState(store, { redirectUrl: response.url });
                }
              },
              error: (err) => {
                patchState(store, {
                  error: getErrorMessage(err, 'account.billing.errors.portalFailed'),
                });
              },
            })
          )
        )
      )
    ),
    updateSubscription: rxMethod<PlanType>(
      pipe(
        tap((planType) =>
          patchState(store, {
            loadingPlan: planType,
            error: null,
            success: null,
          })
        ),
        switchMap((planType) =>
          billingActions.updateSubscription(planType).pipe(
            tapResponse({
              next: (response) => {
                if (response?.url) {
                  patchState(store, { redirectUrl: response.url });
                  return;
                }
                patchState(store, { success: 'account.billing.messages.subscriptionUpdated' });
              },
              error: (err) => {
                patchState(store, {
                  error: getErrorMessage(err, 'account.billing.errors.checkoutFailed'),
                });
              },
              finalize: () => {
                patchState(store, { loadingPlan: null });
              },
            })
          )
        )
      )
    ),
  }))
);
