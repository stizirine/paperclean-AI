import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconName } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import { TranslocoModule } from '@jsverse/transloco';
import { IconComponent } from '@shared/components/icon/icon.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslocoModule, IconComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  private store = inject(AppStore);
  sidebarOpen = this.store.sidebarOpen;
  isAuthenticated = this.store.isAuthenticated;
  IconName = IconName;
  private featureFlags = new Set<string>(['documents', 'billing', 'usage']);

  navSections: Array<{
    titleKey: string | null;
    items: Array<{
      labelKey: string;
      icon: IconName;
      route: string;
      requiresAuth?: boolean;
      featureKey?: string;
      badgeKey?: string;
    }>;
  }> = [
    {
      titleKey: null,
      items: [
        {
          labelKey: 'dashboard.title',
          icon: IconName.Dashboard,
          route: '/dashboard',
          requiresAuth: true,
        },
        {
          labelKey: 'documents.upload.title',
          icon: IconName.Document,
          route: '/documents',
          requiresAuth: true,
          featureKey: 'documents',
          badgeKey: 'common.badges.new',
        },
        {
          labelKey: 'humanize.rewrite.title',
          icon: IconName.Sparkles,
          route: '/rewrite',
          requiresAuth: true,
        },
      ],
    },
    {
      titleKey: 'account.profile.title',
      items: [
        {
          labelKey: 'account.profile.title',
          icon: IconName.User,
          route: '/account/profile',
          requiresAuth: true,
        },
        {
          labelKey: 'account.settings.title',
          icon: IconName.Settings,
          route: '/account/settings',
          requiresAuth: true,
        },
        {
          labelKey: 'account.billing.title',
          icon: IconName.Billing,
          route: '/account/billing',
          requiresAuth: true,
          featureKey: 'billing',
        },
        {
          labelKey: 'account.usage.title',
          icon: IconName.Usage,
          route: '/account/usage',
          requiresAuth: true,
          featureKey: 'usage',
        },
        {
          labelKey: 'account.dictionary.title',
          icon: IconName.Text,
          route: '/account/dictionary',
          requiresAuth: true,
        },
      ],
    },
  ];

  isItemVisible(item: { requiresAuth?: boolean; featureKey?: string }): boolean {
    if (item.requiresAuth && !this.isAuthenticated()) {
      return false;
    }
    if (item.featureKey && !this.featureFlags.has(item.featureKey)) {
      return false;
    }
    return true;
  }

  toggle() {
    this.store.toggleSidebar();
  }
}
