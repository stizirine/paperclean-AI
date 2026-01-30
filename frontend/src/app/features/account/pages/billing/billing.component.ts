import { CommonModule } from '@angular/common';
import { Component, effect, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PlanType } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import { BillingStore } from '@features/account/store/billing.store';
import { TranslocoModule } from '@jsverse/transloco';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CardComponent } from '@shared/components/card/card.component';
import { NavigationService } from '@shared/services/navigation.service';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, TranslocoModule, CardComponent, ButtonComponent, AlertComponent],
  templateUrl: './billing.component.html',
  styleUrl: './billing.component.scss',
})
export class BillingComponent {
  private store = inject(AppStore);
  private billingStore = inject(BillingStore);
  private route = inject(ActivatedRoute);
  private navigation = inject(NavigationService);

  subscription = this.store.subscription;
  PlanType = PlanType;
  loadingPlan = this.billingStore.loadingPlan;
  error = this.billingStore.error;
  success = this.billingStore.success;

  plans = this.billingStore.plans;
  getPlanLabelKey = (planType: PlanType) => this.billingStore.getPlanLabelKey(planType);

  private readonly initEffect = effect(() => {
    const status = this.route.snapshot.queryParamMap.get('status');
    this.billingStore.applyReturnStatus(status);
  });

  private readonly redirectEffect = effect(() => {
    const url = this.billingStore.redirectUrl();
    if (url) {
      this.navigation.redirect(url);
      this.billingStore.clearRedirect();
    }
  });

  manageSubscription() {
    this.billingStore.openPortal();
  }

  updateSubscription(planType: PlanType) {
    this.billingStore.updateSubscription(planType);
  }
}
