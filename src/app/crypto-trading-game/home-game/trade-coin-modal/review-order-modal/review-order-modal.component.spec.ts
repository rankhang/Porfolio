import { TradingService } from 'src/app/trading.service';
import { NgToastService } from 'ng-angular-popup';
import { User } from 'firebase/auth';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { Name } from 'src/app/name';
import { Coins } from 'src/app/models/coins.model';
import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReviewOrderModalComponent } from './review-order-modal.component';

describe('ReviewOrderModalComponent', () => {
  let component: ReviewOrderModalComponent;
  let fixture: ComponentFixture<ReviewOrderModalComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(ReviewOrderModalComponent);
    component = fixture.componentInstance;
    component.selectedCoin = new Coins('BigCoin', 12);
    component.selectedCoin.last24HoursValue = Array(24).fill(12);
    component.tradeOption = 'buy';
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the order and balance intact when a write fails', async () => {
    const trading = spyOn(TestBed.inject(TradingService), 'execute').and.rejectWith(new Error('offline'));
    const toast = TestBed.inject(NgToastService);
    spyOn(toast, 'success');
    spyOn(toast, 'error');
    spyOn(component.completed, 'emit');
    component.ownedWallet = [new OwnedWallet(Name.ExchangeWallet, 0, [], true, 60, 'test', 12)];
    component.quantity = 5;
    component.user = {uid: 'test'} as User;
    await Promise.all([component.onPlaceOrderClicked(), component.onPlaceOrderClicked()]);
    expect(trading).toHaveBeenCalledTimes(1);
    expect(component.ownedWallet[0].balance).toBe(60);
    expect(component.completed.emit).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
    expect(component.isLoading).toBeFalse();
  });
});
