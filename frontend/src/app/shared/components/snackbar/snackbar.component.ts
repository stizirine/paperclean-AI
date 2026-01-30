import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { SnackbarService } from '@shared/services/snackbar.service';

@Component({
  selector: 'app-snackbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './snackbar.component.html',
  styleUrl: './snackbar.component.scss',
})
export class SnackbarComponent {
  snackbar = inject(SnackbarService);
}
