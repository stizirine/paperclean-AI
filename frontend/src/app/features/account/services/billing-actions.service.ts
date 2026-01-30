import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PlanType } from '@core/models/enums';
import { ApiEndpoints } from '@shared/services/api-endpoints';
import { ApiService } from '@shared/services/api.service';

export interface CheckoutSessionResponse {
  url: string;
}

export interface BillingPortalResponse {
  url: string;
}

export interface BillingSubscriptionResponse {
  status: string;
  url?: string;
}

@Injectable({
  providedIn: 'root',
})
export class BillingActionsService {
  private api = inject(ApiService);

  openPortal(): Observable<BillingPortalResponse> {
    return this.api.post<BillingPortalResponse>(ApiEndpoints.account.billingPortal, {});
  }

  updateSubscription(planType: PlanType): Observable<BillingSubscriptionResponse> {
    return this.api.post<BillingSubscriptionResponse>(ApiEndpoints.account.billingSubscription, {
      plan_type: planType,
    });
  }
}
