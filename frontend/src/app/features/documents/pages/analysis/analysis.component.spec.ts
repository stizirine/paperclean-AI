import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { DocumentStatus } from '@core/models/enums';
import { DocumentsStore } from '@features/documents/store/documents.store';
import { AnalysisComponent } from './analysis.component';

describe('AnalysisComponent', () => {
  let store: {
    analysisStatus: ReturnType<typeof signal<DocumentStatus>>;
    analysisProgress: ReturnType<typeof signal<number>>;
    analysisError: ReturnType<typeof signal<string | null>>;
    currentStep: ReturnType<typeof signal<number>>;
    analysisCompleted: ReturnType<typeof signal<boolean>>;
    currentDocument: ReturnType<typeof signal<{ id: string } | null>>;
    currentId: ReturnType<typeof signal<string | null>>;
    getStepLabel: jest.Mock;
    setCurrentDocumentId: jest.Mock;
    clearAnalysis: jest.Mock;
    watchStatus: jest.Mock;
    setAnalysisError: jest.Mock;
  };

  beforeEach(async () => {
    store = {
      analysisStatus: signal(DocumentStatus.Processing),
      analysisProgress: signal(0),
      analysisError: signal<string | null>(null),
      currentStep: signal(1),
      analysisCompleted: signal(false),
      currentDocument: signal<{ id: string } | null>(null),
      currentId: signal<string | null>(null),
      getStepLabel: jest.fn(),
      setCurrentDocumentId: jest.fn(),
      clearAnalysis: jest.fn(),
      watchStatus: jest.fn(),
      setAnalysisError: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [
        AnalysisComponent,
        RouterTestingModule,
        TranslocoTestingModule.forRoot({ langs: { en: {} }, translocoConfig: { defaultLang: 'en' } }),
      ],
      providers: [
        { provide: DocumentsStore, useValue: store },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'doc-1' } } },
        },
      ],
    }).compileComponents();
  });

  it('initializes polling when id exists', () => {
    const fixture = TestBed.createComponent(AnalysisComponent);
    fixture.detectChanges();

    expect(store.setCurrentDocumentId).toHaveBeenCalledWith('doc-1');
    expect(store.clearAnalysis).toHaveBeenCalled();
    expect(store.watchStatus).toHaveBeenCalledWith({ id: 'doc-1' });
  });

  it('sets error when id missing', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [
        AnalysisComponent,
        RouterTestingModule,
        TranslocoTestingModule.forRoot({ langs: { en: {} }, translocoConfig: { defaultLang: 'en' } }),
      ],
      providers: [
        { provide: DocumentsStore, useValue: store },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AnalysisComponent);
    fixture.detectChanges();

    expect(store.setAnalysisError).toHaveBeenCalledWith('documents.errors.missingId');
  });

  it('navigates to report when analysis completes', () => {
    const fixture = TestBed.createComponent(AnalysisComponent);
    const router = TestBed.inject(Router);
    const navigateSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);

    store.currentId.set('doc-1');
    store.analysisCompleted.set(true);
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/documents', 'doc-1', 'report']);
  });
});
