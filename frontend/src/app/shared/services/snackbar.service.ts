import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class SnackbarService {
  readonly message = signal<string | null>(null);
  readonly visible = signal(false);

  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  show(msg: string, durationMs = 3000): void {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    this.message.set(msg);
    this.visible.set(true);
    this.hideTimer = setTimeout(() => {
      this.hide();
      this.hideTimer = null;
    }, durationMs);
  }

  hide(): void {
    this.visible.set(false);
    this.message.set(null);
  }
}
