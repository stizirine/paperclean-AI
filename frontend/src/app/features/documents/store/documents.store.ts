import { computed, inject } from '@angular/core';
import { DocumentStatus, toDocumentStatus } from '@core/models/enums';
import { environment } from '@env/environment';
import {
  DocumentReport,
  DocumentsService,
  DocumentStatusResponse,
} from '@features/documents/services/documents.service';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { addEntity, setEntities, updateEntity, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@shared/utils/rxjs';
import { EMPTY, pipe, switchMap, takeWhile, tap, timer } from 'rxjs';
import { DocumentItem, DocumentsState, initialDocumentsState } from './documents.state';

type QueryParams = Record<string, string | number | boolean | undefined | null>;
const documentsCacheTtlMs = environment.documentsCacheTtlMs ?? 60_000;

export const DocumentsStore = signalStore(
  { providedIn: 'root' },
  withState(initialDocumentsState),
  withEntities<DocumentItem>(),
  withComputed((store) => ({
    documentsList: computed(() => store.entities()),
    currentDocument: computed(() => {
      const currentId = store.currentId();
      if (!currentId) return null;
      return store.entities().find((item) => item.id === currentId) ?? null;
    }),
    documentsLoading: computed(() => store.loading()),
    selectedFile: computed(() => store.upload().selectedFile),
    uploadLoading: computed(() => store.upload().loading),
    uploadError: computed(() => store.upload().error),
    reportData: computed(() => store.report().data),
    reportLoading: computed(() => store.report().loading),
    reportError: computed(() => store.report().error),
    analysisStatus: computed(() => store.analysis().status),
    analysisProgress: computed(() => store.analysis().progress),
    analysisError: computed(() => store.analysis().error),
    currentStep: computed(() => {
      const progress = store.analysis().progress;
      if (progress < 25) return 1;
      if (progress < 50) return 2;
      if (progress < 75) return 3;
      return 4;
    }),
    analysisCompleted: computed(() => store.analysis().status === DocumentStatus.Completed),
    analysisFailed: computed(() => store.analysis().status === DocumentStatus.Failed),
  })),
  withMethods((store, documentsService = inject(DocumentsService)) => {
    const uploadDocument = rxMethod<File>(
      pipe(
        tap(() => patchState(store, { upload: { ...store.upload(), loading: true, error: null } })),
        switchMap((file) =>
          documentsService.upload(file).pipe(
            tapResponse({
              next: (response) => {
                patchState(store, {
                  ...addEntity({
                    id: response.document_id,
                    filename: file.name,
                    status: DocumentStatus.Processing,
                    progress: 0,
                    scores: null,
                    createdAt: new Date().toISOString(),
                  }),
                  upload: { selectedFile: null, loading: false, error: null },
                  currentId: response.document_id,
                  lastUploadedId: response.document_id,
                });
              },
              error: (err) => {
                patchState(store, {
                  upload: {
                    ...store.upload(),
                    loading: false,
                    error:
                      (err as { error?: { detail?: string } })?.error?.detail ??
                      'documents.errors.uploadFailed',
                  },
                });
              },
            })
          )
        )
      )
    );

    return {
    getStepLabel(step: number): string {
      const labels = [
        'documents.analysis.extracting',
        'documents.analysis.analyzing',
        'documents.analysis.checking',
        'documents.analysis.finalizing',
      ];
      return labels[step - 1] || '';
    },
    getScoreColor(score: number): string {
      if (score >= 80) return 'var(--color-success)';
      if (score >= 60) return 'var(--color-warning)';
      return 'var(--color-error)';
    },
    setDocuments(items: DocumentItem[], meta?: Partial<DocumentsState>) {
      patchState(store, {
        ...setEntities(items),
        ...meta,
      });
    },
    addDocument(document: DocumentItem) {
      patchState(store, addEntity(document));
    },
    updateDocument(id: string, updates: Partial<DocumentItem>) {
      patchState(store, updateEntity({ id, changes: updates }));
    },
    setCurrentDocumentId(currentId: string | null) {
      patchState(store, { currentId });
    },
    selectFile(file: File) {
      const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
        'text/markdown',
      ];
      if (!allowedTypes.includes(file.type)) {
        patchState(store, {
          upload: { ...store.upload(), error: 'documents.errors.fileTypeUnsupported' },
        });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        patchState(store, {
          upload: { ...store.upload(), error: 'documents.errors.fileTooLarge' },
        });
        return;
      }
      patchState(store, {
        upload: { selectedFile: file, loading: false, error: null },
      });
    },
    clearSelectedFile() {
      patchState(store, {
        upload: { selectedFile: null, loading: false, error: null },
      });
    },
    clearLastUploadedId() {
      patchState(store, { lastUploadedId: null });
    },
    clearReport() {
      patchState(store, {
        report: { data: null, loading: false, error: null },
      });
    },
    setReportError(error: string | null) {
      patchState(store, {
        report: { ...store.report(), error },
      });
    },
    clearAnalysis() {
      patchState(store, {
        analysis: { status: DocumentStatus.Processing, progress: 0, error: null },
      });
    },
    setAnalysisError(error: string | null) {
      patchState(store, {
        analysis: { ...store.analysis(), error },
      });
    },
    reset() {
      patchState(store, initialDocumentsState);
    },
    uploadDocument,
    uploadSelected() {
      const file = store.upload().selectedFile;
      if (!file) {
        patchState(store, {
          upload: { ...store.upload(), error: 'documents.errors.fileRequired' },
        });
        return;
      }
      uploadDocument(file);
    },
    loadReport: rxMethod<string>(
      pipe(
        tap(() =>
          patchState(store, {
            report: { ...store.report(), loading: true, error: null },
          })
        ),
        switchMap((id) =>
          documentsService.getReport(id).pipe(
            tapResponse({
              next: (data: DocumentReport) => {
                patchState(store, {
                  report: { data, loading: false, error: null },
                });
              },
              error: (err) => {
                patchState(store, {
                  report: {
                    data: null,
                    loading: false,
                    error:
                      (err as { error?: { detail?: string } })?.error?.detail ??
                      'documents.errors.reportLoadFailed',
                  },
                });
              },
            })
          )
        )
      )
    ),
    watchStatus: rxMethod<{ id: string; intervalMs?: number }>(
      pipe(
        switchMap(({ id, intervalMs }) =>
          timer(0, intervalMs ?? 3000).pipe(
            switchMap(() => documentsService.getStatus(id)),
            tap((data: DocumentStatusResponse) => {
              const status = toDocumentStatus(data.status);
              patchState(store, {
                analysis: {
                  status,
                  progress: data.progress,
                  error: status === DocumentStatus.Failed ? 'documents.errors.analysisFailed' : null,
                },
              });
            }),
            takeWhile(
              (data) => {
                const status = toDocumentStatus(data.status);
                return status !== DocumentStatus.Completed && status !== DocumentStatus.Failed;
              },
              true
            ),
            tapResponse({
              error: (err) => {
                patchState(store, {
                  analysis: {
                    ...store.analysis(),
                    error:
                      (err as { error?: { detail?: string } })?.error?.detail ??
                      'documents.errors.statusCheckFailed',
                  },
                });
              },
            })
          )
        )
      )
    ),
    loadDocuments: rxMethod<{ params?: QueryParams; force?: boolean }>(
      pipe(
        switchMap(({ params, force }) => {
          const paramsKey = JSON.stringify(params ?? {});
          const isCacheValid =
            !force &&
            store.lastFetchedAt() !== null &&
            store.lastParams() === paramsKey &&
            Date.now() - (store.lastFetchedAt() ?? 0) < documentsCacheTtlMs;

          if (isCacheValid) {
            return EMPTY;
          }

          patchState(store, { loading: true, error: null });

          return documentsService.list(params).pipe(
            tapResponse({
              next: (items: DocumentItem[]) => {
                const now = Date.now();
                patchState(store, {
                  ...setEntities(items),
                  loading: false,
                  error: null,
                  lastFetchedAt: now,
                  lastParams: paramsKey,
                });
              },
              error: (err: unknown) => {
                const message =
                  (err as { error?: { detail?: string }; message?: string })?.error?.detail ??
                  (err as { message?: string })?.message ??
                  null;
                patchState(store, {
                  loading: false,
                  error: message,
                });
              },
            })
          );
        })
      )
    ),
    };
  })
);
