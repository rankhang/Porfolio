import { LoadingScreenComponent } from 'src/app/loading-screen/loading-screen.component';
import { NavBarComponent } from 'src/app/nav-bar/nav-bar.component';
import { SocialMediaLinkComponent } from 'src/app/social-media-link/social-media-link.component';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { Component, OnInit } from '@angular/core';
import { Firestore } from 'firebase/firestore';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import { collection, doc, getDoc, getFirestore, writeBatch, WriteBatch } from 'firebase/firestore';
import { ToastService } from 'src/app/toast.service';
import { CoinService } from 'src/app/coin.service';
import { initializeFirebase } from 'src/app/firebase/initialize-firebase';
import { GenerateRandomNum } from 'src/app/generate-random-number.service';
import { Coins } from 'src/app/models/coins.model';
import { OwnedWallet } from 'src/app/models/ownedWallet.model';
import { User } from 'src/app/models/users.model';
import { Name } from 'src/app/name';
import { WalletService } from 'src/app/wallet.service';
import { PasswordValidator } from './PasswordValidator';

@Component({
  standalone: true,
  imports: [
    LoadingScreenComponent,
    NavBarComponent,
    SocialMediaLinkComponent,
    CommonModule,
    ReactiveFormsModule
  ],
  selector: 'app-sign-up',
  templateUrl: './sign-up.component.html',
  styleUrls: ['../crypto-trading-game.component.css']
})
export class SignUpComponent implements OnInit {
  signUpForm : FormGroup;
  aUser!: User;
  errorCode: string = "";
  errorMessage: string = "";
  route: Router;
  isLoading = false;
  

  constructor(fb: FormBuilder, route: Router, private toast: ToastService) {
    this.route = route;

    this.signUpForm = fb.group({
      'email' : ['', Validators.compose([Validators.required, Validators.email])],
      'lname' :['', Validators.required],
      'fname' : ['', Validators.required],
      'password' : ['', Validators.compose([Validators.required, Validators.minLength(6)])],
      'retype-password' : ['', Validators.compose([Validators.required, Validators.minLength(6)])]
    }
    ,{
      validators: PasswordValidator.passwordMatchValidator 
    }
    );
  }

  ngOnInit(): void {
  }

  async onSignUpSubmit(form: FormGroup){
    
    if (form.invalid || this.isLoading) return;
    this.isLoading = true;
    const db = getFirestore(initializeFirebase.initialize());
    try {
      const {email, password, fname, lname} = form.value;
      const auth = getAuth();
      // Allow a retry if Authentication succeeded but the initial batch failed.
      const user = auth.currentUser && auth.currentUser.email === email ? auth.currentUser :
        (await createUserWithEmailAndPassword(auth, email, password)).user;
      if ((await getDoc(doc(db, 'User', user.uid))).exists()) {
        await this.route.navigateByUrl('/game/home');
        return;
      }
      const batch = writeBatch(db);

      batch.set(doc(db, 'User', user.uid), {
        fname, lname, email: user.email, joinedDate: new Date(), profilePic: '',
        gameDay: 1, gameMonth: 1, gameYear: 2022, gameHour: 0, gameMinute: 0, gameSecond: 0
      });
      batch.set(doc(db, 'UsersScore', user.uid), {
        score: 0, name: fname + ' ' + lname, joinedDate: new Date()
      });
      this.initializeWalletsAndCoins(batch, db, user.uid);
      await batch.commit();
      await this.route.navigateByUrl('/game/game-mode');
    } catch (error) {
      this.toast.error({detail: 'Account setup failed', summary: String(error), duration: 5000});
    } finally {
      this.isLoading = false;
    }
  }

  private initializeWalletsAndCoins(batch: WriteBatch, db: Firestore, uid: string) {
      const userColRef = collection(db, "User");
      const userDocRef = doc(userColRef, uid);
      
      

      
      //Write coin data to database
      for(let i = 0; i < CoinService.coinName.length; i++){ 

        
        let aCoin = new Coins(CoinService.coinName[i],CoinService.coinValue[i]);
        
        aCoin.valueLast365Days[0] = aCoin.price;

        for(let day = 1 ; day < 365; day++){ // always make sure the value of the next day generated based on the price of the previous day
          aCoin.valueLast365Days[day] = GenerateRandomNum.getRandomNumBasedOnAnInt(aCoin.valueLast365Days[day-1], GenerateRandomNum.TRIPLE_MODE);
        }
        

        //Generate initial first 24 hours price for a coin
        for(let hour = 0; hour < 24; hour++){
          aCoin.last24HoursValue[hour] = GenerateRandomNum.getRandomNumBasedOnAnInt(aCoin.valueLast365Days[365-1], GenerateRandomNum.SINGLE_MODE);
        }

        //Create average value for each month
        let year = 2021;
        let dayPointer = 365; // keep track the day
        
        for(let m = 12 ; m > 0; m--){
          let monthAverage = 0;
          let daysOfAMonth = new Date(year, m, 0).getDate();

          for(let day = 1; day <= daysOfAMonth; day++){
            monthAverage += aCoin.valueLast365Days[dayPointer-day];
          }

          monthAverage /= daysOfAMonth;

          aCoin.valueAYear.unshift(monthAverage);
          dayPointer -= daysOfAMonth;
        }
       

        batch.set(doc(userDocRef, "Coins", CoinService.coinName[i]),{
          name: aCoin.name,
          initialPrice: aCoin.price,
          last24HoursValue: aCoin.last24HoursValue,
          valueLast365Days: aCoin.valueLast365Days,
          valueAYear: aCoin.valueAYear
        });

        
      }
      for(let walletIndex = 0; walletIndex < WalletService.walletName.length; walletIndex++){
        
        let ownedWallet = new OwnedWallet(WalletService.walletName[walletIndex], 0, [], false, 0,"",0)

        //Exchange wallet is provided
        if(ownedWallet.walletName == Name.ExchangeWallet){
          ownedWallet.isPurchased = true;
        }

        //Set up wallets to database
        batch.set(doc(userDocRef, "Wallets", WalletService.walletName[walletIndex]),{
          currentCapacity: ownedWallet.currentCapacity,
          coinsContent: ownedWallet.coinsContent,
          isPurchased: ownedWallet.isPurchased,
          balance: 0,
          addressId: this.makeid(30),
          maxCap: WalletService.capacity[walletIndex]
        });
      }
  }

   makeid(length:number) {
    let result           = '';
    const characters       = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let charactersLength = characters.length;
    for ( var i = 0; i < length; i++ ) {
      result += characters.charAt(Math.floor(Math.random() * 
 charactersLength));
   }
   return result;
  } 

  
}