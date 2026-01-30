import { TestBed } from '@angular/core/testing';
import { Language, Theme } from '@core/models/enums';
import { AppStore } from '@core/store/app.store';
import { TranslocoService } from '@jsverse/transloco';
import { SettingsFacadeService } from './settings.facade';

describe('SettingsFacadeService', () => {
  let service: SettingsFacadeService;
  let store: jest.Mocked<AppStore>;
  let transloco: jest.Mocked<TranslocoService>;

  beforeEach(() => {
    store = {
      setLanguage: jest.fn(),
      setTheme: jest.fn(),
    } as unknown as jest.Mocked<AppStore>;

    transloco = {
      setActiveLang: jest.fn(),
    } as unknown as jest.Mocked<TranslocoService>;

    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        SettingsFacadeService,
        { provide: AppStore, useValue: store },
        { provide: TranslocoService, useValue: transloco },
      ],
    });

    service = TestBed.inject(SettingsFacadeService);
  });

  it('loads stored preferences when valid', () => {
    localStorage.setItem('app_language', Language.En);
    localStorage.setItem('app_theme', Theme.Dark);

    service.loadPreferences();

    expect(store.setLanguage).toHaveBeenCalledWith(Language.En);
    expect(transloco.setActiveLang).toHaveBeenCalledWith(Language.En);
    expect(store.setTheme).toHaveBeenCalledWith(Theme.Dark);
    expect(document.documentElement.getAttribute('data-theme')).toBe(Theme.Dark);
  });

  it('ignores invalid stored preferences', () => {
    localStorage.setItem('app_language', 'xx');
    localStorage.setItem('app_theme', 'neon');

    service.loadPreferences();

    expect(store.setLanguage).not.toHaveBeenCalled();
    expect(store.setTheme).not.toHaveBeenCalled();
  });

  it('setLanguage updates store, transloco, and storage', () => {
    service.setLanguage(Language.Fr);

    expect(store.setLanguage).toHaveBeenCalledWith(Language.Fr);
    expect(transloco.setActiveLang).toHaveBeenCalledWith(Language.Fr);
    expect(localStorage.getItem('app_language')).toBe(Language.Fr);
  });

  it('setTheme updates store, DOM, and storage', () => {
    service.setTheme(Theme.Light);

    expect(store.setTheme).toHaveBeenCalledWith(Theme.Light);
    expect(document.documentElement.getAttribute('data-theme')).toBe(Theme.Light);
    expect(localStorage.getItem('app_theme')).toBe(Theme.Light);
  });
});
