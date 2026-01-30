import { CommonModule } from '@angular/common';
import { Component, effect, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DocumentStatus } from '@core/models/enums';
import { DocumentsStore } from '@features/documents/store/documents.store';
import { TranslocoModule } from '@jsverse/transloco';
import { AlertComponent } from '@shared/components/alert/alert.component';

@Component({
  selector: 'app-analysis',
  standalone: true,
  imports: [CommonModule, TranslocoModule, AlertComponent],
  templateUrl: './analysis.component.html',
  styleUrl: './analysis.component.scss',
})
export class AnalysisComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private documentsStore = inject(DocumentsStore);

  status = this.documentsStore.analysisStatus;
  progress = this.documentsStore.analysisProgress;
  error = this.documentsStore.analysisError;
  currentStep = this.documentsStore.currentStep;
  getStepLabel = (step: number) => this.documentsStore.getStepLabel(step);
  DocumentStatus = DocumentStatus;

  private readonly initEffect = effect(() => {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.documentsStore.setCurrentDocumentId(id);
      this.documentsStore.clearAnalysis();
      this.documentsStore.watchStatus({ id });
    } else {
      this.documentsStore.setAnalysisError('documents.errors.missingId');
    }
  });

  private readonly navigateEffect = effect(() => {
    const id = this.documentsStore.currentDocument()?.id ?? this.documentsStore.currentId();
    if (id && this.documentsStore.analysisCompleted()) {
      this.router.navigate(['/documents', id, 'report']);
    }
  });
}
