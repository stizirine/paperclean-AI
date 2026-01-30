import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';

@Injectable({ providedIn: 'root' })
export class CustomTranslocoLoader implements TranslocoLoader {
  private http = inject(HttpClient);

  getTranslation(lang: string) {
    // Angular v19+ utilise le dossier 'public' par défaut
    return this.http.get<Translation>(`/i18n/${lang}.json`);
  }
}
