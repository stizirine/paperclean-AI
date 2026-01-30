import { TestBed } from '@angular/core/testing';
import { PlanType } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import { AccountService } from '@features/account/services/account.service';
import { AuthService, LoginRequest, RegisterRequest } from '@features/auth/services/auth.service';
import { AuthStore } from './auth.store';
import { of, throwError } from 'rxjs';

describe('AuthStore', () => {
  let store: typeof AuthStore;
  let authService: jest.Mocked<AuthService>;
  let accountService: jest.Mocked<AccountService>;
  let appStore: jest.Mocked<AppStore>;

  beforeEach(() => {
    authService = {
      login: jest.fn(),
      register: jest.fn(),
      refreshToken: jest.fn(),
      requestPasswordReset: jest.fn(),
    } as unknown as jest.Mocked<AuthService>;

    accountService = {
      getProfile: jest.fn(),
      getSubscription: jest.fn(),
      updateProfile: jest.fn(),
    } as unknown as jest.Mocked<AccountService>;

    appStore = {
      setUser: jest.fn(),
      reset: jest.fn(),
    } as unknown as jest.Mocked<AppStore>;

    TestBed.configureTestingModule({
      providers: [
        AuthStore,
        { provide: AuthService, useValue: authService },
        { provide: AccountService, useValue: accountService },
        { provide: AppStore, useValue: appStore },
      ],
    });

    store = TestBed.inject(AuthStore);
    localStorage.clear();
  });

  it('logs in and loads user with subscription', () => {
    const credentials: LoginRequest = { email: 'test@example.com', password: 'secret' };
    authService.login.mockReturnValue(
      of({ access_token: 'access', refresh_token: 'refresh', token_type: 'bearer' })
    );
    accountService.getProfile.mockReturnValue(of({ id: '1', email: 'test@example.com', name: 'T' }));
    accountService.getSubscription.mockReturnValue(
      of({
        plan_type: 'pro',
        monthly_word_quota: 5000,
        words_used_current_month: 100,
        current_period_end: null,
      })
    );

    store.login(credentials);

    expect(localStorage.getItem('access_token')).toBe('access');
    expect(localStorage.getItem('refresh_token')).toBe('refresh');
    expect(appStore.setUser).toHaveBeenCalledWith({
      id: '1',
      email: 'test@example.com',
      name: 'T',
      subscription: {
        planType: PlanType.Pro,
        monthlyWordQuota: 5000,
        wordsUsedCurrentMonth: 100,
        currentPeriodEnd: null,
      },
    });
    expect(store.loginSuccess()).toBe(true);
    expect(store.loginLoading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('falls back to default subscription when subscription fails', () => {
    authService.login.mockReturnValue(
      of({ access_token: 'access', refresh_token: 'refresh', token_type: 'bearer' })
    );
    accountService.getProfile.mockReturnValue(of({ id: '1', email: 'test@example.com', name: null }));
    accountService.getSubscription.mockReturnValue(throwError(() => new Error('fail')));

    store.login({ email: 'test@example.com', password: 'secret' });

    expect(appStore.setUser).toHaveBeenCalledWith({
      id: '1',
      email: 'test@example.com',
      name: null,
      subscription: {
        planType: PlanType.Free,
        monthlyWordQuota: 10000,
        wordsUsedCurrentMonth: 0,
        currentPeriodEnd: null,
      },
    });
  });

  it('sets error when login fails', () => {
    authService.login.mockReturnValue(throwError(() => ({ error: { detail: 'bad creds' } })));

    store.login({ email: 'bad@example.com', password: 'bad' });

    expect(store.error()).toBe('bad creds');
    expect(store.loginLoading()).toBe(false);
  });

  it('registers, logs in, and sets success', () => {
    const payload: RegisterRequest = { email: 'new@example.com', password: 'secret', name: 'New' };
    authService.register.mockReturnValue(of({ id: '2', email: payload.email, name: payload.name }));
    authService.login.mockReturnValue(
      of({ access_token: 'access', refresh_token: 'refresh', token_type: 'bearer' })
    );
    accountService.getProfile.mockReturnValue(of({ id: '2', email: payload.email, name: payload.name }));
    accountService.getSubscription.mockReturnValue(
      of({
        plan_type: 'free',
        monthly_word_quota: 10000,
        words_used_current_month: 0,
        current_period_end: null,
      })
    );

    store.register(payload);

    expect(store.registerSuccess()).toBe(true);
    expect(store.registerLoading()).toBe(false);
  });

  it('requests password reset and sets success', () => {
    authService.requestPasswordReset.mockReturnValue(of(void 0));

    store.requestPasswordReset('reset@example.com');

    expect(store.forgotSuccess()).toBe(true);
    expect(store.forgotLoading()).toBe(false);
  });

  it('loadUser sets error on failure', () => {
    accountService.getProfile.mockReturnValue(throwError(() => ({ message: 'failed' })));

    store.loadUser();

    expect(store.error()).toBe('failed');
  });

  it('logout clears storage and resets store', () => {
    localStorage.setItem('access_token', 'access');
    localStorage.setItem('refresh_token', 'refresh');

    store.logout();

    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
    expect(appStore.reset).toHaveBeenCalled();
  });

  it('clearStatus resets flags', () => {
    authService.login.mockReturnValue(throwError(() => ({ message: 'oops' })));
    store.login({ email: 't', password: 't' });

    store.clearStatus();

    expect(store.error()).toBeNull();
    expect(store.loginSuccess()).toBe(false);
    expect(store.registerSuccess()).toBe(false);
  });
});
