import { Component, ElementRef, EventEmitter, Input, Output } from '@angular/core';
import { User } from 'firebase/auth';
import { Firestore } from 'firebase/firestore';
import { Coins } from 'src/app/models/coins.model';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { Name } from 'src/app/name';
import { TradingService } from 'src/app/trading.service';
import { NgToastService } from 'ng-angular-popup';

@Component({
  selector: 'app-review-order-modal',
  templateUrl: './review-order-modal.component.html',
  styleUrls: ['./review-order-modal.component.css']
})
export class ReviewOrderModalComponent {
  @Input() quantity!: null | number;
  @Input() selectedCoin!: Coins;
  @Input() ownedWallet: OwnedWallet[]= [];
  @Input() tradeOption!: string;

  @Input() moneyAmountToBuyCoinFraction!: number | null;
  @Input() selectedCoinInTheWallet!: Coins;
  @Input() chosenWallet!: OwnedWallet;

  @Input() day!: number;
  @Input() month!: number;
  @Input() year!: number;

  @Input() db!: Firestore;
  @Input() user!: User | null;
  @Output() completed = new EventEmitter<void>();
  isLoading = false;

  constructor(private element: ElementRef, private trading: TradingService, private toast: NgToastService) {}

  async onPlaceOrderClicked() {
    if (this.isLoading) return;
    this.isLoading = true;
    try {
      const exchange = this.ownedWallet.find(wallet => wallet.walletName === Name.ExchangeWallet);
      const side = this.tradeOption;
      const coin = side === 'buy' ? this.selectedCoin : this.selectedCoinInTheWallet;
      if (!exchange || !this.user || !coin || (side !== 'buy' && side !== 'sell')) {
        throw new Error('Please select an order.');
      }
      const transaction = await this.trading.execute(this.db, this.user.uid, exchange, this.chosenWallet, {
        side, coin: coin.name, price: coin.last24HoursValue[23],
        quantity: this.quantity, spend: this.moneyAmountToBuyCoinFraction,
        day: this.day, month: this.month, year: this.year
      });
      this.element.nativeElement.dispatchEvent(new CustomEvent('updateExchangeBalance', {
        bubbles: true, detail: {data: exchange.balance, transaction}
      }));
      this.completed.emit();
      this.toast.success({detail: 'Trade succeeded', duration: 3000});
    } catch (error) {
      this.toast.error({detail: 'Trade failed', summary: String(error), duration: 5000});
    } finally {
      this.isLoading = false;
    }
  }
}
