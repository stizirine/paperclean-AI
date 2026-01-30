import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { HumanizationsService, type RewriteResponse } from '@features/humanizations/services/humanizations.service';
import { TranslocoModule } from '@jsverse/transloco';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CardComponent } from '@shared/components/card/card.component';

@Component({
  selector: 'app-rewrite',
  standalone: true,
  imports: [CommonModule, TranslocoModule, CardComponent, ButtonComponent],
  templateUrl: './rewrite.component.html',
  styleUrl: './rewrite.component.scss',
})
export class RewriteComponent {
  private humanizationsService = inject(HumanizationsService);

  text = signal('');
  model = signal('auto');
  level = signal('style');
  loading = signal(false);
  error = signal<string | null>(null);
  result = signal<RewriteResponse | null>(null);
  copied = signal(false);

  async copyResult() {
    const res = this.result();
    if (!res?.rewritten_text) return;
    try {
      await navigator.clipboard.writeText(res.rewritten_text);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.error.set('humanize.rewrite.copyFailed');
    }
  }

  rewrite() {
    const t = this.text().trim();
    if (!t) return;
    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);
    this.humanizationsService
      .rewrite({ text: t, model: this.model(), level: this.level() })
      .subscribe({
        next: (res) => {
          this.result.set(res);
          this.loading.set(false);
        },
        error: (err) => {
          const status = (err as { status?: number })?.status;
          const detail = (err as { error?: { detail?: string } })?.error?.detail;
          this.error.set(
            status === 503 ? 'humanize.rewrite.errorUnavailable' : (detail ?? 'common.error')
          );
          this.loading.set(false);
        },
      });
  }
}
