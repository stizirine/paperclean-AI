import { signal } from '@angular/core';
import { PlanType } from '@core/models/enums';

export interface BillingState {
  loadingPlan: PlanType | null;
  error: string | null;
  success: string | null;
  redirectUrl: string | null;
}

export const initialBillingState: BillingState = {
  loadingPlan: null,
  error: null,
  success: null,
  redirectUrl: null,
};

export const billingState = signal<BillingState>(initialBillingState);
