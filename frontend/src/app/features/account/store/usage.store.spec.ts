import { TestBed } from '@angular/core/testing';
import { AccountUsageService } from '@features/account/services/account-usage.service';
import { UsageStore } from './usage.store';
import { of, throwError } from 'rxjs';

describe('UsageStore', () => {
  let store: InstanceType<typeof UsageStore>;
  let usageService: jest.Mocked<AccountUsageService>;

  beforeEach(() => {
    usageService = {
      getUsageStats: jest.fn(),
    } as unknown as jest.Mocked<AccountUsageService>;

    TestBed.configureTestingModule({
      providers: [UsageStore, { provide: AccountUsageService, useValue: usageService }],
    });

    store = TestBed.inject(UsageStore) as InstanceType<typeof UsageStore>;
  });

  it('loads stats successfully', () => {
    usageService.getUsageStats.mockReturnValue(
      of({
        total_humanizations: 10,
        total_words_humanized: 2000,
        average_processing_time_ms: 500,
      })
    );

    store.loadStats();

    expect(store.loading()).toBe(false);
    expect(store.stats()).toEqual({
      total_humanizations: 10,
      total_words_humanized: 2000,
      average_processing_time_ms: 500,
    });
    expect(store.error()).toBeNull();
  });

  it('sets error when stats fail to load', () => {
    usageService.getUsageStats.mockReturnValue(throwError(() => ({ message: 'fail' })));

    store.loadStats();

    expect(store.loading()).toBe(false);
    expect(store.error()).toBe('fail');
  });
});
