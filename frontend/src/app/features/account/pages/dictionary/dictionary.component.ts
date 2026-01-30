import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
    AccountService,
    type DictionaryTermResponse,
} from '@features/account/services/account.service';
import { TranslocoModule } from '@jsverse/transloco';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CardComponent } from '@shared/components/card/card.component';

@Component({
  selector: 'app-dictionary',
  standalone: true,
  imports: [
    CommonModule,
    TranslocoModule,
    CardComponent,
    ButtonComponent,
  ],
  templateUrl: './dictionary.component.html',
  styleUrl: './dictionary.component.scss',
})
export class DictionaryComponent implements OnInit {
  private accountService = inject(AccountService);

  terms = signal<DictionaryTermResponse[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  newTerm = signal('');
  newReplacement = signal('');
  newType = signal<'ignore' | 'replace'>('ignore');
  submitting = signal(false);

  ngOnInit() {
    this.loadTerms();
  }

  onTypeChange(value: string) {
    this.newType.set(value === 'replace' ? 'replace' : 'ignore');
  }

  loadTerms() {
    this.loading.set(true);
    this.accountService.getDictionary().subscribe({
      next: (list) => {
        this.terms.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(
          (err as { error?: { detail?: string } })?.error?.detail ?? 'common.error'
        );
        this.loading.set(false);
      },
    });
  }

  addTerm() {
    const term = this.newTerm().trim();
    if (!term) return;
    const type = this.newType();
    const replacement = type === 'replace' ? this.newReplacement().trim() : undefined;
    if (type === 'replace' && !replacement) return;
    this.submitting.set(true);
    this.accountService.addDictionaryTerm({ term, replacement, type }).subscribe({
      next: () => {
        this.newTerm.set('');
        this.newReplacement.set('');
        this.loadTerms();
        this.submitting.set(false);
      },
      error: (err) => {
        this.error.set(
          (err as { error?: { detail?: string } })?.error?.detail ?? 'common.error'
        );
        this.submitting.set(false);
      },
    });
  }

  deleteTerm(id: string) {
    this.accountService.deleteDictionaryTerm(id).subscribe({
      next: () => this.loadTerms(),
      error: (err) =>
        this.error.set(
          (err as { error?: { detail?: string } })?.error?.detail ?? 'common.error'
        ),
    });
  }
}
