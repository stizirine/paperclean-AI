import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss',
})
export class ButtonComponent {
  variant = input<ButtonVariant>('primary');
  size = input<ButtonSize>('md');
  disabled = input(false);
  loading = input(false);
  type = input<'button' | 'submit' | 'reset'>('button');
  fullWidth = input(false);

  getButtonClasses(): string {
    const classes: string[] = [this.variant(), this.size()];
    if (this.fullWidth()) {
      classes.push('full-width');
    }
    return classes.join(' ');
  }
}
