import { signal } from '@angular/core';
import { DashboardStats } from '@features/analytics/services/analytics.service';

export interface UsageState {
  loading: boolean;
  stats: DashboardStats | null;
  error: string | null;
}

export const initialUsageState: UsageState = {
  loading: false,
  stats: null,
  error: null,
};

export const usageState = signal<UsageState>(initialUsageState);
