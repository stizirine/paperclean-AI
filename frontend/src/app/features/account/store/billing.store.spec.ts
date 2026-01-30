import { TestBed } from '@angular/core/testing';
import { PlanType } from '@core/models/enums';
import { BillingActionsService } from '@features/account/services/billing-actions.service';
import { BillingService } from '@features/account/services/billing.service';
import { BillingStore } from './billing.store';
import { of, throwError } from 'rxjs';

describe('BillingStore', () => {
  let store: InstanceType<typeof BillingStore>;
  let billingActions: jest.Mocked<BillingActionsService>;
  let billingService: jest.Mocked<BillingService>;

  beforeEach(() => {
    billingActions = {
      openPortal: jest.fn(),
      updateSubscription: jest.fn(),
    } as unknown as jest.Mocked<BillingActionsService>;

    billingService = {
      getPlans: jest.fn(),
    } as unknown as jest.Mocked<BillingService>;

    TestBed.configureTestingModule({
      providers: [
        BillingStore,
        { provide: BillingActionsService, useValue: billingActions },
        { provide: BillingService, useValue: billingService },
      ],
    });

    store = TestBed.inject(BillingStore) as InstanceType<typeof BillingStore>;
  });

  it('applies return status messages', () => {
    store.applyReturnStatus('success');
    expect(store.success()).toBe('account.billing.messages.portalSuccess');
    expect(store.error()).toBeNull();

    store.applyReturnStatus('cancel');
    expect(store.error()).toBe('account.billing.errors.portalCancelled');
    expect(store.success()).toBeNull();
  });

  it('returns plan label keys', () => {
    expect(store.getPlanLabelKey(PlanType.Free)).toBe('account.billing.plans.free.name');
    expect(store.getPlanLabelKey(PlanType.Pro)).toBe('account.billing.plans.pro.name');
    expect(store.getPlanLabelKey(PlanType.Premium)).toBe('account.billing.plans.premium.name');
  });

  it('openPortal sets redirectUrl on success', () => {
    billingActions.openPortal.mockReturnValue(of({ url: 'https://portal' }));

    store.openPortal();

    expect(store.redirectUrl()).toBe('https://portal');
    expect(store.error()).toBeNull();
  });

  it('openPortal sets error on failure', () => {
    billingActions.openPortal.mockReturnValue(throwError(() => ({ error: { detail: 'fail' } })));

    store.openPortal();

    expect(store.error()).toBe('fail');
  });

  it('updateSubscription sets success when no redirect', () => {
    billingActions.updateSubscription.mockReturnValue(of({ status: 'ok' }));

    store.updateSubscription(PlanType.Pro);

    expect(store.success()).toBe('account.billing.messages.subscriptionUpdated');
    expect(store.loadingPlan()).toBeNull();
  });

  it('updateSubscription sets redirectUrl when provided', () => {
    billingActions.updateSubscription.mockReturnValue(of({ status: 'ok', url: 'https://checkout' }));

    store.updateSubscription(PlanType.Premium);

    expect(store.redirectUrl()).toBe('https://checkout');
    expect(store.loadingPlan()).toBeNull();
  });

  it('updateSubscription sets error on failure', () => {
    billingActions.updateSubscription.mockReturnValue(throwError(() => ({ error: { detail: 'bad' } })));

    store.updateSubscription(PlanType.Pro);

    expect(store.error()).toBe('bad');
    expect(store.loadingPlan()).toBeNull();
  });

  it('exposes plans from BillingService', () => {
    billingService.getPlans.mockReturnValue([{ type: PlanType.Free } as any]);

    expect(store.plans()).toEqual([{ type: PlanType.Free }]);
  });
});
