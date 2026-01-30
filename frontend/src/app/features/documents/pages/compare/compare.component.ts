import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DocumentsService, type DocumentVersionResponse } from '@features/documents/services/documents.service';
import { TranslocoModule } from '@jsverse/transloco';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CardComponent } from '@shared/components/card/card.component';

@Component({
  selector: 'app-compare',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslocoModule, ButtonComponent, CardComponent],
  templateUrl: './compare.component.html',
  styleUrl: './compare.component.scss',
})
export class CompareComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private documentsService = inject(DocumentsService);

  documentId = signal<string | null>(null);
  versions = signal<DocumentVersionResponse[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  selectedLeft = signal<string | null>(null);
  selectedRight = signal<string | null>(null);
  versionLeft = signal<DocumentVersionResponse | null>(null);
  versionRight = signal<DocumentVersionResponse | null>(null);

  leftContent = computed(() => this.versionLeft()?.content ?? '');
  rightContent = computed(() => this.versionRight()?.content ?? '');

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('documents.errors.missingId');
      this.loading.set(false);
      return;
    }
    this.documentId.set(id);
    this.documentsService.getVersions(id).subscribe({
      next: (list) => {
        this.versions.set(list);
        this.loading.set(false);
        if (list.length >= 1 && !this.selectedLeft()) this.selectedLeft.set(list[0].id);
        if (list.length >= 2 && !this.selectedRight()) this.selectedRight.set(list[1].id);
        this.loadSelectedVersions();
      },
      error: (err) => {
        this.error.set(
          (err as { error?: { detail?: string } })?.error?.detail ?? 'documents.errors.reportLoadFailed'
        );
        this.loading.set(false);
      },
    });
  }

  onSelectLeft(versionId: string) {
    this.selectedLeft.set(versionId);
    this.documentsService.getVersion(this.documentId()!, versionId).subscribe({
      next: (v) => this.versionLeft.set(v),
      error: () => this.versionLeft.set(null),
    });
  }

  onSelectRight(versionId: string) {
    this.selectedRight.set(versionId);
    this.documentsService.getVersion(this.documentId()!, versionId).subscribe({
      next: (v) => this.versionRight.set(v),
      error: () => this.versionRight.set(null),
    });
  }

  private loadSelectedVersions() {
    const leftId = this.selectedLeft();
    const rightId = this.selectedRight();
    const id = this.documentId();
    if (!id) return;
    if (leftId) {
      this.documentsService.getVersion(id, leftId).subscribe({
        next: (v) => this.versionLeft.set(v),
        error: () => this.versionLeft.set(null),
      });
    }
    if (rightId) {
      this.documentsService.getVersion(id, rightId).subscribe({
        next: (v) => this.versionRight.set(v),
        error: () => this.versionRight.set(null),
      });
    }
  }

  formatDate(createdAt: string): string {
    return new Date(createdAt).toLocaleString();
  }
}
