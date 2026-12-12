import { ScrollingModule } from "@angular/cdk/scrolling";
import { CommonModule } from '@angular/common';
import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { GameStore } from 'src/app/crypto-trading-game/game-store.service';
import { MatDialog } from '@angular/material/dialog';
import { ErrorMessageModalComponent } from 'src/app/error-message-modal/error-message-modal.component';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { Wallet } from 'src/app/models/wallet.model';
import { WalletService } from 'src/app/wallet.service';

@Component({
  standalone: true,
  imports: [
    ScrollingModule,
    CommonModule
  ],
  selector: 'app-store',
  templateUrl: './store.component.html',
  styleUrls: ['./store.component.css']
})
export class StoreComponent{

  wallets: Wallet[] = [];
  @Input() ownedWallets: OwnedWallet[] = [];
  @Input() accountBalance!: number;

  @ViewChild('closeButton') closeButton!: ElementRef;

  constructor(private dialogRef: MatDialog, private store: GameStore) {

    for(let walletIndex = 0; walletIndex < 4; walletIndex++){

      this.wallets.push(new Wallet(WalletService.price[walletIndex],
                                  WalletService.capacity[walletIndex],
                                  WalletService.securityLevel[walletIndex],
                                  WalletService.fragilityLevel[walletIndex],
                                  WalletService.type[walletIndex],
                                  WalletService.walletName[walletIndex]));
      if(this.wallets[walletIndex].security == "High") this.wallets[walletIndex].securityTextColor = "green";
      else if(this.wallets[walletIndex].security == "Medium") this.wallets[walletIndex].securityTextColor = "grey";
      else this.wallets[walletIndex].securityTextColor = "#a8300f";

      if(this.wallets[walletIndex].fragility == "High") this.wallets[walletIndex].fragilityTextColor = "#a8300f";
      else if(this.wallets[walletIndex].fragility == "Medium") this.wallets[walletIndex].fragilityTextColor = "grey";
      else this.wallets[walletIndex].fragilityTextColor = "green";

    }

  }

  async onBuyButtonClicked(walletIndex: number){

    const item = this.wallets[walletIndex];
    try {
      await this.store.purchase(item.name);
      this.closeButton.nativeElement.click();
      this.dialogRef.open(ErrorMessageModalComponent, {
        data: {errorCode: 'Purchase complete', errorMessage: item.name, errorSolution: ''}
      });
    } catch (error) {
      this.dialogRef.open(ErrorMessageModalComponent, {
        data: {errorCode: 'Purchase failed', errorMessage: String(error), errorSolution: ''}
      });
    }
  }
}
