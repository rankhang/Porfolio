import { LoadingScreenComponent } from 'src/app/loading-screen/loading-screen.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { GameStore } from 'src/app/crypto-trading-game/game-store.service';
import { Component, Input } from '@angular/core';
import { FormControl } from '@angular/forms';
import { OwnedCoin } from 'src/app/models/ownedCoin.model';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { ToastService } from 'src/app/toast.service';

@Component({
  standalone: true,
  imports: [
    LoadingScreenComponent,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonToggleModule
  ],
  selector: 'app-wallet',
  templateUrl: './wallet.component.html',
  styleUrls: ['./wallet.component.css']
})
export class WalletComponent {
  isLoading = false;

  math = Math;
  @Input() ownedWallets: OwnedWallet[] = [];
  walletControl = new FormControl('');
  chosenWallet: OwnedWallet  = this.ownedWallets[0]== null?new OwnedWallet('',-1,[],false,0, "", 0):this.ownedWallets[0];
  quantity: number | null = null;
  walletAddressInput = '';
  isCoinInWalletButtonDisabled = true;
  isTransferButtonClicked = false;

  isCoinButtonInAWalletClicked = false;
  selectedOwnedCoinInTheWallet!: OwnedCoin; // this model only have 2 properties (name and amount)
  isExchangeWalletAcordionClicked = false;

  constructor(private store: GameStore, private toast: ToastService){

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
    this.walletAddressInput = '';
    this.isExchangeWalletAcordionClicked = false;
    this.isCoinButtonInAWalletClicked = false;
  }

  async onSendClicked() {
    if (this.isLoading) return;
    this.isLoading = true;
    try {
      if (this.quantity === null) return;
      await this.store.transfer(this.chosenWallet, this.walletAddressInput,
        this.selectedOwnedCoinInTheWallet.coinName, this.quantity);
      this.onCloseClicked();
      this.toast.success({detail: 'Transfer succeeded'});
    } catch (error) {
      this.toast.error({detail: 'Transfer failed', summary: String(error)});
    } finally {
      this.isLoading = false;
    }
  }
}
