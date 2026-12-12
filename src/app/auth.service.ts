import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { Observable } from 'rxjs';
import { initializeFirebase } from './firebase/initialize-firebase';

@Injectable({providedIn: 'root'})
export class AuthService {
  private readonly auth = getAuth(initializeFirebase.initialize());
  readonly user$ = new Observable<User | null>(subscriber =>
    onAuthStateChanged(this.auth, user => subscriber.next(user), error => subscriber.error(error))
  );

  constructor(private router: Router) {}

  signIn(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email, password);
  }

  async signOut() {
    await signOut(this.auth);
    await this.router.navigateByUrl('/game');
  }
}
