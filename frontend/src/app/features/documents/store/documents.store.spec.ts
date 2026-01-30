import { TestBed } from '@angular/core/testing';
import { DocumentStatus } from '@core/models/enums';
import { DocumentsService } from '@features/documents/services/documents.service';
import { DocumentsStore } from './documents.store';
import { of, throwError } from 'rxjs';

describe('DocumentsStore', () => {
  let store: InstanceType<typeof DocumentsStore>;
  let documentsService: jest.Mocked<DocumentsService>;

  beforeEach(() => {
    documentsService = {
      list: jest.fn(),
      upload: jest.fn(),
      getStatus: jest.fn(),
      getReport: jest.fn(),
    } as unknown as jest.Mocked<DocumentsService>;

    TestBed.configureTestingModule({
      providers: [DocumentsStore, { provide: DocumentsService, useValue: documentsService }],
    });

    store = TestBed.inject(DocumentsStore) as InstanceType<typeof DocumentsStore>;
  });

  it('validates file type and size', () => {
    const badType = new File(['x'], 'bad.exe', { type: 'application/x-msdownload' });
    store.selectFile(badType);
    expect(store.uploadError()).toBe('documents.errors.fileTypeUnsupported');

    const big = new File(['x'], 'big.pdf', { type: 'application/pdf' });
    Object.defineProperty(big, 'size', { value: 20 * 1024 * 1024 });
    store.selectFile(big);
    expect(store.uploadError()).toBe('documents.errors.fileTooLarge');
  });

  it('uploadSelected sets error when no file', () => {
    store.uploadSelected();
    expect(store.uploadError()).toBe('documents.errors.fileRequired');
  });

  it('uploadDocument adds entity and sets lastUploadedId', async () => {
    const file = new File(['data'], 'doc.txt', { type: 'text/plain' });
    documentsService.upload.mockReturnValue(of({ document_id: 'doc-1', status: 'processing' }));

    store.uploadDocument(file);
    await Promise.resolve();

    expect(store.lastUploadedId()).toBe('doc-1');
    expect(store.currentId()).toBe('doc-1');
    expect(store.uploadLoading()).toBe(false);
  });

  it('loadReport sets error on failure', () => {
    documentsService.getReport.mockReturnValue(throwError(() => ({ error: { detail: 'fail' } })));

    store.loadReport('doc-1');

    expect(store.reportError()).toBe('fail');
    expect(store.reportLoading()).toBe(false);
  });

  it('watchStatus sets analysis error on failed status', () => {
    jest.useFakeTimers();
    documentsService.getStatus.mockReturnValue(
      of({ status: 'failed', progress: 50 })
    );

    store.watchStatus({ id: 'doc-1', intervalMs: 1 });
    jest.runOnlyPendingTimers();

    expect(store.analysisStatus()).toBe(DocumentStatus.Failed);
    expect(store.analysisError()).toBe('documents.errors.analysisFailed');
    jest.useRealTimers();
  });

  it('loadDocuments uses cache when valid', () => {
    const nowSpy = jest.spyOn(Date, 'now');
    nowSpy.mockReturnValue(1000);
    documentsService.list.mockReturnValue(
      of([
        {
          id: 'doc-1',
          filename: 'a.txt',
          status: DocumentStatus.Completed,
          progress: 100,
          scores: null,
          createdAt: 'now',
        },
      ])
    );

    store.loadDocuments({ params: { limit: 5 }, force: false });
    expect(documentsService.list).toHaveBeenCalledTimes(1);

    nowSpy.mockReturnValue(1010);
    store.loadDocuments({ params: { limit: 5 }, force: false });
    expect(documentsService.list).toHaveBeenCalledTimes(1);

    nowSpy.mockRestore();
  });
});
