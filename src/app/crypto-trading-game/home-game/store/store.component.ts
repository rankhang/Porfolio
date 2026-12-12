import { Component, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { MatDialog } from '@angular/material/dialog';
import { getAuth, User } from 'firebase/auth';
import { collection, doc, Firestore, getDocs, getFirestore, runTransaction } from 'firebase/firestore';
import { ErrorMessageModalComponent } from 'src/app/error-message-modal/error-message-modal.component';
import { initializeFirebase } from 'src/app/firebase/initialize-firebase';
import { OwnedCoin } from 'src/app/models/ownedCoin.model';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { Wallet } from 'src/app/models/wallet.model';
import { WalletService } from 'src/app/wallet.service';

@Component({
  selector: 'app-store',
  templateUrl: './store.component.html',
  styleUrls: ['./store.component.css']
})
export class StoreComponent implements OnInit{

  wallets: Wallet[] = [];
  @Input() ownedWallets: OwnedWallet[] = [];
  @Input() accountBalance!: number;

  @Output() accountBalanceChange = new EventEmitter<number>();
  
  
  @Input() db!: Firestore 
  @Input() auth!:Auth 
  @Input() user!:User|null 
  

  @ViewChild('closeButton') closeButton!: ElementRef;

  constructor(private dialogRef: MatDialog) {
    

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
 
  

  

  ngOnInit(): void {
  }

  async onBuyButtonClicked(walletIndex: number){
    
    const item = this.wallets[walletIndex];
    const wallet = this.ownedWallets.find(entry => entry.walletName === item.name);
    if (!wallet || !this.user) return;
    const user = doc(this.db, 'User', this.user.uid);
    const ref = doc(user, 'Wallets', item.name);
    try {
      const cash = await runTransaction(this.db, async tx => {
        const remaining = (await tx.get(user)).get('accountBalance') - item.price;
        if (!Number.isFinite(remaining) || remaining < 0 || (await tx.get(ref)).get('isPurchased')) {
          throw new Error('Check your balance and wallet ownership.');
        }
        tx.update(ref, {isPurchased: true});
        tx.update(user, {accountBalance: remaining});
        return remaining;
      });
      wallet.isPurchased = true;
      this.accountBalanceChange.emit(cash);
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
