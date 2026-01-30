import { Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslocoModule } from '@jsverse/transloco';
import { AppStore } from '@core/store/app.store';
import { UsageStore } from '@features/account/store/usage.store';
import { CardComponent } from '@shared/components/card/card.component';

@Component({
  selector: 'app-usage',
  standalone: true,
  imports: [CommonModule, TranslocoModule, CardComponent],
  templateUrl: './usage.component.html',
  styleUrl: './usage.component.scss',
})
export class UsageComponent {
  private usageStore = inject(UsageStore);
  private store = inject(AppStore);

  loading = this.usageStore.loading;
  stats = this.usageStore.stats;

  subscription = this.store.subscription;

  private readonly loadStatsEffect = effect(() => {
    this.usageStore.loadStats();
  });

  formatAverageTime(ms?: number | null): string {
    if (ms === null || ms === undefined || !Number.isFinite(ms)) {
      return '0.0s';
    }
    return `${(ms / 1000).toFixed(1)}s`;
  }
}
