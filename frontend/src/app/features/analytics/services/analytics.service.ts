import { Injectable, inject } from '@angular/core';
import { ApiEndpoints } from '@shared/services/api-endpoints';
import { ApiService } from '@shared/services/api.service';
import { Observable } from 'rxjs';

export interface ChartDataPoint {
  date: string;
  words: number;
}

export interface DashboardStats {
  total_words: number;
  total_conversions: number;
  this_month_words: number;
  chart_data: ChartDataPoint[];
  /** Optional; backend may not provide it yet */
  average_processing_time_ms?: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private api = inject(ApiService);

  getDashboardStats(): Observable<DashboardStats> {
    return this.api.get<DashboardStats>(ApiEndpoints.analytics.dashboard);
  }
}
