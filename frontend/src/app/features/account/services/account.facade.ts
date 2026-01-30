import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AppStore } from '@core/store/app.store';
import { AccountProfile, AccountService } from '@features/account/services/account.service';

@Injectable({
  providedIn: 'root',
})
export class AccountFacadeService {
  private accountService = inject(AccountService);
  private store = inject(AppStore);

  updateProfile(payload: { name?: string | null }): Observable<AccountProfile> {
    return this.accountService.updateProfile(payload).pipe(
      tap((profile) => {
        const currentUser = this.store.user();
        if (!currentUser) return;
        this.store.setUser({
          ...currentUser,
          name: profile.name,
        });
      })
    );
  }
}
