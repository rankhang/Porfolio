import { TransactionModel } from '../../../models/transaction.model';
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

  it('sorts without mutating the game history and reapplies filters after updates', () => {
    const buy = new TransactionModel(10, 1, 1, 2024, 'BigCoin', 1, 'buy', 10, 1, 'green');
    const sell = new TransactionModel(12, 2, 1, 2024, 'BigCoin', 1, 'sell', 12, 2, 'red');
    component.transactions = [buy, sell];
    component.sort('newest');
    expect(component.visibleTransactions).toEqual([sell, buy]);
    expect(component.transactions).toEqual([buy, sell]);
    component.sort('sell');
    component.transactions = [buy];
    component.ngOnChanges();
    expect(component.visibleTransactions).toEqual([]);
  });
});
