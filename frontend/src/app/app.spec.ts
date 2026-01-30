import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { AuthStore } from '@features/auth/store/auth.store';
import { AppStore } from '@core/store/app.store';
import { SettingsFacadeService } from '@features/account/services/settings.facade';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        App,
        RouterTestingModule,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: {
            availableLangs: ['en'],
            defaultLang: 'en',
          },
        }),
      ],
      providers: [
        {
          provide: AppStore,
          useValue: {
            language: () => 'en',
            user: () => null,
            isAuthenticated: () => false,
            sidebarOpen: () => false,
            toggleSidebar: jest.fn(),
            setUser: jest.fn(),
            reset: jest.fn(),
          },
        },
        {
          provide: AuthStore,
          useValue: {
            loadUser: jest.fn(),
            logout: jest.fn(),
          },
        },
        {
          provide: SettingsFacadeService,
          useValue: {
            loadPreferences: jest.fn(),
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render layout shells', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-header')).toBeTruthy();
    expect(compiled.querySelector('app-sidebar')).toBeTruthy();
  });
});
