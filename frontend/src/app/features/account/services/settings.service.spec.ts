import { TestBed } from '@angular/core/testing';
import { Language, Theme } from '@core/models/enums';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  let service: SettingsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SettingsService],
    });
    service = TestBed.inject(SettingsService);
  });

  it('returns language options', () => {
    expect(service.getLanguages()).toEqual([
      { value: Language.Fr, labelKey: 'account.settings.languages.fr' },
      { value: Language.En, labelKey: 'account.settings.languages.en' },
    ]);
  });

  it('returns theme options', () => {
    expect(service.getThemes()).toEqual([
      { value: Theme.Light, labelKey: 'account.settings.themes.light' },
      { value: Theme.Dark, labelKey: 'account.settings.themes.dark' },
    ]);
  });
});
