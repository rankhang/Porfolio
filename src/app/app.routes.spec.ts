import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes } from './app.routes';
import { AuthService } from './auth.service';
import { CryptoTradingGameComponent } from './crypto-trading-game/crypto-trading-game.component';
import { GameRepository } from './crypto-trading-game/game-repository.service';
import { gameFixture } from './crypto-trading-game/game-fixture.spec-helper';
import { HomeGameComponent } from './crypto-trading-game/home-game/home-game.component';
import { configureViews } from './testing/configure-views';

describe('Lazy game routes', () => {
  beforeEach(async () => {
    await configureViews();
    TestBed.configureTestingModule({providers: [provideRouter(routes)]});
    spyOn(CryptoTradingGameComponent.prototype, 'getTopScorerData').and.resolveTo();
  });

  it('redirects signed-out deep links to the game login screen', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/game/home', CryptoTradingGameComponent);
    expect(TestBed.inject(Router).url).toBe('/game');
    expect(harness.routeNativeElement?.querySelector('form')).toBeTruthy();
  });

  it('loads a restored session and releases its store when returning to the portfolio', async () => {
    TestBed.overrideProvider(AuthService, {useValue: {user$: of({uid: 'test'})}});
    spyOn(TestBed.inject(GameRepository), 'load').and.resolveTo(gameFixture());
    const harness = await RouterTestingHarness.create();
    const screen = await harness.navigateByUrl('/game/home', HomeGameComponent);
    await harness.fixture.whenStable();
    expect(screen.store.state()?.game.uid).toBe('test');
    const complete = jasmine.createSpy('complete');
    screen.store.view$.subscribe({complete});
    await harness.navigateByUrl('/about');
    expect(complete).toHaveBeenCalled();
    expect(harness.routeNativeElement?.querySelector('app-nav-bar')).toBeTruthy();
  });
});
