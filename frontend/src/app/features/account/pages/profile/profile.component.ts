import { Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { AppStore } from '@core/store/app.store';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CardComponent } from '@shared/components/card/card.component';
import { InputComponent } from '@shared/components/input/input.component';
import { AccountStore } from '@features/account/store/account.store';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TranslocoModule,
    CardComponent,
    ButtonComponent,
    InputComponent,
    AlertComponent,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  private accountStore = inject(AccountStore);
  private store = inject(AppStore);

  profileForm: FormGroup = this.fb.group({
    name: ['', [Validators.maxLength(255)]],
    email: [{ value: '', disabled: true }],
  });
  loading = this.accountStore.updateLoading;
  success = this.accountStore.updateSuccess;
  error = this.accountStore.updateError;

  user = this.store.user;

  private readonly initEffect = effect(() => {
    const currentUser = this.user();
    if (currentUser) {
      this.profileForm.patchValue({
        name: currentUser.name || '',
        email: currentUser.email,
      });
    }
  });

  onSubmit() {
    if (this.profileForm.valid) {
      this.accountStore.updateProfile(this.profileForm.value);
    }
  }
}
