import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { IconName } from '@core/models/enums';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { timer } from 'rxjs';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslocoModule, ButtonComponent, AlertComponent, IconComponent],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent {
  resending = signal(false);
  resent = signal(false);
  IconName = IconName;

  resendEmail() {
    this.resending.set(true);
    // TODO: Implement resend email endpoint
    timer(1000).subscribe(() => {
      this.resending.set(false);
      this.resent.set(true);
    });
  }
}
