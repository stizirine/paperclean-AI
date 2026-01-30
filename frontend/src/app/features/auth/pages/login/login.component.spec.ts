import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { AuthStore } from '@features/auth/store/auth.store';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let authStore: {
    loginLoading: ReturnType<typeof signal<boolean>>;
    error: ReturnType<typeof signal<string | null>>;
    loginSuccess: ReturnType<typeof signal<boolean>>;
    login: jest.Mock;
    clearStatus: jest.Mock;
  };

  beforeEach(async () => {
    authStore = {
      loginLoading: signal(false),
      error: signal<string | null>(null),
      loginSuccess: signal(false),
      login: jest.fn(),
      clearStatus: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [
        LoginComponent,
        RouterTestingModule,
        TranslocoTestingModule.forRoot({ langs: { en: {} }, translocoConfig: { defaultLang: 'en' } }),
      ],
      providers: [{ provide: AuthStore, useValue: authStore }],
    }).compileComponents();
  });

  it('submits login when form is valid', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;

    component.loginForm.setValue({ email: 'test@example.com', password: 'password123' });
    component.onSubmit();

    expect(authStore.login).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password123',
    });
  });

  it('navigates on login success', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const router = TestBed.inject(Router);
    const navigateSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);

    authStore.loginSuccess.set(true);
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
    expect(authStore.clearStatus).toHaveBeenCalled();
  });
});
