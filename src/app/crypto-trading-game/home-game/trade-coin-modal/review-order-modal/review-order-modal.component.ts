import { LoadingScreenComponent } from 'src/app/loading-screen/loading-screen.component';
import { PriceComponent } from 'src/app/crypto-trading-game/price/price.component';
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { GameStore } from 'src/app/crypto-trading-game/game-store.service';
import { Coins } from 'src/app/models/coins.model';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { Name } from 'src/app/name';
import { ToastService } from 'src/app/toast.service';

@Component({
  standalone: true,
  imports: [
    LoadingScreenComponent,
    PriceComponent,
    CommonModule
  ],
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

  @Output() completed = new EventEmitter<void>();
  isLoading = false;

  constructor(private store: GameStore, private toast: ToastService) {}

  async onPlaceOrderClicked() {
    if (this.isLoading) return;
    this.isLoading = true;
    try {
      const exchange = this.ownedWallet.find(wallet => wallet.walletName === Name.ExchangeWallet);
      const side = this.tradeOption;
      const coin = side === 'buy' ? this.selectedCoin : this.selectedCoinInTheWallet;
      if (!exchange || !coin || (side !== 'buy' && side !== 'sell')) {
        throw new Error('Please select an order.');
      }
      await this.store.execute({
        side, coin: coin.name, price: coin.last24HoursValue[23],
        quantity: this.quantity, spend: this.moneyAmountToBuyCoinFraction
      }, this.chosenWallet);
      this.completed.emit();
      this.toast.success({detail: 'Trade succeeded', duration: 3000});
    } catch (error) {
      this.toast.error({detail: 'Trade failed', summary: String(error), duration: 5000});
    } finally {
      this.isLoading = false;
    }
  }
}
