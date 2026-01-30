import { Injectable, inject } from '@angular/core';
import { DocumentsAnalysisFacadeService } from '@features/documents/services/documents-analysis.facade';
import { DocumentStatusResponse } from '@features/documents/services/documents.service';
import { Observable, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class DocumentsWorkflowService {
  private analysisFacade = inject(DocumentsAnalysisFacadeService);

  watchStatus(id: string, intervalMs = 3000): Observable<DocumentStatusResponse> {
    return timer(0, intervalMs).pipe(
      switchMap(() => this.analysisFacade.getStatus(id))
    );
  }
}
