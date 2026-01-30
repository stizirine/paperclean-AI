import { TestBed } from '@angular/core/testing';
import { AppStore } from '@core/store/app.store';
import { AccountService } from '@features/account/services/account.service';
import { AccountStore } from './account.store';
import { of, throwError } from 'rxjs';

describe('AccountStore', () => {
  let store: InstanceType<typeof AccountStore>;
  let accountService: jest.Mocked<AccountService>;
  let appStore: jest.Mocked<AppStore>;

  beforeEach(() => {
    accountService = {
      getProfile: jest.fn(),
      updateProfile: jest.fn(),
      getSubscription: jest.fn(),
    } as unknown as jest.Mocked<AccountService>;

    appStore = {
      user: jest.fn(),
      setUser: jest.fn(),
      reset: jest.fn(),
    } as unknown as jest.Mocked<AppStore>;

    TestBed.configureTestingModule({
      providers: [
        AccountStore,
        { provide: AccountService, useValue: accountService },
        { provide: AppStore, useValue: appStore },
      ],
    });

    store = TestBed.inject(AccountStore) as InstanceType<typeof AccountStore>;
  });

  it('updates profile and syncs AppStore user', () => {
    jest.useFakeTimers();
    appStore.user.mockReturnValue({
      id: '1',
      email: 'test@example.com',
      name: 'Test',
      subscription: {
        planType: 'free',
        monthlyWordQuota: 10000,
        wordsUsedCurrentMonth: 0,
        currentPeriodEnd: null,
      },
    });
    accountService.updateProfile.mockReturnValue(
      of({ id: '1', email: 'test@example.com', name: 'Updated' })
    );

    store.updateProfile({ name: 'Updated' });

    expect(appStore.setUser).toHaveBeenCalledWith({
      id: '1',
      email: 'test@example.com',
      name: 'Updated',
      subscription: {
        planType: 'free',
        monthlyWordQuota: 10000,
        wordsUsedCurrentMonth: 0,
        currentPeriodEnd: null,
      },
    });
    expect(store.updateSuccess()).toBe(true);

    jest.advanceTimersByTime(3000);
    expect(store.updateSuccess()).toBe(false);
    jest.useRealTimers();
  });

  it('sets error when updateProfile fails', () => {
    accountService.updateProfile.mockReturnValue(throwError(() => ({ error: { detail: 'fail' } })));

    store.updateProfile({ name: 'bad' });

    expect(store.updateError()).toBe('fail');
    expect(store.updateLoading()).toBe(false);
  });

  it('clearStatus resets flags', () => {
    store.clearStatus();
    expect(store.updateError()).toBeNull();
    expect(store.updateSuccess()).toBe(false);
  });
});
