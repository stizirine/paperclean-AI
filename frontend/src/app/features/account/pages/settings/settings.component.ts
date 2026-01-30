import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Language, Theme } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import { SettingsFacadeService } from '@features/account/services/settings.facade';
import { SettingsService } from '@features/account/services/settings.service';
import { TranslocoModule } from '@jsverse/transloco';
import { CardComponent } from '@shared/components/card/card.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, TranslocoModule, CardComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  private store = inject(AppStore);
  private settingsService = inject(SettingsService);
  private settingsFacade = inject(SettingsFacadeService);

  language = this.store.language;
  theme = this.store.theme;

  languages = this.settingsService.getLanguages();
  themes = this.settingsService.getThemes();

  changeLanguage(language: Language) {
    this.settingsFacade.setLanguage(language);
  }

  changeTheme(theme: Theme) {
    this.settingsFacade.setTheme(theme);
  }
}
