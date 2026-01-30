import { TestBed } from '@angular/core/testing';
import { DocumentsService } from '@features/documents/services/documents.service';
import { DocumentsReportFacadeService } from './documents-report.facade';
import { of } from 'rxjs';

describe('DocumentsReportFacadeService', () => {
  let facade: DocumentsReportFacadeService;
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
        DocumentsReportFacadeService,
        { provide: DocumentsService, useValue: documentsService },
      ],
    });

    facade = TestBed.inject(DocumentsReportFacadeService);
  });

  it('delegates report loading to DocumentsService', () => {
    documentsService.getReport.mockReturnValue(of({ document_id: 'doc-1' } as any));

    facade.loadReport('doc-1');

    expect(documentsService.getReport).toHaveBeenCalledWith('doc-1');
  });
});
