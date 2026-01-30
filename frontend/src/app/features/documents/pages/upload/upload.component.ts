import { CommonModule } from '@angular/common';
import { Component, effect, inject, signal, viewChild, type ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { DocumentStatus, IconName } from '@core/models/enums';
import { DocumentsService, type BatchUploadItemResponse } from '@features/documents/services/documents.service';
import { DocumentsStore } from '@features/documents/store/documents.store';
import { TranslocoModule } from '@jsverse/transloco';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule, TranslocoModule, ButtonComponent, AlertComponent, IconComponent],
  templateUrl: './upload.component.html',
  styleUrl: './upload.component.scss',
})
export class UploadComponent {
  private documentsStore = inject(DocumentsStore);
  private documentsService = inject(DocumentsService);
  private router = inject(Router);

  fileInputRef = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  batchFileInputRef = viewChild<ElementRef<HTMLInputElement>>('batchFileInput');
  dragging = signal(false);
  uploading = this.documentsStore.uploadLoading;
  error = this.documentsStore.uploadError;
  selectedFile = this.documentsStore.selectedFile;
  /** Batch: selected files */
  selectedBatchFiles = signal<File[]>([]);
  /** Batch: result items after upload */
  batchResults = signal<BatchUploadItemResponse[] | null>(null);
  /** Batch: loading */
  batchLoading = signal(false);
  batchError = signal<string | null>(null);
  private readonly uploadNavigateEffect = effect(() => {
    const id = this.documentsStore.lastUploadedId();
    if (id) {
      this.router.navigate(['/documents', id, 'analysis']);
      this.documentsStore.clearLastUploadedId();
    }
  });
  IconName = IconName;

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragging.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragging.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.dragging.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.documentsStore.selectFile(files[0]);
    }
  }

  openFilePicker() {
    const el = this.fileInputRef();
    if (el?.nativeElement) {
      el.nativeElement.click();
    }
  }

  onFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.documentsStore.selectFile(input.files[0]);
    }
  }

  upload() {
    const file = this.selectedFile();
    if (!file) {
      this.documentsStore.uploadSelected();
      return;
    }
    this.documentsStore.uploadDocument(file);
  }

  openBatchFilePicker() {
    this.batchFileInputRef()?.nativeElement?.click();
  }

  onBatchFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = input?.files;
    if (files && files.length > 0) {
      this.selectedBatchFiles.set(Array.from(files));
      this.batchResults.set(null);
      this.batchError.set(null);
    }
    input.value = '';
  }

  uploadBatch() {
    const files = this.selectedBatchFiles();
    if (files.length === 0) return;
    this.batchLoading.set(true);
    this.batchError.set(null);
    this.documentsService.uploadBatch(files).subscribe({
      next: (res) => {
        this.batchResults.set(res.items);
        this.batchLoading.set(false);
        this.selectedBatchFiles.set([]);
        // Add created documents to store so they appear in list
        res.items.forEach((item) => {
          if (item.document_id && item.status === 'created') {
            this.documentsStore.addDocument({
              id: item.document_id,
              filename: item.filename ?? 'document',
              status: DocumentStatus.Processing,
              progress: 0,
              scores: null,
              createdAt: new Date().toISOString(),
            });
          }
        });
      },
      error: (err) => {
        this.batchError.set(
          (err as { error?: { detail?: string } })?.error?.detail ?? 'documents.errors.uploadFailed'
        );
        this.batchLoading.set(false);
      },
    });
  }

  goToReport(id: string) {
    this.router.navigate(['/documents', id, 'report']);
  }
}
