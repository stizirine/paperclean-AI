import { TestBed } from '@angular/core/testing';
import { DocumentsService } from '@features/documents/services/documents.service';
import { DocumentsAnalysisFacadeService } from './documents-analysis.facade';
import { of } from 'rxjs';

describe('DocumentsAnalysisFacadeService', () => {
  let facade: DocumentsAnalysisFacadeService;
  let documentsService: jest.Mocked<DocumentsService>;

  beforeEach(() => {
    documentsService = {
      list: jest.fn(),
      upload: jest.fn(),
      getStatus: jest.fn(),
      getReport: jest.fn(),
    } as unknown as jest.Mocked<DocumentsService>;

    TestBed.configureTestingModule({
      providers: [
        DocumentsAnalysisFacadeService,
        { provide: DocumentsService, useValue: documentsService },
      ],
    });

    facade = TestBed.inject(DocumentsAnalysisFacadeService);
  });

  it('delegates status lookup to DocumentsService', () => {
    documentsService.getStatus.mockReturnValue(of({ status: 'processing', progress: 10 }));

    facade.getStatus('doc-1');

    expect(documentsService.getStatus).toHaveBeenCalledWith('doc-1');
  });
});
