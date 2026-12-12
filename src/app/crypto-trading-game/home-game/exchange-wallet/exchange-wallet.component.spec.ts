import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExchangeWalletComponent } from './exchange-wallet.component';

describe('ExchangeWalletComponent', () => {
  let component: ExchangeWalletComponent;
  let fixture: ComponentFixture<ExchangeWalletComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(ExchangeWalletComponent);
    component = fixture.componentInstance;
    component.ownedWallets = [];
    component.transactions = [];
    component.coins = [];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
