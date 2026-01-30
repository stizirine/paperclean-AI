import { signal } from '@angular/core';
import { Language, PlanType, Theme } from '@core/models/enums';

/**
 * Application State using Signals
 */
export interface AppState {
  user: UserState | null;
  ui: UIState;
}

export interface UserState {
  id: string;
  email: string;
  name: string | null;
  subscription: SubscriptionState;
}

export interface SubscriptionState {
  planType: PlanType;
  monthlyWordQuota: number;
  wordsUsedCurrentMonth: number;
  currentPeriodEnd: string | null;
}

export interface UIState {
  language: Language;
  theme: Theme;
  sidebarOpen: boolean;
}

/**
 * Initial State
 */
export const initialState: AppState = {
  user: null,
  ui: {
    language: Language.Fr,
    theme: Theme.Light,
    sidebarOpen: false,
  },
};

/**
 * Global App State Signal
 */
export const appState = signal<AppState>(initialState);
