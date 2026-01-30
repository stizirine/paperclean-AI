import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IconName } from '@core/models/enums';
import { TranslocoModule } from '@jsverse/transloco';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, TranslocoModule, ButtonComponent, IconComponent],
  templateUrl: './onboarding.component.html',
  styleUrl: './onboarding.component.scss',
})
export class OnboardingComponent {
  private router = inject(Router);
  currentStep = signal(1);
  totalSteps = 3;
  IconName = IconName;

  next() {
    if (this.currentStep() < this.totalSteps) {
      this.currentStep.set(this.currentStep() + 1);
    } else {
      this.complete();
    }
  }

  previous() {
    if (this.currentStep() > 1) {
      this.currentStep.set(this.currentStep() - 1);
    }
  }

  complete() {
    this.router.navigate(['/dashboard']);
  }

  skip() {
    this.router.navigate(['/dashboard']);
  }
}
