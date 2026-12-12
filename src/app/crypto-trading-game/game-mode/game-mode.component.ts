import { LoadingScreenComponent } from 'src/app/loading-screen/loading-screen.component';
import { FormsModule } from '@angular/forms';
import { Component, OnInit } from '@angular/core';
import { Route, Router } from '@angular/router';
import { getAuth } from 'firebase/auth';
import {doc, getFirestore, runTransaction } from 'firebase/firestore';
import { initializeFirebase } from 'src/app/firebase/initialize-firebase';
import { ToastService } from 'src/app/toast.service';


@Component({
  standalone: true,
  imports: [
    LoadingScreenComponent,
    FormsModule
  ],
  selector: 'app-game-mode',
  templateUrl: './game-mode.component.html',
  styleUrls: ['./game-mode.component.css']
})
export class GameModeComponent implements OnInit {
  gameMode: number = 1
  balance : number = 0
  modeString: string = "";
  isLoading = false;
  constructor(private router: Router, private toast: ToastService) { }

  ngOnInit(): void {
  }
  async onGameModeSubmit(){
    this.isLoading = true;
    if(this.gameMode == 1){
      this.balance = 100000;
      this.modeString = "Easy"
    }else if(this.gameMode == 2){
      this.balance = 10000;
      this.modeString = "Medium"
    }else{
      this.balance = 1000;
      this.modeString = "Hard"
    }
    const auth = getAuth();
    const db = getFirestore(initializeFirebase.initialize());
    const user = auth.currentUser;
    try{
      const ref = doc(db, 'User', user!.uid);
      await runTransaction(db, async tx => {
        const profile = await tx.get(ref);
        if (!profile.exists()) throw new Error('Missing profile');
        if (!profile.get('mode')) tx.update(ref, {accountBalance: this.balance, mode: this.modeString});
      });
      this.isLoading = false;
      this.toast.success({detail:"Create Account Succeeded",summary:"Ready to play.", duration:3000})
      this.router.navigate(['/game/home']);
    }catch(e){
      this.isLoading = false;
      this.toast.error({detail:"Error",summary:"Please try again", duration:2000})
    }
    

    
  }


  onSelected(value: string){
    this.gameMode = parseInt(value);
  }

}
