import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CryptoTradingGameComponent } from './crypto-trading-game.component';

describe('CryptoTradingGameComponent', () => {
  let component: CryptoTradingGameComponent;
  let fixture: ComponentFixture<CryptoTradingGameComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(CryptoTradingGameComponent);
    component = fixture.componentInstance;
    spyOn(component, 'getTopScorerData').and.resolveTo();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
