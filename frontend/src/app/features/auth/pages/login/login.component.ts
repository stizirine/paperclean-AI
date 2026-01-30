import { CommonModule } from '@angular/common';
import { Component, effect, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '@features/auth/store/auth.store';
import { TranslocoModule } from '@jsverse/transloco';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { InputComponent } from '@shared/components/input/input.component';

@Component({
  selector: 'app-login',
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
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authStore = inject(AuthStore);
  private router = inject(Router);

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
  loading = this.authStore.loginLoading;
  error = this.authStore.error;
  private readonly loginSuccessEffect = effect(() => {
    if (this.authStore.loginSuccess()) {
      this.router.navigate(['/dashboard']);
      this.authStore.clearStatus();
    }
  });

  onSubmit() {
    if (this.loginForm.valid) {
      this.authStore.login(this.loginForm.value);
    }
  }
}
