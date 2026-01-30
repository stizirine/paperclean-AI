import { Injectable, inject } from '@angular/core';
import { ApiEndpoints } from '@shared/services/api-endpoints';
import { ApiService } from '@shared/services/api.service';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

type QueryParams = Record<string, string | number | boolean | undefined | null>;

export interface DocumentStatusResponse {
  status: string;
  progress: number;
}

export interface ReadabilityReport {
  flesch_reading_ease?: number;
  grade_level?: number;
}

export interface DocumentReportIssue {
  type: string;
  offset: number;
  length: number;
  suggestion?: string;
  message?: string;
}

export interface ToneStyleReport {
  tone?: string;
  style_notes?: string;
}

export interface CitationReport {
  raw: string;
  normalized?: string;
}

export interface DocumentReport {
  document_id: string;
  filename: string;
  content: string;
  scores: {
    grammar: number;
    plagiarism: number;
    style?: number;
  };
  issues: DocumentReportIssue[];
  readability?: ReadabilityReport;
  tone_style?: ToneStyleReport;
  citations?: CitationReport[];
  created_at: string;
  processed_at: string | null;
}

export interface DocumentAiSuggestions {
  suggestions: string;
  model_used: string;
  processing_time_ms: number;
}

export interface BatchUploadItemResponse {
  document_id?: string;
  status: string;
  error?: string;
  filename?: string;
}

export interface BatchUploadResponse {
  items: BatchUploadItemResponse[];
}

@Injectable({
  providedIn: 'root',
})
export class DocumentsService {
  private api = inject(ApiService);

  list(params?: QueryParams): Observable<any[]> {
    return this.api.get<any[]>(ApiEndpoints.documents.list(params));
  }

  upload(file: File): Observable<{ document_id: string; status: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.api.postFormData(ApiEndpoints.documents.upload, formData);
  }

  /** Upload multiple files in one request. Returns list of { document_id?, status, error?, filename? }. */
  uploadBatch(files: File[]): Observable<BatchUploadResponse> {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    return this.api.postFormData<BatchUploadResponse>(ApiEndpoints.documents.uploadBatch, formData);
  }

  getStatus(id: string): Observable<DocumentStatusResponse> {
    return this.api.get<DocumentStatusResponse>(ApiEndpoints.documents.status(id));
  }

  getReport(id: string): Observable<DocumentReport> {
    return this.api.get<DocumentReport>(ApiEndpoints.documents.report(id));
  }

  getVersions(documentId: string): Observable<DocumentVersionResponse[]> {
    return this.api.get<{ versions: DocumentVersionResponse[] }>(
      ApiEndpoints.documents.versions(documentId)
    ).pipe(
      map((res) => res.versions)
    );
  }

  getVersion(documentId: string, versionId: string): Observable<DocumentVersionResponse> {
    return this.api.get<DocumentVersionResponse>(
      ApiEndpoints.documents.version(documentId, versionId)
    );
  }

  getAiSuggestions(documentId: string): Observable<DocumentAiSuggestions> {
    return this.api.post<DocumentAiSuggestions>(
      ApiEndpoints.documents.aiSuggestions(documentId),
      {}
    );
  }
}

export interface DocumentVersionResponse {
  id: string;
  document_id: string;
  label?: string;
  content?: string;
  scores?: { grammar?: number; plagiarism?: number; style?: number };
  issues?: DocumentReportIssue[];
  created_at: string;
}
