import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { DocumentsStore } from '@features/documents/store/documents.store';
import { UploadComponent } from './upload.component';

describe('UploadComponent', () => {
  let store: {
    uploadLoading: ReturnType<typeof signal<boolean>>;
    uploadError: ReturnType<typeof signal<string | null>>;
    selectedFile: ReturnType<typeof signal<File | null>>;
    lastUploadedId: ReturnType<typeof signal<string | null>>;
    selectFile: jest.Mock;
    uploadSelected: jest.Mock;
    uploadDocument: jest.Mock;
    clearLastUploadedId: jest.Mock;
  };

  beforeEach(async () => {
    store = {
      uploadLoading: signal(false),
      uploadError: signal<string | null>(null),
      selectedFile: signal<File | null>(null),
      lastUploadedId: signal<string | null>(null),
      selectFile: jest.fn(),
      uploadSelected: jest.fn(),
      uploadDocument: jest.fn(),
      clearLastUploadedId: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [
        UploadComponent,
        RouterTestingModule,
        TranslocoTestingModule.forRoot({ langs: { en: {} }, translocoConfig: { defaultLang: 'en' } }),
      ],
      providers: [{ provide: DocumentsStore, useValue: store }],
    }).compileComponents();
  });

  it('calls selectFile on file input', () => {
    const fixture = TestBed.createComponent(UploadComponent);
    const component = fixture.componentInstance;
    const file = new File(['data'], 'doc.txt', { type: 'text/plain' });
    const input = { files: [file] } as unknown as HTMLInputElement;

    component.onFileSelect({ target: input } as unknown as Event);

    expect(store.selectFile).toHaveBeenCalledWith(file);
  });

  it('calls uploadSelected when no file', () => {
    const fixture = TestBed.createComponent(UploadComponent);
    const component = fixture.componentInstance;

    component.upload();

    expect(store.uploadSelected).toHaveBeenCalled();
  });

  it('calls uploadDocument when file present', () => {
    const fixture = TestBed.createComponent(UploadComponent);
    const component = fixture.componentInstance;
    const file = new File(['data'], 'doc.txt', { type: 'text/plain' });
    store.selectedFile.set(file);

    component.upload();

    expect(store.uploadDocument).toHaveBeenCalledWith(file);
  });

  it('navigates when lastUploadedId set', () => {
    const fixture = TestBed.createComponent(UploadComponent);
    const router = TestBed.inject(Router);
    const navigateSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);

    store.lastUploadedId.set('doc-1');
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/documents', 'doc-1', 'analysis']);
    expect(store.clearLastUploadedId).toHaveBeenCalled();
  });
});
