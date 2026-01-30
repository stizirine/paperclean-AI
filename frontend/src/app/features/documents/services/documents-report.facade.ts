import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DocumentsService, DocumentReport } from '@features/documents/services/documents.service';

@Injectable({
  providedIn: 'root',
})
export class DocumentsReportFacadeService {
  private documentsService = inject(DocumentsService);

  loadReport(id: string): Observable<DocumentReport> {
    return this.documentsService.getReport(id);
  }
}
