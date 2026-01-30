import { Injectable, inject } from '@angular/core';
import { HumanizationsStore } from '@features/humanizations/store/humanizations.store';

type QueryParams = Record<string, string | number | boolean | undefined | null>;

@Injectable({
  providedIn: 'root',
})
export class HumanizationsFacadeService {
  private store = inject(HumanizationsStore);

  loadHumanizations(params?: QueryParams): void {
    this.store.loadHumanizations({ params });
  }
}
