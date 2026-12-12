import { throwDialogContentAlreadyAttachedError } from '@angular/cdk/dialog';
import { IfStmt } from '@angular/compiler';
import { Component, ElementRef, Input, OnChanges, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { databaseInstanceFactory } from '@angular/fire/database/database.module';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Auth, getAuth, User } from 'firebase/auth';
import { collection, doc, Firestore, getFirestore, runTransaction } from 'firebase/firestore';
import { initializeFirebase } from 'src/app/firebase/initialize-firebase';

import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { Name } from 'src/app/name';
import { WalletService } from 'src/app/wallet.service';
import { NgToastService } from 'ng-angular-popup';

@Component({
  selector: 'app-add-fund-modal',
  templateUrl: './add-fund-modal.component.html',
  styleUrls: ['./add-fund-modal.component.css']
})
export class AddFundModalComponent implements OnInit {
  transferForm : FormGroup;
  isContinueButtonClicked = false;
  isFromAccountSelectClear = false;
  isToAccountSelectClear = false;
  isLoading = false;
  fromAccountString!: string;
  toAccountString!: string;
  
  isTOPersonalAccountDisabled = false;
  isTOExchangeWalletDisabled = false;

  isEnoughBalance = true;


  @Input() db! :Firestore;
  @Input() auth!:Auth 
  @Input() user!:User|null 

  @ViewChild('closeAccordionTwoButtonToggle', { static: true }) closeAccordionTwoButtonToggle!: ElementRef;
  @ViewChild('closeAccordionOneButtonToggle', { static: true }) closeAccordionOneButtonToggle!: ElementRef;
  @ViewChild('onCloseModalToggle', { static: true }) onCloseModalToggle!: ElementRef;
  
  

  constructor(public fb: FormBuilder, private elementRef: ElementRef, private toast: NgToastService) { 
    
    
    this.transferForm =fb.group({
      'toAccount' : ['', Validators.required],
      'fromAccount' : ['',Validators.required]
    })
    this.transferForm.reset();
  }
  
  @Input() accountBalance!: number;
  @Input() ownedWallets: OwnedWallet[] = [];
  bankTransferAmount: any ;
 
  onClosedClicked(){
    this.bankTransferAmount = null;
    this.isContinueButtonClicked = false;
    this.isFromAccountSelectClear = false;
    this.isToAccountSelectClear = false;
    this.transferForm.reset();
    this.closeAccordionTwoButtonToggle.nativeElement.click();
    this.closeAccordionOneButtonToggle.nativeElement.click();
  } 

  onFromAccountChange(){
    this.transferForm.get('toAccount')?.reset();
    this.isTOPersonalAccountDisabled = false;
    this.isTOExchangeWalletDisabled = false;
    this.isFromAccountSelectClear = false;
    if(this.transferForm.get('fromAccount')?.value == "Personal Account"){
      this.isTOPersonalAccountDisabled = true;
      this.fromAccountString = "Personal Account";
    }
    else if(this.transferForm.get('fromAccount')?.value == Name.appExchangeName){
      this.isTOExchangeWalletDisabled = true;
      this.fromAccountString =Name.appExchangeName;
    }
    this.isFromAccountSelectClear = true;
    
  }

  onToAccountChange(){
    if(this.transferForm.get('toAccount')?.value == Name.appExchangeName){
      this.isToAccountSelectClear = true;
      this.toAccountString = Name.appExchangeName;
    }else if(this.transferForm.get('toAccount')?.value == "Personal Account"){
      this.isToAccountSelectClear = true;
      this.toAccountString = "Personal Account";
    }
  }

  onContinueClicked(){
      console.log("account balance: " + this.accountBalance);
      console.log("owned wallet: " + this.ownedWallets[0].balance);
      this.isContinueButtonClicked = true;
  }

  ngOnInit(): void {
    
    
  }

  async onTransferClicked() {
    if (this.isLoading) return;
    this.isLoading = true;
    try {
      const wallet = this.ownedWallets.find(item => item.walletName === Name.ExchangeWallet);
      const amount = this.bankTransferAmount;
      const deposit = this.fromAccountString === 'Personal Account' && this.toAccountString === Name.appExchangeName;
      const withdraw = this.fromAccountString === Name.appExchangeName && this.toAccountString === 'Personal Account';
      if (!wallet || !this.user || (!deposit && !withdraw) || !Number.isFinite(amount) || amount <= 0) {
        throw new Error('Invalid transfer');
      }
      const user = doc(this.db, 'User', this.user.uid);
      const exchange = doc(user, 'Wallets', Name.ExchangeWallet);
      const result = await runTransaction(this.db, async tx => {
        const delta = deposit ? amount : -amount;
        const cash = (await tx.get(user)).get('accountBalance') - delta;
        const balance = (await tx.get(exchange)).get('balance') + delta;
        if (![cash, balance].every(value => Number.isFinite(value) && value >= 0)) {
          throw new Error('Insufficient balance');
        }
        tx.update(user, {accountBalance: cash});
        tx.update(exchange, {balance});
        return {cash, balance};
      });
      this.accountBalance = result.cash;
      wallet.balance = result.balance;
      this.customEventToSendDataToTopParent();
      this.toast.success({detail: 'Transfer succeeded'});
    } catch (error) {
      this.toast.error({detail: 'Transfer failed', summary: String(error)});
    } finally {
      this.isLoading = false;
    }
  }

  customEventToSendDataToTopParent(){
    //send data to home-game component
  
    
    const event: CustomEvent = new CustomEvent('updateFromAddFundComponent', {
      bubbles: true,
      detail: { accountBalance: this.accountBalance, ownedWallets: this.ownedWallets }
    });
    this.elementRef.nativeElement.dispatchEvent(event);

    //Close
    this.onCloseModalToggle.nativeElement.click()
  }

  


}
