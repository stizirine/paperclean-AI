import { TestBed } from '@angular/core/testing';
import { ApiEndpoints } from '@shared/services/api-endpoints';
import { ApiService } from '@shared/services/api.service';
import { DocumentsService } from './documents.service';
import { of } from 'rxjs';

describe('DocumentsService', () => {
  let service: DocumentsService;
  let api: jest.Mocked<ApiService>;

  beforeEach(() => {
    api = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
      postFormData: jest.fn(),
    } as unknown as jest.Mocked<ApiService>;

    TestBed.configureTestingModule({
      providers: [DocumentsService, { provide: ApiService, useValue: api }],
    });

    service = TestBed.inject(DocumentsService);
  });

  it('lists documents with query params', () => {
    api.get.mockReturnValue(of([]));
    const params = { limit: 5, skip: 0 };

    service.list(params);

    expect(api.get).toHaveBeenCalledWith(ApiEndpoints.documents.list(params));
  });

  it('uploads file via form data', () => {
    api.postFormData.mockReturnValue(of({ document_id: '1', status: 'processing' }));
    const file = new File(['data'], 'doc.txt', { type: 'text/plain' });

    service.upload(file);

    const [url, formData] = api.postFormData.mock.calls[0];
    expect(url).toBe(ApiEndpoints.documents.upload);
    expect(formData instanceof FormData).toBe(true);
    expect((formData as FormData).get('file')).toBe(file);
  });

  it('fetches document status', () => {
    api.get.mockReturnValue(of({ status: 'processing', progress: 10 }));

    service.getStatus('doc-1');

    expect(api.get).toHaveBeenCalledWith(ApiEndpoints.documents.status('doc-1'));
  });

  it('fetches document report', () => {
    api.get.mockReturnValue(of({ document_id: 'doc-1' } as any));

    service.getReport('doc-1');

    expect(api.get).toHaveBeenCalledWith(ApiEndpoints.documents.report('doc-1'));
  });
});
