import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DocumentsService, DocumentStatusResponse } from '@features/documents/services/documents.service';

@Injectable({
  providedIn: 'root',
})
export class DocumentsAnalysisFacadeService {
  private documentsService = inject(DocumentsService);

  getStatus(id: string): Observable<DocumentStatusResponse> {
    return this.documentsService.getStatus(id);
  }
}
