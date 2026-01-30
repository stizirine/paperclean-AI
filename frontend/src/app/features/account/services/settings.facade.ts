import { Injectable, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { Language, Theme } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';

const STORAGE_LANGUAGE_KEY = 'app_language';
const STORAGE_THEME_KEY = 'app_theme';

@Injectable({
  providedIn: 'root',
})
export class SettingsFacadeService {
  private store = inject(AppStore);
  private transloco = inject(TranslocoService);

  loadPreferences() {
    const storedLanguage = localStorage.getItem(STORAGE_LANGUAGE_KEY) as Language | null;
    const storedTheme = localStorage.getItem(STORAGE_THEME_KEY) as Theme | null;

    if (storedLanguage && Object.values(Language).includes(storedLanguage)) {
      this.setLanguage(storedLanguage);
    }
    if (storedTheme && Object.values(Theme).includes(storedTheme)) {
      this.setTheme(storedTheme);
    }
  }

  setLanguage(language: Language) {
    this.store.setLanguage(language);
    this.transloco.setActiveLang(language);
    localStorage.setItem(STORAGE_LANGUAGE_KEY, language);
  }

  setTheme(theme: Theme) {
    this.store.setTheme(theme);
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }
}
