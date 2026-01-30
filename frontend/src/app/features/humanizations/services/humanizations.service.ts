import { Injectable, inject } from '@angular/core';
import { ApiEndpoints } from '@shared/services/api-endpoints';
import { ApiService } from '@shared/services/api.service';
import { Observable } from 'rxjs';

type QueryParams = Record<string, string | number | boolean | undefined | null>;

@Injectable({
  providedIn: 'root',
})
export class HumanizationsService {
  private api = inject(ApiService);

  list(params?: QueryParams): Observable<any[]> {
    return this.api.get<any[]>(ApiEndpoints.humanizations.list(params));
  }

  rewrite(payload: { text: string; model?: string; level?: string }): Observable<RewriteResponse> {
    return this.api.post<RewriteResponse>(ApiEndpoints.humanizations.rewrite, payload);
  }
}

export interface RewriteResponse {
  rewritten_text: string;
  model_used: string;
  processing_time_ms: number;
}
