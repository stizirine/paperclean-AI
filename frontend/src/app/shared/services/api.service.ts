import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl ?? 'http://localhost:8000';
  private apiPrefix = '/api/v1';

  private buildUrl(endpoint: string): string {
    if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
      return endpoint;
    }
    if (!endpoint.startsWith('/')) {
      endpoint = `/${endpoint}`;
    }
    if (endpoint.startsWith(this.apiPrefix)) {
      return `${this.baseUrl}${endpoint}`;
    }
    return `${this.baseUrl}${this.apiPrefix}${endpoint}`;
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    });
  }

  private getApiKeyHeaders(): HttpHeaders {
    const apiKey = localStorage.getItem('api_key');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(apiKey && { 'X-API-Key': apiKey }),
    });
  }

  get<T>(endpoint: string, useApiKey = false): Observable<T> {
    const headers = useApiKey ? this.getApiKeyHeaders() : this.getHeaders();
    return this.http.get<T>(this.buildUrl(endpoint), { headers });
  }

  post<T>(endpoint: string, body: any, useApiKey = false): Observable<T> {
    const headers = useApiKey ? this.getApiKeyHeaders() : this.getHeaders();
    return this.http.post<T>(this.buildUrl(endpoint), body, { headers });
  }

  put<T>(endpoint: string, body: any): Observable<T> {
    return this.http.put<T>(this.buildUrl(endpoint), body, {
      headers: this.getHeaders(),
    });
  }

  delete<T>(endpoint: string): Observable<T> {
    return this.http.delete<T>(this.buildUrl(endpoint), {
      headers: this.getHeaders(),
    });
  }

  postFormData<T>(endpoint: string, formData: FormData): Observable<T> {
    const token = localStorage.getItem('access_token');
    const headers = new HttpHeaders({
      ...(token && { Authorization: `Bearer ${token}` }),
    });
    return this.http.post<T>(this.buildUrl(endpoint), formData, { headers });
  }
}
