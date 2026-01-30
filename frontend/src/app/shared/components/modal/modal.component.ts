import { CommonModule } from '@angular/common';
import { Component, input, model, output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, TranslocoModule],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
})
export class ModalComponent {
  title = input('');
  open = model(false);
  close = output<void>();

  onClose() {
    this.open.set(false);
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.onClose();
    }
  }
}
