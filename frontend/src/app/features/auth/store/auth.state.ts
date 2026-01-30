import { signal } from '@angular/core';

export interface AuthState {
  loginLoading: boolean;
  registerLoading: boolean;
  forgotLoading: boolean;
  error: string | null;
  forgotSuccess: boolean;
  loginSuccess: boolean;
  registerSuccess: boolean;
}

export const initialAuthState: AuthState = {
  loginLoading: false,
  registerLoading: false,
  forgotLoading: false,
  error: null,
  forgotSuccess: false,
  loginSuccess: false,
  registerSuccess: false,
};

export const authState = signal<AuthState>(initialAuthState);
