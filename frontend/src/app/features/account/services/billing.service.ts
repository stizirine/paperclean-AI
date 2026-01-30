import { Injectable } from '@angular/core';
import { PlanType } from '@core/models/enums';

export interface BillingPlan {
  type: PlanType;
  labelKey: string;
  price: number;
  quota: number;
  featureKeys: string[];
}

@Injectable({
  providedIn: 'root',
})
export class BillingService {
  getPlans(): BillingPlan[] {
    return [
      {
        type: PlanType.Free,
        labelKey: 'account.billing.plans.free.name',
        price: 0,
        quota: 10000,
        featureKeys: [
          'account.billing.plans.free.features.words',
          'account.billing.plans.free.features.support',
        ],
      },
      {
        type: PlanType.Pro,
        labelKey: 'account.billing.plans.pro.name',
        price: 19,
        quota: 100000,
        featureKeys: [
          'account.billing.plans.pro.features.words',
          'account.billing.plans.pro.features.support',
          'account.billing.plans.pro.features.api',
        ],
      },
      {
        type: PlanType.Premium,
        labelKey: 'account.billing.plans.premium.name',
        price: 49,
        quota: 500000,
        featureKeys: [
          'account.billing.plans.premium.features.words',
          'account.billing.plans.premium.features.support',
          'account.billing.plans.premium.features.api',
          'account.billing.plans.premium.features.analytics',
        ],
      },
    ];
  }
}
