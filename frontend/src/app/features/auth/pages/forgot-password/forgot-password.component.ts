import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStore } from '@features/auth/store/auth.store';
import { TranslocoModule } from '@jsverse/transloco';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { InputComponent } from '@shared/components/input/input.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    TranslocoModule,
    ButtonComponent,
    InputComponent,
    AlertComponent,
  ],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private authStore = inject(AuthStore);

  form: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });
  loading = this.authStore.forgotLoading;
  success = this.authStore.forgotSuccess;
  error = this.authStore.error;

  onSubmit() {
    if (this.form.valid) {
      this.authStore.requestPasswordReset(this.form.value.email);
    }
  }
}
