import { TradingService } from 'src/app/trading.service';
import { SharedService } from 'src/app/shared.service';
import { AfterViewChecked, AfterViewInit, Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import {ScrollingModule} from '@angular/cdk/scrolling';
import { AbstractControl, FormControl, FormGroupDirective, NgForm, Validators } from '@angular/forms';
import { OwnedCoin } from 'src/app/models/ownedCoin.model';
import { Coins } from 'src/app/models/coins.model';
import { MatDialog } from '@angular/material/dialog';
import { ErrorMessageModalComponent } from 'src/app/error-message-modal/error-message-modal.component';
import { collection, deleteDoc, doc, Firestore, setDoc, updateDoc } from 'firebase/firestore';
import { Auth, User } from 'firebase/auth';
import { NgToastService } from 'ng-angular-popup';




@Component({
  selector: 'app-wallet',
  templateUrl: './wallet.component.html',
  styleUrls: ['./wallet.component.css']
})
export class WalletComponent implements OnInit {
  isLoading = false;

  math = Math;
  @Input() ownedWallets: OwnedWallet[] = [];
  walletControl = new FormControl('');
  chosenWallet: OwnedWallet  = this.ownedWallets[0]== null?new OwnedWallet('',-1,[],false,0, "", 0):this.ownedWallets[0];
  quantity!: any;
  walletAddressInput!: any;
  @Input() coins!: Coins[]; // This contains all the information of the coin such 365 days, 24 hours prices of all the coin
  isCoinInWalletButtonDisabled = true;
  isTransferButtonClicked = false;

  //These variables are used when a button in a wallet clicked
  isCoinButtonInAWalletClicked = false;
  selectedOwnedCoinInTheWallet!: OwnedCoin; // this model only have 2 properties (name and amount)
  selectedCoinInTheWallet!: Coins; // this cointains prices of the selected coin 
  isExchangeWalletAcordionClicked = false;

  @Input() db! :Firestore;
  @Input() auth!:Auth 
  @Input() user!:User|null 

  

  

  ngOnInit(): void {
    
  }

  constructor(private trading: TradingService, private shared: SharedService, private toast: NgToastService){
    
  }

  onWalletClicked(walletIndex: number){
    this.chosenWallet = this.ownedWallets[walletIndex];
    this.isCoinButtonInAWalletClicked = false;
  }


  onCoinInWalletClicked( coinIndex: number){
    this.isExchangeWalletAcordionClicked = true; // control to open transfer acordion
    this.quantity = null;
    this.isCoinButtonInAWalletClicked = true;
    this.selectedOwnedCoinInTheWallet = this.chosenWallet.coinsContent[coinIndex];
  }

  onTransferButtonClicked(){
    this.isCoinInWalletButtonDisabled = !this.isCoinInWalletButtonDisabled;
    this.isTransferButtonClicked = !this.isTransferButtonClicked;
  }

  onCloseClicked(){
    this.quantity = null;
    this.isCoinInWalletButtonDisabled = true;
    this.isTransferButtonClicked = false;
    this.walletAddressInput = null;
    this.isExchangeWalletAcordionClicked = false;
    this.isCoinButtonInAWalletClicked = false;
  }


  async onSendClicked() {
    if (this.isLoading) return;
    this.isLoading = true;
    try {
      const target = this.ownedWallets.find(wallet => wallet.addressId === this.walletAddressInput);
      if (!this.user || !target || !target.isPurchased) throw new Error('Invalid destination');
      await this.trading.transfer(this.db, this.user.uid, this.chosenWallet, target,
        this.selectedOwnedCoinInTheWallet.coinName, this.quantity);
      this.shared.sendClickEvent();
      this.onCloseClicked();
      this.toast.success({detail: 'Transfer succeeded'});
    } catch (error) {
      this.toast.error({detail: 'Transfer failed', summary: String(error)});
    } finally {
      this.isLoading = false;
    }
  }
}
