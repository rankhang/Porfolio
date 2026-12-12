import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { Coins } from '../../../models/coins.model';
import { OwnedWallet } from '../../../models/ownedWallet.model';
import { TransactionModel } from '../../../models/transaction.model';
import { Name } from '../../../name';

type Sort = 'none' | 'newest' | 'oldest' | 'name' | 'buy' | 'sell';

@Component({
  selector: 'app-exchange-wallet',
  templateUrl: './exchange-wallet.component.html',
  styleUrls: ['./exchange-wallet.component.css']
})
export class ExchangeWalletComponent implements OnChanges {
  @Input() ownedWallets: OwnedWallet[] = [];
  @Input() coins: Coins[] = [];
  @Input() accountBalance = 0;
  @Input() transactions: TransactionModel[] = [];
  @Input() exchangeWalletInvestmentCurrentlyTotal = 0;
  @Input() exchangeWalletOriginalInvestment = 0;
  @Output() trade = new EventEmitter<Coins>();

  readonly appExchangeName = Name.appExchangeName;
  readonly math = Math;
  exchangeOptionTab = 'wallet';
  searchCoin = '';
  visibleTransactions: TransactionModel[] = [];
  private sortType: Sort = 'none';

  selectHolding(name: string) {
    const coin = this.coins.find(item => item.name === name);
    if (coin) this.trade.emit(coin);
  }

  ngOnChanges() {
    this.sort(this.sortType);
  }

  sort(type: Sort) {
    this.sortType = type;
    if (type === 'buy' || type === 'sell') {
      this.visibleTransactions = this.transactions.filter(item => item.transactionType === type);
    } else if (type === 'name') {
      this.visibleTransactions = [...this.transactions].sort((a, b) => a.coinName.localeCompare(b.coinName));
    } else if (type === 'newest' || type === 'oldest') {
      const direction = type === 'newest' ? -1 : 1;
      this.visibleTransactions = [...this.transactions].sort((a, b) =>
        direction * (a.transactionNumber - b.transactionNumber));
    } else {
      this.visibleTransactions = this.transactions;
    }
  }
}
