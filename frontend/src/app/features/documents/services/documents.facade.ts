import { Injectable, inject } from '@angular/core';
import { DocumentStatus } from '@core/models/enums';
import { DocumentsService } from '@features/documents/services/documents.service';
import { DocumentsStore } from '@features/documents/store/documents.store';
import { Observable, tap } from 'rxjs';

type QueryParams = Record<string, string | number | boolean | undefined | null>;

@Injectable({
  providedIn: 'root',
})
export class DocumentsFacadeService {
  private documentsService = inject(DocumentsService);
  private store = inject(DocumentsStore);

  loadDocuments(params?: QueryParams, force = false): void {
    this.store.loadDocuments({ params, force });
  }

  uploadDocument(file: File): Observable<{ document_id: string; status: string }> {
    return this.documentsService.upload(file).pipe(
      tap((response) => {
        this.store.addDocument({
          id: response.document_id,
          filename: file.name,
          status: DocumentStatus.Processing,
          progress: 0,
          scores: null,
          createdAt: new Date().toISOString(),
        });
      })
    );
  }
}
