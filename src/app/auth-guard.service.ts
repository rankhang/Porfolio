import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { catchError, map, of, take } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({providedIn: 'root'})
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate() {
    const login = this.router.parseUrl('/game');
    return this.authService.user$.pipe(
      take(1),
      map(user => user ? true : login),
      catchError(() => of(login))
    );
  }
}
