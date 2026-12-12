import { PriceComponent } from 'src/app/crypto-trading-game/price/price.component';
import { ReviewOrderModalComponent } from 'src/app/crypto-trading-game/home-game/trade-coin-modal/review-order-modal/review-order-modal.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatToolbarModule } from '@angular/material/toolbar';
import { CoinSearchPipe } from 'src/app/crypto-trading-game/coin-search.pipe';
import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Coins } from 'src/app/models/coins.model';
import { OwnedCoin } from 'src/app/models/ownedCoin.model';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';

@Component({
  standalone: true,
  imports: [
    PriceComponent,
    ReviewOrderModalComponent,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ScrollingModule,
    MatButtonToggleModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatToolbarModule,
    CoinSearchPipe
  ],
  selector: 'app-trade-coin-modal',
  templateUrl: './trade-coin-modal.component.html',
  styleUrls: ['./trade-coin-modal.component.css']
})
export class BuyCoinModalComponent{

  @Input() selectedCoin!: Coins;
  @Output() selectCoin = new EventEmitter<Coins>();
  @Input() ownedWallet: OwnedWallet[] = [];

  math = Math;
  searchCoin:string = "";
  isShowAllClicked: boolean = false;

  isCoinButtonInAWalletClicked = false;
  selectedOwnedCoinInTheWallet!: OwnedCoin; // this model only have 2 properties (name and amount)
  selectedCoinInTheWallet!: Coins; // this cointains prices of the selected coin

  @Input() coins: Coins[] = []; // This contains all the information of the coin such 365 days, 24 hours prices of all the coin

  tradeOption: 'buy' | 'sell' | '' = '';

  chosenWallet: OwnedWallet  = new OwnedWallet("", 0,[], false, 0,"",0);
  quantity: number | null = null;
  moneyAmountToBuyCoinFraction: number | null = null;

  walletControl = new FormControl('');

  @ViewChild('searchbar') searchbar:ElementRef | undefined;

  toggleSearch:boolean = false;

 openSearch(){
   this.toggleSearch = true;

   this.searchbar?.nativeElement.focus();
 }
 searchClose(){
   this.isShowAllClicked = false;//close show all
   this.searchCoin = '';
   this.toggleSearch = false;
   this.matButtonToggleGroupReset();
 }

  quantityInputClicked(){
    this.moneyAmountToBuyCoinFraction =  null;
  }

  coinAmountInputClicked(){
    this.quantity = null;
  }

  onAllButtonClicked(){

    this.quantity = this.selectedOwnedCoinInTheWallet.amount;

  }

  onReviewOrderClicked(){

    this.isCoinButtonInAWalletClicked = false;

  }

  onSearchCoinButtonClicked(coin: Coins){
    this.selectCoin.emit(coin);
    this.searchClose();
  }

  onWalletClicked(walletIndex: number){
    this.quantity = null;
    this.isCoinButtonInAWalletClicked = false;
    this.chosenWallet = this.ownedWallet[walletIndex];
  }

  onBuyClicked(){
    this.quantity = null;
    this.moneyAmountToBuyCoinFraction = null;
    this.tradeOption = "buy";
  }
  onSellClicked(){
    this.quantity = null;
    this.tradeOption = "sell";
  }

  onShowAllButtonClicked(){
    this.isShowAllClicked = !this.isShowAllClicked;
  }

  matButtonToggleGroupReset(){

    this.tradeOption = "";

    this.walletControl.reset();

    this.quantity = null;
    this.moneyAmountToBuyCoinFraction = null;

  }

  onCoinInWalletClicked( coinIndex: number){
    this.quantity = null;
    this.isCoinButtonInAWalletClicked = true;
    this.selectedOwnedCoinInTheWallet = this.chosenWallet.coinsContent[coinIndex];

    for(let i = 0 ; i < this.coins.length; i++){
      if(this.coins[i].name == this.selectedOwnedCoinInTheWallet.coinName){
        this.selectedCoinInTheWallet = this.coins[i];
        break;
      }
    }
  }

  get canReview(): boolean {
    if (this.tradeOption === 'sell') {
      return this.quantity !== null && this.quantity > 0 &&
        this.quantity <= this.selectedOwnedCoinInTheWallet?.amount;
    }
    if (this.tradeOption !== 'buy') return false;
    const total = this.quantity === null ? this.moneyAmountToBuyCoinFraction :
      this.quantity * this.selectedCoin.last24HoursValue[23];
    return total !== null && total > 0 && total <= this.ownedWallet[0]?.balance;
  }

}
