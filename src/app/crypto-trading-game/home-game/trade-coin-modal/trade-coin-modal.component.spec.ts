import { gameFixture } from '../../game-fixture.spec-helper';
import { Coins } from 'src/app/models/coins.model';
import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BuyCoinModalComponent } from './trade-coin-modal.component';

describe('BuyCoinModalComponent', () => {
  let component: BuyCoinModalComponent;
  let fixture: ComponentFixture<BuyCoinModalComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(BuyCoinModalComponent);
    component = fixture.componentInstance;
    component.selectedCoin = new Coins('BigCoin', 12);
    component.selectedCoin.last24HoursValue = Array(24).fill(12);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('checks both quantity and cash purchases against the exchange balance', () => {
    component.ownedWallet = gameFixture().wallets;
    component.onBuyClicked();
    component.quantity = 3;
    expect(component.canReview).toBeFalse();
    component.quantity = 2.5;
    expect(component.canReview).toBeTrue();
    component.coinAmountInputClicked();
    component.moneyAmountToBuyCoinFraction = 31;
    expect(component.canReview).toBeFalse();
    component.moneyAmountToBuyCoinFraction = 30;
    expect(component.canReview).toBeTrue();
  });
});
