import { signal } from '@angular/core';

export interface AccountState {
  updateLoading: boolean;
  updateSuccess: boolean;
  updateError: string | null;
}

export const initialAccountState: AccountState = {
  updateLoading: false,
  updateSuccess: false,
  updateError: null,
};

export const accountState = signal<AccountState>(initialAccountState);
