import { Injectable, inject } from '@angular/core';
import { ApiEndpoints } from '@shared/services/api-endpoints';
import { ApiService } from '@shared/services/api.service';
import { Observable } from 'rxjs';

export interface AccountProfile {
  id: string;
  email: string;
  name: string | null;
}

export interface SubscriptionResponse {
  plan_type: string;
  monthly_word_quota: number;
  words_used_current_month: number;
  current_period_end: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class AccountService {
  private api = inject(ApiService);

  getProfile(): Observable<AccountProfile> {
    return this.api.get<AccountProfile>(ApiEndpoints.account.profile);
  }

  updateProfile(payload: { name?: string | null }): Observable<AccountProfile> {
    return this.api.put<AccountProfile>(ApiEndpoints.account.profile, payload);
  }

  getSubscription(): Observable<SubscriptionResponse> {
    return this.api.get<SubscriptionResponse>(ApiEndpoints.account.subscription);
  }

  getDictionary(): Observable<DictionaryTermResponse[]> {
    return this.api.get<DictionaryTermResponse[]>(ApiEndpoints.account.dictionary);
  }

  addDictionaryTerm(payload: { term: string; replacement?: string; type: string }): Observable<DictionaryTermResponse> {
    return this.api.post<DictionaryTermResponse>(ApiEndpoints.account.dictionary, payload);
  }

  deleteDictionaryTerm(id: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(ApiEndpoints.account.dictionaryTerm(id));
  }
}

export interface DictionaryTermResponse {
  id: string;
  term: string;
  replacement: string | null;
  type: string;
  created_at: string;
}
