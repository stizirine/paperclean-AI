import { computed } from '@angular/core';
import { Language, Theme } from '@core/models/enums';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { AppState, initialState } from './app.state';

export const AppStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    user: computed(() => store.user()),
    isAuthenticated: computed(() => store.user() !== null),
    subscription: computed(() => store.user()?.subscription ?? null),
    usagePercentage: computed(() => {
      const sub = store.user()?.subscription;
      if (!sub || sub.monthlyWordQuota === 0) return 0;
      return Math.round((sub.wordsUsedCurrentMonth / sub.monthlyWordQuota) * 100);
    }),
    language: computed(() => store.ui().language),
    theme: computed(() => store.ui().theme),
    sidebarOpen: computed(() => store.ui().sidebarOpen),
  })),
  withMethods((store) => ({
    setUser(user: AppState['user']) {
      patchState(store, { user });
    },
    setLanguage(language: Language) {
      patchState(store, {
        ui: { ...store.ui(), language },
      });
    },
    setTheme(theme: Theme) {
      patchState(store, {
        ui: { ...store.ui(), theme },
      });
    },
    toggleSidebar() {
      const ui = store.ui();
      patchState(store, {
        ui: { ...ui, sidebarOpen: !ui.sidebarOpen },
      });
    },
    reset() {
      patchState(store, initialState);
    },
  }))
);
