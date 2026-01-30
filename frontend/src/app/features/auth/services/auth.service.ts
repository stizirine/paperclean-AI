import { Injectable, inject } from '@angular/core';
import { ApiEndpoints } from '@shared/services/api-endpoints';
import { ApiService } from '@shared/services/api.service';
import { Observable, tap } from 'rxjs';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserResponse {
  id: string;
  email: string;
  name: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private api = inject(ApiService);

  login(credentials: LoginRequest): Observable<TokenResponse> {
    return this.api.post<TokenResponse>(ApiEndpoints.auth.login, credentials);
  }

  register(data: RegisterRequest): Observable<UserResponse> {
    return this.api.post<UserResponse>(ApiEndpoints.auth.register, data);
  }

  refreshToken(): Observable<TokenResponse> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      throw new Error('No refresh token');
    }
    return this.api.post<TokenResponse>(ApiEndpoints.auth.refreshToken, {
      refresh_token: refreshToken,
    }).pipe(
      tap((response) => {
        localStorage.setItem('access_token', response.access_token);
        localStorage.setItem('refresh_token', response.refresh_token);
      })
    );
  }

  requestPasswordReset(email: string): Observable<void> {
    return this.api.post<void>(ApiEndpoints.auth.forgotPassword, { email });
  }
}
