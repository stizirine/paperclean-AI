import { Injectable } from '@angular/core';
import { Language, Theme } from '@core/models/enums';

export interface SettingOption<T> {
  value: T;
  labelKey: string;
}

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  getLanguages(): SettingOption<Language>[] {
    return [
      { value: Language.Fr, labelKey: 'account.settings.languages.fr' },
      { value: Language.En, labelKey: 'account.settings.languages.en' },
    ];
  }

  getThemes(): SettingOption<Theme>[] {
    return [
      { value: Theme.Light, labelKey: 'account.settings.themes.light' },
      { value: Theme.Dark, labelKey: 'account.settings.themes.dark' },
    ];
  }
}
