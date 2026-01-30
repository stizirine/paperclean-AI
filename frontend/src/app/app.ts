import { Component, OnInit, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { AppStore } from './core/store/app.store';
import { SettingsFacadeService } from './features/account/services/settings.facade';
import { AuthStore } from './features/auth/store/auth.store';
import { HeaderComponent } from './shared/components/header/header.component';
import { SidebarComponent } from './shared/components/sidebar/sidebar.component';
import { SnackbarComponent } from './shared/components/snackbar/snackbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, SidebarComponent, SnackbarComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private transloco = inject(TranslocoService);
  private store = inject(AppStore);
  private authStore = inject(AuthStore);
  private settingsFacade = inject(SettingsFacadeService);

  private readonly languageEffect = effect(() => {
    const lang = this.store.language();
    if (lang) {
      this.transloco.setActiveLang(lang);
    }
  });

  ngOnInit() {
    // Load stored preferences (language/theme)
    this.settingsFacade.loadPreferences();

    // Set initial language from store
    const currentLang = this.store.language();
    if (currentLang) {
      this.transloco.setActiveLang(currentLang);
    }

    // Load user if token exists
    if (localStorage.getItem('access_token')) {
      this.authStore.loadUser();
    }
  }
}
