import { LoadingScreenComponent } from 'src/app/loading-screen/loading-screen.component';
import { MulticolorAnimationBackgroundComponent } from 'src/app/multicolor-animation-background/multicolor-animation-background.component';
import { NavBarComponent } from 'src/app/nav-bar/nav-bar.component';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { take } from 'rxjs';
import { FirebaseError } from 'firebase/app';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { Route, Router } from '@angular/router';
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, getDocs, getFirestore } from 'firebase/firestore';
import { environment } from 'src/environments/environment';
import { AuthService } from '../auth.service';
import { ErrorMessageModalComponent } from '../error-message-modal/error-message-modal.component';
import { initializeFirebase } from '../firebase/initialize-firebase';
import { TopScorer } from '../models/topScorer.model';



@Component({
  standalone: true,
  imports: [
    LoadingScreenComponent,
    MulticolorAnimationBackgroundComponent,
    NavBarComponent,
    CommonModule,
    RouterLink,
    ReactiveFormsModule
  ],
  selector: 'app-crypto-trading-game',
  templateUrl: './crypto-trading-game.component.html',
  styleUrls: ['./crypto-trading-game.component.css']
})
export class CryptoTradingGameComponent implements OnInit {
  signInForm: FormGroup;
  errorMessage: string= "";
  errorCode: string = "";
  solutionText: string = "";
  private db = getFirestore(initializeFirebase.initialize());
  isLoading = false;
  version = environment.VERSION;
  topScorer: TopScorer[] = [];

  constructor(private authService: AuthService, fb: FormBuilder, private route: Router, private dialogRef: MatDialog) {
    this.signInForm = fb.group({
      'email' : ['', Validators.compose([Validators.required, Validators.email])],
      'password' : ['',Validators.required]
    })
   }

  ngOnInit() {
    this.authService.user$.pipe(take(1)).subscribe(user => {
      if (user) this.route.navigateByUrl('/game/home');
      else this.getTopScorerData();
    });
  }

  async onSignInSubmit(form: FormGroup) {
    if (form.invalid || this.isLoading) return;
    this.isLoading = true;
    try {
      await this.authService.signIn(form.value.email, form.value.password);
      await this.route.navigateByUrl('/game/home');
    } catch (error) {
      const limited = error instanceof FirebaseError && error.code === 'auth/too-many-requests';
      this.dialogRef.open(ErrorMessageModalComponent, {
        data: {
          errorCode: 'Login failed',
          errorMessage: limited ? 'Too many attempts.' : 'Could not sign in.',
          errorSolution: limited ? 'Please try again later.' : 'Check your credentials and connection.'
        }
      });
    } finally {
      this.isLoading = false;
    }
  }

  async getTopScorerData(){
    const topScoreColRef = collection(this.db, "UsersScore");
    try{
      const topScorerSnap = await getDocs(topScoreColRef);
      topScorerSnap.forEach((data)=>{
        const aPlayer = new TopScorer(data.data()['score'],data.data()['name'],new Date(data.data()['joinedDate'].seconds * 1000),data.data()['gameMode']);
        this.topScorer.push(aPlayer);
      });
      //Sort the topScorer array
      
      this.topScorer.sort((a,b) => b.score - a.score);
      
      
    } catch {
      // Leaderboard availability must never block sign-in.
      this.topScorer = [];
    }
  }
}
