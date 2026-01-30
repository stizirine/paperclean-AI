import { Injectable, inject } from '@angular/core';
import { AnalyticsService, DashboardStats } from '@features/analytics/services/analytics.service';
import { DocumentsFacadeService } from '@features/documents/services/documents.facade';
import { HumanizationsFacadeService } from '@features/humanizations/services/humanizations.facade';
import { Observable } from 'rxjs';

type QueryParams = Record<string, string | number | boolean | undefined | null>;

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private analyticsService = inject(AnalyticsService);
  private documentsFacade = inject(DocumentsFacadeService);
  private humanizationsFacade = inject(HumanizationsFacadeService);

  getStats(): Observable<DashboardStats> {
    return this.analyticsService.getDashboardStats();
  }

  getRecentHumanizations(params?: QueryParams): void {
    this.humanizationsFacade.loadHumanizations(params);
  }

  getRecentDocuments(params?: QueryParams): void {
    this.documentsFacade.loadDocuments(params);
  }
}
