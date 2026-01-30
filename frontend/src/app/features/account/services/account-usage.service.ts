import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AnalyticsService, DashboardStats } from '@features/analytics/services/analytics.service';

@Injectable({
  providedIn: 'root',
})
export class AccountUsageService {
  private analyticsService = inject(AnalyticsService);

  getUsageStats(): Observable<DashboardStats> {
    return this.analyticsService.getDashboardStats();
  }
}
