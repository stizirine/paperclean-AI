import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AppStore } from '@core/store/app.store';
import { TranslocoModule } from '@jsverse/transloco';
import { AuthStore } from '@features/auth/store/auth.store';
import { IconName } from '@core/models/enums';
import { IconComponent } from '@shared/components/icon/icon.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslocoModule, IconComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  store = inject(AppStore);
  authStore = inject(AuthStore);
  user = this.store.user;
  isAuthenticated = this.store.isAuthenticated;
  sidebarOpen = this.store.sidebarOpen;
  IconName = IconName;

  toggleSidebar() {
    this.store.toggleSidebar();
  }

  logout() {
    this.authStore.logout();
  }
}
