import { TestBed } from '@angular/core/testing';
import { PlanType } from '@core/models/enums';
import { ApiEndpoints } from '@shared/services/api-endpoints';
import { ApiService } from '@shared/services/api.service';
import { BillingActionsService } from './billing-actions.service';
import { of } from 'rxjs';

describe('BillingActionsService', () => {
  let service: BillingActionsService;
  let api: jest.Mocked<ApiService>;

  beforeEach(() => {
    api = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
      postFormData: jest.fn(),
    } as unknown as jest.Mocked<ApiService>;

    TestBed.configureTestingModule({
      providers: [BillingActionsService, { provide: ApiService, useValue: api }],
    });

    service = TestBed.inject(BillingActionsService);
  });

  it('opens billing portal', () => {
    api.post.mockReturnValue(of({ url: 'https://portal' }));

    service.openPortal();

    expect(api.post).toHaveBeenCalledWith(ApiEndpoints.account.billingPortal, {});
  });

  it('updates subscription with plan type', () => {
    api.post.mockReturnValue(of({ status: 'ok' }));

    service.updateSubscription(PlanType.Pro);

    expect(api.post).toHaveBeenCalledWith(ApiEndpoints.account.billingSubscription, {
      plan_type: PlanType.Pro,
    });
  });
});
