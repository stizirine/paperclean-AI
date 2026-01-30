import { DocumentStatus } from '@core/models/enums';
import { DocumentReport } from '@features/documents/services/documents.service';

export interface DocumentItem {
  id: string;
  filename: string;
  status: DocumentStatus;
  progress: number;
  scores: {
    grammar: number;
    plagiarism: number;
    style: number;
  } | null;
  createdAt: string;
}

export interface DocumentsState {
  currentId: string | null;
  lastUploadedId: string | null;
  loading: boolean;
  error: string | null;
  lastFetchedAt: number | null;
  lastParams: string | null;
  upload: {
    selectedFile: File | null;
    loading: boolean;
    error: string | null;
  };
  report: {
    data: DocumentReport | null;
    loading: boolean;
    error: string | null;
  };
  analysis: {
    status: DocumentStatus;
    progress: number;
    error: string | null;
  };
}

export const initialDocumentsState: DocumentsState = {
  currentId: null,
  lastUploadedId: null,
  loading: false,
  error: null,
  lastFetchedAt: null,
  lastParams: null,
  upload: {
    selectedFile: null,
    loading: false,
    error: null,
  },
  report: {
    data: null,
    loading: false,
    error: null,
  },
  analysis: {
    status: DocumentStatus.Processing,
    progress: 0,
    error: null,
  },
};
