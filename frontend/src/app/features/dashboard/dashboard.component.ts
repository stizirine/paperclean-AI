import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconName } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import { DashboardStats } from '@features/analytics/services/analytics.service';
import { DashboardService } from '@features/dashboard/services/dashboard.service';
import { DocumentsStore } from '@features/documents/store/documents.store';
import { HumanizationsStore } from '@features/humanizations/store/humanizations.store';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CardComponent } from '@shared/components/card/card.component';
import { IconComponent } from '@shared/components/icon/icon.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslocoModule, CardComponent, ButtonComponent, IconComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private store = inject(AppStore);
  private dashboardService = inject(DashboardService);
  private documentsStore = inject(DocumentsStore);
  private humanizationsStore = inject(HumanizationsStore);
  private transloco = inject(TranslocoService);

  loading = signal(true);
  stats = signal<DashboardStats | null>(null);
  error = signal<string | null>(null);

  // Store selectors
  user = this.store.user;
  subscription = this.store.subscription;
  usagePercentage = this.store.usagePercentage;
  humanizationsList = this.humanizationsStore.humanizationsList;
  documentsList = this.documentsStore.documentsList;
  IconName = IconName;

  ngOnInit() {
    this.loadDashboardStats();
    this.loadRecentHumanizations();
  }

  loadDashboardStats() {
    this.loading.set(true);
    this.dashboardService.getStats().subscribe({
      next: (data: DashboardStats) => {
        this.stats.set(data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(
          (err as { error?: { detail?: string } })?.error?.detail ||
            this.transloco.translate('dashboard.errors.statsLoadFailed')
        );
        this.loading.set(false);
      },
    });
  }

  loadRecentHumanizations() {
    this.dashboardService.getRecentHumanizations({ skip: 0, limit: 5 });

    // Also load recent documents
    this.dashboardService.getRecentDocuments({ skip: 0, limit: 5 });
  }

  formatAverageTime(ms?: number | null): string {
    if (ms === null || ms === undefined || !Number.isFinite(ms)) {
      return '0.0s';
    }
    return `${(ms / 1000).toFixed(1)}s`;
  }

  /** Height % for chart bar (0–100) relative to max in chart_data */
  getChartBarHeight(words: number): number {
    const data = this.stats()?.chart_data ?? [];
    const max = data.length ? Math.max(...data.map((p) => p.words), 1) : 1;
    return max > 0 ? Math.min(100, (words / max) * 100) : 0;
  }
}
