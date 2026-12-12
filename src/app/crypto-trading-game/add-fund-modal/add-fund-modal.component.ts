import { LoadingScreenComponent } from 'src/app/loading-screen/loading-screen.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { GameStore } from 'src/app/crypto-trading-game/game-store.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastService } from 'src/app/toast.service';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { Name } from 'src/app/name';

@Component({
  standalone: true,
  imports: [
    LoadingScreenComponent,
    CommonModule,
    FormsModule,
    ReactiveFormsModule
  ],
  selector: 'app-add-fund-modal',
  templateUrl: './add-fund-modal.component.html',
  styleUrls: ['./add-fund-modal.component.css']
})
export class AddFundModalComponent {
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

  @ViewChild('closeAccordionTwoButtonToggle', { static: true }) closeAccordionTwoButtonToggle!: ElementRef;
  @ViewChild('closeAccordionOneButtonToggle', { static: true }) closeAccordionOneButtonToggle!: ElementRef;
  @ViewChild('onCloseModalToggle', { static: true }) onCloseModalToggle!: ElementRef;

  constructor(public fb: FormBuilder, private store: GameStore, private toast: ToastService) {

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
      this.isContinueButtonClicked = true;
  }

  async onTransferClicked() {
    if (this.isLoading) return;
    this.isLoading = true;
    try {
      const amount = this.bankTransferAmount;
      const deposit = this.fromAccountString === 'Personal Account' && this.toAccountString === Name.appExchangeName;
      const withdraw = this.fromAccountString === Name.appExchangeName && this.toAccountString === 'Personal Account';
      if (!deposit && !withdraw) throw new Error('Invalid transfer');
      await this.store.moveCash(amount, deposit);
      this.onCloseModalToggle.nativeElement.click();
      this.toast.success({detail: 'Transfer succeeded'});
    } catch (error) {
      this.toast.error({detail: 'Transfer failed', summary: String(error)});
    } finally {
      this.isLoading = false;
    }
  }

}
