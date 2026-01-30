import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { PlanType } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import { BillingStore } from '@features/account/store/billing.store';
import { NavigationService } from '@shared/services/navigation.service';
import { BillingComponent } from './billing.component';

describe('BillingComponent', () => {
  let appStore: {
    subscription: ReturnType<typeof signal<{ planType: PlanType } | null>>;
  };
  let billingStore: {
    loadingPlan: ReturnType<typeof signal<PlanType | null>>;
    error: ReturnType<typeof signal<string | null>>;
    success: ReturnType<typeof signal<string | null>>;
    plans: ReturnType<typeof signal<any[]>>;
    redirectUrl: ReturnType<typeof signal<string | null>>;
    applyReturnStatus: jest.Mock;
    clearRedirect: jest.Mock;
    openPortal: jest.Mock;
    updateSubscription: jest.Mock;
    getPlanLabelKey: jest.Mock;
  };
  let navigation: { redirect: jest.Mock };

  beforeEach(async () => {
    appStore = {
      subscription: signal({ planType: PlanType.Free }),
    };

    billingStore = {
      loadingPlan: signal<PlanType | null>(null),
      error: signal<string | null>(null),
      success: signal<string | null>(null),
      plans: signal([]),
      redirectUrl: signal<string | null>(null),
      applyReturnStatus: jest.fn(),
      clearRedirect: jest.fn(),
      openPortal: jest.fn(),
      updateSubscription: jest.fn(),
      getPlanLabelKey: jest.fn(),
    };


    navigation = {
      redirect: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [
        BillingComponent,
        TranslocoTestingModule.forRoot({ langs: { en: {} }, translocoConfig: { defaultLang: 'en' } }),
      ],
      providers: [
        { provide: AppStore, useValue: appStore },
        { provide: BillingStore, useValue: billingStore },
        { provide: NavigationService, useValue: navigation },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => 'success' } } },
        },
      ],
    }).compileComponents();
  });

  it('applies return status from route', () => {
    const fixture = TestBed.createComponent(BillingComponent);
    fixture.detectChanges();
    expect(billingStore.applyReturnStatus).toHaveBeenCalledWith('success');
  });

  it('redirects when redirectUrl is set', () => {
    const fixture = TestBed.createComponent(BillingComponent);
    fixture.detectChanges();

    billingStore.redirectUrl.set('https://checkout');
    fixture.detectChanges();

    expect(navigation.redirect).toHaveBeenCalledWith('https://checkout');
    expect(billingStore.clearRedirect).toHaveBeenCalled();
  });

  it('calls BillingStore actions', () => {
    const fixture = TestBed.createComponent(BillingComponent);
    const component = fixture.componentInstance;

    component.manageSubscription();
    component.updateSubscription(PlanType.Pro);

    expect(billingStore.openPortal).toHaveBeenCalled();
    expect(billingStore.updateSubscription).toHaveBeenCalledWith(PlanType.Pro);
  });
});
